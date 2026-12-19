// Gamepad Polling Rate, Jitter & Latency Benchmark
class PollingBenchmark {
  constructor(canvasId) {
    this.canvas = document.getElementById(canvasId);
    this.ctx = this.canvas ? this.canvas.getContext('2d') : null;
    this.lastTimestamp = 0;
    this.intervals = [];
    this.maxIntervals = 60;
    
    this.currentHz = 0;
    this.avgHz = 0;
    this.peakHz = 0;
    this.minHz = 0;
    this.jitterMs = 0;
    this.latencyMs = 0;
    this.sampleCount = 0;

    this.setupCanvas();
    window.addEventListener('resize', () => this.setupCanvas());
  }

  setupCanvas() {
    if (!this.canvas) return;
    const rect = this.canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    this.canvas.width = rect.width * dpr;
    this.canvas.height = rect.height * dpr;
    this.ctx?.resetTransform?.();
    this.ctx?.scale(dpr, dpr);
    this.width = rect.width;
    this.height = rect.height;
  }

  reset() {
    this.lastTimestamp = 0;
    this.intervals = [];
    this.currentHz = 0;
    this.avgHz = 0;
    this.peakHz = 0;
    this.minHz = 0;
    this.jitterMs = 0;
    this.latencyMs = 0;
    this.sampleCount = 0;
    this.render();
  }

  sample(rawTimestamp) {
    const now = rawTimestamp || performance.now();
    if (this.lastTimestamp > 0) {
      const deltaMs = now - this.lastTimestamp;
      if (deltaMs > 0 && deltaMs < 200) {
        // filter out tab pauses / huge drops
        const hz = 1000 / deltaMs;
        this.intervals.push({ deltaMs, hz });
        if (this.intervals.length > this.maxIntervals) {
          this.intervals.shift();
        }

        this.currentHz = Math.round(hz);
        if (this.currentHz > this.peakHz) this.peakHz = this.currentHz;
        if (this.minHz === 0 || this.currentHz < this.minHz) this.minHz = this.currentHz;

        // Calculate rolling stats
        let sumDelta = 0;
        let sumHz = 0;
        for (let i = 0; i < this.intervals.length; i++) {
          sumDelta += this.intervals[i].deltaMs;
          sumHz += this.intervals[i].hz;
        }
        const meanDelta = sumDelta / this.intervals.length;
        this.avgHz = Math.round(sumHz / this.intervals.length);
        this.latencyMs = parseFloat(meanDelta.toFixed(2));

        // Jitter (standard deviation of delta)
        let sumSqErr = 0;
        for (let i = 0; i < this.intervals.length; i++) {
          sumSqErr += Math.pow(this.intervals[i].deltaMs - meanDelta, 2);
        }
        this.jitterMs = parseFloat(Math.sqrt(sumSqErr / this.intervals.length).toFixed(2));
        this.sampleCount++;
      }
    }
    this.lastTimestamp = now;
  }

  render() {
    if (!this.ctx || !this.width) return;
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;

    ctx.clearRect(0, 0, w, h);

    if (this.intervals.length < 2) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
      ctx.font = '11px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Move sticks or buttons to test polling rate...', w / 2, h / 2 + 4);
      return;
    }

    // Grid baseline
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.5);
    ctx.lineTo(w, h * 0.5);
    ctx.stroke();

    // Plot Hz curve
    const maxScaleHz = Math.max(250, this.peakHz * 1.15);
    const stepX = w / (this.maxIntervals - 1);
    const startOffset = (this.maxIntervals - this.intervals.length) * stepX;

    ctx.beginPath();
    const gradient = ctx.createLinearGradient(0, 0, 0, h);
    gradient.addColorStop(0, 'rgba(56, 189, 248, 0.4)');
    gradient.addColorStop(1, 'rgba(56, 189, 248, 0.0)');

    for (let i = 0; i < this.intervals.length; i++) {
      const x = startOffset + i * stepX;
      const y = h - (this.intervals[i].hz / maxScaleHz) * (h - 8) - 4;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }

    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Fill under curve
    if (this.intervals.length > 0) {
      const lastX = startOffset + (this.intervals.length - 1) * stepX;
      const firstX = startOffset;
      ctx.lineTo(lastX, h);
      ctx.lineTo(firstX, h);
      ctx.closePath();
      ctx.fillStyle = gradient;
      ctx.fill();
    }
  }
}

window.PollingBenchmark = PollingBenchmark;
