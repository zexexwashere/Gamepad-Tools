// Pro Smoothing, Anti-Stutter & Stick Drift Elimination Engine
class AntiStutterFilter {
  constructor(holdTicks = 15, deadzoneThreshold = 0.11) {
    this.heldMag = 0.0;
    this.heldX = 0.0;
    this.heldY = 0.0;
    this.holdCounter = 0;
    this.zeroCounter = 0;
    this.wakeupCounter = 0;
    this.prevWx = 0.0;
    this.prevWy = 0.0;
    this.activeTicks = 0;
    this.holdTicks = holdTicks;
    this.deadzoneThreshold = deadzoneThreshold;
  }

  reset() {
    this.heldMag = 0.0;
    this.heldX = 0.0;
    this.heldY = 0.0;
    this.holdCounter = 0;
    this.zeroCounter = 0;
    this.wakeupCounter = 0;
    this.prevWx = 0.0;
    this.prevWy = 0.0;
    this.activeTicks = 0;
  }

  filter(rawX, rawY, crosstalkGuard = false, antiStutter = true, antiCrosstalk = true, strictCrosstalkLock = false) {
    const rawMag = Math.hypot(rawX, rawY);
    const useCrosstalk = antiCrosstalk && crosstalkGuard;

    if (strictCrosstalkLock && crosstalkGuard) {
      this.reset();
      return { x: 0.0, y: 0.0, stutterFixed: false };
    }

    if (!antiStutter && !useCrosstalk) {
      this.reset();
      return { x: rawX, y: rawY, stutterFixed: false };
    }

    const effectiveThreshold = (useCrosstalk && this.heldMag === 0.0)
      ? Math.max(this.deadzoneThreshold, 0.42)
      : this.deadzoneThreshold;

    // Case 1: Stick physically in or released to center deadzone
    if (rawMag < effectiveThreshold) {
      this.wakeupCounter = 0;
      if (this.heldMag === 0.0) {
        this.activeTicks = 0;
        return { x: 0.0, y: 0.0, stutterFixed: false };
      }
      if (!antiStutter) {
        this.reset();
        return { x: rawX, y: rawY, stutterFixed: false };
      }
      this.zeroCounter++;
      const neededZeroTicks = (this.heldMag > 0.40 && this.activeTicks >= 5) ? 3 : 2;
      if (this.zeroCounter >= neededZeroTicks) {
        // Confirmed let go: SNAP TO ZERO IMMEDIATELY
        this.reset();
        return { x: 0.0, y: 0.0, stutterFixed: false };
      } else {
        // Electrical gap bridge
        return { x: this.heldX, y: this.heldY, stutterFixed: true };
      }
    }

    this.zeroCounter = 0;

    // Case 1b: Anti-Crosstalk & Glitch-Spike Rejection from rest
    if (this.heldMag === 0.0) {
      if (useCrosstalk) {
        if (this.wakeupCounter > 0 && rawMag > 0.001) {
          const prevMag = Math.hypot(this.prevWx, this.prevWy);
          if (prevMag > 0.001) {
            const dot = (rawX * this.prevWx + rawY * this.prevWy) / (rawMag * prevMag);
            if (dot < 0.75) {
              this.wakeupCounter = 1;
              this.prevWx = rawX;
              this.prevWy = rawY;
              return { x: 0.0, y: 0.0, stutterFixed: false };
            }
          }
        }
        this.wakeupCounter++;
        this.prevWx = rawX;
        this.prevWy = rawY;
        if (this.wakeupCounter < 10) {
          return { x: 0.0, y: 0.0, stutterFixed: false };
        }
      } else if (antiStutter) {
        this.wakeupCounter++;
        const neededWakeup = rawMag > 0.25 ? 3 : 2;
        if (this.wakeupCounter < neededWakeup) {
          return { x: 0.0, y: 0.0, stutterFixed: false };
        }
      }
      this.heldMag = rawMag;
      this.heldX = rawX;
      this.heldY = rawY;
      this.holdCounter = 0;
      this.activeTicks = 1;
      return { x: rawX, y: rawY, stutterFixed: false };
    }

    if (!antiStutter) {
      this.heldMag = rawMag;
      this.heldX = rawX;
      this.heldY = rawY;
      return { x: rawX, y: rawY, stutterFixed: false };
    }

    this.activeTicks++;

    // Outward push: update immediately (0ms latency)
    if (rawMag >= this.heldMag) {
      this.heldMag = rawMag;
      this.heldX = rawX;
      this.heldY = rawY;
      this.holdCounter = 0;
      return { x: rawX, y: rawY, stutterFixed: false };
    }

    // Case 2: Intentional direction reversal (counter-strafe / pulling back)
    if (this.heldMag > 0.001 && rawMag > 0.001) {
      const dot = (rawX * this.heldX + rawY * this.heldY) / (rawMag * this.heldMag);
      if (dot < 0.20) {
        this.heldMag = rawMag;
        this.heldX = rawX;
        this.heldY = rawY;
        this.holdCounter = 0;
        return { x: rawX, y: rawY, stutterFixed: false };
      }
    }

    // Case 3: Wiper dropout during sustained forward motion / sprint
    if (this.activeTicks >= 5 && this.heldMag > 0.35 && this.holdCounter < this.holdTicks) {
      this.holdCounter++;
      if (rawMag >= this.heldMag * 0.70) {
        const angle = Math.atan2(rawY, rawX);
        this.heldX = Math.cos(angle) * this.heldMag;
        this.heldY = Math.sin(angle) * this.heldMag;
      }
      return { x: this.heldX, y: this.heldY, stutterFixed: true };
    } else {
      this.heldMag = rawMag;
      this.heldX = rawX;
      this.heldY = rawY;
      this.holdCounter = 0;
      return { x: rawX, y: rawY, stutterFixed: false };
    }
  }
}

class ControllerSmoothingEngine {
  constructor(options = {}) {
    this.enabled = true;
    this.deadzone = 0.07; // 7.0% adaptive zero-drift
    this.curveType = 'on'; // 'on' or 'off'
    this.antiDriftEnabled = true;
    this.antiStutterEnabled = true;
    this.antiCrosstalkEnabled = true;
    this.strictCrosstalkLockEnabled = false;
    this.jitterFilterEnabled = true;
    this.antiSnapbackEnabled = true;
    this.responseCurveEnabled = true;
    this.circularizeEnabled = true;
    this.fixConfig = {
      anti_drift: true,
      anti_stutter: true,
      anti_crosstalk: true,
      strict_crosstalk_lock: false,
      jitter_filter: true,
      anti_snapback: true,
      response_curve: true
    };

    // Filters for Left Stick
    this.leftJitter = { fx: 0, fy: 0, prevX: 0, prevY: 0, prevDx: 0, prevDy: 0, lastMag: 0, snapbackTicks: 0 };
    this.leftStutter = new AntiStutterFilter();

    // Filters for Right Stick
    this.rightJitter = { fx: 0, fy: 0, prevX: 0, prevY: 0, prevDx: 0, prevDy: 0, lastMag: 0, snapbackTicks: 0 };
    this.rightStutter = new AntiStutterFilter();
  }

  setConfig(cfg) {
    if (!cfg) return;
    this.fixConfig = { ...this.fixConfig, ...cfg };
    if (this.enabled) {
      this.antiDriftEnabled = !!this.fixConfig.anti_drift;
      this.antiStutterEnabled = !!this.fixConfig.anti_stutter;
      this.antiCrosstalkEnabled = !!this.fixConfig.anti_crosstalk;
      this.strictCrosstalkLockEnabled = !!this.fixConfig.strict_crosstalk_lock;
      this.jitterFilterEnabled = !!this.fixConfig.jitter_filter;
      this.antiSnapbackEnabled = !!this.fixConfig.anti_snapback;
      this.responseCurveEnabled = !!this.fixConfig.response_curve;
      this.deadzone = this.antiDriftEnabled ? 0.07 : 0.0;
    }
  }

  setPreset(presetName) {
    if (presetName === 'off') {
      this.enabled = false;
      this.curveType = 'off';
      this.deadzone = 0.0;
      this.antiDriftEnabled = false;
      this.antiStutterEnabled = false;
      this.antiCrosstalkEnabled = false;
      this.strictCrosstalkLockEnabled = false;
      this.jitterFilterEnabled = false;
      this.antiSnapbackEnabled = false;
      this.responseCurveEnabled = false;
      this.circularizeEnabled = false;
    } else {
      this.enabled = true;
      this.curveType = 'on';
      this.antiDriftEnabled = !!this.fixConfig.anti_drift;
      this.antiStutterEnabled = !!this.fixConfig.anti_stutter;
      this.antiCrosstalkEnabled = !!this.fixConfig.anti_crosstalk;
      this.strictCrosstalkLockEnabled = !!this.fixConfig.strict_crosstalk_lock;
      this.jitterFilterEnabled = !!this.fixConfig.jitter_filter;
      this.antiSnapbackEnabled = !!this.fixConfig.anti_snapback;
      this.responseCurveEnabled = !!this.fixConfig.response_curve;
      this.deadzone = this.antiDriftEnabled ? 0.07 : 0.0;
      this.circularizeEnabled = true;
    }
  }

  processStick(rawX, rawY, stickState, stutterFilter, crosstalkGuard = false) {
    if (!this.enabled) {
      return {
        x: rawX,
        y: rawY,
        mag: Math.hypot(rawX, rawY),
        rawX,
        rawY,
        rawMag: Math.hypot(rawX, rawY),
        driftRemoved: false,
        stutterFixed: false
      };
    }

    let x = rawX;
    let y = rawY;
    const rawMag = Math.hypot(rawX, rawY);

    // 1. Anti-Stutter & Anti-Crosstalk Filter (Bridges sudden reverse dropouts)
    let stutterFixed = false;
    if (this.antiStutterEnabled || (this.antiCrosstalkEnabled && crosstalkGuard) || (this.strictCrosstalkLockEnabled && crosstalkGuard)) {
      const sResult = stutterFilter.filter(
        x, y,
        crosstalkGuard,
        this.antiStutterEnabled,
        this.antiCrosstalkEnabled,
        this.strictCrosstalkLockEnabled
      );
      x = sResult.x;
      y = sResult.y;
      stutterFixed = sResult.stutterFixed;
    }

    // 2. Digital Drift Eliminator (Adaptive Clamping & Rescaling)
    let driftRemoved = false;
    const curMag = Math.hypot(x, y);
    if (this.antiDriftEnabled) {
      if (curMag <= this.deadzone) {
        x = 0;
        y = 0;
        stickState.fx = 0;
        stickState.fy = 0;
        driftRemoved = true;
      } else {
        const rescaledMag = (curMag - this.deadzone) / (1.0 - this.deadzone);
        const factor = Math.min(1.0, rescaledMag) / curMag;
        x *= factor;
        y *= factor;
      }
    }

    // 3. Anti-Snapback Recoil Damper
    if (this.antiSnapbackEnabled) {
      const m = Math.hypot(x, y);
      if (stickState.lastMag > 0.65 && m < 0.22) {
        stickState.snapbackTicks = 4;
      }
      stickState.lastMag = m;

      if (stickState.snapbackTicks > 0) {
        stickState.snapbackTicks--;
        if (m < 0.22) {
          x = 0;
          y = 0;
          stickState.fx = 0;
          stickState.fy = 0;
          driftRemoved = true;
        }
      }
    }

    // 4. Smooth Response Curve (PS5 DualSense S-Curve Exponent: 1.40)
    let activeMag = Math.hypot(x, y);
    if (this.responseCurveEnabled && activeMag > 0.0001) {
      const exponent = this.curveType === 'heavy-drift' ? 1.50 : 1.40;
      const mappedMag = Math.pow(activeMag, exponent);
      const scale = Math.min(1.0, mappedMag) / activeMag;
      x *= scale;
      y *= scale;
    }

    // 5. Anti-Chatter Jitter Filter (Exponential Moving Average)
    if (this.jitterFilterEnabled && activeMag > 0) {
      const dx = x - stickState.prevX;
      const dy = y - stickState.prevY;
      const isOscillating = (dx * stickState.prevDx + dy * stickState.prevDy) < -0.002;
      const delta = Math.hypot(x - stickState.fx, y - stickState.fy);
      const alpha = (isOscillating || (crosstalkGuard && delta > 0.22)) ? 0.25 : 0.75;
      stickState.prevDx = dx;
      stickState.prevDy = dy;
      stickState.prevX = x;
      stickState.prevY = y;
      stickState.fx = alpha * x + (1 - alpha) * stickState.fx;
      stickState.fy = alpha * y + (1 - alpha) * stickState.fy;
      x = stickState.fx;
      y = stickState.fy;
    } else {
      stickState.prevX = x;
      stickState.prevY = y;
      stickState.prevDx = 0;
      stickState.prevDy = 0;
      stickState.fx = x;
      stickState.fy = y;
    }

    // 6. Circular Gate Normalizer
    if (this.circularizeEnabled) {
      const finalMag = Math.hypot(x, y);
      if (finalMag > 1.0) {
        x /= finalMag;
        y /= finalMag;
      }
    }

    return {
      x,
      y,
      mag: Math.hypot(x, y),
      rawX,
      rawY,
      rawMag,
      driftRemoved,
      stutterFixed
    };
  }

  processLeft(rawX, rawY) {
    this.leftLastRawMag = Math.hypot(rawX, rawY);
    return this.processStick(rawX, rawY, this.leftJitter, this.leftStutter, false);
  }

  processRight(rawX, rawY) {
    const leftActive = (this.leftLastRawMag >= 0.12) || (this.leftStutter.heldMag > 0.0);
    return this.processStick(rawX, rawY, this.rightJitter, this.rightStutter, leftActive);
  }
}

window.ControllerSmoothingEngine = ControllerSmoothingEngine;
