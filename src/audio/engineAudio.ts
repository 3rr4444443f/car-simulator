class EngineAudioSystem {
  private ctx: AudioContext | null = null;
  private osc1: OscillatorNode | null = null;
  private osc2: OscillatorNode | null = null;
  private screechOsc: OscillatorNode | null = null;
  private screechGain: GainNode | null = null;
  private sirenOsc: OscillatorNode | null = null;
  private sirenGain: GainNode | null = null;
  private gain: GainNode | null = null;
  private initialized = false;
  private radioInterval: number | null = null;
  private radioStep = 0;
  public radioOn = false;

  public init() {
    if (this.initialized) return;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    this.ctx = new AudioCtx();

    this.osc1 = this.ctx.createOscillator();
    this.osc2 = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    this.gain = this.ctx.createGain();

    this.osc1.type = 'sawtooth';
    this.osc2.type = 'triangle';
    filter.type = 'lowpass';
    filter.frequency.value = 340;
    this.gain.gain.value = 0.0;

    this.osc1.connect(filter);
    this.osc2.connect(filter);
    filter.connect(this.gain);
    this.gain.connect(this.ctx.destination);

    // Tire screech layer
    this.screechOsc = this.ctx.createOscillator();
    const screechFilter = this.ctx.createBiquadFilter();
    this.screechGain = this.ctx.createGain();
    this.screechOsc.type = 'sawtooth';
    this.screechOsc.frequency.value = 920;
    screechFilter.type = 'bandpass';
    screechFilter.frequency.value = 1100;
    screechFilter.Q.value = 6;
    this.screechGain.gain.value = 0;

    this.screechOsc.connect(screechFilter);
    screechFilter.connect(this.screechGain);
    this.screechGain.connect(this.ctx.destination);

    // Police siren layer
    this.sirenOsc = this.ctx.createOscillator();
    this.sirenGain = this.ctx.createGain();
    this.sirenOsc.type = 'sine';
    this.sirenOsc.frequency.value = 620;
    this.sirenGain.gain.value = 0;

    this.sirenOsc.connect(this.sirenGain);
    this.sirenGain.connect(this.ctx.destination);

    this.osc1.start();
    this.osc2.start();
    this.screechOsc.start();
    this.sirenOsc.start();
    this.initialized = true;
  }

  public update(
    rpm: number,
    engineOn: boolean,
    throttle: boolean,
    isDrifting = false,
    wantedLevel = 0,
    isBoosting = false
  ) {
    if (
      !this.initialized ||
      !this.ctx ||
      !this.osc1 ||
      !this.osc2 ||
      !this.gain ||
      !this.screechOsc ||
      !this.screechGain ||
      !this.sirenOsc ||
      !this.sirenGain
    ) {
      return;
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();

    if (!engineOn) {
      this.gain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.08);
      this.screechGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
    } else {
      const boostPitch = isBoosting ? 1.24 : 1.0;
      const baseFreq = (28 + (rpm / 7500) * 118) * boostPitch;
      this.osc1.frequency.setTargetAtTime(baseFreq, this.ctx.currentTime, 0.05);
      this.osc2.frequency.setTargetAtTime(baseFreq * 1.5, this.ctx.currentTime, 0.05);
      this.gain.gain.setTargetAtTime(
        isBoosting ? 0.18 : throttle ? 0.14 : 0.07,
        this.ctx.currentTime,
        0.05
      );

      this.screechOsc.frequency.setTargetAtTime(860 + (rpm / 7500) * 260, this.ctx.currentTime, 0.05);
      this.screechGain.gain.setTargetAtTime(isDrifting ? 0.038 : 0, this.ctx.currentTime, 0.05);
    }

    if (wantedLevel > 0) {
      const wave = 620 + Math.sin(this.ctx.currentTime * 7) * 180;
      this.sirenOsc.frequency.setTargetAtTime(wave, this.ctx.currentTime, 0.04);
      this.sirenGain.gain.setTargetAtTime(0.03, this.ctx.currentTime, 0.06);
    } else {
      this.sirenGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.08);
    }
  }

  public playImpact(intensity = 0.8) {
    this.init();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const vol = Math.min(0.28, Math.max(0.08, intensity * 0.25));

    // Low metal thud
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(135, now);
    osc.frequency.exponentialRampToValueAtTime(28, now + 0.22);
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.connect(g);
    g.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.24);

    // Metallic crunch burst
    const bufferSize = Math.floor(this.ctx.sampleRate * 0.18);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.35));
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 950;
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(vol * 0.85, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    noise.connect(filter);
    filter.connect(ng);
    ng.connect(this.ctx.destination);
    noise.start(now);
  }

  public playComboChime(multiplier = 1) {
    this.init();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const base = 440 + Math.min(10, multiplier) * 45;
    [base, base * 1.25, base * 1.5].forEach((freq, idx) => {
      if (!this.ctx) return;
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(freq, now + idx * 0.045);
      g.gain.setValueAtTime(0.065, now + idx * 0.045);
      g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.045 + 0.18);
      o.connect(g);
      g.connect(this.ctx.destination);
      o.start(now + idx * 0.045);
      o.stop(now + idx * 0.045 + 0.18);
    });
  }

  public toggleRadio(): boolean {
    this.init();
    this.radioOn = !this.radioOn;
    if (!this.radioOn) {
      if (this.radioInterval !== null) {
        window.clearInterval(this.radioInterval);
        this.radioInterval = null;
      }
      return false;
    }

    const bassNotes = [55, 55, 65.41, 73.42, 55, 55, 82.41, 65.41];
    this.radioStep = 0;
    this.radioInterval = window.setInterval(() => {
      if (!this.ctx || !this.radioOn) return;
      if (this.ctx.state === 'suspended') this.ctx.resume();
      const now = this.ctx.currentTime;
      const step = this.radioStep % 8;

      // Synthwave sub-bass pulse
      const bass = this.ctx.createOscillator();
      const bg = this.ctx.createGain();
      bass.type = 'sawtooth';
      bass.frequency.setValueAtTime(bassNotes[step], now);
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 260;
      bg.gain.setValueAtTime(0.055, now);
      bg.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
      bass.connect(lp);
      lp.connect(bg);
      bg.connect(this.ctx.destination);
      bass.start(now);
      bass.stop(now + 0.2);

      // Hi-hat / snare tick on off-beats
      if (step % 2 === 1) {
        const hat = this.ctx.createOscillator();
        const hg = this.ctx.createGain();
        hat.type = 'square';
        hat.frequency.setValueAtTime(step === 3 || step === 7 ? 320 : 1800, now);
        hg.gain.setValueAtTime(step === 3 || step === 7 ? 0.028 : 0.012, now);
        hg.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
        hat.connect(hg);
        hg.connect(this.ctx.destination);
        hat.start(now);
        hat.stop(now + 0.07);
      }

      this.radioStep += 1;
    }, 210);

    return true;
  }

  public playHorn() {
    this.init();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const o1 = this.ctx.createOscillator();
    const o2 = this.ctx.createOscillator();
    const g = this.ctx.createGain();

    o1.type = 'sawtooth';
    o2.type = 'sawtooth';
    o1.frequency.setValueAtTime(420, now);
    o2.frequency.setValueAtTime(525, now);

    g.gain.setValueAtTime(0.12, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.35);

    o1.connect(g);
    o2.connect(g);
    g.connect(this.ctx.destination);

    o1.start(now);
    o2.start(now);
    o1.stop(now + 0.35);
    o2.stop(now + 0.35);
  }
}

export const engineAudio = new EngineAudioSystem();
