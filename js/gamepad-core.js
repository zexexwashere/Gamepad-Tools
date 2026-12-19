// Gamepad Core Manager & Event Loop
class GamepadCore {
  constructor() {
    this.controllers = {};
    this.selectedIndex = null;
    this.prevButtonStates = [];
    this.callbacks = {
      onConnect: [],
      onDisconnect: [],
      onUpdate: []
    };
    this.isRunning = false;

    this.initEvents();
  }

  initEvents() {
    window.addEventListener('gamepadconnected', (e) => {
      console.log('Gamepad connected:', e.gamepad);
      this.addGamepad(e.gamepad);
    });

    window.addEventListener('gamepaddisconnected', (e) => {
      console.log('Gamepad disconnected:', e.gamepad);
      this.removeGamepad(e.gamepad);
    });

    // Start requestAnimationFrame loop
    this.startLoop();
  }

  addGamepad(gamepad) {
    this.controllers[gamepad.index] = gamepad;
    if (this.selectedIndex === null || !this.controllers[this.selectedIndex]) {
      this.selectedIndex = gamepad.index;
    }
    this.callbacks.onConnect.forEach(cb => cb(gamepad, Object.values(this.controllers)));
  }

  removeGamepad(gamepad) {
    delete this.controllers[gamepad.index];
    if (this.selectedIndex === gamepad.index) {
      const remainingIndices = Object.keys(this.controllers);
      this.selectedIndex = remainingIndices.length > 0 ? parseInt(remainingIndices[0]) : null;
    }
    this.callbacks.onDisconnect.forEach(cb => cb(gamepad, Object.values(this.controllers)));
  }

  selectController(index) {
    if (this.controllers[index] !== undefined) {
      this.selectedIndex = index;
      this.prevButtonStates = [];
    }
  }

  getActiveGamepad() {
    if (this.selectedIndex === null) return null;
    const gamepads = navigator.getGamepads ? navigator.getGamepads() : [];
    return gamepads[this.selectedIndex] || this.controllers[this.selectedIndex] || null;
  }

  startLoop() {
    if (this.isRunning) return;
    this.isRunning = true;

    const tick = (timestamp) => {
      this.poll();
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  poll() {
    const gamepads = navigator.getGamepads ? navigator.getGamepads() : [];
    
    // Check for any newly discovered gamepads that might have missed the event
    for (let i = 0; i < gamepads.length; i++) {
      const gp = gamepads[i];
      if (gp && !this.controllers[gp.index]) {
        this.addGamepad(gp);
      }
    }

    const activeGp = this.getActiveGamepad();
    if (activeGp) {
      // Audio feedback trigger on fresh button press
      if (window.audioManager && window.audioManager.enabled) {
        for (let i = 0; i < activeGp.buttons.length; i++) {
          const isPressed = activeGp.buttons[i].pressed;
          const wasPressed = this.prevButtonStates[i] || false;
          if (isPressed && !wasPressed) {
            if (i === 10 || i === 11) {
              window.audioManager.playStickClick();
            } else {
              window.audioManager.playButtonPress();
            }
          }
          this.prevButtonStates[i] = isPressed;
        }
      }

      this.callbacks.onUpdate.forEach(cb => cb(activeGp));
    }
  }

  on(event, callback) {
    if (this.callbacks[event]) {
      this.callbacks[event].push(callback);
    }
  }
}

window.GamepadCore = GamepadCore;
