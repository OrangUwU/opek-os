'use client';

import { soundEngine } from './soundEngine';

export type SynthPresetId = 'midnight-drive' | 'arca-nova' | 'sub-telemetry';

export interface SynthPresetMeta {
  id: SynthPresetId;
  code: string;
  name: string;
  subtitle: string;
  bpm: number;
  keyLabel: string;
}

export const SYNTH_PRESETS: SynthPresetMeta[] = [
  {
    id: 'midnight-drive',
    code: '01',
    name: 'BANYUWANGI MIDNIGHT DRIVE',
    subtitle: 'ANALOG JUNO PAD + OCTAVE BASS // 104 BPM',
    bpm: 104,
    keyLabel: 'F MAJ9',
  },
  {
    id: 'arca-nova',
    code: '02',
    name: 'ARCA NOVA CHORDS',
    subtitle: 'XI-2 SAINTEK FM RHODES + BREAKBEAT // 116 BPM',
    bpm: 116,
    keyLabel: 'B MIN9',
  },
  {
    id: 'sub-telemetry',
    code: '03',
    name: 'SUB-BASS TELEMETRY',
    subtitle: 'DEEP 808 + ACID MODULAR PULSE // 128 BPM',
    bpm: 128,
    keyLabel: 'D MIN',
  },
];

export interface FrequencyTelemetry {
  bass: number;
  mid: number;
  treble: number;
  overall: number;
  warp: number;
  bins: Uint8Array;
  waveform: Uint8Array;
}

/**
 * OP-DECK.FM Procedural Web Audio Synthesizer & Custom File DSP Engine
 * Signal Chain: MasterBus -> Lowpass (FILTER CUTOFF) -> LowShelf (BASS BOOST) -> Dry/Wet Ambience -> Compressor -> AnalyserNode -> Output
 */
class OpDeckSynthEngine {
  private initialized = false;
  private isPlaying = false;
  private preset: SynthPresetId = 'midnight-drive';
  private sourceMode: 'synth' | 'custom' = 'synth';

  private masterBus: GainNode | null = null;
  private cutoffFilter: BiquadFilterNode | null = null;
  private bassFilter: BiquadFilterNode | null = null;
  private dryGain: GainNode | null = null;
  private wetGain: GainNode | null = null;
  private convolver: ConvolverNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private analyser: AnalyserNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private stepTimer: number | null = null;
  private currentStep = 0;
  private nextNoteTime = 0;

  private customBuffer: AudioBuffer | null = null;
  private customSource: AudioBufferSourceNode | null = null;
  private customName: string | null = null;

  // 3 Rotary Encoder States (0..1)
  private filterCutoffNorm = 0.78; // 220Hz .. 14000Hz
  private bassBoostNorm = 0.55; // -6dB .. +16dB
  private shaderWarpNorm = 0.62; // 0.40x .. 2.50x

  // Pre-allocated zero-GC FFT arrays
  private bins = new Uint8Array(128);
  private waveform = new Uint8Array(128);
  private telemetry: FrequencyTelemetry = {
    bass: 0,
    mid: 0,
    treble: 0,
    overall: 0,
    warp: 1.5,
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

    this.cutoffFilter = ctx.createBiquadFilter();
    this.cutoffFilter.type = 'lowpass';
    this.cutoffFilter.Q.value = 2.4;

    this.bassFilter = ctx.createBiquadFilter();
    this.bassFilter.type = 'lowshelf';
    this.bassFilter.frequency.value = 135;

    this.dryGain = ctx.createGain();
    this.wetGain = ctx.createGain();
    this.convolver = ctx.createConvolver();
    this.convolver.buffer = this.createImpulseResponse(ctx, 1.9, 2.7);

    this.compressor = ctx.createDynamicsCompressor();
    this.compressor.threshold.value = -12;
    this.compressor.knee.value = 18;
    this.compressor.ratio.value = 4;
    this.compressor.attack.value = 0.005;
    this.compressor.release.value = 0.16;

    this.analyser = ctx.createAnalyser();
    this.analyser.fftSize = 256; // 128 bins
    this.analyser.smoothingTimeConstant = 0.8;

    this.bins = new Uint8Array(this.analyser.frequencyBinCount);
    this.waveform = new Uint8Array(this.analyser.frequencyBinCount);
    this.telemetry.bins = this.bins;
    this.telemetry.waveform = this.waveform;

    const noiseLen = Math.floor(ctx.sampleRate * 1.0);
    const nBuf = ctx.createBuffer(1, noiseLen, ctx.sampleRate);
    const nData = nBuf.getChannelData(0);
    for (let i = 0; i < noiseLen; i++) {
      nData[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = nBuf;

    this.masterBus.connect(this.cutoffFilter);
    this.cutoffFilter.connect(this.bassFilter);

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
        data[i] = (Math.random() * 2 - 1) * env * 0.45;
      }
    }
    return impulse;
  }

  public getCutoffHz(): number {
    // Exponential curve 220Hz .. 14000Hz
    return Math.round(220 * Math.pow(14000 / 220, this.filterCutoffNorm));
  }

  public getBassBoostDb(): number {
    return -6 + this.bassBoostNorm * 22; // -6dB .. +16dB
  }

  public getShaderWarpMultiplier(): number {
    return 0.4 + this.shaderWarpNorm * 2.1; // 0.40x .. 2.50x
  }

  private applyDspParams(): void {
    const ctx = soundEngine.getContext();
    if (!ctx || !this.cutoffFilter || !this.bassFilter || !this.dryGain || !this.wetGain) return;
    const now = ctx.currentTime;
    const cutoffHz = this.getCutoffHz();
    const bassDb = this.getBassBoostDb();

    this.cutoffFilter.frequency.setTargetAtTime(cutoffHz, now, 0.025);
    this.cutoffFilter.Q.setTargetAtTime(1.2 + (1 - this.filterCutoffNorm) * 4.5, now, 0.025);
    this.bassFilter.gain.setTargetAtTime(bassDb, now, 0.03);
    this.dryGain.gain.setTargetAtTime(0.84, now, 0.03);
    this.wetGain.gain.setTargetAtTime(0.28, now, 0.03);
  }

  public setFilterCutoff(norm: number): void {
    this.filterCutoffNorm = Math.max(0, Math.min(1, norm));
    this.applyDspParams();
  }

  public setBassBoost(norm: number): void {
    this.bassBoostNorm = Math.max(0, Math.min(1, norm));
    this.applyDspParams();
  }

  public setShaderWarp(norm: number): void {
    this.shaderWarpNorm = Math.max(0, Math.min(1, norm));
  }

  public getFilterCutoffNorm(): number {
    return this.filterCutoffNorm;
  }

  public getBassBoostNorm(): number {
    return this.bassBoostNorm;
  }

  public getShaderWarpNorm(): number {
    return this.shaderWarpNorm;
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
    if (this.preset === 'midnight-drive') {
      this.playMidnightDriveStep(ctx, step, time, dur);
    } else if (this.preset === 'arca-nova') {
      this.playArcaNovaStep(ctx, step, time, dur);
    } else {
      this.playSubTelemetryStep(ctx, step, time, dur);
    }
  }

  private midiToFreq(midi: number): number {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  // 01. BANYUWANGI MIDNIGHT DRIVE
  private playMidnightDriveStep(ctx: AudioContext, step: number, time: number, dur: number): void {
    const bar = Math.floor(step / 16);
    const beatStep = step % 16;

    const chords = [
      [53, 57, 60, 64, 67], // Fmaj9
      [52, 55, 59, 62, 67], // Em7
      [50, 53, 57, 60, 64], // Dm9
      [48, 52, 55, 59, 62], // Cmaj9
    ];
    const bassRoots = [41, 40, 38, 36];

    if (beatStep === 0) {
      chords[bar].forEach((m) => {
        this.triggerPadVoice(ctx, this.midiToFreq(m), time, dur * 15.5, 0.055);
      });
    }

    if (beatStep % 2 === 0) {
      const octave = beatStep % 4 === 2 ? 12 : 0;
      this.triggerBassVoice(ctx, this.midiToFreq(bassRoots[bar] + octave), time, dur * 1.65, 0.18, 620);
    }

    if (beatStep % 4 === 0) {
      this.triggerKick(ctx, time, 118, 42, 0.34, 0.42);
    }
    if (beatStep === 4 || beatStep === 12) {
      this.triggerSnare(ctx, time, 0.14, 1550);
    }
    if (beatStep % 2 === 1) {
      this.triggerHat(ctx, time, beatStep === 15 ? 0.09 : 0.035, 0.058);
    }

    const arpNotes = [72, 76, 79, 76, 74, 72, 69, 72];
    if (beatStep % 2 === 0 && (step % 3 !== 0 || beatStep === 0)) {
      const note = arpNotes[(beatStep / 2) % arpNotes.length];
      this.triggerPluck(ctx, this.midiToFreq(note), time, dur * 2.2, 0.068, 'triangle');
    }
  }

  // 02. ARCA NOVA CHORDS
  private playArcaNovaStep(ctx: AudioContext, step: number, time: number, dur: number): void {
    const bar = Math.floor(step / 16);
    const s = step % 16;

    const chords = [
      [59, 62, 66, 69, 73], // Bm9
      [55, 59, 62, 66, 69], // Gmaj9
      [62, 66, 69, 73, 76], // Dmaj9
      [57, 61, 64, 68, 71], // A9
    ];
    const bassPattern = [47, 43, 50, 45];

    if (s === 0 || s === 3 || s === 6 || s === 10 || s === 14) {
      const accent = s === 0 || s === 6 ? 0.085 : 0.052;
      chords[bar].forEach((m, idx) => {
        this.triggerPluck(ctx, this.midiToFreq(m), time + idx * 0.012, dur * 3.4, accent, 'triangle');
      });
    }

    if (s === 0 || s === 2 || s === 6 || s === 8 || s === 12 || s === 14) {
      const shift = s === 14 ? 2 : 0;
      this.triggerBassVoice(ctx, this.midiToFreq(bassPattern[bar] + shift), time, dur * 1.5, 0.19, 760);
    }

    if (s === 0 || s === 6 || s === 10) {
      this.triggerKick(ctx, time, 128, 46, 0.24, 0.37);
    }
    if (s === 4 || s === 12) {
      this.triggerSnare(ctx, time, 0.18, 2000);
    }
    if (s % 2 === 0 || s === 15) {
      this.triggerHat(ctx, time, 0.032, s === 10 ? 0.085 : 0.048);
    }

    const melody = [78, 76, 74, 73, 71, 73, 76, 81];
    if (s === 2 || s === 5 || s === 9 || s === 13) {
      const note = melody[(bar * 2 + Math.floor(s / 4)) % melody.length];
      this.triggerPluck(ctx, this.midiToFreq(note), time, dur * 2.5, 0.062, 'sine');
    }
  }

  // 03. SUB-BASS TELEMETRY
  private playSubTelemetryStep(ctx: AudioContext, step: number, time: number, dur: number): void {
    const s = step % 16;
    const bar = Math.floor(step / 16);

    if (s === 0 || s === 7 || s === 10 || (bar === 3 && s === 14)) {
      this.triggerKick(ctx, time, 142, 34, 0.5, 0.52);
    }
    if (s === 4 || s === 12) {
      this.triggerSnare(ctx, time, 0.16, 2600);
    }
    const hatVol = s % 4 === 2 ? 0.075 : 0.032;
    this.triggerHat(ctx, time, s === 14 ? 0.11 : 0.024, hatVol);

    const seq = [50, 50, 62, 53, 57, 50, 60, 55, 50, 65, 62, 57, 53, 55, 57, 60];
    const cutoff = 520 + ((step * 185) % 2100);
    this.triggerBassVoice(ctx, this.midiToFreq(seq[s]), time, dur * 0.85, 0.16, cutoff);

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
    osc2.frequency.setValueAtTime(freq * 1.005, time);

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

  /** Zero-allocation FFT frequency readout for 60-120fps WebGL shaders & 32-band spectrum */
  public getFrequencyTelemetry(): FrequencyTelemetry {
    const warp = this.getShaderWarpMultiplier();
    this.telemetry.warp = warp;

    if (this.analyser && this.isPlaying) {
      this.analyser.getByteFrequencyData(this.bins);
      this.analyser.getByteTimeDomainData(this.waveform);

      let bassSum = 0;
      for (let i = 0; i < 10; i++) bassSum += this.bins[i];
      let midSum = 0;
      for (let i = 10; i < 42; i++) midSum += this.bins[i];
      let trebleSum = 0;
      for (let i = 42; i < 96; i++) trebleSum += this.bins[i];

      this.telemetry.bass = Math.min(1.6, (bassSum / (10 * 255)) * warp);
      this.telemetry.mid = Math.min(1.6, (midSum / (32 * 255)) * warp);
      this.telemetry.treble = Math.min(1.6, (trebleSum / (54 * 255)) * warp);
      this.telemetry.overall =
        this.telemetry.bass * 0.45 + this.telemetry.mid * 0.35 + this.telemetry.treble * 0.2;
    } else {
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

export const synthEngine = new OpDeckSynthEngine();
