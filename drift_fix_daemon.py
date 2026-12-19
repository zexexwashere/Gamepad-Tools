"""
Controller Drift Eliminator, Anti-Stutter & Motion Smoothing Daemon
Runs silently in the background at 500Hz.
Digitally removes stick drift, fixes forward stutter/dropout drops, and applies smooth response.
Automatically claims Slot 0 (Player 1) for the zero-drift controller whenever available.
"""

import time
import math
import sys
import os
import mmap
import struct
import atexit
import json
import ctypes
from ctypes import Structure, c_ushort, c_ubyte, c_short, c_ulong, byref

try:
    with open("daemon.pid", "w") as f:
        f.write(str(os.getpid()))
except Exception:
    pass

# ----------------- XInput ctypes definitions -----------------
class XINPUT_GAMEPAD(Structure):
    _fields_ = [
        ('wButtons', c_ushort),
        ('bLeftTrigger', c_ubyte),
        ('bRightTrigger', c_ubyte),
        ('sThumbLX', c_short),
        ('sThumbLY', c_short),
        ('sThumbRX', c_short),
        ('sThumbRY', c_short),
    ]

class XINPUT_STATE(Structure):
    _fields_ = [
        ('dwPacketNumber', c_ulong),
        ('Gamepad', XINPUT_GAMEPAD),
    ]

class XINPUT_VIBRATION(Structure):
    _fields_ = [
        ('wLeftMotorSpeed', c_ushort),
        ('wRightMotorSpeed', c_ushort),
    ]

kernel32 = ctypes.windll.kernel32
try:
    winmm = ctypes.windll.winmm
    winmm.timeBeginPeriod(1)
except Exception:
    winmm = None

try:
    # HIGH_PRIORITY_CLASS (0x00000080) prevents game CPU load from stalling stick-release packets
    kernel32.SetPriorityClass(kernel32.GetCurrentProcess(), 0x00000080)
except Exception:
    pass

parent_pid = None
if "--parent-pid" in sys.argv:
    try:
        idx = sys.argv.index("--parent-pid")
        parent_pid = int(sys.argv[idx + 1])
    except Exception:
        pass

def is_parent_alive(pid):
    if pid is None:
        return True
    try:
        handle = kernel32.OpenProcess(0x00100000, False, pid)
        if not handle:
            return False
        res = kernel32.WaitForSingleObject(handle, 0)
        kernel32.CloseHandle(handle)
        return res == 0x00000102
    except Exception:
        return False

# Try loading XInput DLL
xinput = None
for dll_name in ['xinput1_4.dll', 'xinput1_3.dll', 'xinput9_1_0.dll']:
    try:
        xinput = ctypes.windll.LoadLibrary(dll_name)
        break
    except Exception:
        continue

def log_daemon(msg):
    try:
        with open("daemon.log", "a", encoding="utf-8") as f:
            f.write(f"[{time.strftime('%Y-%m-%d %H:%M:%S')}] {msg}\n")
    except Exception:
        pass

if not xinput:
    log_daemon("[Error] No XInput DLL found on this system.")
    sys.exit(1)

virt_slot_shm = None

def write_slot_info(virt_idx, phys_idx):
    global virt_slot_shm
    try:
        if virt_idx is not None and 0 <= virt_idx <= 3:
            if virt_slot_shm is None:
                virt_slot_shm = mmap.mmap(-1, 4, tagname="Local\\GamepadToolsVirtSlot")
            virt_slot_shm.seek(0)
            virt_slot_shm.write(struct.pack("<I", int(virt_idx)))
    except Exception:
        pass
    try:
        data = {
            "virtual": virt_idx,
            "physical": phys_idx,
            "virtual_is_p1": (virt_idx == 0)
        }
        with open("slot_info.json", "w") as f:
            json.dump(data, f)
    except Exception:
        pass

# ----------------- ViGEmBus Virtual Controller Management -----------------
import vgamepad as vg

virtual_controller = None
virt_slot = -1
active_phys_slot = None

def get_connected_slots():
    test_state = XINPUT_STATE()
    return [s for s in range(4) if xinput.XInputGetState(s, byref(test_state)) == 0]

def rumble_callback(client, target, large_motor, small_motor, led_number, user_data):
    global active_phys_slot
    if active_phys_slot is not None:
        try:
            # Scale 0-255 motor value to 0-65535 XInput motor speed
            vib = XINPUT_VIBRATION(int(large_motor * 257), int(small_motor * 257))
            xinput.XInputSetState(active_phys_slot, byref(vib))
        except Exception:
            pass

def create_virtual_gamepad():
    global virtual_controller, virt_slot
    try:
        before = get_connected_slots()
        pad = vg.VX360Gamepad()
        time.sleep(0.3)
        after = get_connected_slots()
        new_slots = [s for s in after if s not in before]
        slot = new_slots[0] if new_slots else (0 if 0 not in before else 1)
        try:
            pad.register_notification(rumble_callback)
        except Exception:
            pass
        log_daemon(f"[Virtual Controller] Created successfully and bound to XInput Slot {slot} (P{slot + 1})")
        return pad, slot
    except Exception as e:
        log_daemon(f"[Virtual Controller Error] Failed to create virtual gamepad: {e}")
        return None, -1

def reset_virtual_report(pad):
    if pad is not None:
        try:
            rep = pad.report
            rep.wButtons = 0
            rep.bLeftTrigger = 0
            rep.bRightTrigger = 0
            rep.sThumbLX = 0
            rep.sThumbLY = 0
            rep.sThumbRX = 0
            rep.sThumbRY = 0
            pad.update()
        except Exception:
            pass

def cleanup():
    global virtual_controller, virt_slot_shm
    try:
        if virt_slot_shm is not None:
            virt_slot_shm.close()
            virt_slot_shm = None
    except Exception:
        pass
    try:
        if winmm is not None:
            winmm.timeEndPeriod(1)
    except Exception:
        pass
    try:
        if os.path.exists("slot_info.json"):
            os.remove("slot_info.json")
    except Exception:
        pass
    try:
        if os.path.exists("daemon.pid"):
            os.remove("daemon.pid")
    except Exception:
        pass
    try:
        if os.path.exists("reset_virtual.signal"):
            os.remove("reset_virtual.signal")
    except Exception:
        pass
    if virtual_controller is not None:
        try:
            reset_virtual_report(virtual_controller)
            del virtual_controller
            virtual_controller = None
        except Exception:
            pass

atexit.register(cleanup)

DEFAULT_FIX_CONFIG = {
    "anti_drift": True,
    "anti_stutter": True,
    "anti_crosstalk": True,
    "strict_crosstalk_lock": False,
    "jitter_filter": True,
    "anti_snapback": True,
    "response_curve": True,
    "swap_xy": False,
}

def load_fix_config():
    cfg = dict(DEFAULT_FIX_CONFIG)
    try:
        if os.path.exists("fix_config.json"):
            with open("fix_config.json", "r", encoding="utf-8-sig") as f:
                data = json.load(f)
            if isinstance(data, dict):
                for k in DEFAULT_FIX_CONFIG:
                    if k in data:
                        cfg[k] = bool(data[k])
    except Exception:
        pass
    return cfg


class StutterDebounceFilter:
    def __init__(self, hold_ticks=15, deadzone_threshold=0.11):
        self.held_mag = 0.0
        self.held_x = 0.0
        self.held_y = 0.0
        self.hold_counter = 0
        self.zero_counter = 0
        self.wakeup_counter = 0
        self.prev_wx = 0.0
        self.prev_wy = 0.0
        self.active_ticks = 0
        self.hold_ticks = hold_ticks
        self.deadzone_threshold = deadzone_threshold

    def reset(self):
        self.held_mag = 0.0
        self.held_x = 0.0
        self.held_y = 0.0
        self.hold_counter = 0
        self.zero_counter = 0
        self.wakeup_counter = 0
        self.prev_wx = 0.0
        self.prev_wy = 0.0
        self.active_ticks = 0

    def filter(self, x, y, crosstalk_guard=False, anti_stutter=True, anti_crosstalk=True, strict_crosstalk_lock=False):
        cur_mag = math.hypot(x, y)
        if cur_mag > 1.0:
            x /= cur_mag
            y /= cur_mag
            cur_mag = 1.0

        use_crosstalk = anti_crosstalk and crosstalk_guard

        # Strict Crosstalk Lock: completely lock Right Stick at zero whenever Left Stick is moving
        if strict_crosstalk_lock and crosstalk_guard:
            self.reset()
            return 0.0, 0.0, False

        # If neither anti-stutter nor anti-crosstalk is active, pass raw input through
        if not anti_stutter and not use_crosstalk:
            self.reset()
            return x, y, False

        # Dynamic anti-crosstalk threshold: when other stick is actively pushed and this stick is resting,
        # require higher deflection (42%) and 10 directionally consistent ticks (20ms) to wake up.
        effective_threshold = max(self.deadzone_threshold, 0.42) if (use_crosstalk and self.held_mag == 0.0) else self.deadzone_threshold

        # Case 1: Stick physically in or released to center deadzone
        if cur_mag < effective_threshold:
            self.wakeup_counter = 0
            if self.held_mag == 0.0:
                self.active_ticks = 0
                return 0.0, 0.0, False
            if not anti_stutter:
                self.reset()
                return x, y, False
            self.zero_counter += 1
            needed_zero_ticks = 3 if (self.held_mag > 0.40 and self.active_ticks >= 5) else 2
            if self.zero_counter >= needed_zero_ticks:
                self.reset()
                return 0.0, 0.0, False
            else:
                return self.held_x, self.held_y, True

        self.zero_counter = 0

        # Case 1b: Anti-Crosstalk & Glitch-Spike Rejection from rest
        if self.held_mag == 0.0:
            if use_crosstalk:
                # Check directional consistency to reject erratic fast jitter spikes
                if self.wakeup_counter > 0 and cur_mag > 0.001:
                    prev_mag = math.hypot(self.prev_wx, self.prev_wy)
                    if prev_mag > 0.001:
                        dot = (x * self.prev_wx + y * self.prev_wy) / (cur_mag * prev_mag)
                        if dot < 0.75:
                            # Direction jumped erratically -> reset wakeup streak
                            self.wakeup_counter = 1
                            self.prev_wx = x
                            self.prev_wy = y
                            return 0.0, 0.0, False
                self.wakeup_counter += 1
                self.prev_wx = x
                self.prev_wy = y
                if self.wakeup_counter < 10:
                    return 0.0, 0.0, False
            elif anti_stutter:
                self.wakeup_counter += 1
                needed_wakeup = 3 if cur_mag > 0.25 else 2
                if self.wakeup_counter < needed_wakeup:
                    return 0.0, 0.0, False

            self.held_mag = cur_mag
            self.held_x = x
            self.held_y = y
            self.hold_counter = 0
            self.active_ticks = 1
            return x, y, False

        if not anti_stutter:
            self.held_mag = cur_mag
            self.held_x = x
            self.held_y = y
            return x, y, False

        self.active_ticks += 1

        # Outward push: update immediately (Attack: 0ms latency)
        if cur_mag >= self.held_mag:
            self.held_mag = cur_mag
            self.held_x = x
            self.held_y = y
            self.hold_counter = 0
            return x, y, False

        # Case 2: Intentional direction reversal (counter-strafe / pulling back)
        if self.held_mag > 0.001 and cur_mag > 0.001:
            dot = (x * self.held_x + y * self.held_y) / (cur_mag * self.held_mag)
            if dot < 0.20:
                self.held_mag = cur_mag
                self.held_x = x
                self.held_y = y
                self.hold_counter = 0
                return x, y, False

        # Case 3: Wiper dropout during sustained forward motion / sprint
        if self.active_ticks >= 5 and self.held_mag > 0.35 and self.hold_counter < self.hold_ticks:
            self.hold_counter += 1
            if cur_mag >= self.held_mag * 0.70:
                angle = math.atan2(y, x)
                self.held_x = math.cos(angle) * self.held_mag
                self.held_y = math.sin(angle) * self.held_mag
            return self.held_x, self.held_y, True
        else:
            self.held_mag = cur_mag
            self.held_x = x
            self.held_y = y
            self.hold_counter = 0
            return x, y, False


class StickProcessor:
    def __init__(self, deadzone=0.07, curve_exponent=1.40, jitter_alpha=0.75):
        self.deadzone = deadzone
        self.curve_exponent = curve_exponent
        self.jitter_alpha = jitter_alpha
        self.fx = 0.0
        self.fy = 0.0
        self.prev_x = 0.0
        self.prev_y = 0.0
        self.prev_dx = 0.0
        self.prev_dy = 0.0
        self.last_mag = 0.0
        self.snapback_ticks = 0
        self.stutter_filter = StutterDebounceFilter(hold_ticks=15, deadzone_threshold=0.11)
        self.config = dict(DEFAULT_FIX_CONFIG)

    def set_config(self, cfg):
        self.config = dict(cfg)

    def reset(self):
        self.fx = 0.0
        self.fy = 0.0
        self.prev_x = 0.0
        self.prev_y = 0.0
        self.prev_dx = 0.0
        self.prev_dy = 0.0
        self.last_mag = 0.0
        self.snapback_ticks = 0
        self.stutter_filter.reset()

    def process(self, raw_x, raw_y, crosstalk_guard=False):
        nx = raw_x / 32767.0
        ny = raw_y / 32767.0
        raw_mag = math.hypot(nx, ny)

        cfg = self.config
        use_stutter = cfg.get("anti_stutter", True)
        use_crosstalk = cfg.get("anti_crosstalk", True)
        use_strict_lock = cfg.get("strict_crosstalk_lock", False)
        use_drift = cfg.get("anti_drift", True)
        use_snapback = cfg.get("anti_snapback", True)
        use_curve = cfg.get("response_curve", True)
        use_jitter = cfg.get("jitter_filter", True)

        # 1. Anti-Stutter & Anti-Crosstalk Filter
        nx, ny, stutter_fixed = self.stutter_filter.filter(
            nx, ny,
            crosstalk_guard=crosstalk_guard,
            anti_stutter=use_stutter,
            anti_crosstalk=use_crosstalk,
            strict_crosstalk_lock=use_strict_lock
        )
        cur_mag = math.hypot(nx, ny)

        # 2. Digital Drift Eliminator
        if use_drift:
            if cur_mag <= self.deadzone:
                x, y = 0.0, 0.0
                self.fx, self.fy = 0.0, 0.0
            else:
                rescaled_mag = (cur_mag - self.deadzone) / (1.0 - self.deadzone)
                factor = min(1.0, rescaled_mag) / cur_mag
                x = nx * factor
                y = ny * factor
        else:
            x, y = nx, ny

        # 3. Anti-Snapback Recoil Damper
        m = math.hypot(x, y)
        if use_snapback:
            if self.last_mag > 0.65 and m < 0.22:
                self.snapback_ticks = 4
            self.last_mag = m

            if self.snapback_ticks > 0:
                self.snapback_ticks -= 1
                if m < 0.22:
                    x, y = 0.0, 0.0
                    m = 0.0
                    self.fx, self.fy = 0.0, 0.0
        else:
            self.last_mag = m
            self.snapback_ticks = 0

        # 4. Smooth Response Curve
        if use_curve and m > 0.0001:
            mapped_mag = math.pow(m, self.curve_exponent)
            scale = min(1.0, mapped_mag) / m
            x *= scale
            y *= scale

        # 5. Anti-Chatter Jitter Filter
        if use_jitter and m > 0:
            dx = x - self.prev_x
            dy = y - self.prev_y
            # Detect rapid oscillatory jitter (direction flipping back and forth between ticks)
            is_oscillating = (dx * self.prev_dx + dy * self.prev_dy) < -0.002
            delta = math.hypot(x - self.fx, y - self.fy)
            if is_oscillating or (crosstalk_guard and delta > 0.22):
                alpha = 0.25
            else:
                alpha = self.jitter_alpha
            self.prev_dx = dx
            self.prev_dy = dy
            self.prev_x = x
            self.prev_y = y
            self.fx = alpha * x + (1.0 - alpha) * self.fx
            self.fy = alpha * y + (1.0 - alpha) * self.fy
            x, y = self.fx, self.fy
        else:
            self.prev_x = x
            self.prev_y = y
            self.prev_dx = 0.0
            self.prev_dy = 0.0
            self.fx, self.fy = x, y

        # 6. Circular Gate Clamp
        final_mag = math.hypot(x, y)
        if final_mag > 1.0:
            x /= final_mag
            y /= final_mag

        out_x = int(max(-32768, min(32767, x * 32767)))
        out_y = int(max(-32768, min(32767, y * 32767)))
        return out_x, out_y, raw_mag * 100.0, math.hypot(x, y) * 100.0, stutter_fixed


def run_daemon():
    global virtual_controller, virt_slot, active_phys_slot

    try:
        if sys.stdout is not None:
            print("=" * 65)
            print("   Controller Drift & Stutter-Step Eliminator Daemon")
            print("   Automatic Player 1 Slot Management & 500Hz Smoothing")
            print("=" * 65)
    except Exception:
        pass

    left_processor = StickProcessor(deadzone=0.07, curve_exponent=1.40)
    right_processor = StickProcessor(deadzone=0.07, curve_exponent=1.40)

    fix_config = load_fix_config()
    left_processor.set_config(fix_config)
    right_processor.set_config(fix_config)
    last_config_mtime = os.path.getmtime("fix_config.json") if os.path.exists("fix_config.json") else 0.0
    last_config_check = time.time()

    # Initial creation of virtual gamepad
    virtual_controller, virt_slot = create_virtual_gamepad()
    write_slot_info(virt_slot, None)

    state = XINPUT_STATE()
    last_print = time.time()
    last_heartbeat = time.time()
    last_check_slot0 = time.time()
    packet_count = 0
    stutter_fixes_count = 0
    last_report = None

    log_daemon(f"[Daemon Started] Virtual slot = {virt_slot}. Monitoring inputs at 500Hz.")

    while True:
        now = time.time()

        # Hot-reload fix_config.json every 0.5s whenever contents change
        if now - last_config_check >= 0.5:
            last_config_check = now
            try:
                if os.path.exists("fix_config.json"):
                    new_cfg = load_fix_config()
                    if new_cfg != fix_config:
                        fix_config = new_cfg
                        left_processor.set_config(fix_config)
                        right_processor.set_config(fix_config)
                        log_daemon(f"[Config Reloaded] {fix_config}")
            except Exception:
                pass

        # Check if parent launcher process died
        if parent_pid is not None and not is_parent_alive(parent_pid):
            log_daemon(f"[Daemon Exit] Parent launcher (PID {parent_pid}) closed. Terminating virtual controller.")
            cleanup()
            sys.exit(0)

        # Check for explicit reset signal
        if os.path.exists("reset_virtual.signal"):
            try:
                os.remove("reset_virtual.signal")
            except Exception:
                pass
            log_daemon("[Reset Signal] Recreating virtual controller...")
            if virtual_controller is not None:
                reset_virtual_report(virtual_controller)
                del virtual_controller
                virtual_controller = None
            time.sleep(0.3)
            virtual_controller, virt_slot = create_virtual_gamepad()
            active_phys_slot = None
            write_slot_info(virt_slot, active_phys_slot)
            last_report = None
            left_processor.reset()
            right_processor.reset()

        # Auto-promote: If virtual is NOT Slot 0, check if Slot 0 became free (e.g. user unplugged controller)
        if virt_slot != 0 and (now - last_check_slot0 >= 1.0):
            last_check_slot0 = now
            if xinput.XInputGetState(0, byref(state)) != 0:
                # Slot 0 is vacant! Promote virtual controller to Slot 0!
                log_daemon("[Auto-Promote] Slot 0 is free! Recreating virtual controller to claim Player 1 slot...")
                if virtual_controller is not None:
                    reset_virtual_report(virtual_controller)
                    del virtual_controller
                    virtual_controller = None
                time.sleep(0.2)
                virtual_controller, virt_slot = create_virtual_gamepad()
                active_phys_slot = None
                write_slot_info(virt_slot, active_phys_slot)
                last_report = None
                left_processor.reset()
                right_processor.reset()
                log_daemon(f"[Auto-Promote] Virtual controller successfully reassigned to Slot {virt_slot}")

        # Locate physical controller (excluding virtual slot)
        connected = get_connected_slots()
        phys_candidates = [s for s in connected if s != virt_slot]
        found_phys = phys_candidates[0] if phys_candidates else None

        if found_phys != active_phys_slot:
            active_phys_slot = found_phys
            if active_phys_slot is not None:
                log_daemon(f"[Physical Controller] Detected on Slot {active_phys_slot} (P{active_phys_slot + 1})")
            else:
                log_daemon("[Physical Controller] Disconnected.")
                if last_report != (0, 0, 0, 0, 0, 0, 0):
                    reset_virtual_report(virtual_controller)
                    last_report = (0, 0, 0, 0, 0, 0, 0)
                left_processor.reset()
                right_processor.reset()
            write_slot_info(virt_slot, active_phys_slot)

        if active_phys_slot is None:
            time.sleep(0.02)
            continue

        # Read state from physical gamepad
        res = xinput.XInputGetState(active_phys_slot, byref(state))
        if res != 0:
            active_phys_slot = None
            if last_report != (0, 0, 0, 0, 0, 0, 0):
                reset_virtual_report(virtual_controller)
                last_report = (0, 0, 0, 0, 0, 0, 0)
            left_processor.reset()
            right_processor.reset()
            write_slot_info(virt_slot, None)
            time.sleep(0.02)
            continue

        gp = state.Gamepad

        # Process Thumbsticks through Anti-Stutter & Smoothing Engine
        lx, ly, raw_l_drift, clean_l_drift, s_fixed_l = left_processor.process(gp.sThumbLX, gp.sThumbLY)
        left_active = (raw_l_drift >= 12.0 or lx != 0 or ly != 0)
        rx, ry, raw_r_drift, clean_r_drift, s_fixed_r = right_processor.process(
            gp.sThumbRX, gp.sThumbRY, crosstalk_guard=left_active
        )

        if s_fixed_l or s_fixed_r:
            stutter_fixes_count += 1

        if now - last_heartbeat >= 10.0:
            last_heartbeat = now
            log_daemon(f"[Heartbeat] Virt={virt_slot} (P{virt_slot+1}) | Phys={active_phys_slot} (P{active_phys_slot+1}) | Stutters Bridged={stutter_fixes_count}")

        # Forward 100% of buttons, triggers, and smoothed sticks to system-wide virtual gamepad
        # Only dispatch ViGEmBus IOCTL when report state actually changes to avoid flooding game input queues
        if virtual_controller:
            buttons = gp.wButtons
            if fix_config.get("swap_xy", False):
                x_on = bool(buttons & 0x4000)
                y_on = bool(buttons & 0x8000)
                buttons = (buttons & ~0xC000) | (0x8000 if x_on else 0) | (0x4000 if y_on else 0)
            current_report = (buttons, gp.bLeftTrigger, gp.bRightTrigger, lx, ly, rx, ry)
            if current_report != last_report:
                rep = virtual_controller.report
                rep.wButtons = buttons
                rep.bLeftTrigger = gp.bLeftTrigger
                rep.bRightTrigger = gp.bRightTrigger
                rep.sThumbLX = lx
                rep.sThumbLY = ly
                rep.sThumbRX = rx
                rep.sThumbRY = ry
                virtual_controller.update()
                last_report = current_report

        packet_count += 1
        if now - last_print >= 0.5:
            hz = int(packet_count / (now - last_print))
            packet_count = 0
            last_print = now
            try:
                if sys.stdout is not None:
                    p1_status = "P1 [Virtual]" if virt_slot == 0 else f"P1 [Phys] (Virt=P{virt_slot+1})"
                    sys.stdout.write(
                        f"\r[{p1_status} | {hz}Hz] Left Drift: {clean_l_drift:4.1f}% | Right: {clean_r_drift:4.1f}% | Stutters: {stutter_fixes_count}   "
                    )
                    sys.stdout.flush()
            except Exception:
                pass

        time.sleep(0.002)


if __name__ == '__main__':
    try:
        run_daemon()
    except KeyboardInterrupt:
        try:
            if sys.stdout is not None:
                print("\n\nDaemon stopped.")
        except Exception:
            pass
