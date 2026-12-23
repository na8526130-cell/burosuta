class ArcadeAudioEngine {
  private ctx: AudioContext | null = null;
  public enabled = true;

  private ensureContext(): AudioContext | null {
    if (!this.enabled) return null;
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType = 'triangle',
    gainPeak = 0.14,
    delay = 0,
  ) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(40, freqStart), t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), t + duration);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(gainPeak, t + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + duration + 0.02);
  }

  private playNoise(duration: number, gainPeak = 0.12, filterFreq = 1200) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const len = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(gainPeak, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start();
  }

  public click() {
    this.playTone(520, 740, 0.065, 'triangle', 0.11);
  }

  public battleStart() {
    this.playTone(260, 520, 0.12, 'sawtooth', 0.12, 0);
    this.playTone(392, 784, 0.16, 'square', 0.09, 0.08);
    this.playTone(523, 1046, 0.25, 'triangle', 0.14, 0.16);
  }

  public shoot(kind: 'shell' | 'bullet' | 'sniper' | 'lob' | 'spike_orb') {
    if (kind === 'shell') {
      this.playNoise(0.14, 0.13, 1400);
      this.playTone(190, 68, 0.13, 'sawtooth', 0.12);
    } else if (kind === 'bullet') {
      this.playTone(640, 210, 0.07, 'square', 0.07);
    } else if (kind === 'sniper') {
      this.playNoise(0.16, 0.11, 2400);
      this.playTone(900, 140, 0.16, 'sawtooth', 0.1);
    } else if (kind === 'lob') {
      this.playTone(240, 480, 0.12, 'sine', 0.09);
    } else {
      this.playTone(460, 280, 0.11, 'triangle', 0.11);
    }
  }

  public hit() {
    this.playTone(320, 110, 0.06, 'triangle', 0.08);
  }

  public explode() {
    this.playNoise(0.28, 0.18, 700);
    this.playTone(130, 42, 0.26, 'sawtooth', 0.14);
  }

  public pickupGem() {
    this.playTone(680, 1120, 0.1, 'sine', 0.12, 0);
    this.playTone(980, 1480, 0.12, 'triangle', 0.1, 0.05);
  }

  public superReady() {
    this.playTone(587, 880, 0.12, 'triangle', 0.12, 0);
    this.playTone(880, 1175, 0.18, 'triangle', 0.12, 0.08);
  }

  public superCast() {
    this.playNoise(0.22, 0.15, 1900);
    this.playTone(220, 660, 0.24, 'sawtooth', 0.13);
  }

  public hyperActivate() {
    this.playTone(330, 660, 0.15, 'sawtooth', 0.11, 0);
    this.playTone(495, 990, 0.2, 'sawtooth', 0.12, 0.07);
    this.playTone(660, 1320, 0.26, 'triangle', 0.14, 0.14);
  }

  public goal() {
    this.playTone(523, 523, 0.12, 'square', 0.12, 0);
    this.playTone(659, 659, 0.12, 'square', 0.12, 0.11);
    this.playTone(784, 1046, 0.35, 'triangle', 0.16, 0.22);
  }

  public upgrade() {
    this.playTone(440, 660, 0.1, 'triangle', 0.12, 0);
    this.playTone(554, 830, 0.12, 'triangle', 0.12, 0.07);
    this.playTone(659, 1046, 0.22, 'triangle', 0.14, 0.14);
  }

  public coin() {
    this.playTone(987, 1318, 0.08, 'sine', 0.1, 0);
    this.playTone(1318, 1760, 0.14, 'sine', 0.09, 0.055);
  }

  public dropTap(level: number) {
    this.playTone(300 + level * 140, 460 + level * 180, 0.12, 'triangle', 0.13);
  }

  public dropOpen() {
    this.playTone(523, 784, 0.12, 'triangle', 0.13, 0);
    this.playTone(659, 987, 0.12, 'triangle', 0.13, 0.07);
    this.playTone(784, 1318, 0.24, 'triangle', 0.15, 0.14);
  }

  public victory() {
    const notes = [523, 659, 784, 1046];
    notes.forEach((n, i) => {
      this.playTone(n, n * 1.01, 0.2, 'triangle', 0.14, i * 0.09);
    });
  }

  public defeat() {
    const notes = [392, 349, 311, 261];
    notes.forEach((n, i) => {
      this.playTone(n, n * 0.96, 0.22, 'sawtooth', 0.08, i * 0.11);
    });
  }
}

export const audio = new ArcadeAudioEngine();
