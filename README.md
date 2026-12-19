# Gamepad Tools

A Windows desktop utility to **test gamepads**, **fix stick drift, stutter, and crosstalk** in real time using a virtual Xbox 360 controller, **force games to use the virtual controller** in user mode, and **browse controller layouts** for 830+ games.

---

## Features

### 1. Normal Testing
- **Live Controller Visualizer** (Xbox & PlayStation layouts)
- **Stick Circularity Test** & deadzone diagnostics
- **Polling Rate & Latency Benchmark**
- **Vibration / Rumble Tester** & audio feedback

### 2. Joystick Fix (Virtual Controller)
Runs a 500 Hz background daemon (`drift_fix_daemon.py`) that reads your physical XInput controller and outputs a cleaned signal to a virtual Xbox 360 controller via **ViGEmBus**.

Configurable live in **Fix Filters** (`fix_config.json`):
- **Anti-Drift** — Removes resting stick drift and rescales active range cleanly
- **Anti-Stutter** — Bridges brief potentiometer dropouts during movement
- **Anti-Crosstalk** — Prevents Left Stick movement from triggering Right Stick drift
- **Strict Right-Stick Lock** — Hard-locks the resting Right Stick to `(0, 0)` while the Left Stick is moving
- **Jitter Filter** — Smooths rapid potentiometer chatter and spikes
- **Anti-Snapback** — Dampens recoil bounce when releasing a stick flick
- **Response Curve** — Smooth precision curve for fine aiming
- **Swap X ↔ Y Buttons** *(Button Remap, off by default)* — Swaps X and Y inputs on the virtual controller

### 3. Add Games (Per-Game User-Mode Blocker)
Forces selected games (`.exe`, x64 or x86) to read **only** your filtered Virtual Controller without needing kernel-level hiding tools:
- **Dynamic XInput Remapping (`xinput1_3.dll`, `xinput1_4.dll`, `xinput9_1_0.dll`)** — Automatically remaps Game Slot 0 to the virtual controller's live XInput slot (`Local\GamepadToolsVirtSlot`) and hides Slots 1–3
- **DirectInput Blocking (`dinput8.dll` + `devreorder.ini`)** — Enabled by default when available (toggleable per game via the shield icon)
- **HID Query Filtering (`hid.dll`)** — Prevents games from bypassing XInput via raw HID attributes

### 4. Game Controls Guide
- Interactive controller layout viewer for **830+ games** (`game-controls-db.json`) with instant search and Xbox / PlayStation tab switching.

---

## Requirements
- **Windows 10 / 11**
- **Microsoft Edge** or **Google Chrome** (used as the app UI shell)
- **Python 3.10+** (for `drift_fix_daemon.py`)
- **ViGEmBus Driver** (installers included under `vgamepad/win/vigem/install/`)

---

## Running & Building from Source

1. Download the latest release from **Releases** (or build `GamepadTools.exe` yourself using .NET Framework `csc.exe`):
   ```cmd
   C:\Windows\Microsoft.NET\Framework64\v4.0.30319\csc.exe /nologo /target:winexe /out:GamepadTools.exe /r:System.Windows.Forms.dll /r:System.Web.Extensions.dll /r:System.Drawing.dll /win32icon:assets\icons\app.ico /win32manifest:app.manifest AppLauncher.cs
   ```
2. Launch `GamepadTools.exe`.
3. Click **Create Virtual Controller**, then add your games using **Add Games** if a game still reads your physical controller directly.

---

## Credits
- [ViGEmBus](https://github.com/nefarius/ViGEmBus) & [vgamepad](https://github.com/yannbouteiller/vgamepad) — Virtual Xbox 360 controller emulation
- [devreorder](https://github.com/briankendall/devreorder) — Per-game DirectInput device hiding

## License
Licensed under the terms in [LICENSE](LICENSE).
