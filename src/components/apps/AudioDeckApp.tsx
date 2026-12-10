'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Disc3, Play, Square, Upload, Waves } from 'lucide-react';
import { PerformanceTier } from '@/hooks/usePerformanceTier';
import { SYNTH_PRESETS, SynthPresetId, synthEngine } from '@/lib/synthEngine';
import { soundEngine } from '@/lib/soundEngine';
import WebGLErrorBoundary from '@/components/WebGLErrorBoundary';

interface AudioDeckAppProps {
  isActive: boolean;
  perf: PerformanceTier;
}

const ORB_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uBass;
  uniform float uMid;
  uniform float uTreble;
  uniform float uWarp;

  varying vec3 vNormal;
  varying vec3 vWorldPos;
  varying float vDisplacement;

  float plasmaNoise(vec3 p) {
    float a = sin(p.x * 2.3 + uTime * 1.15) * cos(p.y * 2.5 - uTime * 0.95) * sin(p.z * 2.2 + uTime * 0.75);
    float b = sin(p.x * 4.8 - uTime * 1.9 + p.z * 3.2) * cos(p.y * 4.4 + uTime * 1.65) * 0.48;
    float c = cos((p.x + p.y + p.z) * 6.8 - uTime * 2.9) * 0.22;
    return a + b + c;
  }

  void main() {
    vec3 dir = normalize(position);
    float n = plasmaNoise(dir * (1.2 + uMid * 0.8 + uWarp * 0.25));
    float spike = sin(dir.y * 9.5 + uTime * 3.3) * cos(dir.x * 8.5 - uTime * 2.6) * uTreble * 0.17;
    float disp = n * (0.12 + uBass * 0.36) * (0.55 + uWarp * 0.35) + spike;

    vec3 displaced = position + normal * disp;
    vDisplacement = disp;
    vNormal = normalize(normalMatrix * normal);

    vec4 wp = modelMatrix * vec4(displaced, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const ORB_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uBass;
  uniform float uMid;
  uniform float uTreble;
  uniform float uWarp;

  varying vec3 vNormal;
  varying vec3 vWorldPos;
  varying float vDisplacement;

  void main() {
    vec3 dpdx = dFdx(vWorldPos);
    vec3 dpdy = dFdy(vWorldPos);
    vec3 geoNormal = normalize(cross(dpdx, dpdy));
    vec3 N = normalize(mix(normalize(vNormal), geoNormal, 0.74));
    vec3 V = normalize(cameraPosition - vWorldPos);
    vec3 R = reflect(-V, N);

    // Liquid-chrome studio reflection bands
    float studioHorizon = smoothstep(-0.28, 0.38, R.y);
    float specBandA = pow(max(dot(R, normalize(vec3(0.62, 0.82, 0.4))), 0.0), 14.0);
    float specBandB = pow(max(dot(R, normalize(vec3(-0.72, -0.25, 0.7))), 0.0), 10.0);

    vec3 darkChrome = vec3(0.075, 0.082, 0.10);
    vec3 brightChrome = vec3(0.88, 0.89, 0.86);
    vec3 chrome = mix(darkChrome, brightChrome, studioHorizon * 0.84);

    // Safety Orange (#FF4D00) Plasma Rim & Sub-Bass Veins + Phosphor (#00E599) Treble Glint
    float fresnel = pow(1.0 - max(dot(N, V), 0.0), 2.6);
    vec3 safetyOrange = vec3(1.0, 0.302, 0.0);
    vec3 phosphor = vec3(0.0, 0.898, 0.6);

    float plasmaVeins = smoothstep(0.08, 0.42, vDisplacement);

    vec3 col = chrome;
    col += vec3(1.0, 0.96, 0.90) * specBandA * (0.9 + uTreble * 0.65);
    col += phosphor * specBandB * (0.38 + uMid * 0.95);
    col += safetyOrange * fresnel * (0.62 + uBass * 1.45 + uWarp * 0.25);
    col += safetyOrange * plasmaVeins * (0.3 + uBass * 0.85);

    gl_FragColor = vec4(col, 1.0);
  }
`;

function LiquidChromePlasmaOrb({ perf }: { perf: PerformanceTier }) {
  const orbRef = useRef<THREE.Mesh>(null);
  const ringARef = useRef<THREE.Mesh>(null);
  const ringBRef = useRef<THREE.Mesh>(null);

  const { orbGeo, orbMat, ringGeo, ringMatA, ringMatB } = useMemo(() => {
    const detail = perf.tier === 'high' ? 32 : perf.tier === 'medium' ? 20 : 12;
    const geo = new THREE.IcosahedronGeometry(1.18, detail);
    const mat = new THREE.ShaderMaterial({
      vertexShader: ORB_VERTEX_SHADER,
      fragmentShader: ORB_FRAGMENT_SHADER,
      uniforms: {
        uTime: { value: 0 },
        uBass: { value: 0 },
        uMid: { value: 0 },
        uTreble: { value: 0 },
        uWarp: { value: 1.5 },
      },
    });

    const torus = new THREE.TorusGeometry(1.88, 0.015, 12, 96);
    const rMatA = new THREE.MeshBasicMaterial({
      color: '#FF4D00',
      transparent: true,
      opacity: 0.78,
    });
    const rMatB = new THREE.MeshBasicMaterial({
      color: '#00E599',
      transparent: true,
      opacity: 0.56,
    });

    return {
      orbGeo: geo,
      orbMat: mat,
      ringGeo: torus,
      ringMatA: rMatA,
      ringMatB: rMatB,
    };
  }, [perf.tier]);

  useEffect(() => {
    return () => {
      orbGeo.dispose();
      orbMat.dispose();
      ringGeo.dispose();
      ringMatA.dispose();
      ringMatB.dispose();
    };
  }, [orbGeo, orbMat, ringGeo, ringMatA, ringMatB]);

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;
    const fft = synthEngine.getFrequencyTelemetry();

    orbMat.uniforms.uTime.value = t;
    orbMat.uniforms.uBass.value = THREE.MathUtils.lerp(orbMat.uniforms.uBass.value, fft.bass, dt * 14);
    orbMat.uniforms.uMid.value = THREE.MathUtils.lerp(orbMat.uniforms.uMid.value, fft.mid, dt * 14);
    orbMat.uniforms.uTreble.value = THREE.MathUtils.lerp(
      orbMat.uniforms.uTreble.value,
      fft.treble,
      dt * 14
    );
    orbMat.uniforms.uWarp.value = THREE.MathUtils.lerp(orbMat.uniforms.uWarp.value, fft.warp, dt * 10);

    if (orbRef.current) {
      orbRef.current.rotation.y += dt * (0.28 + fft.mid * 0.65);
      orbRef.current.rotation.x = Math.sin(t * 0.52) * 0.25;
      orbRef.current.scale.setScalar(1 + fft.bass * 0.13);
    }

    if (ringARef.current) {
      ringARef.current.rotation.x = Math.PI * 0.35 + Math.sin(t * 0.7) * 0.22;
      ringARef.current.rotation.z += dt * (0.45 + fft.treble * 1.4);
      ringARef.current.scale.setScalar(1 + fft.mid * 0.16);
    }

    if (ringBRef.current) {
      ringBRef.current.rotation.y += dt * (0.35 + fft.bass * 0.9);
      ringBRef.current.rotation.x = -Math.PI * 0.28 + Math.cos(t * 0.6) * 0.2;
      ringBRef.current.scale.setScalar(1.08 + fft.treble * 0.18);
    }
  });

  return (
    <>
      <color attach="background" args={['#0B0B0D']} />
      <mesh ref={orbRef} geometry={orbGeo} material={orbMat} />
      <mesh ref={ringARef} geometry={ringGeo} material={ringMatA} />
      <mesh ref={ringBRef} geometry={ringGeo} material={ringMatB} />
    </>
  );
}

interface RotaryKnobProps {
  label: string;
  value: number;
  displayValue: string;
  accent: string;
  onChange: (next: number) => void;
}

function RotaryKnob({ label, value, displayValue, accent, onChange }: RotaryKnobProps) {
  const dragRef = useRef<{ active: boolean; startY: number; startVal: number; lastTick: number }>({
    active: false,
    startY: 0,
    startVal: 0,
    lastTick: 0,
  });

  const angleDeg = -135 + value * 270;
  const circumference = 2 * Math.PI * 22;
  const arcLength = circumference * 0.75;
  const dashOffset = arcLength * (1 - value);

  const commitValue = (raw: number) => {
    const clamped = Math.max(0, Math.min(1, raw));
    if (Math.abs(clamped - dragRef.current.lastTick) >= 0.065) {
      soundEngine.playDialTick(clamped);
      dragRef.current.lastTick = clamped;
    }
    onChange(clamped);
  };

  return (
    <div className="flex flex-col items-center gap-1 select-none">
      <div
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(value * 100)}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          dragRef.current = {
            active: true,
            startY: e.clientY,
            startVal: value,
            lastTick: value,
          };
        }}
        onPointerMove={(e) => {
          if (!dragRef.current.active) return;
          const dy = dragRef.current.startY - e.clientY;
          commitValue(dragRef.current.startVal + dy / 110);
        }}
        onPointerUp={(e) => {
          dragRef.current.active = false;
          try {
            e.currentTarget.releasePointerCapture(e.pointerId);
          } catch {
            // Ignore
          }
        }}
        onWheel={(e) => {
          e.preventDefault();
          commitValue(value + (e.deltaY < 0 ? 0.04 : -0.04));
        }}
        onDoubleClick={() => {
          soundEngine.playToggle(true);
          onChange(0.55);
        }}
        title="Drag vertically or scroll to adjust (double-click to reset)"
        className="relative w-14 h-14 flex items-center justify-center cursor-ns-resize touch-none"
      >
        <svg viewBox="0 0 56 56" className="absolute inset-0 w-full h-full -rotate-[225deg]">
          <circle
            cx="28"
            cy="28"
            r="22"
            fill="none"
            stroke="#2B2B30"
            strokeWidth="3.5"
            strokeDasharray={`${arcLength} ${circumference}`}
            strokeLinecap="round"
          />
          <circle
            cx="28"
            cy="28"
            r="22"
            fill="none"
            stroke={accent}
            strokeWidth="3.5"
            strokeDasharray={`${arcLength} ${circumference}`}
            strokeDashoffset={dashOffset}
            strokeLinecap="round"
          />
        </svg>

        {/* Tactile Machined Aluminum Rotary Encoder */}
        <div
          style={{ transform: `rotate(${angleDeg}deg)` }}
          className="relative w-9 h-9 rounded-full bg-gradient-to-b from-[#ECEBE6] to-[#C6C3B8] border border-[#121212] shadow-[0_3px_8px_rgba(0,0,0,0.68),inset_0_1px_0_rgba(255,255,255,0.92)] flex items-start justify-center pt-1"
        >
          <span className="w-1 h-2.5 rounded-full" style={{ backgroundColor: accent }} />
        </div>
      </div>

      <span className="font-mono text-[8.5px] font-bold tracking-[0.12em] text-[#A8A79F] text-center leading-tight">
        {label}
      </span>
      <span className="font-mono text-[10px] font-bold text-[#ECEBE6] tabular-nums">
        {displayValue}
      </span>
    </div>
  );
}

export default function AudioDeckApp({ isActive, perf }: AudioDeckAppProps) {
  const [isPlaying, setIsPlaying] = useState(synthEngine.getIsPlaying());
  const [preset, setPreset] = useState<SynthPresetId>(synthEngine.getPreset());
  const [sourceMode, setSourceMode] = useState<'synth' | 'custom'>(synthEngine.getSourceMode());
  const [customFileName, setCustomFileName] = useState<string | null>(
    synthEngine.getCustomTrackName()
  );
  const [uploadStatus, setUploadStatus] = useState<string | null>(null);
  const [isDraggingFile, setIsDraggingFile] = useState(false);

  const [filterCutoff, setFilterCutoff] = useState(synthEngine.getFilterCutoffNorm());
  const [bassBoost, setBassBoost] = useState(synthEngine.getBassBoostNorm());
  const [shaderWarp, setShaderWarp] = useState(synthEngine.getShaderWarpNorm());

  const spectrumCanvasRef = useRef<HTMLCanvasElement>(null);
  const bassMeterRef = useRef<HTMLDivElement>(null);
  const midMeterRef = useRef<HTMLDivElement>(null);
  const trebleMeterRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // 32-Band Phosphor Spectrum Analyzer + Oscilloscope (zero React re-renders!)
  useEffect(() => {
    if (!isActive) return;
    let rafId = 0;

    const drawSpectrum = () => {
      rafId = window.requestAnimationFrame(drawSpectrum);
      const fft = synthEngine.getFrequencyTelemetry();

      if (bassMeterRef.current) {
        bassMeterRef.current.style.width = `${Math.min(100, Math.round(fft.bass * 92))}%`;
      }
      if (midMeterRef.current) {
        midMeterRef.current.style.width = `${Math.min(100, Math.round(fft.mid * 92))}%`;
      }
      if (trebleMeterRef.current) {
        trebleMeterRef.current.style.width = `${Math.min(100, Math.round(fft.treble * 92))}%`;
      }

      const canvas = spectrumCanvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const targetW = Math.floor(canvas.clientWidth * dpr);
      const targetH = Math.floor(canvas.clientHeight * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      // Subtle OLED gridlines
      ctx.strokeStyle = 'rgba(0, 229, 153, 0.08)';
      ctx.lineWidth = 1;
      for (let g = 1; g < 4; g++) {
        const y = Math.round((h / 4) * g);
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }

      // 32-Band Phosphor Segmented LED Spectrum Analyzer
      const bands = 32;
      const gap = Math.max(2, Math.floor(w * 0.008));
      const barW = Math.max(3, (w - gap * (bands - 1)) / bands);
      const segRows = 10;
      const segGap = 2 * dpr;
      const segH = Math.max(2, (h - segGap * (segRows + 1)) / segRows);

      for (let i = 0; i < bands; i++) {
        const binIdx = Math.min(fft.bins.length - 1, Math.floor(i * 2.5));
        const val = Math.min(1, (fft.bins[binIdx] / 255) * (0.75 + fft.warp * 0.35));
        const litSegs = Math.max(1, Math.round(val * segRows));
        const x = i * (barW + gap);

        for (let s = 0; s < segRows; s++) {
          const y = h - (s + 1) * (segH + segGap);
          const isLit = s < litSegs;
          if (isLit) {
            ctx.fillStyle = s >= segRows - 2 ? '#FF4D00' : s >= segRows - 4 ? '#FFB800' : '#00E599';
          } else {
            ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
          }
          ctx.fillRect(x, y, barW, segH);
        }
      }

      // Crisp waveform trace overlay
      ctx.beginPath();
      ctx.strokeStyle = 'rgba(236, 235, 230, 0.58)';
      ctx.lineWidth = 1.25 * dpr;
      const slice = w / fft.waveform.length;
      for (let i = 0; i < fft.waveform.length; i++) {
        const v = (fft.waveform[i] - 128) / 128;
        const y = h * 0.5 + v * h * 0.34;
        if (i === 0) ctx.moveTo(0, y);
        else ctx.lineTo(i * slice, y);
      }
      ctx.stroke();
    };

    rafId = window.requestAnimationFrame(drawSpectrum);
    return () => window.cancelAnimationFrame(rafId);
  }, [isActive]);

  const handleTogglePlay = () => {
    soundEngine.playToggle(!isPlaying);
    const next = synthEngine.togglePlay();
    setIsPlaying(next);
  };

  const handleSelectPreset = (id: SynthPresetId) => {
    soundEngine.playKeyClick(1.1);
    setPreset(id);
    setSourceMode('synth');
    setUploadStatus(null);
    synthEngine.setPreset(id);
    if (!synthEngine.getIsPlaying()) {
      synthEngine.play();
      setIsPlaying(true);
    }
  };

  const handleFileUpload = async (file: File | undefined) => {
    if (!file) return;
    setUploadStatus('DECODING LOCAL AUDIO STREAM...');
    try {
      const info = await synthEngine.loadCustomFile(file);
      setCustomFileName(info.name);
      setSourceMode('custom');
      setIsPlaying(true);
      setUploadStatus(`LOADED // ${Math.round(info.duration)}s LOOP ACTIVE`);
      soundEngine.playSuccessChime();
    } catch {
      soundEngine.playErrorChime();
      setUploadStatus('ERR: UNSUPPORTED .MP3 / .WAV STREAM');
    }
  };

  const activePresetMeta = SYNTH_PRESETS.find((p) => p.id === preset) || SYNTH_PRESETS[0];
  const cutoffHz = synthEngine.getCutoffHz();
  const cutoffLabel = cutoffHz >= 1000 ? `${(cutoffHz / 1000).toFixed(1)}kHz` : `${cutoffHz}Hz`;
  const bassDb = synthEngine.getBassBoostDb();
  const warpVal = synthEngine.getShaderWarpMultiplier();

  return (
    <div
      className="flex flex-col h-full w-full bg-[#131315] text-[#ECEBE6] overflow-y-auto hw-scroll-dark"
      onDragOver={(e) => {
        e.preventDefault();
        setIsDraggingFile(true);
      }}
      onDragLeave={() => setIsDraggingFile(false)}
      onDrop={(e) => {
        e.preventDefault();
        setIsDraggingFile(false);
        const dropped = e.dataTransfer.files?.[0];
        if (dropped) void handleFileUpload(dropped);
      }}
    >
      {/* Top OP-1 Style OLED Deck Strip */}
      <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 px-3 py-2 bg-[#1A1A1D] border-b border-[#2B2B30] font-mono text-[10px]">
        <div className="flex items-center gap-2 min-w-0">
          <Disc3
            className={`w-3.5 h-3.5 text-[#FF4D00] shrink-0 ${isPlaying ? 'animate-spin' : ''}`}
            style={{ animationDuration: '3.2s' }}
          />
          <span className="font-bold tracking-[0.14em] truncate">
            {sourceMode === 'custom' && customFileName
              ? `FILE // ${customFileName}`
              : `${activePresetMeta.code}. ${activePresetMeta.name}`}
          </span>
        </div>
        <div className="flex items-center gap-2.5 shrink-0">
          <span className="text-[#00E599]">
            {sourceMode === 'custom'
              ? 'LOCAL .MP3/.WAV'
              : `${activePresetMeta.bpm} BPM · ${activePresetMeta.keyLabel}`}
          </span>
          <span
            className={`rounded px-1.5 py-0.5 text-[9px] font-bold ${
              isPlaying ? 'bg-[#FF4D00] text-[#121212]' : 'bg-[#28282D] text-[#8E8D86]'
            }`}
          >
            {isPlaying ? 'DSP LIVE' : 'STANDBY'}
          </span>
        </div>
      </div>

      {/* Main Split: 3D Liquid-Chrome Plasma Orb + OP-1 Tactile Control Surface */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12">
        {/* Left: GLSL Visualizer + 32-Band Phosphor Spectrum */}
        <div className="lg:col-span-7 flex flex-col border-b lg:border-b-0 lg:border-r border-[#29292E] bg-[#0B0B0D]">
          <div className="relative flex-1 min-h-[210px]">
            <WebGLErrorBoundary moduleName="OP-DECK.FM">
              <Canvas
                dpr={perf.dpr}
                frameloop={isActive ? 'always' : 'never'}
                camera={{ position: [0, 0, 4.35], fov: 42 }}
                gl={{ antialias: true, powerPreference: 'high-performance' }}
              >
                <LiquidChromePlasmaOrb perf={perf} />
              </Canvas>
            </WebGLErrorBoundary>

            {/* Real-Time Band VU Meters */}
            <div className="pointer-events-none absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2 font-mono text-[9px]">
              <div className="flex items-center gap-2 rounded bg-[#121214]/82 border border-[#2C2C32] px-2 py-1">
                <span className="text-[#FF4D00]">SUB</span>
                <div className="w-9 h-1.5 bg-[#232327] rounded-full overflow-hidden">
                  <div ref={bassMeterRef} className="h-full bg-[#FF4D00]" style={{ width: '10%' }} />
                </div>
                <span className="text-[#00E599]">MID</span>
                <div className="w-9 h-1.5 bg-[#232327] rounded-full overflow-hidden">
                  <div ref={midMeterRef} className="h-full bg-[#00E599]" style={{ width: '10%' }} />
                </div>
                <span className="text-[#ECEBE6]">HI</span>
                <div className="w-9 h-1.5 bg-[#232327] rounded-full overflow-hidden">
                  <div ref={trebleMeterRef} className="h-full bg-[#ECEBE6]" style={{ width: '10%' }} />
                </div>
              </div>

              <span className="hidden sm:inline-block rounded bg-[#121214]/82 border border-[#2C2C32] px-2 py-1 text-[#9E9D95]">
                FFT 32-BAND // LIQUID CHROME
              </span>
            </div>

            {isDraggingFile && (
              <div className="absolute inset-2 rounded-lg border-2 border-dashed border-[#FF4D00] bg-[#121212]/88 flex items-center justify-center font-mono text-xs font-bold text-[#FF4D00] text-center p-4">
                DROP .MP3 / .WAV FILE TO ROUTE INTO FFT SHADER
              </div>
            )}
          </div>

          {/* 32-Band Phosphor Spectrum Analyzer */}
          <div className="shrink-0 h-24 bg-[#0E0E10] border-t border-[#242429] p-2">
            <canvas ref={spectrumCanvasRef} className="w-full h-full block" />
          </div>
        </div>

        {/* Right: Teenage Engineering OP-1 Style Hardware Deck */}
        <div className="lg:col-span-5 flex flex-col justify-between gap-3 p-3.5 bg-[#18181B]">
          <div className="space-y-2.5">
            {/* Transport + Local Audio Loader */}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleTogglePlay}
                className={`hw-btn flex items-center justify-center gap-2 rounded-lg py-2.5 px-3 font-mono text-xs font-bold tracking-wider border cursor-pointer ${
                  isPlaying
                    ? 'bg-[#ECEBE6] border-[#ECEBE6] text-[#121212]'
                    : 'bg-[#FF4D00] border-[#FF4D00] text-[#121212]'
                }`}
              >
                {isPlaying ? (
                  <Square className="w-3.5 h-3.5 fill-current" />
                ) : (
                  <Play className="w-3.5 h-3.5 fill-current" />
                )}
                {isPlaying ? 'STOP DECK' : 'PLAY SYNTH'}
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="hw-btn flex items-center justify-center gap-1.5 rounded-lg py-2.5 px-3 bg-[#232327] hover:border-[#00E599] border border-[#36363D] font-mono text-[10px] font-bold tracking-wider text-[#ECEBE6] cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5 text-[#00E599]" />
                DROP .MP3/.WAV
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="audio/mpeg,audio/wav,audio/ogg,audio/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  void handleFileUpload(file);
                }}
              />
            </div>

            {uploadStatus && (
              <div className="rounded bg-[#121214] border border-[#2C2C32] px-2.5 py-1.5 font-mono text-[10px] text-[#00E599]">
                {uploadStatus}
              </div>
            )}

            {/* 3 Procedural Web Audio Track Cartridges */}
            <div>
              <div className="flex items-center justify-between mb-1.5 font-mono text-[9px] tracking-[0.16em] text-[#8E8D86]">
                <span className="inline-flex items-center gap-1">
                  <Waves className="w-3 h-3 text-[#FF4D00]" />
                  PROCEDURAL TRACK DECK
                </span>
                <span>WEB AUDIO API</span>
              </div>
              <div className="space-y-1.5">
                {SYNTH_PRESETS.map((item) => {
                  const active = sourceMode === 'synth' && preset === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelectPreset(item.id)}
                      className={`hw-btn w-full text-left rounded-lg border px-2.5 py-2 transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#ECEBE6] border-[#FF4D00] text-[#121212]'
                          : 'bg-[#202024] border-[#303036] text-[#DCDAD2] hover:border-[#55555E]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[10px] font-bold tracking-wider">
                          {item.code}. {item.name}
                        </span>
                        <span
                          className={`h-2 w-2 rounded-full shrink-0 ${
                            active ? 'bg-[#FF4D00] shadow-[0_0_8px_#FF4D00]' : 'bg-[#3C3C42]'
                          }`}
                        />
                      </div>
                      <div
                        className={`font-mono text-[9px] mt-0.5 ${
                          active ? 'text-[#54534D]' : 'text-[#898880]'
                        }`}
                      >
                        {item.subtitle}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* 3 Interactive Draggable Rotary Knobs */}
          <div className="rounded-xl bg-[#121214] border border-[#2B2B31] p-3">
            <div className="flex items-center justify-between mb-2.5 font-mono text-[9px] tracking-[0.16em] text-[#7D7C76]">
              <span>ROTARY ENCODERS</span>
              <span>DRAG ↑↓ / SCROLL</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <RotaryKnob
                label="FILTER CUTOFF"
                value={filterCutoff}
                displayValue={cutoffLabel}
                accent="#00E599"
                onChange={(val) => {
                  setFilterCutoff(val);
                  synthEngine.setFilterCutoff(val);
                }}
              />
              <RotaryKnob
                label="BASS BOOST"
                value={bassBoost}
                displayValue={`${bassDb >= 0 ? '+' : ''}${bassDb.toFixed(1)}dB`}
                accent="#FF4D00"
                onChange={(val) => {
                  setBassBoost(val);
                  synthEngine.setBassBoost(val);
                }}
              />
              <RotaryKnob
                label="SHADER WARP"
                value={shaderWarp}
                displayValue={`${warpVal.toFixed(2)}x`}
                accent="#FFB800"
                onChange={(val) => {
                  setShaderWarp(val);
                  synthEngine.setShaderWarp(val);
                }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
