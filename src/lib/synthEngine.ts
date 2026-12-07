'use client';

import { soundEngine } from './soundEngine';

export type SynthPresetId = 'night-drive' | 'british-indie' | 'telemetry-808';

export interface SynthPresetMeta {
  id: SynthPresetId;
  name: string;
  subtitle: string;
  bpm: number;
  keyLabel: string;
}

export const SYNTH_PRESETS: SynthPresetMeta[] = [
  {
    id: 'night-drive',
    name: 'BANYUWANGI NIGHT DRIVE',
    subtitle: 'ANALOG JUNO PAD // 104 BPM',
    bpm: 104,
    keyLabel: 'F MAJ9',
  },
  {
    id: 'british-indie',
    name: 'BRITISH INDIE CHORDS',
    subtitle: 'JANGLE CHORUS PLUCK // 118 BPM',
    bpm: 118,
    keyLabel: 'B MIN7',
  },
  {
    id: 'telemetry-808',
    name: '808 TELEMETRY PULSE',
    subtitle: 'SUB-808 + MODULAR ARP // 128 BPM',
    bpm: 128,
    keyLabel: 'D MIN',
  },
];

export interface FrequencyTelemetry {
  bass: number; // 0..1
  mid: number; // 0..1
  treble: number; // 0..1
  overall: number; // 0..1
  bins: Uint8Array;
  waveform: Uint8Array;
}

/**
 * Pure Web Audio Procedural Synthesizer + Custom File DSP Engine
 * Routes all sound through: MasterBus -> LowShelf (BASS) -> Dry/Wet Algorithmic Reverb -> AnalyserNode -> Output
 */
class SynthDeckAudioEngine {
  private initialized = false;
  private isPlaying = false;
  private preset: SynthPresetId = 'night-drive';
  private sourceMode: 'synth' | 'custom' = 'synth';

  private masterBus: GainNode | null = null;
  private bassFilter: BiquadFilterNode | null = null;
  private dryGain: GainNode | null = null;
  private wetGain: GainNode | null = null;
  private convolver: ConvolverNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private analyser: AnalyserNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  // Sequencer scheduling state
  private stepTimer: number | null = null;
  private currentStep = 0;
  private nextNoteTime = 0;

  // Custom uploaded audio buffer playback
  private customBuffer: AudioBuffer | null = null;
  private customSource: AudioBufferSourceNode | null = null;
  private customName: string | null = null;

  // DSP parameter state (0..1)
  private bassNorm = 0.55;
  private reverbNorm = 0.35;
  private shaderGainNorm = 0.6;

  // Pre-allocated zero-GC FFT arrays
  private bins = new Uint8Array(128);
  private waveform = new Uint8Array(128);
  private telemetry: FrequencyTelemetry = {
    bass: 0,
    mid: 0,
    treble: 0,
    overall: 0,
    bins: this.bins,
    waveform: this.waveform,
  };

  private initGraph(): AudioContext | null {
    soundEngine.unlock();
    const ctx = soundEngine.getContext();
    if (!ctx) return null;

    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    if (this.initialized && this.masterBus && this.analyser) {
      return ctx;
    }

    this.masterBus = ctx.createGain();
    this.masterBus.gain.value = 0.82;

    this.bassFilter = ctx.createBiquadFilter();
    this.bassFilter.type = 'lowshelf';
    this.bassFilter.frequency.value = 145;
    this.bassFilter.gain.value = (this.bassNorm - 0.35) * 18;

    this.dryGain = ctx.createGain();
    this.wetGain = ctx.createGain();
    this.convolver = ctx.createConvolver();
    this.convolver.buffer = this.createImpulseResponse(ctx, 2.2, 2.8);

    this.compressor = ctx.createDynamicsCompressor();
    this.compressor.threshold.value = -12;
    this.compressor.knee.value = 18;
    this.compressor.ratio.value = 4;
    this.compressor.attack.value = 0.005;
    this.compressor.release.value = 0.16;

    this.analyser = ctx.createAnalyser();
    this.analyser.fftSize = 256; // 128 frequency bins
    this.analyser.smoothingTimeConstant = 0.8;

    this.bins = new Uint8Array(this.analyser.frequencyBinCount);
    this.waveform = new Uint8Array(this.analyser.frequencyBinCount);
    this.telemetry.bins = this.bins;
    this.telemetry.waveform = this.waveform;

    // Noise buffer for snares & hi-hats
    const noiseLen = Math.floor(ctx.sampleRate * 1.0);
    const nBuf = ctx.createBuffer(1, noiseLen, ctx.sampleRate);
    const nData = nBuf.getChannelData(0);
    for (let i = 0; i < noiseLen; i++) {
      nData[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = nBuf;

    // Signal graph wiring
    this.masterBus.connect(this.bassFilter);

    this.bassFilter.connect(this.dryGain);
    this.dryGain.connect(this.compressor);

    this.bassFilter.connect(this.convolver);
    this.convolver.connect(this.wetGain);
    this.wetGain.connect(this.compressor);

    this.compressor.connect(this.analyser);
    this.analyser.connect(ctx.destination);

    this.applyDspParams();
    this.initialized = true;
    return ctx;
  }

  private createImpulseResponse(ctx: AudioContext, durationSec: number, decay: number): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * durationSec);
    const impulse = ctx.createBuffer(2, length, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      for (let i = 0; i < length; i++) {
        const env = Math.pow(1 - i / length, decay);
        data[i] = (Math.random() * 2 - 1) * env * 0.55;
      }
    }
    return impulse;
  }

  private applyDspParams(): void {
    const ctx = soundEngine.getContext();
    if (!ctx || !this.bassFilter || !this.dryGain || !this.wetGain) return;
    const now = ctx.currentTime;
    const bassDb = -6 + this.bassNorm * 20; // -6dB to +14dB
    this.bassFilter.gain.setTargetAtTime(bassDb, now, 0.03);
    this.dryGain.gain.setTargetAtTime(1 - this.reverbNorm * 0.42, now, 0.03);
    this.wetGain.gain.setTargetAtTime(this.reverbNorm * 0.72, now, 0.03);
  }

  public setBass(norm: number): void {
    this.bassNorm = Math.max(0, Math.min(1, norm));
    this.applyDspParams();
  }

  public setReverb(norm: number): void {
    this.reverbNorm = Math.max(0, Math.min(1, norm));
    this.applyDspParams();
  }

  public setShaderGain(norm: number): void {
    this.shaderGainNorm = Math.max(0, Math.min(1, norm));
  }

  public getShaderGainMultiplier(): number {
    return 0.45 + this.shaderGainNorm * 1.95;
  }

  public setPreset(preset: SynthPresetId): void {
    this.preset = preset;
    this.sourceMode = 'synth';
    if (this.isPlaying) {
      this.stopCustomSource();
      this.startSequencer();
    }
  }

  public getPreset(): SynthPresetId {
    return this.preset;
  }

  public getSourceMode(): 'synth' | 'custom' {
    return this.sourceMode;
  }

  public getCustomTrackName(): string | null {
    return this.customName;
  }

  public getIsPlaying(): boolean {
    return this.isPlaying;
  }

  public async loadCustomFile(file: File): Promise<{ name: string; duration: number }> {
    const ctx = this.initGraph();
    if (!ctx) throw new Error('AudioContext unavailable');

    const arrayBuffer = await file.arrayBuffer();
    const decoded = await ctx.decodeAudioData(arrayBuffer);
    this.customBuffer = decoded;
    this.customName = file.name;
    this.sourceMode = 'custom';

    this.stop();
    this.play();

    return { name: file.name, duration: decoded.duration };
  }

  public play(): void {
    const ctx = this.initGraph();
    if (!ctx || !this.masterBus) return;
    if (this.isPlaying) return;

    this.isPlaying = true;
    if (this.sourceMode === 'custom' && this.customBuffer) {
      this.startCustomSource(ctx);
    } else {
      this.startSequencer();
    }
  }

  public stop(): void {
    this.isPlaying = false;
    this.stopSequencer();
    this.stopCustomSource();
  }

  public togglePlay(): boolean {
    if (this.isPlaying) {
      this.stop();
    } else {
      this.play();
    }
    return this.isPlaying;
  }

  private startCustomSource(ctx: AudioContext): void {
    this.stopSequencer();
    this.stopCustomSource();
    if (!this.customBuffer || !this.masterBus) return;

    const src = ctx.createBufferSource();
    src.buffer = this.customBuffer;
    src.loop = true;
    src.connect(this.masterBus);
    src.start(0);
    this.customSource = src;
  }

  private stopCustomSource(): void {
    if (this.customSource) {
      try {
        this.customSource.stop();
        this.customSource.disconnect();
      } catch {
        // Ignore already stopped source
      }
      this.customSource = null;
    }
  }

  private stopSequencer(): void {
    if (this.stepTimer !== null) {
      window.clearInterval(this.stepTimer);
      this.stepTimer = null;
    }
  }

  private startSequencer(): void {
    this.stopSequencer();
    const ctx = soundEngine.getContext();
    if (!ctx) return;

    this.currentStep = 0;
    this.nextNoteTime = ctx.currentTime + 0.04;

    this.stepTimer = window.setInterval(() => {
      if (!this.isPlaying || this.sourceMode !== 'synth') return;
      const audioCtx = soundEngine.getContext();
      if (!audioCtx || !this.masterBus) return;

      const meta = SYNTH_PRESETS.find((p) => p.id === this.preset) || SYNTH_PRESETS[0];
      const sixteenthDur = 60 / meta.bpm / 4;

      while (this.nextNoteTime < audioCtx.currentTime + 0.14) {
        this.scheduleStep(audioCtx, this.currentStep, this.nextNoteTime, sixteenthDur);
        this.nextNoteTime += sixteenthDur;
        this.currentStep = (this.currentStep + 1) % 64;
      }
    }, 25);
  }

  private scheduleStep(ctx: AudioContext, step: number, time: number, dur: number): void {
    if (!this.masterBus) return;
    if (this.preset === 'night-drive') {
      this.playNightDriveStep(ctx, step, time, dur);
    } else if (this.preset === 'british-indie') {
      this.playBritishIndieStep(ctx, step, time, dur);
    } else {
      this.playTelemetry808Step(ctx, step, time, dur);
    }
  }

  private midiToFreq(midi: number): number {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  // Preset 1: BANYUWANGI NIGHT DRIVE (Warm Synthwave / Analog Pad)
  private playNightDriveStep(ctx: AudioContext, step: number, time: number, dur: number): void {
    const bar = Math.floor(step / 16);
    const beatStep = step % 16;

    // Fmaj7 -> Em7 -> Dm9 -> Cmaj9
    const chords = [
      [53, 57, 60, 64, 67],
      [52, 55, 59, 62, 67],
      [50, 53, 57, 60, 64],
      [48, 52, 55, 59, 62],
    ];
    const bassRoots = [41, 40, 38, 36];

    // Warm lush saw pad on bar start
    if (beatStep === 0) {
      chords[bar].forEach((m) => {
        this.triggerPadVoice(ctx, this.midiToFreq(m), time, dur * 15.5, 0.055);
      });
    }

    // Driving 8th-note sub-analog bass
    if (beatStep % 2 === 0) {
      const octave = beatStep % 4 === 2 ? 12 : 0;
      this.triggerBassVoice(ctx, this.midiToFreq(bassRoots[bar] + octave), time, dur * 1.65, 0.18, 560);
    }

    // Kick on 0, 4, 8, 12
    if (beatStep % 4 === 0) {
      this.triggerKick(ctx, time, 118, 42, 0.34, 0.42);
    }

    // Crisp rim/snare on 4 & 12
    if (beatStep === 4 || beatStep === 12) {
      this.triggerSnare(ctx, time, 0.14, 1500);
    }

    // Offbeat hats
    if (beatStep % 2 === 1) {
      this.triggerHat(ctx, time, beatStep === 15 ? 0.09 : 0.035, 0.06);
    }

    // Shimmering electric bell arp
    const arpNotes = [72, 76, 79, 76, 74, 72, 69, 72];
    if (beatStep % 2 === 0 && (step % 3 !== 0 || beatStep === 0)) {
      const note = arpNotes[(beatStep / 2) % arpNotes.length];
      this.triggerPluck(ctx, this.midiToFreq(note), time, dur * 2.2, 0.065, 'triangle');
    }
  }

  // Preset 2: BRITISH INDIE CHORDS (Clean chorus jangle guitar & snappy indie drums)
  private playBritishIndieStep(ctx: AudioContext, step: number, time: number, dur: number): void {
    const bar = Math.floor(step / 16);
    const s = step % 16;

    // Bm7 -> Gmaj7 -> Dmaj7 -> A6
    const chords = [
      [59, 62, 66, 69],
      [55, 59, 62, 66],
      [62, 66, 69, 73],
      [57, 61, 64, 66],
    ];
    const bassPattern = [47, 43, 50, 45];

    // Syncopated indie chord strum
    if (s === 0 || s === 3 || s === 6 || s === 10 || s === 14) {
      const accent = s === 0 || s === 6 ? 0.09 : 0.055;
      chords[bar].forEach((m, idx) => {
        this.triggerPluck(ctx, this.midiToFreq(m), time + idx * 0.011, dur * 3.1, accent, 'sawtooth');
      });
    }

    // Tight melodic bass
    if (s === 0 || s === 2 || s === 6 || s === 8 || s === 12 || s === 14) {
      const shift = s === 14 ? 2 : 0;
      this.triggerBassVoice(ctx, this.midiToFreq(bassPattern[bar] + shift), time, dur * 1.5, 0.19, 720);
    }

    // Indie rock drum groove
    if (s === 0 || s === 6 || s === 8) {
      this.triggerKick(ctx, time, 130, 48, 0.22, 0.36);
    }
    if (s === 4 || s === 12) {
      this.triggerSnare(ctx, time, 0.19, 2100);
    }
    if (s % 2 === 0) {
      this.triggerHat(ctx, time, 0.032, s === 10 ? 0.09 : 0.05);
    }

    // High jangle top-line melody
    const melody = [78, 76, 74, 73, 71, 73, 74, 76];
    if (s === 2 || s === 5 || s === 9 || s === 13) {
      const note = melody[(bar * 2 + Math.floor(s / 4)) % melody.length];
      this.triggerPluck(ctx, this.midiToFreq(note), time, dur * 2.5, 0.06, 'sine');
    }
  }

  // Preset 3: 808 TELEMETRY PULSE (Deep sub 808 + modular acid arpeggio)
  private playTelemetry808Step(ctx: AudioContext, step: number, time: number, dur: number): void {
    const s = step % 16;
    const bar = Math.floor(step / 16);

    // Sub-heavy 808 kick with long boom
    if (s === 0 || s === 7 || s === 10 || (bar === 3 && s === 14)) {
      this.triggerKick(ctx, time, 140, 36, 0.48, 0.5);
    }

    // Crisp electro clap/snare
    if (s === 4 || s === 12) {
      this.triggerSnare(ctx, time, 0.16, 2600);
    }

    // Fast 16th hi-hats with velocity groove
    const hatVol = s % 4 === 2 ? 0.08 : 0.035;
    this.triggerHat(ctx, time, s === 14 ? 0.11 : 0.025, hatVol);

    // Modular D-minor telemetry sequence
    const seq = [50, 50, 62, 53, 57, 50, 60, 55, 50, 65, 62, 57, 53, 55, 57, 60];
    const cutoff = 500 + ((step * 170) % 1900);
    this.triggerBassVoice(ctx, this.midiToFreq(seq[s]), time, dur * 0.85, 0.15, cutoff);

    // Radio telemetry high blip
    if (s === 0 || s === 6 || s === 11) {
      const blipNote = bar % 2 === 0 ? 86 : 81;
      this.triggerPluck(ctx, this.midiToFreq(blipNote), time, dur * 1.1, 0.055, 'square');
    }
  }

  private triggerKick(
    ctx: AudioContext,
    time: number,
    startFreq: number,
    endFreq: number,
    decay: number,
    level: number
  ): void {
    if (!this.masterBus) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(startFreq, time);
    osc.frequency.exponentialRampToValueAtTime(endFreq, time + 0.09);

    gain.gain.setValueAtTime(level, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + decay);

    osc.connect(gain);
    gain.connect(this.masterBus);
    osc.start(time);
    osc.stop(time + decay + 0.02);
  }

  private triggerSnare(ctx: AudioContext, time: number, level: number, filterFreq: number): void {
    if (!this.masterBus || !this.noiseBuffer) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(filterFreq, time);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(level, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.13);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterBus);
    src.start(time);
    src.stop(time + 0.15);

    // Body tone
    const osc = ctx.createOscillator();
    const oGain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(210, time);
    osc.frequency.exponentialRampToValueAtTime(110, time + 0.07);
    oGain.gain.setValueAtTime(level * 0.5, time);
    oGain.gain.exponentialRampToValueAtTime(0.001, time + 0.08);

    osc.connect(oGain);
    oGain.connect(this.masterBus);
    osc.start(time);
    osc.stop(time + 0.09);
  }

  private triggerHat(ctx: AudioContext, time: number, decay: number, level: number): void {
    if (!this.masterBus || !this.noiseBuffer) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(7200, time);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(level, time);
    gain.gain.exponentialRampToValueAtTime(0.0008, time + decay);

    src.connect(hp);
    hp.connect(gain);
    gain.connect(this.masterBus);
    src.start(time);
    src.stop(time + decay + 0.015);
  }

  private triggerBassVoice(
    ctx: AudioContext,
    freq: number,
    time: number,
    dur: number,
    level: number,
    cutoff: number
  ): void {
    if (!this.masterBus) return;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, time);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(cutoff * 1.45, time);
    filter.frequency.exponentialRampToValueAtTime(Math.max(120, cutoff * 0.45), time + dur);
    filter.Q.setValueAtTime(3.2, time);

    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(level, time + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterBus);
    osc.start(time);
    osc.stop(time + dur + 0.02);
  }

  private triggerPadVoice(
    ctx: AudioContext,
    freq: number,
    time: number,
    dur: number,
    level: number
  ): void {
    if (!this.masterBus) return;
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc1.type = 'sawtooth';
    osc2.type = 'triangle';
    osc1.frequency.setValueAtTime(freq, time);
    osc2.frequency.setValueAtTime(freq * 1.005, time); // Warm analog detune

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1150, time);
    filter.frequency.linearRampToValueAtTime(1750, time + dur * 0.5);
    filter.frequency.linearRampToValueAtTime(900, time + dur);

    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(level, time + 0.28);
    gain.gain.setValueAtTime(level * 0.85, time + dur - 0.35);
    gain.gain.exponentialRampToValueAtTime(0.0008, time + dur);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterBus);

    osc1.start(time);
    osc2.start(time);
    osc1.stop(time + dur + 0.04);
    osc2.stop(time + dur + 0.04);
  }

  private triggerPluck(
    ctx: AudioContext,
    freq: number,
    time: number,
    dur: number,
    level: number,
    type: OscillatorType
  ): void {
    if (!this.masterBus) return;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, time);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(3400, time);
    filter.frequency.exponentialRampToValueAtTime(680, time + dur);

    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(level, time + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0008, time + dur);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterBus);
    osc.start(time);
    osc.stop(time + dur + 0.02);
  }

  /** Zero-allocation FFT frequency readout for 60-120fps WebGL shaders & 2D spectrum */
  public getFrequencyTelemetry(): FrequencyTelemetry {
    if (this.analyser && this.isPlaying) {
      this.analyser.getByteFrequencyData(this.bins);
      this.analyser.getByteTimeDomainData(this.waveform);

      let bassSum = 0;
      for (let i = 0; i < 10; i++) bassSum += this.bins[i];
      let midSum = 0;
      for (let i = 10; i < 42; i++) midSum += this.bins[i];
      let trebleSum = 0;
      for (let i = 42; i < 96; i++) trebleSum += this.bins[i];

      const mult = this.getShaderGainMultiplier();
      this.telemetry.bass = Math.min(1.5, (bassSum / (10 * 255)) * mult);
      this.telemetry.mid = Math.min(1.5, (midSum / (32 * 255)) * mult);
      this.telemetry.treble = Math.min(1.5, (trebleSum / (54 * 255)) * mult);
      this.telemetry.overall =
        (this.telemetry.bass * 0.45 + this.telemetry.mid * 0.35 + this.telemetry.treble * 0.2);
    } else {
      // Smooth decay to ambient idle pulse when stopped
      this.telemetry.bass *= 0.9;
      this.telemetry.mid *= 0.9;
      this.telemetry.treble *= 0.9;
      this.telemetry.overall *= 0.9;
      for (let i = 0; i < this.bins.length; i++) {
        this.bins[i] = Math.floor(this.bins[i] * 0.88);
        this.waveform[i] = 128;
      }
    }
    return this.telemetry;
  }
}

export const synthEngine = new SynthDeckAudioEngine();
