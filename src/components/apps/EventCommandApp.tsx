'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import {
  CheckSquare,
  Clock,
  Download,
  Printer,
  QrCode,
  Radio,
  Sparkles,
  Square,
  Zap,
} from 'lucide-react';
import { PerformanceTier } from '@/hooks/usePerformanceTier';
import { soundEngine } from '@/lib/soundEngine';
import WebGLErrorBoundary from '@/components/WebGLErrorBoundary';

interface EventCommandAppProps {
  isActive: boolean;
  perf: PerformanceTier;
}

type StageLightingMode = 'headliner' | 'amber' | 'strobe' | 'soundcheck' | 'blackout';

interface LightingCueSpec {
  id: StageLightingMode;
  label: string;
  primary: string;
  secondary: string;
  sweepSpeed: number;
  strobeHz: number;
}

const LIGHTING_CUES: Record<StageLightingMode, LightingCueSpec> = {
  headliner: {
    id: 'headliner',
    label: 'HEADLINER ORANGE',
    primary: '#FF4D00',
    secondary: '#00E599',
    sweepSpeed: 1.4,
    strobeHz: 0,
  },
  amber: {
    id: 'amber',
    label: 'WARM AMBER',
    primary: '#FFB800',
    secondary: '#FF6A00',
    sweepSpeed: 0.75,
    strobeHz: 0,
  },
  strobe: {
    id: 'strobe',
    label: 'BOILER STROBE',
    primary: '#FFFFFF',
    secondary: '#FF4D00',
    sweepSpeed: 2.8,
    strobeHz: 7.5,
  },
  soundcheck: {
    id: 'soundcheck',
    label: 'SOUNDCHECK CYAN',
    primary: '#00E599',
    secondary: '#38BDF8',
    sweepSpeed: 0.5,
    strobeHz: 0,
  },
  blackout: {
    id: 'blackout',
    label: 'BLACKOUT',
    primary: '#1E1E1E',
    secondary: '#FF4D00',
    sweepSpeed: 0.1,
    strobeHz: 0,
  },
};

interface RundownCue {
  id: string;
  time: string;
  title: string;
  dept: string;
  cueMode: StageLightingMode;
  status: string;
}

const RUNDOWN_CUES: RundownCue[] = [
  {
    id: 'c1',
    time: '15:30 WIB',
    title: 'FOH Line-Array, Wedge Monitors & DMX Truss Soundcheck',
    dept: 'AUDIO + LIGHTING',
    cueMode: 'soundcheck',
    status: 'LOCKED',
  },
  {
    id: 'c2',
    time: '17:00 WIB',
    title: 'Open Gate — AVELORA GPGNSS XLI / Dies Natalis ke-53',
    dept: 'CROWD + TICKETING',
    cueMode: 'amber',
    status: 'READY',
  },
  {
    id: 'c3',
    time: '19:15 WIB',
    title: 'Opening Showcase & SMAN 1 Giri Band Performances',
    dept: 'STAGE OPS',
    cueMode: 'amber',
    status: 'STANDBY',
  },
  {
    id: 'c4',
    time: '20:45 WIB',
    title: 'Guest Star Green-Room Escort & Pre-Drop Blackout',
    dept: 'GUEST STAR COORD',
    cueMode: 'blackout',
    status: 'PRIORITY',
  },
  {
    id: 'c5',
    time: '21:00 WIB',
    title: 'HEADLINER ENTRY — Full Volumetric Truss Beam Sweep',
    dept: 'SHOWCALLER',
    cueMode: 'headliner',
    status: 'LIVE CUE',
  },
  {
    id: 'c6',
    time: '22:15 WIB',
    title: 'Closing Anthem — Boiler Strobe Finale',
    dept: 'FULL PRODUCTION',
    cueMode: 'strobe',
    status: 'ENCORE',
  },
];

interface LogisticsTask {
  id: string;
  category: string;
  label: string;
  done: boolean;
}

const INITIAL_LOGISTICS: LogisticsTask[] = [
  {
    id: 'l1',
    category: 'HOSPITALITY',
    label: 'Guest Star rider verified — chilled hydration, catering & green-room acoustic isolation',
    done: true,
  },
  {
    id: 'l2',
    category: 'FOH PATCH',
    label: '32-ch digital snake input list + wireless IEM frequencies cleared with FOH engineer',
    done: true,
  },
  {
    id: 'l3',
    category: 'TRANSPORT',
    label: 'Artist shuttle convoy ETA synchronized with Banyuwangi perimeter escort crew',
    done: true,
  },
  {
    id: 'l4',
    category: 'STAGE SAFETY',
    label: 'Aluminum box-truss ballast check & barricaded FOH-to-backstage sterile lane confirmed',
    done: false,
  },
  {
    id: 'l5',
    category: 'CREDENTIALS',
    label: 'All-Access VIP lanyards & QR scan gates verified for Dies Natalis ke-53 ops team',
    done: false,
  },
];

const ROLE_PRESETS = [
  'GUEST STAR',
  'ALL ACCESS // OPS',
  'FOH ENGINEER',
  'STAGE MANAGER',
  'PRESS / MEDIA',
];

const BACKDROP_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const BACKDROP_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform vec3 uPrimary;
  uniform vec3 uSecondary;
  uniform float uPower;
  varying vec2 vUv;

  void main() {
    vec2 uv = vUv * 2.0 - 1.0;
    float scan = sin(vUv.y * 55.0 - uTime * 4.5) * 0.5 + 0.5;
    float wave = sin(uv.x * 6.0 + uTime * 2.2) * cos(uv.y * 4.0 - uTime * 1.6);
    float ring = smoothstep(0.06, 0.0, abs(length(uv * vec2(1.6, 1.0)) - (0.35 + mod(uTime * 0.45, 0.9))));
    float grid = step(0.94, fract(vUv.x * 16.0)) + step(0.92, fract(vUv.y * 8.0));

    vec3 col = mix(vec3(0.04), uPrimary, clamp(wave * 0.35 + 0.25, 0.0, 1.0) * 0.45);
    col += uSecondary * ring * 0.85;
    col += uPrimary * clamp(grid, 0.0, 1.0) * 0.28;
    col *= (0.72 + scan * 0.28) * uPower;
    gl_FragColor = vec4(col, 1.0);
  }
`;

function StageTrussScene({ lightingMode }: { lightingMode: StageLightingMode }) {
  const beamRefs = useRef<(THREE.Group | null)[]>([]);
  const beamMatsRef = useRef<THREE.MeshBasicMaterial[]>([]);
  const stageLightRef = useRef<THREE.PointLight>(null);

  const spec = LIGHTING_CUES[lightingMode];

  const { beamGeo, backdropGeo, backdropMat, trussMat, deckMat } = useMemo(() => {
    const cone = new THREE.ConeGeometry(1.15, 5.4, 24, 1, true);
    cone.translate(0, -2.7, 0);

    const screenGeo = new THREE.PlaneGeometry(5.2, 2.35);
    const screenMat = new THREE.ShaderMaterial({
      vertexShader: BACKDROP_VERTEX,
      fragmentShader: BACKDROP_FRAGMENT,
      uniforms: {
        uTime: { value: 0 },
        uPrimary: { value: new THREE.Color('#FF4D00') },
        uSecondary: { value: new THREE.Color('#00E599') },
        uPower: { value: 1 },
      },
    });

    const aluMat = new THREE.MeshStandardMaterial({
      color: '#B6B4AB',
      metalness: 0.78,
      roughness: 0.32,
    });
    const floorMat = new THREE.MeshStandardMaterial({
      color: '#171719',
      metalness: 0.35,
      roughness: 0.55,
    });

    return {
      beamGeo: cone,
      backdropGeo: screenGeo,
      backdropMat: screenMat,
      trussMat: aluMat,
      deckMat: floorMat,
    };
  }, []);

  const beamMaterials = useMemo(() => {
    const mats = Array.from({ length: 6 }, () =>
      new THREE.MeshBasicMaterial({
        color: '#FF4D00',
        transparent: true,
        opacity: 0.22,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    beamMatsRef.current = mats;
    return mats;
  }, []);

  useEffect(() => {
    return () => {
      beamGeo.dispose();
      backdropGeo.dispose();
      backdropMat.dispose();
      trussMat.dispose();
      deckMat.dispose();
      beamMaterials.forEach((m) => m.dispose());
    };
  }, [beamGeo, backdropGeo, backdropMat, trussMat, deckMat, beamMaterials]);

  const primaryColor = useMemo(() => new THREE.Color(), []);
  const secondaryColor = useMemo(() => new THREE.Color(), []);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const isBlackout = lightingMode === 'blackout';

    primaryColor.set(spec.primary);
    secondaryColor.set(spec.secondary);

    const strobeGate =
      spec.strobeHz > 0 ? (Math.sin(t * Math.PI * 2 * spec.strobeHz) > -0.15 ? 1 : 0.08) : 1;
    const power = isBlackout ? 0.06 : strobeGate;

    backdropMat.uniforms.uTime.value = t;
    backdropMat.uniforms.uPrimary.value.copy(primaryColor);
    backdropMat.uniforms.uSecondary.value.copy(secondaryColor);
    backdropMat.uniforms.uPower.value = power;

    if (stageLightRef.current) {
      stageLightRef.current.color.copy(primaryColor);
      stageLightRef.current.intensity = isBlackout ? 0.2 : 3.2 * power;
    }

    beamRefs.current.forEach((group, idx) => {
      if (!group) return;
      const phase = idx * 0.9;
      group.rotation.z = Math.sin(t * spec.sweepSpeed + phase) * 0.42;
      group.rotation.x = 0.22 + Math.cos(t * spec.sweepSpeed * 0.7 + phase) * 0.24;

      const mat = beamMatsRef.current[idx];
      if (mat) {
        mat.color.copy(idx % 2 === 0 ? primaryColor : secondaryColor);
        mat.opacity = isBlackout ? 0.015 : (0.16 + Math.sin(t * 2.4 + idx) * 0.04) * power;
      }
    });
  });

  const beamXPositions = [-2.5, -1.5, -0.5, 0.5, 1.5, 2.5];

  return (
    <>
      <color attach="background" args={['#09090B']} />
      <fog attach="fog" args={['#09090B', 7, 19]} />

      <ambientLight intensity={0.35} />
      <directionalLight position={[4, 6, 5]} intensity={0.75} color="#ECEBE6" />
      <pointLight ref={stageLightRef} position={[0, 2.8, 0.5]} intensity={3} distance={11} />

      <gridHelper args={[16, 24, '#2A2A2D', '#18181A']} position={[0, -0.01, 0]} />

      {/* Main Stage Deck + Safety-Orange Front LED Lip */}
      <mesh position={[0, 0.28, 0]} material={deckMat}>
        <boxGeometry args={[6.8, 0.56, 4.0]} />
      </mesh>
      <mesh position={[0, 0.55, 2.01]}>
        <boxGeometry args={[6.8, 0.05, 0.04]} />
        <meshBasicMaterial color={lightingMode === 'blackout' ? '#331100' : '#FF4D00'} />
      </mesh>

      {/* Center Guest Star / Headliner Riser */}
      <mesh position={[0, 0.86, 0.25]} material={deckMat}>
        <boxGeometry args={[2.1, 0.62, 1.15]} />
      </mesh>
      <mesh position={[0, 1.16, 0.84]}>
        <boxGeometry args={[2.0, 0.05, 0.04]} />
        <meshBasicMaterial color="#00E599" />
      </mesh>

      {/* 4 Stage Wedge Monitors */}
      {[-1.9, -0.8, 0.8, 1.9].map((x) => (
        <mesh key={x} position={[x, 0.68, 1.6]} rotation={[-0.45, 0, 0]} material={deckMat}>
          <boxGeometry args={[0.52, 0.22, 0.35]} />
        </mesh>
      ))}

      {/* Aluminum Box-Truss Rig */}
      {[
        [-3.2, 2.25, -1.7],
        [3.2, 2.25, -1.7],
        [-3.2, 2.25, 1.7],
        [3.2, 2.25, 1.7],
      ].map(([x, y, z], i) => (
        <mesh key={i} position={[x, y, z]} material={trussMat}>
          <boxGeometry args={[0.18, 4.5, 0.18]} />
        </mesh>
      ))}
      <mesh position={[0, 4.42, 1.7]} material={trussMat}>
        <boxGeometry args={[6.6, 0.18, 0.18]} />
      </mesh>
      <mesh position={[0, 4.42, -1.7]} material={trussMat}>
        <boxGeometry args={[6.6, 0.18, 0.18]} />
      </mesh>
      <mesh position={[-3.2, 4.42, 0]} material={trussMat}>
        <boxGeometry args={[0.18, 0.18, 3.5]} />
      </mesh>
      <mesh position={[3.2, 4.42, 0]} material={trussMat}>
        <boxGeometry args={[0.18, 0.18, 3.5]} />
      </mesh>

      {/* Backstage Reactive GLSL LED Screen */}
      <mesh position={[0, 2.2, -1.62]} geometry={backdropGeo} material={backdropMat} />

      {/* 6 Volumetric Moving-Head Spotlight Beams */}
      {beamXPositions.map((bx, idx) => (
        <group
          key={bx}
          position={[bx, 4.3, idx % 2 === 0 ? 1.55 : -1.35]}
          ref={(el) => {
            beamRefs.current[idx] = el;
          }}
        >
          <mesh>
            <boxGeometry args={[0.2, 0.2, 0.2]} />
            <meshStandardMaterial color="#1E1E20" metalness={0.6} roughness={0.4} />
          </mesh>
          <mesh geometry={beamGeo} material={beamMaterials[idx]} />
        </group>
      ))}

      <OrbitControls
        enableDamping
        dampingFactor={0.07}
        target={[0, 1.6, 0]}
        minDistance={4.2}
        maxDistance={12}
        maxPolarAngle={Math.PI * 0.48}
      />
    </>
  );
}

function buildQrMatrix(seedStr: string): boolean[][] {
  const size = 17;
  const grid: boolean[][] = Array.from({ length: size }, () => Array(size).fill(false));

  const placeFinder = (ox: number, oy: number) => {
    for (let y = 0; y < 5; y++) {
      for (let x = 0; x < 5; x++) {
        const border = x === 0 || y === 0 || x === 4 || y === 4;
        const center = x === 2 && y === 2;
        grid[oy + y][ox + x] = border || center;
      }
    }
  };
  placeFinder(0, 0);
  placeFinder(size - 5, 0);
  placeFinder(0, size - 5);

  let hash = 2166136261;
  const normalized = (seedStr || 'OPEK-AVELORA').toUpperCase();
  for (let i = 0; i < normalized.length; i++) {
    hash ^= normalized.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const inFinder =
        (x < 6 && y < 6) || (x >= size - 6 && y < 6) || (x < 6 && y >= size - 6);
      if (inFinder) continue;
      hash ^= (x * 31 + y * 17) & 0xff;
      hash = Math.imul(hash, 16777619);
      grid[y][x] = (hash >>> 0) % 100 > 46;
    }
  }
  return grid;
}

export default function EventCommandApp({ isActive, perf }: EventCommandAppProps) {
  const [tab, setTab] = useState<'rundown' | 'logistics' | 'pass'>('rundown');
  const [lightingMode, setLightingMode] = useState<StageLightingMode>('headliner');
  const [activeCueId, setActiveCueId] = useState<string>('c5');
  const [tasks, setTasks] = useState<LogisticsTask[]>(INITIAL_LOGISTICS);

  // Interactive Custom Backstage VIP Pass Generator State
  const [guestName, setGuestName] = useState('TAUFIQ // OPEK');
  const [guestRole, setGuestRole] = useState('ALL ACCESS // OPS');

  const serialCode = useMemo(() => {
    const clean = (guestName || 'GUEST').replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 6);
    let sum = 0;
    for (let i = 0; i < clean.length; i++) sum += clean.charCodeAt(i) * (i + 7);
    return `AVL-53-${clean || 'OPK'}-${String(100 + (sum % 899))}`;
  }, [guestName]);

  const qrMatrix = useMemo(
    () => buildQrMatrix(`${guestName}|${guestRole}|${serialCode}`),
    [guestName, guestRole, serialCode]
  );

  const barcodeBars = useMemo(() => {
    const bars: number[] = [];
    const src = serialCode + guestRole;
    for (let i = 0; i < 34; i++) {
      const ch = src.charCodeAt(i % src.length);
      bars.push(((ch + i * 13) % 3) + 1);
    }
    return bars;
  }, [serialCode, guestRole]);

  const completedTasks = tasks.filter((t) => t.done).length;

  const renderBadgeDataUrl = (): string | null => {
    const canvas = document.createElement('canvas');
    canvas.width = 720;
    canvas.height = 1040;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    ctx.fillStyle = '#ECEBE6';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = '#121212';
    ctx.lineWidth = 14;
    ctx.strokeRect(20, 20, 680, 1000);

    // Lanyard cutout
    ctx.fillStyle = '#121212';
    ctx.beginPath();
    ctx.roundRect(280, 48, 160, 22, 11);
    ctx.fill();

    // Header
    ctx.fillStyle = '#121212';
    ctx.fillRect(44, 96, 632, 175);

    ctx.fillStyle = '#FF4D00';
    ctx.font = '700 22px monospace';
    ctx.fillText('AVELORA GPGNSS XLI // DIES NATALIS KE-53', 72, 146);

    ctx.fillStyle = '#ECEBE6';
    ctx.font = '700 44px sans-serif';
    ctx.fillText('BACKSTAGE VIP PASS', 72, 206);

    ctx.fillStyle = '#00E599';
    ctx.font = '700 20px monospace';
    ctx.fillText('SMAN 1 GIRI BANYUWANGI · STAGE COMMAND', 72, 246);

    // Role Banner
    ctx.fillStyle = '#FF4D00';
    ctx.fillRect(44, 292, 632, 64);
    ctx.fillStyle = '#121212';
    ctx.font = '700 28px monospace';
    ctx.fillText((guestRole.trim() || 'VIP ACCESS').toUpperCase().slice(0, 24), 72, 334);

    // Name
    ctx.fillStyle = '#6E6C64';
    ctx.font = '700 18px monospace';
    ctx.fillText('CREDENTIAL HOLDER', 52, 412);

    ctx.fillStyle = '#121212';
    ctx.font = '700 42px sans-serif';
    ctx.fillText((guestName.trim() || 'VIP OPERATOR').toUpperCase().slice(0, 22), 52, 464);

    ctx.fillStyle = '#C8C5BA';
    ctx.fillRect(44, 496, 632, 3);

    // QR Code Matrix
    const qrBoxSize = 260;
    const qrX = 56;
    const qrY = 532;
    ctx.fillStyle = '#121212';
    ctx.fillRect(qrX - 12, qrY - 12, qrBoxSize + 24, qrBoxSize + 24);
    ctx.fillStyle = '#ECEBE6';
    ctx.fillRect(qrX, qrY, qrBoxSize, qrBoxSize);

    const cell = qrBoxSize / qrMatrix.length;
    ctx.fillStyle = '#121212';
    qrMatrix.forEach((row, ry) => {
      row.forEach((filled, rx) => {
        if (filled) {
          ctx.fillRect(qrX + rx * cell, qrY + ry * cell, Math.ceil(cell), Math.ceil(cell));
        }
      });
    });

    // Metadata
    ctx.fillStyle = '#6E6C64';
    ctx.font = '700 16px monospace';
    ctx.fillText('PASS SERIAL', 360, 560);
    ctx.fillStyle = '#121212';
    ctx.font = '700 24px monospace';
    ctx.fillText(serialCode, 360, 594);

    ctx.fillStyle = '#6E6C64';
    ctx.font = '700 16px monospace';
    ctx.fillText('GUEST STAR COORD', 360, 652);
    ctx.fillStyle = '#121212';
    ctx.font = '700 20px monospace';
    ctx.fillText('TAUFIQ // OPEK', 360, 684);

    ctx.fillStyle = '#6E6C64';
    ctx.font = '700 16px monospace';
    ctx.fillText('CLEARANCE ZONES', 360, 742);
    ctx.fillStyle = '#FF4D00';
    ctx.font = '700 21px monospace';
    ctx.fillText('FOH · STAGE · GREEN RM', 360, 774);

    // Barcode Footer
    let bx = 56;
    const by = 856;
    ctx.fillStyle = '#121212';
    barcodeBars.forEach((widthUnit, idx) => {
      const w = widthUnit * 5.2;
      if (idx % 2 === 0) {
        ctx.fillRect(bx, by, w, 92);
      }
      bx += w + 4;
    });

    ctx.fillStyle = '#121212';
    ctx.font = '700 18px monospace';
    ctx.fillText(`OPEK-OS // ${serialCode} // AUTHENTICATED`, 56, 982);

    return canvas.toDataURL('image/png');
  };

  const handleDownloadBadgePng = () => {
    const dataUrl = renderBadgeDataUrl();
    if (!dataUrl) return;
    soundEngine.playSuccessChime();
    const link = document.createElement('a');
    link.download = `AVELORA-VIP-${(guestName.trim() || 'PASS').replace(/\s+/g, '-').toUpperCase()}.png`;
    link.href = dataUrl;
    link.click();
  };

  const handlePrintBadge = () => {
    const dataUrl = renderBadgeDataUrl();
    if (!dataUrl) return;
    soundEngine.playTelemetryPing();
    const win = window.open('', '_blank', 'width=540,height=780');
    if (!win) return;
    win.document.write(
      `<!doctype html><html><head><title>AVELORA VIP PASS — ${serialCode}</title><style>body{margin:0;display:flex;align-items:center;justify-content:center;min-height:100vh;background:#121212}img{max-width:92vw;max-height:94vh;box-shadow:0 20px 60px rgba(0,0,0,.6)}</style></head><body><img src="${dataUrl}" onload="window.print()" /></body></html>`
    );
    win.document.close();
  };

  return (
    <div className="flex flex-col h-full w-full bg-[#111113] text-[#ECEBE6] overflow-y-auto hw-scroll-dark">
      {/* Header */}
      <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 px-3 py-2 bg-[#18181B] border-b border-[#2A2A30] font-mono text-[10px]">
        <div className="flex items-center gap-2 min-w-0">
          <Radio className="w-3.5 h-3.5 text-[#FF4D00] shrink-0" />
          <span className="font-bold tracking-[0.14em] truncate">
            AVELORA GPGNSS XLI // DIES NATALIS KE-53
          </span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span className="hidden sm:inline-block text-[#9D9C94]">GUEST STAR COORD · SMAN 1 GIRI</span>
          <span className="rounded bg-[#FF4D00]/20 border border-[#FF4D00]/50 px-1.5 py-0.5 text-[9px] font-bold text-[#FF4D00]">
            DMX: {LIGHTING_CUES[lightingMode].label}
          </span>
        </div>
      </div>

      {/* 3D Stage & Volumetric Truss Lighting Visualizer */}
      <div className="relative h-[225px] sm:h-[250px] shrink-0 w-full border-b border-[#29292F] bg-[#09090B]">
        <WebGLErrorBoundary moduleName="AVELORA.CMD">
          <Canvas
            dpr={perf.dpr}
            frameloop={isActive ? 'always' : 'never'}
            camera={{ position: [0.4, 3.2, 7.2], fov: 42 }}
            gl={{ antialias: true, powerPreference: 'high-performance' }}
          >
            <StageTrussScene lightingMode={lightingMode} />
          </Canvas>
        </WebGLErrorBoundary>

        {/* Lighting Color Presets */}
        <div className="absolute bottom-2.5 left-2.5 right-2.5 flex flex-wrap items-center justify-between gap-1.5 pointer-events-none">
          <div className="flex flex-wrap gap-1 pointer-events-auto">
            {(Object.keys(LIGHTING_CUES) as StageLightingMode[]).map((mode) => {
              const active = lightingMode === mode;
              return (
                <button
                  key={mode}
                  type="button"
                  onClick={() => {
                    soundEngine.playKeyClick(1.1);
                    setLightingMode(mode);
                  }}
                  className={`hw-btn inline-flex items-center gap-1 rounded px-2 py-1 font-mono text-[9px] font-bold tracking-wider border backdrop-blur-md cursor-pointer ${
                    active
                      ? 'bg-[#FF4D00] border-[#ECEBE6] text-[#121212]'
                      : 'bg-[#121212]/80 border-[#36363C] text-[#D8D7D0] hover:border-[#FFB800]'
                  }`}
                >
                  <Zap className="w-2.5 h-2.5" />
                  {LIGHTING_CUES[mode].label}
                </button>
              );
            })}
          </div>
          <span className="hidden md:inline-block rounded bg-[#121212]/80 border border-[#2F2F36] px-2 py-1 font-mono text-[9px] text-[#00E599]">
            VOLUMETRIC BEAMS + MONITOR RIG
          </span>
        </div>
      </div>

      {/* Lower Command Tabs */}
      <div className="shrink-0 flex items-center justify-between gap-2 px-3 py-2 bg-[#161619] border-b border-[#27272D]">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: 'rundown', label: 'RUNDOWN', icon: Clock },
            { id: 'logistics', label: `LOGISTICS (${completedTasks}/${tasks.length})`, icon: CheckSquare },
            { id: 'pass', label: 'VIP BACKSTAGE PASS', icon: QrCode },
          ].map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  soundEngine.playKeyClick(1.05);
                  setTab(item.id as 'rundown' | 'logistics' | 'pass');
                }}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 font-mono text-[10px] font-bold tracking-wider transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#ECEBE6] text-[#121212]'
                    : 'bg-[#202025] text-[#9E9D95] hover:text-[#ECEBE6]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {item.label}
              </button>
            );
          })}
        </div>

        <span className="hidden sm:inline-block font-mono text-[9px] text-[#7D7C76]">
          COORD: TAUFIQ // OPEK
        </span>
      </div>

      {/* Active Tab Content */}
      <div className="flex-1 min-h-[220px] p-3 sm:p-3.5 bg-[#121214]">
        {tab === 'rundown' && (
          <div className="space-y-1.5">
            {RUNDOWN_CUES.map((cue) => {
              const active = cue.id === activeCueId;
              return (
                <button
                  key={cue.id}
                  type="button"
                  onClick={() => {
                    soundEngine.playTelemetryPing();
                    setActiveCueId(cue.id);
                    setLightingMode(cue.cueMode);
                  }}
                  className={`w-full text-left rounded-lg border px-3 py-2 flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#1F1A17] border-[#FF4D00] text-[#ECEBE6]'
                      : 'bg-[#18181C] border-[#28282F] text-[#C8C7BF] hover:border-[#4A4A54]'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="font-mono text-[10px] font-bold text-[#FF4D00] tabular-nums shrink-0">
                      {cue.time}
                    </span>
                    <div className="min-w-0">
                      <div className="font-display text-xs font-bold truncate">{cue.title}</div>
                      <div className="font-mono text-[9px] text-[#8E8D86]">{cue.dept}</div>
                    </div>
                  </div>
                  <span
                    className={`shrink-0 rounded px-2 py-0.5 font-mono text-[9px] font-bold ${
                      active ? 'bg-[#FF4D00] text-[#121212]' : 'bg-[#25252B] text-[#00E599]'
                    }`}
                  >
                    {active ? 'CUE ARMED' : cue.status}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {tab === 'logistics' && (
          <div className="space-y-2.5">
            <div className="rounded-lg bg-[#18181C] border border-[#2A2A31] p-2.5">
              <div className="flex items-center justify-between font-mono text-[10px] mb-1.5">
                <span className="text-[#9E9D95]">HOSPITALITY & PRODUCTION READINESS</span>
                <span className="font-bold text-[#00E599] tabular-nums">
                  {Math.round((completedTasks / tasks.length) * 100)}% CLEARED
                </span>
              </div>
              <div className="h-2 rounded-full bg-[#26262C] overflow-hidden">
                <div
                  className="h-full bg-[#00E599] transition-all duration-300"
                  style={{ width: `${(completedTasks / tasks.length) * 100}%` }}
                />
              </div>
            </div>

            {tasks.map((task) => (
              <button
                key={task.id}
                type="button"
                onClick={() => {
                  soundEngine.playToggle(!task.done);
                  setTasks((prev) =>
                    prev.map((t) => (t.id === task.id ? { ...t, done: !t.done } : t))
                  );
                }}
                className={`w-full text-left rounded-lg border px-3 py-2 flex items-start gap-2.5 transition-colors cursor-pointer ${
                  task.done
                    ? 'bg-[#151D1A] border-[#00E599]/35 text-[#B9D8CC]'
                    : 'bg-[#18181C] border-[#2A2A31] text-[#ECEBE6] hover:border-[#FF4D00]'
                }`}
              >
                {task.done ? (
                  <CheckSquare className="w-4 h-4 text-[#00E599] shrink-0 mt-0.5" />
                ) : (
                  <Square className="w-4 h-4 text-[#7D7C76] shrink-0 mt-0.5" />
                )}
                <div className="min-w-0 font-mono text-[10.5px] leading-relaxed">
                  <span className="inline-block text-[9px] font-bold tracking-wider text-[#FFB800] mr-2">
                    [{task.category}]
                  </span>
                  <span className={task.done ? 'line-through opacity-75' : ''}>{task.label}</span>
                </div>
              </button>
            ))}
          </div>
        )}

        {tab === 'pass' && (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5 items-start">
            {/* Credential Form */}
            <div className="md:col-span-6 space-y-3 rounded-xl bg-[#18181C] border border-[#2B2B32] p-3.5">
              <div className="flex items-center gap-1.5 font-mono text-[10px] font-bold tracking-wider text-[#FF4D00]">
                <Sparkles className="w-3.5 h-3.5" />
                CUSTOM BACKSTAGE VIP PASS GENERATOR
              </div>

              <div>
                <label className="block font-mono text-[9px] tracking-widest text-[#9A9992] mb-1">
                  OPERATOR / VISITOR NAME
                </label>
                <input
                  type="text"
                  value={guestName}
                  maxLength={24}
                  onChange={(e) => setGuestName(e.target.value)}
                  placeholder="Enter your name..."
                  className="w-full rounded-lg bg-[#101013] border border-[#34343C] focus:border-[#FF4D00] px-3 py-2 font-mono text-xs text-[#ECEBE6] outline-none"
                />
              </div>

              <div>
                <label className="block font-mono text-[9px] tracking-widest text-[#9A9992] mb-1">
                  ACCESS ROLE / CLEARANCE
                </label>
                <input
                  type="text"
                  value={guestRole}
                  maxLength={24}
                  onChange={(e) => setGuestRole(e.target.value)}
                  placeholder="e.g. GUEST STAR, CREATIVE DIR..."
                  className="w-full rounded-lg bg-[#101013] border border-[#34343C] focus:border-[#00E599] px-3 py-2 font-mono text-xs text-[#ECEBE6] outline-none"
                />
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {ROLE_PRESETS.map((presetRole) => (
                    <button
                      key={presetRole}
                      type="button"
                      onClick={() => {
                        soundEngine.playKeyClick(1.1);
                        setGuestRole(presetRole);
                      }}
                      className={`rounded px-2 py-1 font-mono text-[9px] font-bold border cursor-pointer transition-colors ${
                        guestRole === presetRole
                          ? 'bg-[#FF4D00] border-[#FF4D00] text-[#121212]'
                          : 'bg-[#121215] border-[#303038] text-[#B8B7B0] hover:border-[#00E599]'
                      }`}
                    >
                      {presetRole}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleDownloadBadgePng}
                  className="hw-btn inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#00E599] text-[#121212] py-2 px-3 font-mono text-[10px] font-bold tracking-wider cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  DOWNLOAD PNG
                </button>
                <button
                  type="button"
                  onClick={handlePrintBadge}
                  className="hw-btn inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#ECEBE6] text-[#121212] py-2 px-3 font-mono text-[10px] font-bold tracking-wider cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  PRINT BADGE
                </button>
              </div>
            </div>

            {/* Live High-Contrast Printable VIP Badge Preview */}
            <div className="md:col-span-6 flex justify-center">
              <div className="w-full max-w-[285px] rounded-xl bg-[#ECEBE6] text-[#121212] border-[3px] border-[#121212] p-3 shadow-[0_18px_40px_rgba(0,0,0,0.55)]">
                {/* Lanyard Slot */}
                <div className="mx-auto w-14 h-2 rounded-full bg-[#121212] mb-2.5" />

                <div className="rounded-lg bg-[#121212] text-[#ECEBE6] p-2.5">
                  <div className="font-mono text-[8px] font-bold tracking-[0.14em] text-[#FF4D00]">
                    AVELORA GPGNSS XLI // DIES NATALIS 53
                  </div>
                  <div className="font-display text-base font-bold leading-tight mt-0.5">
                    BACKSTAGE VIP PASS
                  </div>
                  <div className="font-mono text-[8px] text-[#00E599] mt-0.5">
                    SMAN 1 GIRI BANYUWANGI
                  </div>
                </div>

                <div className="mt-2 rounded bg-[#FF4D00] px-2 py-1 font-mono text-[10px] font-bold tracking-wider text-[#121212] truncate">
                  {(guestRole.trim() || 'VIP ACCESS').toUpperCase()}
                </div>

                <div className="mt-2 pb-2 border-b border-[#121212]/20">
                  <div className="font-mono text-[8px] text-[#6B6961]">CREDENTIAL HOLDER</div>
                  <div className="font-display text-sm font-bold truncate">
                    {(guestName.trim() || 'VIP OPERATOR').toUpperCase()}
                  </div>
                </div>

                {/* QR Matrix + Serial */}
                <div className="mt-2.5 flex items-center gap-2.5">
                  <div className="p-1 bg-[#121212] rounded shrink-0">
                    <div
                      className="grid bg-[#ECEBE6] p-0.5"
                      style={{
                        gridTemplateColumns: `repeat(${qrMatrix.length}, 4px)`,
                        gridTemplateRows: `repeat(${qrMatrix.length}, 4px)`,
                      }}
                    >
                      {qrMatrix.flatMap((row, ry) =>
                        row.map((filled, rx) => (
                          <span
                            key={`${ry}-${rx}`}
                            style={{ backgroundColor: filled ? '#121212' : '#ECEBE6' }}
                          />
                        ))
                      )}
                    </div>
                  </div>
                  <div className="min-w-0 font-mono text-[8.5px] space-y-1">
                    <div>
                      <div className="text-[#6E6C64]">SERIAL</div>
                      <div className="font-bold truncate">{serialCode}</div>
                    </div>
                    <div>
                      <div className="text-[#6E6C64]">ZONES</div>
                      <div className="font-bold text-[#FF4D00]">FOH · STAGE · VIP</div>
                    </div>
                  </div>
                </div>

                {/* Code-128 style Barcode */}
                <div className="mt-2.5 pt-2 border-t border-[#121212]/15">
                  <div className="flex items-stretch h-7 gap-[1.5px] overflow-hidden">
                    {barcodeBars.map((wUnit, idx) => (
                      <span
                        key={idx}
                        style={{
                          flexGrow: wUnit,
                          backgroundColor: idx % 2 === 0 ? '#121212' : 'transparent',
                        }}
                      />
                    ))}
                  </div>
                  <div className="font-mono text-[7.5px] font-bold tracking-widest text-center mt-1">
                    {serialCode} // VERIFIED BY OPEK-OS
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
