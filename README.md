# Gamepad Tools

A Windows desktop utility to **test gamepads**, **fix stick drift, stutter, and crosstalk** in real time using a virtual Xbox 360 controller, **force games to use the virtual controller** in user mode, and **browse controller layouts** for 830+ games.

---

## Download

Get the latest Windows x64 **Setup Installer** or **Portable Zip** (no Python required) from the Releases page:

**[Download Latest Release](https://github.com/zexexwashere/Gamepad-Tools/releases)**

---

## How to Use (Simple Step-by-Step Guide)

### First-Time Setup (Only Once)
1. Install **ViGEmBus** (the virtual controller driver):
   - If you used the **Setup Installer**, check the box to install **ViGEmBus** at the end.
   - If you used the **Portable Zip**, open `drivers\x64\` and run `ViGEmBusSetup_x64.msi`.

### Step 1: Create Virtual Controller FIRST
> **Important:** Make sure your physical controller is **unplugged / disconnected** before you do this!

1. Open **Gamepad Tools** (`GamepadTools.exe`).
2. Under **Joystick Fix**, click **Create Virtual Controller**.
3. Wait a moment until it connects and opens the **Tester Cockpit**.

### Step 2: Connect Your Real Controller
1. Now **plug in** (or connect via Bluetooth) your real controller.
2. Move your sticks in **Gamepad Tools** to see the cleaned output in real time.
3. *(Optional)* Click **Fix Filters** to toggle options like **Strict Right-Stick Lock** or **Swap X ↔ Y Buttons**.

### Step 3: Add Your Game's `.exe`
1. Click **Add Games** (on the home card or inside the Tester Cockpit).
2. Click **+ Add Game (.exe)** and select your game's `.exe` file.
3. Make sure the switch next to your game is **ON**.
4. **Keep Gamepad Tools open** in the background and launch your game!

### Still Using Your Real Controller? (Optional HidHide Setup)
Most games will automatically use the Virtual Controller after **Step 3**.
If a game still reads your real controller directly, hide your real controller from all games using **HidHide**:

1. **Download & Install HidHide** from the official Releases page:
   **https://github.com/nefarius/HidHide/releases**
   Run the installer and **restart your PC** when asked.
2. Open **HidHide Configuration Client** from the Windows Start Menu:
   - **Applications tab**: Click **`+`** and add **`GamepadTools.exe`**, then click **`+`** and add **`drift_fix_daemon.exe`** (or `python.exe` if running from source).
   - **Devices tab**: Check the box next to your **real physical controller** (do **NOT** check the virtual controller!), and check **"Enable device hiding"** at the bottom.
3. **Unplug and replug** your real controller once so the hiding takes effect.

Now **only Gamepad Tools** can see your real controller, and every game on your PC will only see your fixed **Virtual Controller**!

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

## Requirements (Running from Source)
- **Windows 10 / 11**
- **Microsoft Edge** or **Google Chrome** (used as the app UI shell)
- **Python 3.10+** (for `drift_fix_daemon.py`)
- **ViGEmBus Driver** (installers included under `vgamepad/win/vigem/install/`)

Build `GamepadTools.exe` using .NET Framework `csc.exe`:
```cmd
C:\Windows\Microsoft.NET\Framework64\v4.0.30319\csc.exe /nologo /target:winexe /out:GamepadTools.exe /r:System.Windows.Forms.dll /r:System.Web.Extensions.dll /r:System.Drawing.dll /win32icon:assets\icons\app.ico /win32manifest:app.manifest AppLauncher.cs
```

---

## Credits
- [ViGEmBus](https://github.com/nefarius/ViGEmBus) & [vgamepad](https://github.com/yannbouteiller/vgamepad) — Virtual Xbox 360 controller emulation
- [devreorder](https://github.com/briankendall/devreorder) — Per-game DirectInput device hiding

## License
Licensed under the terms in [LICENSE](LICENSE).
