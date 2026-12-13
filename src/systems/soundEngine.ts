class SoundEngine {
  private ctx: AudioContext | null = null;
  private oscPrimary: OscillatorNode | null = null;
  private oscSub: OscillatorNode | null = null;
  private oscTurbo: OscillatorNode | null = null;
  private masterGain: GainNode | null = null;
  private engineGain: GainNode | null = null;
  private muted = false;

  public unlock(): void {
    if (this.muted) return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.22;
      this.masterGain.connect(this.ctx.destination);

      this.engineGain = this.ctx.createGain();
      this.engineGain.gain.value = 0.0001;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 340;

      this.oscPrimary = this.ctx.createOscillator();
      this.oscPrimary.type = 'sawtooth';
      this.oscPrimary.frequency.value = 55;

      this.oscSub = this.ctx.createOscillator();
      this.oscSub.type = 'triangle';
      this.oscSub.frequency.value = 27.5;

      this.oscPrimary.connect(filter);
      this.oscSub.connect(filter);
      filter.connect(this.engineGain);
      this.engineGain.connect(this.masterGain);

      this.oscPrimary.start();
      this.oscSub.start();

      this.oscTurbo = this.ctx.createOscillator();
      this.oscTurbo.type = 'sine';
      this.oscTurbo.frequency.value = 900;
      const turboGain = this.ctx.createGain();
      turboGain.gain.value = 0.08;
      this.oscTurbo.connect(turboGain);
      turboGain.connect(this.engineGain);
      this.oscTurbo.start();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  public setMuted(mute: boolean): void {
    this.muted = mute;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(mute ? 0.0001 : 0.22, this.ctx.currentTime, 0.04);
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public updateEngine(speed: number, engineOn: boolean, boosting: boolean, drifting: boolean): void {
    if (!this.ctx || !this.oscPrimary || !this.oscSub || !this.engineGain) return;
    if (this.muted || !engineOn) {
      this.engineGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.08);
      return;
    }
    const normSpeed = Math.min(1, Math.abs(speed) / 80);
    const rpmHz = 46 + normSpeed * 135 + (boosting ? 38 : 0) + (drifting ? 14 : 0);
    this.oscPrimary.frequency.setTargetAtTime(rpmHz, this.ctx.currentTime, 0.05);
    this.oscSub.frequency.setTargetAtTime(rpmHz * 0.5, this.ctx.currentTime, 0.05);
    if (this.oscTurbo) {
      const whistleHz = 850 + normSpeed * 2200 + (boosting ? 750 : 0);
      this.oscTurbo.frequency.setTargetAtTime(whistleHz, this.ctx.currentTime, 0.05);
    }
    const targetVol = 0.08 + normSpeed * 0.16 + (boosting ? 0.06 : 0);
    this.engineGain.gain.setTargetAtTime(targetVol, this.ctx.currentTime, 0.06);
  }

  public playTone(freq: number, durationSec = 0.14, type: OscillatorType = 'sine', gainPeak = 0.18): void {
    if (this.muted || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq * 1.35), now + durationSec);

    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(gainPeak, now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  }

  public playGateHit(): void {
    this.playTone(520, 0.12, 'triangle', 0.2);
  }

  public playCashChime(): void {
    this.playTone(660, 0.16, 'sine', 0.22);
    setTimeout(() => this.playTone(880, 0.2, 'sine', 0.22), 75);
  }

  public playHorn(): void {
    this.playTone(390, 0.24, 'sawtooth', 0.14);
  }
}

export const soundEngine = new SoundEngine();


