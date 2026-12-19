// Vibration / Rumble Actuator Test Suite
class VibrationTester {
  constructor() {
    this.supported = 'vibrate' in navigator || false;
    this.isVibrating = false;
  }

  hasVibration(gamepad) {
    return !!(gamepad && gamepad.vibrationActuator && gamepad.vibrationActuator.playEffect);
  }

  async testRumble(gamepad, { weak = 0.5, strong = 0.5, duration = 400, startDelay = 0 } = {}) {
    if (!this.hasVibration(gamepad)) {
      return { success: false, reason: 'Vibration actuator not supported on this gamepad or browser context' };
    }

    try {
      this.isVibrating = true;
      await gamepad.vibrationActuator.playEffect('dual-rumble', {
        startDelay: startDelay,
        duration: duration,
        weakMagnitude: Math.min(1, Math.max(0, weak)),
        strongMagnitude: Math.min(1, Math.max(0, strong))
      });
      this.isVibrating = false;
      return { success: true };
    } catch (err) {
      this.isVibrating = false;
      return { success: false, reason: err.message };
    }
  }

  async pulsePattern(gamepad, count = 3, weak = 0.8, strong = 0.8) {
    if (!this.hasVibration(gamepad)) return;
    for (let i = 0; i < count; i++) {
      await this.testRumble(gamepad, { weak, strong, duration: 120 });
      await new Promise(r => setTimeout(r, 100));
    }
  }

  async stop(gamepad) {
    if (this.hasVibration(gamepad)) {
      try {
        if (gamepad.vibrationActuator.reset) {
          await gamepad.vibrationActuator.reset();
        } else {
          await gamepad.vibrationActuator.playEffect('dual-rumble', {
            startDelay: 0,
            duration: 10,
            weakMagnitude: 0,
            strongMagnitude: 0
          });
        }
      } catch (e) {}
    }
    this.isVibrating = false;
  }
}

window.vibrationTester = new VibrationTester();
