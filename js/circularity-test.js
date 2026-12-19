// Stick Circularity, Drift & Deadzone Engine - Minimalist High-Density
class StickBenchmark {
  constructor(canvasId, options = {}) {
    this.canvas = document.getElementById(canvasId);
    if (!this.canvas) return;
    this.ctx = this.canvas.getContext('2d');
    this.name = options.name || 'Stick';
    this.numBins = 180;
    this.bins = new Float32Array(this.numBins);
    this.visitedBins = 0;
    this.history = [];
    this.maxHistory = 100;

    // Toggle for tracking clutter / deadframe history trails
    this.showTracking = false; // Default clean view for clear stick movement

    this.currentX = 0;
    this.currentY = 0;
    this.rawX = 0;
    this.rawY = 0;
    this.driftRemoved = false;
    this.deadzone = options.deadzone || 0.045;
    this.isTesting = false;
    this.testCompleteNotified = false;

    // Stats
    this.avgError = 0;
    this.maxError = 0;
    this.rawDriftDist = 0;
    this.correctedDriftDist = 0;
    this.peakMagnitude = 0;

    this.setupCanvas();
    window.addEventListener('resize', () => this.setupCanvas());
  }

  setupCanvas() {
    if (!this.canvas) return;
    const rect = this.canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    this.canvas.width = rect.width * dpr;
    this.canvas.height = rect.height * dpr;
    this.ctx.resetTransform?.();
    this.ctx.scale(dpr, dpr);
    this.width = rect.width;
    this.height = rect.height;
    this.radius = Math.min(this.width, this.height) * 0.38;
    this.centerX = this.width / 2;
    this.centerY = this.height / 2;
  }

  toggleTracking(enable) {
    this.showTracking = enable !== undefined ? enable : !this.showTracking;
    this.render();
  }

  reset() {
    this.bins.fill(0);
    this.visitedBins = 0;
    this.history = [];
    this.avgError = 0;
    this.maxError = 0;
    this.peakMagnitude = 0;
    this.testCompleteNotified = false;
    this.render();
  }

  setDeadzone(val) {
    this.deadzone = Math.max(0, Math.min(0.5, val));
    this.render();
  }

  update(processed, rawCoords) {
    this.currentX = processed.x;
    this.currentY = processed.y;
    this.rawX = rawCoords.x;
    this.rawY = rawCoords.y;
    this.driftRemoved = processed.driftRemoved;

    this.rawDriftDist = Math.hypot(rawCoords.x, rawCoords.y);
    this.correctedDriftDist = Math.hypot(processed.x, processed.y);
    if (this.rawDriftDist > this.peakMagnitude) this.peakMagnitude = this.rawDriftDist;

    if (this.showTracking) {
      this.history.push({ x: this.currentX, y: this.currentY });
      if (this.history.length > this.maxHistory) {
        this.history.shift();
      }
    }

    // Circularity sampling
    if (this.rawDriftDist > 0.35) {
      let angle = Math.atan2(rawCoords.y, rawCoords.x);
      if (angle < 0) angle += 2 * Math.PI;
      const binIdx = Math.floor((angle / (2 * Math.PI)) * this.numBins) % this.numBins;

      if (this.bins[binIdx] === 0) {
        this.visitedBins++;
      }
      if (this.rawDriftDist > this.bins[binIdx]) {
        this.bins[binIdx] = this.rawDriftDist;
      }

      this.computeStats();

      if (this.coveragePercentage >= 95 && !this.testCompleteNotified) {
        this.testCompleteNotified = true;
        if (window.audioManager) window.audioManager.playTestComplete();
      }
    }

    this.render();
  }

  computeStats() {
    if (this.visitedBins === 0) {
      this.avgError = 0;
      this.maxError = 0;
      return;
    }

    let sumError = 0;
    let maxErr = 0;
    let count = 0;

    for (let i = 0; i < this.numBins; i++) {
      if (this.bins[i] > 0) {
        const err = Math.abs(this.bins[i] - 1.0);
        sumError += err;
        if (err > maxErr) maxErr = err;
        count++;
      }
    }

    this.avgError = count > 0 ? (sumError / count) * 100 : 0;
    this.maxError = maxErr * 100;
  }

  get coveragePercentage() {
    return Math.round((this.visitedBins / this.numBins) * 100);
  }

  get qualityRating() {
    if (this.visitedBins < 25) return { text: 'Rotate stick 360°', color: '#94a3b8' };
    if (this.avgError < 8.0) return { text: 'Flawless', color: '#10b981' };
    if (this.avgError < 14.0) return { text: 'Good (Standard)', color: '#38bdf8' };
    if (this.avgError < 21.0) return { text: 'Acceptable', color: '#f59e0b' };
    return { text: 'High Error (Square)', color: '#ef4444' };
  }

  render() {
    if (!this.ctx || !this.width) return;
    const ctx = this.ctx;
    const cx = this.centerX;
    const cy = this.centerY;
    const r = this.radius;

    ctx.clearRect(0, 0, this.width, this.height);

    // 1. Grid reference circles
    const steps = [0.5, 1.0, 1.25];
    steps.forEach((step) => {
      ctx.beginPath();
      ctx.arc(cx, cy, r * step, 0, Math.PI * 2);
      if (step === 1.0) {
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
        ctx.lineWidth = 1.2;
        ctx.setLineDash([3, 3]);
      } else {
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.07)';
        ctx.lineWidth = 1;
        ctx.setLineDash([]);
      }
      ctx.stroke();
      ctx.setLineDash([]);
    });

    // 2. Crosshairs
    ctx.beginPath();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.lineWidth = 1;
    ctx.moveTo(cx - r * 1.25, cy);
    ctx.lineTo(cx + r * 1.25, cy);
    ctx.moveTo(cx, cy - r * 1.25);
    ctx.lineTo(cx, cy + r * 1.25);
    ctx.stroke();

    // 3. Optional: Deadzone Ring (only if tracking enabled or deadzone active)
    if (this.deadzone > 0 && this.showTracking) {
      ctx.beginPath();
      ctx.arc(cx, cy, r * this.deadzone, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(16, 185, 129, 0.4)';
      ctx.fillStyle = 'rgba(16, 185, 129, 0.05)';
      ctx.lineWidth = 1;
      ctx.fill();
      ctx.stroke();
    }

    // 4. Optional: Tested Perimeter Envelope (Only if tracking enabled)
    if (this.showTracking && this.visitedBins > 5) {
      ctx.beginPath();
      const polyPoints = [];

      for (let i = 0; i < this.numBins; i++) {
        const val = this.bins[i];
        if (val > 0) {
          const angle = (i / this.numBins) * (2 * Math.PI);
          const px = cx + Math.cos(angle) * r * val;
          const py = cy + Math.sin(angle) * r * val;
          polyPoints.push({ px, py });
        }
      }

      if (polyPoints.length > 2) {
        ctx.moveTo(polyPoints[0].px, polyPoints[0].py);
        for (let i = 1; i < polyPoints.length; i++) {
          ctx.lineTo(polyPoints[i].px, polyPoints[i].py);
        }
        if (this.coveragePercentage > 75) {
          ctx.closePath();
        }

        let strokeColor = 'rgba(16, 185, 129, 0.85)';
        let fillColor = 'rgba(16, 185, 129, 0.12)';
        if (this.avgError > 18.0) {
          strokeColor = 'rgba(239, 68, 68, 0.85)';
          fillColor = 'rgba(239, 68, 68, 0.12)';
        } else if (this.avgError > 12.0) {
          strokeColor = 'rgba(245, 158, 11, 0.85)';
          fillColor = 'rgba(245, 158, 11, 0.12)';
        }

        ctx.strokeStyle = strokeColor;
        ctx.fillStyle = fillColor;
        ctx.lineWidth = 1.8;
        ctx.fill();
        ctx.stroke();
      }
    }

    // 5. Optional: Motion Trail History Lines (Only if tracking enabled)
    if (this.showTracking && this.history.length > 1) {
      ctx.beginPath();
      for (let i = 0; i < this.history.length; i++) {
        const pt = this.history[i];
        const tx = cx + pt.x * r;
        const ty = cy + pt.y * r;
        if (i === 0) ctx.moveTo(tx, ty);
        else ctx.lineTo(tx, ty);
      }
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.25)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }

    // 6. Live Active Stick Dot & Vector Line (Always clean & clearly visible)
    const curPx = cx + this.currentX * r;
    const curPy = cy + this.currentY * r;

    // Vector line from center
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(curPx, curPy);
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.4)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Glowing Dot
    ctx.shadowBlur = 10;
    ctx.shadowColor = '#38bdf8';
    ctx.beginPath();
    ctx.arc(curPx, curPy, 6, 0, Math.PI * 2);
    ctx.fillStyle = '#38bdf8';
    ctx.fill();
    ctx.shadowBlur = 0;

    // White core
    ctx.beginPath();
    ctx.arc(curPx, curPy, 2.5, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();

    // 1.0 label
    ctx.font = '9px monospace';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.fillText('1.0', cx + r + 2, cy - 3);
  }
}

window.StickBenchmark = StickBenchmark;
