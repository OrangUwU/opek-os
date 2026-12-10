'use client';

/**
 * OPEK-OS v4.2.6 Procedural Web Audio API DSP Engine
 * Zero external audio assets — pure Web Audio oscillators, biquad filters & shaped noise transients.
 * Generates tactile mechanical key clicks, rotary encoder detent ticks, pneumatic window
 * open/close whooshes, electromagnetic boot relays, and error/success hardware chimes.
 */

class HardwareSoundEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private enabled = true;
  private lastFaderTime = 0;
  private unlocked = false;

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public getContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    return this.ctx;
  }

  public unlock(): void {
    if (typeof window === 'undefined') return;
    const ctx = this.getContext();
    if (!ctx) return;

    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    if (!this.unlocked) {
      this.unlocked = true;
      // Silent 1-sample buffer unlock for Safari/iOS WebKit audio autoplay policies
      try {
        const buffer = ctx.createBuffer(1, 1, ctx.sampleRate);
        const src = ctx.createBufferSource();
        src.buffer = buffer;
        src.connect(ctx.destination);
        src.start(0);
      } catch {
        // Ignore if not yet permitted by browser gesture gate
      }
    }
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    const length = Math.floor(ctx.sampleRate * 0.7);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
    return buffer;
  }

  private ensureReady(): AudioContext | null {
    if (!this.enabled) return null;
    const ctx = this.getContext();
    if (!ctx) return null;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  /** Mechanical electromagnetic relay click + dual-tone hardware POST chime */
  public playBootRelay(): void {
    const ctx = this.ensureReady();
    if (!ctx) return;
    const now = ctx.currentTime;

    // 1. Crisp mechanical solenoid relay snap
    const noise = ctx.createBufferSource();
    noise.buffer = this.getNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(2550, now);
    bp.Q.setValueAtTime(3.2, now);

    const snapGain = ctx.createGain();
    snapGain.gain.setValueAtTime(0.2, now);
    snapGain.gain.exponentialRampToValueAtTime(0.001, now + 0.024);

    noise.connect(bp);
    bp.connect(snapGain);
    snapGain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + 0.03);

    // 2. Low chassis thump
    const thump = ctx.createOscillator();
    const thumpGain = ctx.createGain();
    thump.type = 'sine';
    thump.frequency.setValueAtTime(160, now);
    thump.frequency.exponentialRampToValueAtTime(52, now + 0.045);
    thumpGain.gain.setValueAtTime(0.11, now);
    thumpGain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    thump.connect(thumpGain);
    thumpGain.connect(ctx.destination);
    thump.start(now);
    thump.stop(now + 0.055);

    // 3. Swiss hardware dual-tone ready harmonic
    const tones = [740, 1108.73];
    tones.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const t = now + 0.035 + idx * 0.068;
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.072, t + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.16);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.17);
    });
  }

  /** Tactile OP-1 / mechanical keycap switch click */
  public playKeyClick(pitchMultiplier = 1): void {
    const ctx = this.ensureReady();
    if (!ctx) return;
    const now = ctx.currentTime;

    const noise = ctx.createBufferSource();
    noise.buffer = this.getNoiseBuffer(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(2900 * pitchMultiplier, now);
    filter.Q.setValueAtTime(2.3, now);

    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.11, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.014);

    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + 0.018);

    const osc = ctx.createOscillator();
    const oGain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(540 * pitchMultiplier, now);
    osc.frequency.exponentialRampToValueAtTime(145, now + 0.018);
    oGain.gain.setValueAtTime(0.075, now);
    oGain.gain.exponentialRampToValueAtTime(0.001, now + 0.02);

    osc.connect(oGain);
    oGain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.024);
  }

  /** Precision rotary encoder detent tick */
  public playDialTick(normalizedValue = 0.5): void {
    const ctx = this.ensureReady();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const baseFreq = 1380 + normalizedValue * 1650;

    osc.type = 'sine';
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.62, now + 0.014);

    gain.gain.setValueAtTime(0.048, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.016);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.018);
  }

  /** Soft pneumatic window open/close air-cushion whoosh + harmonic cue */
  public playWindowWhoosh(direction: 'open' | 'close'): void {
    const ctx = this.ensureReady();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Pneumatic filtered air sweep
    const noise = ctx.createBufferSource();
    noise.buffer = this.getNoiseBuffer(ctx);

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.setValueAtTime(2.6, now);

    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.001, now);
    nGain.gain.linearRampToValueAtTime(0.055, now + 0.035);
    nGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.15);

    if (direction === 'open') {
      bp.frequency.setValueAtTime(380, now);
      bp.frequency.exponentialRampToValueAtTime(1950, now + 0.13);
    } else {
      bp.frequency.setValueAtTime(1650, now);
      bp.frequency.exponentialRampToValueAtTime(320, now + 0.13);
    }

    noise.connect(bp);
    bp.connect(nGain);
    nGain.connect(ctx.destination);
    noise.start(now, Math.random() * 0.2, 0.16);

    // Subtle tonal pitch sweep
    const osc = ctx.createOscillator();
    const oGain = ctx.createGain();
    osc.type = 'triangle';
    if (direction === 'open') {
      osc.frequency.setValueAtTime(360, now);
      osc.frequency.exponentialRampToValueAtTime(760, now + 0.09);
    } else {
      osc.frequency.setValueAtTime(640, now);
      osc.frequency.exponentialRampToValueAtTime(290, now + 0.09);
    }
    oGain.gain.setValueAtTime(0.04, now);
    oGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.1);

    osc.connect(oGain);
    oGain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  /** Hardware rocker switch toggle */
  public playToggle(on: boolean): void {
    const ctx = this.ensureReady();
    if (!ctx) return;
    const now = ctx.currentTime;

    this.playKeyClick(on ? 1.15 : 0.85);

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(on ? 580 : 660, now + 0.008);
    osc.frequency.exponentialRampToValueAtTime(on ? 980 : 410, now + 0.055);

    gain.gain.setValueAtTime(0.052, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.068);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + 0.008);
    osc.stop(now + 0.072);
  }

  /** Soft damped thock when focusing a window */
  public playWindowFocus(): void {
    const ctx = this.ensureReady();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(290, now);
    osc.frequency.exponentialRampToValueAtTime(110, now + 0.032);
    gain.gain.setValueAtTime(0.055, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.036);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.04);
  }

  /** Subtle linear anodized rail slide during window drag */
  public playFaderSlide(velocityPx = 12): void {
    const ctx = this.ensureReady();
    if (!ctx) return;
    const perfNow = performance.now();
    if (perfNow - this.lastFaderTime < 55) return;
    this.lastFaderTime = perfNow;

    const now = ctx.currentTime;
    const intensity = Math.min(1, Math.max(0.15, velocityPx / 45));

    const noise = ctx.createBufferSource();
    noise.buffer = this.getNoiseBuffer(ctx);

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(640 + intensity * 1050, now);
    filter.Q.setValueAtTime(4.4, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.02 * intensity, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.052);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now, Math.random() * 0.25, 0.058);
  }

  /** Ascending phosphor harmonic chime for successful actions */
  public playSuccessChime(): void {
    const ctx = this.ensureReady();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [659.25, 880, 1318.51]; // E5 -> A5 -> E6

    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const t = now + i * 0.055;
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.055, t + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.16);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.17);
    });
  }

  /** Descending hardware fault tone for invalid CLI commands or errors */
  public playErrorChime(): void {
    const ctx = this.ensureReady();
    if (!ctx) return;
    const now = ctx.currentTime;
    const freqs = [280, 195];

    freqs.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const t = now + i * 0.075;
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, t);

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(900, t);

      gain.gain.setValueAtTime(0.048, t);
      gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.09);

      osc.connect(lp);
      lp.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.1);
    });
  }

  /** Sonar telemetry confirmation ping */
  public playTelemetryPing(): void {
    const ctx = this.ensureReady();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1046.5, now);
    gain.gain.setValueAtTime(0.055, now);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.16);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.17);
  }
}

export const soundEngine = new HardwareSoundEngine();
