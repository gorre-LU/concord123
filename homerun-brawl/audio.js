/**
 * Arcade Web Audio Synthesizer for Baseball & 2D Fighting Modes
 */
class BrawlAudio {
  constructor() {
    this.ctx = null;
    this.enabled = true;
  }

  ensureContext() {
    if (!this.enabled) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  setEnabled(flag) {
    this.enabled = flag;
  }

  tone(freq, duration, type = 'square', volume = 0.08, delay = 0, slideTo = null) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + duration);
    }

    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.015);
  }

  noise(duration, volume = 0.08, delay = 0) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const bufferSize = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    }

    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, ctx.currentTime + delay);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + delay + duration);

    src.connect(gain);
    gain.connect(ctx.destination);
    src.start(ctx.currentTime + delay);
  }

  // Baseball SFX
  playPitchRelease(isMagic = false) {
    if (isMagic) {
      this.tone(320, 0.14, 'sawtooth', 0.06, 0, 740);
      this.tone(640, 0.12, 'triangle', 0.05, 0.06, 260);
    } else {
      this.tone(240, 0.09, 'triangle', 0.07, 0, 480);
    }
  }

  playSwing() {
    this.noise(0.08, 0.06);
    this.tone(300, 0.07, 'triangle', 0.05, 0, 140);
  }

  playHitBall() {
    this.noise(0.07, 0.13);
    this.tone(720, 0.08, 'square', 0.11, 0, 260);
  }

  playHomeRun() {
    this.noise(0.14, 0.15);
    this.tone(880, 0.1, 'square', 0.12, 0, 420);
    const fanfare = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    fanfare.forEach((f, i) => {
      this.tone(f, 0.12, 'square', 0.08, 0.1 + i * 0.07);
    });
  }

  playStrike() {
    this.tone(180, 0.16, 'sawtooth', 0.07, 0, 110);
  }

  playTaunt() {
    this.tone(420, 0.07, 'square', 0.07, 0, 560);
    this.tone(560, 0.09, 'square', 0.07, 0.08, 390);
  }

  playHbpSiren() {
    this.noise(0.12, 0.14);
    for (let i = 0; i < 4; i++) {
      this.tone(620, 0.11, 'sawtooth', 0.09, i * 0.14, 980);
    }
  }

  // Fighting Mode SFX
  playLightHit() {
    this.noise(0.06, 0.11);
    this.tone(320, 0.06, 'square', 0.08, 0, 120);
  }

  playHeavyHit() {
    this.noise(0.14, 0.16);
    this.tone(220, 0.14, 'sawtooth', 0.12, 0, 65);
    this.tone(540, 0.08, 'square', 0.08, 0, 180);
  }

  playBlock() {
    this.tone(920, 0.05, 'triangle', 0.08, 0, 600);
  }

  playJump() {
    this.tone(240, 0.1, 'square', 0.05, 0, 520);
  }

  playDash() {
    this.noise(0.05, 0.06);
    this.tone(420, 0.06, 'triangle', 0.05, 0, 720);
  }

  playUppercut() {
    this.noise(0.11, 0.11);
    this.tone(260, 0.18, 'sawtooth', 0.1, 0, 960);
  }

  playPickup() {
    this.tone(587.33, 0.07, 'square', 0.07, 0);
    this.tone(880, 0.1, 'square', 0.07, 0.06);
  }

  playAssist() {
    this.tone(392, 0.08, 'square', 0.08, 0);
    this.tone(523.25, 0.08, 'square', 0.08, 0.07);
    this.tone(783.99, 0.14, 'square', 0.09, 0.14);
  }

  playStun() {
    this.tone(740, 0.08, 'triangle', 0.07, 0, 520);
    this.tone(620, 0.09, 'triangle', 0.07, 0.09, 440);
  }

  playSpecial() {
    this.noise(0.22, 0.14);
    this.tone(330, 0.12, 'sawtooth', 0.1, 0, 990);
    this.tone(660, 0.2, 'square', 0.1, 0.1, 1320);
  }

  playKO() {
    this.noise(0.3, 0.18);
    this.tone(440, 0.22, 'sawtooth', 0.12, 0, 90);
    this.tone(523.25, 0.12, 'square', 0.09, 0.24);
    this.tone(659.25, 0.12, 'square', 0.09, 0.36);
    this.tone(783.99, 0.22, 'square', 0.1, 0.48);
  }
}

window.BrawlAudio = BrawlAudio;
