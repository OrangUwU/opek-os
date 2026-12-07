'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Disc3, Play, Square, Upload, Waves } from 'lucide-react';
import { PerformanceTier } from '@/hooks/usePerformanceTier';
import {
  SYNTH_PRESETS,
  SynthPresetId,
  synthEngine,
} from '@/lib/synthEngine';
import { soundEngine } from '@/lib/soundEngine';
import WebGLErrorBoundary from '@/components/WebGLErrorBoundary';

interface AudioVisualizerAppProps {
  isActive: boolean;
  perf: PerformanceTier;
}

const ORB_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uBass;
  uniform float uMid;
  uniform float uTreble;

  varying vec3 vNormal;
  varying vec3 vWorldPos;
  varying float vDisplacement;

  // Compact 3D procedural trigonometric noise for smooth liquid-chrome folding
  float liquidNoise(vec3 p) {
    float a = sin(p.x * 2.2 + uTime * 1.1) * cos(p.y * 2.4 - uTime * 0.9) * sin(p.z * 2.1 + uTime * 0.7);
    float b = sin(p.x * 4.7 - uTime * 1.9 + p.z * 3.1) * cos(p.y * 4.3 + uTime * 1.6) * 0.45;
    float c = cos((p.x + p.y + p.z) * 6.5 - uTime * 2.8) * 0.2;
    return a + b + c;
  }

  void main() {
    vec3 dir = normalize(position);
    float n = liquidNoise(dir * (1.25 + uMid * 0.85));
    float spike = sin(dir.y * 9.0 + uTime * 3.2) * cos(dir.x * 8.0 - uTime * 2.5) * uTreble * 0.16;
    float disp = n * (0.14 + uBass * 0.42) + spike;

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

  varying vec3 vNormal;
  varying vec3 vWorldPos;
  varying float vDisplacement;

  void main() {
    // Recompute crisp faceted/liquid normal via screen-space derivatives
    vec3 dpdx = dFdx(vWorldPos);
    vec3 dpdy = dFdy(vWorldPos);
    vec3 geoNormal = normalize(cross(dpdx, dpdy));
    vec3 N = normalize(mix(normalize(vNormal), geoNormal, 0.72));
    vec3 V = normalize(cameraPosition - vWorldPos);
    vec3 R = reflect(-V, N);

    // Procedural studio chrome reflection bands
    float studioHorizon = smoothstep(-0.25, 0.35, R.y);
    float lightStrip1 = pow(max(dot(R, normalize(vec3(0.6, 0.8, 0.4))), 0.0), 14.0);
    float lightStrip2 = pow(max(dot(R, normalize(vec3(-0.7, -0.2, 0.7))), 0.0), 10.0);

    vec3 darkChrome = vec3(0.08, 0.09, 0.11);
    vec3 brightChrome = vec3(0.86, 0.87, 0.84);
    vec3 chrome = mix(darkChrome, brightChrome, studioHorizon * 0.82);

    // Safety Orange bass energy + Phosphor Green treble sheen
    float fresnel = pow(1.0 - max(dot(N, V), 0.0), 2.8);
    vec3 orangeAccent = vec3(1.0, 0.30, 0.0);
    vec3 phosphorAccent = vec3(0.0, 0.90, 0.60);

    vec3 col = chrome;
    col += vec3(1.0, 0.96, 0.90) * lightStrip1 * (0.9 + uTreble * 0.6);
    col += phosphorAccent * lightStrip2 * (0.35 + uMid * 0.9);
    col += orangeAccent * fresnel * (0.55 + uBass * 1.45);
    col += orangeAccent * smoothstep(0.12, 0.42, vDisplacement) * (0.25 + uBass * 0.7);

    gl_FragColor = vec4(col, 1.0);
  }
`;

function LiquidChromeOrb({ perf }: { perf: PerformanceTier }) {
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
      },
    });

    const torus = new THREE.TorusGeometry(1.88, 0.014, 12, 96);
    const rMatA = new THREE.MeshBasicMaterial({
      color: '#FF4D00',
      transparent: true,
      opacity: 0.7,
    });
    const rMatB = new THREE.MeshBasicMaterial({
      color: '#00E599',
      transparent: true,
      opacity: 0.55,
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

    if (orbRef.current) {
      orbRef.current.rotation.y += dt * (0.28 + fft.mid * 0.65);
      orbRef.current.rotation.x = Math.sin(t * 0.5) * 0.25;
      const scale = 1 + fft.bass * 0.14;
      orbRef.current.scale.setScalar(scale);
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
      <color attach="background" args={['#0C0C0D']} />
      <mesh ref={orbRef} geometry={orbGeo} material={orbMat} />
      <mesh ref={ringARef} geometry={ringGeo} material={ringMatA} />
      <mesh ref={ringBRef} geometry={ringGeo} material={ringMatB} />
    </>
  );
}

interface RotaryDialProps {
  label: string;
  value: number; // 0..1
  displayValue: string;
  accent: string;
  onChange: (next: number) => void;
}

function RotaryDial({ label, value, displayValue, accent, onChange }: RotaryDialProps) {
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
    if (Math.abs(clamped - dragRef.current.lastTick) >= 0.07) {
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
          onChange(0.5);
        }}
        title="Drag vertically or scroll to adjust (double-click to reset)"
        className="relative w-14 h-14 flex items-center justify-center cursor-ns-resize touch-none"
      >
        {/* Radial Track SVG */}
        <svg viewBox="0 0 56 56" className="absolute inset-0 w-full h-full -rotate-[225deg]">
          <circle
            cx="28"
            cy="28"
            r="22"
            fill="none"
            stroke="#2B2B2B"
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

        {/* Machined Aluminum Rotary Knob */}
        <div
          style={{ transform: `rotate(${angleDeg}deg)` }}
          className="relative w-9 h-9 rounded-full bg-gradient-to-b from-[#ECEBE6] to-[#C8C5BA] border border-[#121212] shadow-[0_3px_8px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.9)] flex items-start justify-center pt-1"
        >
          <span
            className="w-1 h-2.5 rounded-full"
            style={{ backgroundColor: accent }}
          />
        </div>
      </div>

      <span className="font-mono text-[9px] font-bold tracking-[0.14em] text-[#A8A79F]">
        {label}
      </span>
      <span className="font-mono text-[10px] font-bold text-[#ECEBE6] tabular-nums">
        {displayValue}
      </span>
    </div>
  );
}

export default function AudioVisualizerApp({ isActive, perf }: AudioVisualizerAppProps) {
  const [isPlaying, setIsPlaying] = useState(synthEngine.getIsPlaying());
  const [preset, setPreset] = useState<SynthPresetId>(synthEngine.getPreset());
  const [sourceMode, setSourceMode] = useState<'synth' | 'custom'>(synthEngine.getSourceMode());
  const [customFileName, setCustomFileName] = useState<string | null>(
    synthEngine.getCustomTrackName()
  );
  const [uploadStatus, setUploadStatus] = useState<string | null>(null);
  const [isDraggingFile, setIsDraggingFile] = useState(false);

  const [bass, setBass] = useState(0.55);
  const [reverb, setReverb] = useState(0.35);
  const [shaderGain, setShaderGain] = useState(0.6);

  const spectrumCanvasRef = useRef<HTMLCanvasElement>(null);
  const bassMeterRef = useRef<HTMLDivElement>(null);
  const midMeterRef = useRef<HTMLDivElement>(null);
  const trebleMeterRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Sync spectrum canvas + LED VU meters directly via rAF (zero React re-renders!)
  useEffect(() => {
    if (!isActive) return;
    let rafId = 0;

    const drawSpectrum = () => {
      rafId = window.requestAnimationFrame(drawSpectrum);
      const fft = synthEngine.getFrequencyTelemetry();

      // Update dB band meters via DOM refs
      if (bassMeterRef.current) {
        bassMeterRef.current.style.width = `${Math.min(100, Math.round(fft.bass * 95))}%`;
      }
      if (midMeterRef.current) {
        midMeterRef.current.style.width = `${Math.min(100, Math.round(fft.mid * 95))}%`;
      }
      if (trebleMeterRef.current) {
        trebleMeterRef.current.style.width = `${Math.min(100, Math.round(fft.treble * 95))}%`;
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

      // Subtle hardware gridlines
      ctx.strokeStyle = 'rgba(255,255,255,0.06)';
      ctx.lineWidth = 1;
      for (let g = 1; g < 4; g++) {
        const y = Math.round((h / 4) * g);
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }

      // 44 kinetic FFT spectrum bars
      const bars = 44;
      const gap = Math.max(2, Math.floor(w * 0.005));
      const barW = Math.max(2, (w - gap * (bars - 1)) / bars);
      const gainMult = synthEngine.getShaderGainMultiplier();

      for (let i = 0; i < bars; i++) {
        const binIdx = Math.min(fft.bins.length - 1, Math.floor(i * 1.8));
        const raw = (fft.bins[binIdx] / 255) * gainMult;
        const barH = Math.max(3 * dpr, Math.min(h - 4, raw * h * 0.92));
        const x = i * (barW + gap);
        const y = h - barH;

        ctx.fillStyle = i < 10 ? '#FF4D00' : i < 28 ? '#00E599' : '#ECEBE6';
        ctx.fillRect(x, y, barW, barH);
      }

      // Crisp waveform oscilloscope trace overlay
      ctx.beginPath();
      ctx.strokeStyle = 'rgba(255, 184, 0, 0.72)';
      ctx.lineWidth = 1.4 * dpr;
      const slice = w / fft.waveform.length;
      for (let i = 0; i < fft.waveform.length; i++) {
        const v = (fft.waveform[i] - 128) / 128;
        const y = h * 0.5 + v * h * 0.36;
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
    setUploadStatus('DECODING AUDIO STREAM...');
    try {
      const info = await synthEngine.loadCustomFile(file);
      setCustomFileName(info.name);
      setSourceMode('custom');
      setIsPlaying(true);
      setUploadStatus(`LOADED // ${Math.round(info.duration)}s LOOP`);
      soundEngine.playTelemetryPing();
    } catch {
      setUploadStatus('ERR: UNSUPPORTED AUDIO FORMAT');
    }
  };

  const activePresetMeta = SYNTH_PRESETS.find((p) => p.id === preset) || SYNTH_PRESETS[0];

  return (
    <div
      className="flex flex-col h-full w-full bg-[#131314] text-[#ECEBE6] overflow-y-auto hw-scroll-dark"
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
      <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 px-3 py-2 bg-[#1A1A1C] border-b border-[#2B2B2E] font-mono text-[10px]">
        <div className="flex items-center gap-2 min-w-0">
          <Disc3
            className={`w-3.5 h-3.5 text-[#FF4D00] shrink-0 ${isPlaying ? 'animate-spin' : ''}`}
            style={{ animationDuration: '3.2s' }}
          />
          <span className="font-bold tracking-[0.14em] truncate">
            {sourceMode === 'custom' && customFileName
              ? `FILE // ${customFileName}`
              : activePresetMeta.name}
          </span>
        </div>
        <div className="flex items-center gap-2.5 shrink-0">
          <span className="text-[#00E599]">
            {sourceMode === 'custom' ? 'CUSTOM WAV/MP3' : `${activePresetMeta.bpm} BPM · ${activePresetMeta.keyLabel}`}
          </span>
          <span
            className={`rounded px-1.5 py-0.5 text-[9px] font-bold ${
              isPlaying
                ? 'bg-[#FF4D00] text-[#121212]'
                : 'bg-[#28282B] text-[#8E8D86]'
            }`}
          >
            {isPlaying ? 'DSP LIVE' : 'STANDBY'}
          </span>
        </div>
      </div>

      {/* Main Split: 3D Liquid-Chrome GLSL Visualizer + Hardware Control Deck */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12">
        {/* Left: GLSL Visualizer + Kinetic Spectrum Bar Bay */}
        <div className="lg:col-span-7 flex flex-col border-b lg:border-b-0 lg:border-r border-[#29292C] bg-[#0C0C0D]">
          <div className="relative flex-1 min-h-[210px]">
            <WebGLErrorBoundary moduleName="SYNTH-DECK.FM">
              <Canvas
                dpr={perf.dpr}
                frameloop={isActive ? 'always' : 'never'}
                camera={{ position: [0, 0, 4.35], fov: 42 }}
                gl={{ antialias: true, powerPreference: 'high-performance' }}
              >
                <LiquidChromeOrb perf={perf} />
              </Canvas>
            </WebGLErrorBoundary>

            {/* Overlay Band Telemetry Meters */}
            <div className="pointer-events-none absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2 font-mono text-[9px]">
              <div className="flex items-center gap-2 rounded bg-[#121212]/80 border border-[#2C2C2E] px-2 py-1">
                <span className="text-[#FF4D00]">LOW</span>
                <div className="w-10 h-1.5 bg-[#232325] rounded-full overflow-hidden">
                  <div ref={bassMeterRef} className="h-full bg-[#FF4D00]" style={{ width: '10%' }} />
                </div>
                <span className="text-[#00E599]">MID</span>
                <div className="w-10 h-1.5 bg-[#232325] rounded-full overflow-hidden">
                  <div ref={midMeterRef} className="h-full bg-[#00E599]" style={{ width: '10%' }} />
                </div>
                <span className="text-[#ECEBE6]">HI</span>
                <div className="w-10 h-1.5 bg-[#232325] rounded-full overflow-hidden">
                  <div ref={trebleMeterRef} className="h-full bg-[#ECEBE6]" style={{ width: '10%' }} />
                </div>
              </div>

              <span className="hidden sm:inline-block rounded bg-[#121212]/80 border border-[#2C2C2E] px-2 py-1 text-[#9E9D95]">
                FFT 256 // GLSL RAY-CHROME
              </span>
            </div>

            {isDraggingFile && (
              <div className="absolute inset-2 rounded-lg border-2 border-dashed border-[#FF4D00] bg-[#121212]/85 flex items-center justify-center font-mono text-xs font-bold text-[#FF4D00]">
                DROP .MP3 / .WAV TO ROUTE INTO FFT SHADER
              </div>
            )}
          </div>

          {/* Kinetic 44-Band Spectrum + Oscilloscope Canvas */}
          <div className="shrink-0 h-20 bg-[#101012] border-t border-[#242427] p-2">
            <canvas ref={spectrumCanvasRef} className="w-full h-full block" />
          </div>
        </div>

        {/* Right: Teenage Engineering OP-1 Style Tactile Control Surface */}
        <div className="lg:col-span-5 flex flex-col justify-between gap-3 p-3.5 bg-[#18181A]">
          {/* Transport + Upload Bar */}
          <div className="space-y-2.5">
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
                {isPlaying ? <Square className="w-3.5 h-3.5 fill-current" /> : <Play className="w-3.5 h-3.5 fill-current" />}
                {isPlaying ? 'STOP DECK' : 'PLAY SYNTH'}
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="hw-btn flex items-center justify-center gap-1.5 rounded-lg py-2.5 px-3 bg-[#232326] hover:border-[#00E599] border border-[#36363A] font-mono text-[10px] font-bold tracking-wider text-[#ECEBE6] cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5 text-[#00E599]" />
                LOAD .MP3/.WAV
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
              <div className="rounded bg-[#121214] border border-[#2C2C30] px-2.5 py-1.5 font-mono text-[10px] text-[#00E599]">
                {uploadStatus}
              </div>
            )}

            {/* Procedural Synth Preset Chiclet Bank */}
            <div>
              <div className="flex items-center justify-between mb-1.5 font-mono text-[9px] tracking-[0.16em] text-[#8E8D86]">
                <span className="inline-flex items-center gap-1">
                  <Waves className="w-3 h-3 text-[#FF4D00]" />
                  PROCEDURAL DSP PRESETS
                </span>
                <span>ZERO EXTERNAL MP3</span>
              </div>
              <div className="space-y-1.5">
                {SYNTH_PRESETS.map((item, idx) => {
                  const active = sourceMode === 'synth' && preset === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelectPreset(item.id)}
                      className={`hw-btn w-full text-left rounded-lg border px-2.5 py-2 transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#ECEBE6] border-[#FF4D00] text-[#121212]'
                          : 'bg-[#202023] border-[#303034] text-[#DCDAD2] hover:border-[#55555A]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[10px] font-bold tracking-wider">
                          0{idx + 1} // {item.name}
                        </span>
                        <span
                          className={`h-2 w-2 rounded-full ${
                            active
                              ? 'bg-[#FF4D00] shadow-[0_0_8px_#FF4D00]'
                              : 'bg-[#3C3C40]'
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

          {/* 3 Machined Hardware Rotary Encoders */}
          <div className="rounded-xl bg-[#121214] border border-[#2B2B2E] p-3">
            <div className="flex items-center justify-between mb-2.5 font-mono text-[9px] tracking-[0.16em] text-[#7D7C76]">
              <span>DSP ROTARY ENCODERS</span>
              <span>DRAG ↑↓</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <RotaryDial
                label="BASS"
                value={bass}
                displayValue={`${(-6 + bass * 20 >= 0 ? '+' : '')}${(-6 + bass * 20).toFixed(1)}dB`}
                accent="#FF4D00"
                onChange={(val) => {
                  setBass(val);
                  synthEngine.setBass(val);
                }}
              />
              <RotaryDial
                label="REVERB"
                value={reverb}
                displayValue={`${Math.round(reverb * 100)}%`}
                accent="#00E599"
                onChange={(val) => {
                  setReverb(val);
                  synthEngine.setReverb(val);
                }}
              />
              <RotaryDial
                label="SHADER"
                value={shaderGain}
                displayValue={`${(0.45 + shaderGain * 1.95).toFixed(2)}x`}
                accent="#FFB800"
                onChange={(val) => {
                  setShaderGain(val);
                  synthEngine.setShaderGain(val);
                }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
