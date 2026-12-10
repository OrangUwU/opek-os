'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Html, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import {
  Activity,
  Compass,
  Flame,
  Layers,
  Navigation,
  Pause,
  Play,
  Radio,
  Trash2,
} from 'lucide-react';
import { PerformanceTier } from '@/hooks/usePerformanceTier';
import { soundEngine } from '@/lib/soundEngine';
import WebGLErrorBoundary from '@/components/WebGLErrorBoundary';

interface IjenSpatialAppProps {
  isActive: boolean;
  perf: PerformanceTier;
}

type CameraPresetId = 'orbit' | 'crater' | 'dvrp' | 'wireframe';

interface SpatialPin {
  id: string;
  label: string;
  shortTag: string;
  coords: string;
  elevationM: number;
  so2Ppm: string;
  status: string;
  fillPct?: number;
  description: string;
  x: number;
  z: number;
  accent: string;
  category: 'sector' | 'bin';
}

const CAMERA_PRESETS: Record<
  CameraPresetId,
  {
    label: string;
    position: [number, number, number];
    target: [number, number, number];
    wireframe: boolean;
  }
> = {
  orbit: {
    label: 'ORBIT CALDERA',
    position: [6.8, 4.9, 7.2],
    target: [0, 0.4, 0],
    wireframe: false,
  },
  crater: {
    label: 'CRATER DIVE',
    position: [2.1, 2.25, 2.45],
    target: [0.25, 0.25, -0.15],
    wireframe: false,
  },
  dvrp: {
    label: 'DVRP FLEET',
    position: [-5.5, 4.2, 5.9],
    target: [-1.8, 0.65, 1.5],
    wireframe: false,
  },
  wireframe: {
    label: 'CAD WIREFRAME',
    position: [0.4, 7.6, 6.4],
    target: [0, 0.2, 0],
    wireframe: true,
  },
};

const SPATIAL_PINS: SpatialPin[] = [
  {
    id: 'paltuding',
    label: 'Paltuding Basecamp',
    shortTag: 'PALTUDING',
    coords: '8°03\'52"S 114°14\'38"E',
    elevationM: 1850,
    so2Ppm: '0.8 ppm',
    status: 'DISPATCH HQ',
    description: 'Primary geopark trailhead, ranger staging gate & waste.ijencare.my.id fleet depot.',
    x: -3.75,
    z: 3.35,
    accent: '#00E599',
    category: 'sector',
  },
  {
    id: 'bluefire',
    label: 'Blue Fire Sector',
    shortTag: 'BLUE_FIRE',
    coords: '8°03\'28"S 114°14\'35"E',
    elevationM: 2148,
    so2Ppm: '14.2 ppm',
    status: 'VENT 600°C',
    description: 'Active volcanic sulfuric fumarole producing nocturnal electric-blue combustion.',
    x: 1.05,
    z: -0.55,
    accent: '#3B9EFF',
    category: 'sector',
  },
  {
    id: 'rim',
    label: 'Crater Rim',
    shortTag: 'RIM_2386M',
    coords: '8°03\'30"S 114°14\'30"E',
    elevationM: 2386,
    so2Ppm: '5.4 ppm',
    status: 'PANOPTIC LOCK',
    description: 'Eastern volcanic rim overlooking the hyper-acidic turquoise caldera lake (pH 0.28).',
    x: -1.45,
    z: -1.45,
    accent: '#FF4D00',
    category: 'sector',
  },
  {
    id: 'bin-01',
    label: 'Smart-Node Bin #01',
    shortTag: 'BIN_01 · 84%',
    coords: '8°03\'49"S 114°14\'37"E',
    elevationM: 1885,
    so2Ppm: '0.9 ppm',
    status: 'PRIORITY PICKUP',
    fillPct: 84,
    description: 'Ultrasonic IoT node at Paltuding entry gate. WhatsApp Cloud API alert dispatched.',
    x: -3.15,
    z: 2.65,
    accent: '#FF4D00',
    category: 'bin',
  },
  {
    id: 'bin-02',
    label: 'Smart-Node Bin #02',
    shortTag: 'BIN_02 · 67%',
    coords: '8°03\'44"S 114°14\'34"E',
    elevationM: 1980,
    so2Ppm: '1.2 ppm',
    status: 'EN ROUTE DVRP-1',
    fillPct: 67,
    description: 'Mid-ascent rest station IoT ultrasonic bin synced to waste.ijencare.my.id.',
    x: -2.5,
    z: 1.65,
    accent: '#FFB800',
    category: 'bin',
  },
  {
    id: 'bin-03',
    label: 'Smart-Node Bin #03',
    shortTag: 'BIN_03 · 91%',
    coords: '8°03\'39"S 114°14\'32"E',
    elevationM: 2110,
    so2Ppm: '2.1 ppm',
    status: 'CRITICAL // 91%',
    fillPct: 91,
    description: 'Pos Bunder sulfur weighing checkpoint node. Flagged for immediate DVRP sweep.',
    x: -2.05,
    z: 0.4,
    accent: '#FF4D00',
    category: 'bin',
  },
  {
    id: 'bin-04',
    label: 'Smart-Node Bin #04',
    shortTag: 'BIN_04 · 54%',
    coords: '8°03\'33"S 114°14\'29"E',
    elevationM: 2295,
    so2Ppm: '3.6 ppm',
    status: 'NOMINAL // 54%',
    fillPct: 54,
    description: 'Upper trail junction bin monitoring hiker plastic & mask waste accumulation.',
    x: -1.85,
    z: -0.75,
    accent: '#00E599',
    category: 'bin',
  },
  {
    id: 'bin-05',
    label: 'Smart-Node Bin #05',
    shortTag: 'BIN_05 · 73%',
    coords: '8°03\'29"S 114°14\'32"E',
    elevationM: 2360,
    so2Ppm: '4.9 ppm',
    status: 'QUEUED DVRP-2',
    fillPct: 73,
    description: 'Sunrise viewpoint ridge node transmitting LoRa/GSM fill telemetry every 60s.',
    x: -0.35,
    z: -1.95,
    accent: '#FFB800',
    category: 'bin',
  },
];

function hashNoise(x: number, z: number): number {
  const n1 = Math.sin(x * 1.17 + z * 0.73) * Math.cos(z * 1.31 - x * 0.41);
  const n2 = Math.sin(x * 2.41 - z * 1.87 + 1.2) * 0.5;
  const n3 = Math.cos(x * 4.3 + z * 3.9 - 0.8) * 0.22;
  return (n1 + n2 + n3) / 1.72;
}

function sampleIjenHeight(x: number, z: number): number {
  const ex = x * 0.92;
  const ez = z * 1.08;
  const r = Math.hypot(ex, ez);

  const rimPeak = Math.exp(-Math.pow((r - 2.08) / 1.35, 2)) * 2.18;
  const craterCarve = Math.exp(-Math.pow(r / 1.32, 2.4)) * 2.25;
  const massifBase = Math.exp(-Math.pow(r / 4.9, 2)) * 0.95;
  const directionalRidge = Math.max(0, -z * 0.14 + x * 0.08) * Math.exp(-Math.pow(r / 4.2, 2));
  const rough = hashNoise(x * 0.78, z * 0.78) * 0.34 * Math.min(1, r / 1.4);

  const notchDist = Math.hypot(x - 1.35, z - 0.85);
  const trailNotch = Math.exp(-Math.pow(notchDist / 0.85, 2)) * 0.36;

  return Math.max(-0.55, massifBase + rimPeak - craterCarve + directionalRidge + rough - trailNotch);
}

const TERRAIN_VERTEX_SHADER = /* glsl */ `
  varying vec3 vWorldPos;
  varying vec3 vNormal;
  varying float vElev;

  void main() {
    vElev = position.y;
    vNormal = normalize(normalMatrix * normal);
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const TERRAIN_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uWireframe;
  uniform vec3 uVentPos;

  varying vec3 vWorldPos;
  varying vec3 vNormal;
  varying float vElev;

  void main() {
    vec3 N = normalize(vNormal);
    vec3 L = normalize(vec3(0.55, 0.82, 0.35));
    float diff = clamp(dot(N, L), 0.0, 1.0);
    float rimLight = pow(1.0 - max(dot(N, vec3(0.0, 0.4, 0.92)), 0.0), 2.5);

    vec3 basalt = vec3(0.082, 0.092, 0.105);
    vec3 ash = vec3(0.24, 0.25, 0.24);
    vec3 highland = vec3(0.43, 0.41, 0.37);

    float hNorm = clamp((vElev + 0.35) / 2.55, 0.0, 1.0);
    vec3 baseCol = mix(basalt, ash, smoothstep(0.15, 0.62, hNorm));
    baseCol = mix(baseCol, highland, smoothstep(0.62, 0.96, hNorm));

    // Sulfur fumarole deposits near the Blue Fire sector
    float ventDist = length(vWorldPos.xz - uVentPos.xz);
    float sulfurMask = exp(-ventDist * ventDist * 1.45) * smoothstep(-0.1, 1.1, vElev);
    baseCol = mix(baseCol, vec3(0.86, 0.74, 0.16), sulfurMask * 0.55);

    // Anti-aliased topographic elevation contours
    float majorStep = 0.24;
    float minorStep = 0.06;
    float majorLine = abs(fract(vElev / majorStep - 0.5) - 0.5) / max(fwidth(vElev / majorStep), 0.0001);
    float minorLine = abs(fract(vElev / minorStep - 0.5) - 0.5) / max(fwidth(vElev / minorStep), 0.0001);
    float majorMask = 1.0 - min(majorLine, 1.0);
    float minorMask = (1.0 - min(minorLine, 1.0)) * 0.34;

    // Expanding satellite telemetry radar ring
    float radialDist = length(vWorldPos.xz);
    float pulseRadius = mod(uTime * 1.4, 7.2);
    float pulseRing = smoothstep(0.24, 0.0, abs(radialDist - pulseRadius)) * (1.0 - pulseRadius / 7.2);

    vec3 shaded = baseCol * (0.36 + diff * 0.86) + vec3(0.08, 0.12, 0.15) * rimLight;
    vec3 contourColor = mix(vec3(0.0, 0.90, 0.60), vec3(1.0, 0.30, 0.0), smoothstep(1.15, 2.15, vElev));
    shaded = mix(shaded, contourColor, clamp(majorMask * 0.58 + minorMask * 0.22, 0.0, 0.82));
    shaded += vec3(0.0, 0.9, 0.6) * pulseRing * 0.32;

    // CAD Wireframe Mode Blend
    float gridX = abs(fract(vWorldPos.x * 2.0 - 0.5) - 0.5) / max(fwidth(vWorldPos.x * 2.0), 0.0001);
    float gridZ = abs(fract(vWorldPos.z * 2.0 - 0.5) - 0.5) / max(fwidth(vWorldPos.z * 2.0), 0.0001);
    float cadGrid = 1.0 - min(min(gridX, gridZ), 1.0);
    vec3 cadColor = vec3(0.045, 0.055, 0.06)
      + vec3(0.0, 0.90, 0.60) * cadGrid * 0.52
      + vec3(1.0, 0.30, 0.0) * majorMask * 0.88
      + vec3(0.0, 0.90, 0.60) * pulseRing * 0.5;

    vec3 finalCol = mix(shaded, cadColor, uWireframe);

    float edgeFade = 1.0 - smoothstep(4.6, 5.5, max(abs(vWorldPos.x), abs(vWorldPos.z)));
    finalCol *= mix(0.24, 1.0, edgeFade);

    gl_FragColor = vec4(finalCol, 1.0);
  }
`;

const LAKE_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vPos;
  uniform float uTime;

  void main() {
    vUv = uv;
    vec3 p = position;
    p.y += sin(p.x * 4.5 + uTime * 1.4) * 0.012 + cos(p.z * 5.2 - uTime * 1.1) * 0.012;
    vPos = p;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;

const LAKE_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  varying vec2 vUv;
  varying vec3 vPos;

  void main() {
    vec2 centered = vUv * 2.0 - 1.0;
    float r = length(centered);

    float wave1 = sin(vPos.x * 7.5 + uTime * 1.6) * cos(vPos.z * 6.5 - uTime * 1.2);
    float wave2 = sin((vPos.x + vPos.z) * 11.0 - uTime * 2.1) * 0.5;
    float caustic = smoothstep(0.15, 0.92, (wave1 + wave2) * 0.5 + 0.5);

    vec3 deepAcid = vec3(0.02, 0.38, 0.46);
    vec3 turquoise = vec3(0.0, 0.88, 0.82);
    vec3 sulfurFoam = vec3(0.48, 0.98, 0.82);

    vec3 col = mix(deepAcid, turquoise, clamp(0.48 + caustic * 0.55 - r * 0.22, 0.0, 1.0));
    float shoreRing = smoothstep(0.66, 0.95, r);
    col = mix(col, sulfurFoam, shoreRing * 0.58);

    gl_FragColor = vec4(col, 0.94);
  }
`;

interface IjenSceneProps {
  preset: CameraPresetId;
  selectedPinId: string;
  fleetActive: boolean;
  onSelectPin: (id: string) => void;
  perf: PerformanceTier;
}

function IjenCalderaScene({
  preset,
  selectedPinId,
  fleetActive,
  onSelectPin,
  perf,
}: IjenSceneProps) {
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const { camera } = useThree();
  const isTransitioning = useRef(true);
  const targetPos = useRef(new THREE.Vector3(...CAMERA_PRESETS[preset].position));
  const targetLook = useRef(new THREE.Vector3(...CAMERA_PRESETS[preset].target));
  const wireProgress = useRef(CAMERA_PRESETS[preset].wireframe ? 1 : 0);
  const fleetTimeRef = useRef(0);

  useEffect(() => {
    const cfg = CAMERA_PRESETS[preset];
    targetPos.current.set(...cfg.position);
    targetLook.current.set(...cfg.target);
    isTransitioning.current = true;
  }, [preset]);

  const { terrainGeo, terrainMat } = useMemo(() => {
    const segs = perf.terrainSegments;
    const geo = new THREE.PlaneGeometry(11, 11, segs, segs);
    geo.rotateX(-Math.PI / 2);

    const posAttr = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < posAttr.count; i++) {
      const x = posAttr.getX(i);
      const z = posAttr.getZ(i);
      posAttr.setY(i, sampleIjenHeight(x, z));
    }
    posAttr.needsUpdate = true;
    geo.computeVertexNormals();

    const mat = new THREE.ShaderMaterial({
      vertexShader: TERRAIN_VERTEX_SHADER,
      fragmentShader: TERRAIN_FRAGMENT_SHADER,
      uniforms: {
        uTime: { value: 0 },
        uWireframe: { value: 0 },
        uVentPos: { value: new THREE.Vector3(1.05, 0, -0.55) },
      },
    });

    return { terrainGeo: geo, terrainMat: mat };
  }, [perf.terrainSegments]);

  const { lakeGeo, lakeMat } = useMemo(() => {
    const geo = new THREE.CircleGeometry(1.56, 48);
    geo.rotateX(-Math.PI / 2);
    const mat = new THREE.ShaderMaterial({
      vertexShader: LAKE_VERTEX_SHADER,
      fragmentShader: LAKE_FRAGMENT_SHADER,
      transparent: true,
      uniforms: {
        uTime: { value: 0 },
      },
    });
    return { lakeGeo: geo, lakeMat: mat };
  }, []);

  // Autonomous DVRP Waste Fleet Spline + Sulfur Mining Trail Spline
  const { dvrpCurve, dvrpTubeGeo, dvrpTubeMat, sulfurCurve, sulfurTubeGeo, sulfurTubeMat } =
    useMemo(() => {
      const pt = (x: number, z: number, lift = 0.12) =>
        new THREE.Vector3(x, sampleIjenHeight(x, z) + lift, z);

      // DVRP Fleet Spine: Paltuding -> Bin #01 -> Bin #02 -> Bin #03 -> Bin #04 -> Crater Rim -> Bin #05
      const dvrpPts = [
        pt(-3.75, 3.35, 0.11),
        pt(-3.15, 2.65, 0.12),
        pt(-2.5, 1.65, 0.12),
        pt(-2.05, 0.4, 0.13),
        pt(-1.85, -0.75, 0.13),
        pt(-1.45, -1.45, 0.13),
        pt(-0.35, -1.95, 0.13),
      ];
      const curveA = new THREE.CatmullRomCurve3(dvrpPts, false);
      const tubeA = new THREE.TubeGeometry(curveA, 84, 0.032, 8, false);
      const matA = new THREE.MeshBasicMaterial({
        color: '#00E599',
        transparent: true,
        opacity: 0.88,
      });

      // Sulfur Mining Trail descending from Crater Rim to Blue Fire Vent & Eastern Rim
      const sulfurPts = [
        pt(-0.35, -1.95, 0.14),
        pt(0.55, -1.65, 0.14),
        pt(1.15, -1.05, 0.14),
        pt(1.05, -0.55, 0.15),
        pt(1.45, 0.35, 0.14),
        pt(1.85, 1.25, 0.14),
      ];
      const curveB = new THREE.CatmullRomCurve3(sulfurPts, false);
      const tubeB = new THREE.TubeGeometry(curveB, 64, 0.024, 6, false);
      const matB = new THREE.MeshBasicMaterial({
        color: '#FFB800',
        transparent: true,
        opacity: 0.72,
      });

      return {
        dvrpCurve: curveA,
        dvrpTubeGeo: tubeA,
        dvrpTubeMat: matA,
        sulfurCurve: curveB,
        sulfurTubeGeo: tubeB,
        sulfurTubeMat: matB,
      };
    }, []);

  // Blue Fire Fumarole Plume Particles
  const { fireGeo, fireMat, fireSeeds } = useMemo(() => {
    const count = Math.min(72, perf.maxParticles);
    const positions = new Float32Array(count * 3);
    const seeds = new Float32Array(count);
    const baseH = sampleIjenHeight(1.05, -0.55);

    for (let i = 0; i < count; i++) {
      seeds[i] = Math.random();
      positions[i * 3] = 1.05 + (Math.random() - 0.5) * 0.45;
      positions[i * 3 + 1] = baseH + Math.random() * 1.1;
      positions[i * 3 + 2] = -0.55 + (Math.random() - 0.5) * 0.45;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const mat = new THREE.PointsMaterial({
      color: '#4DA6FF',
      size: 0.16,
      transparent: true,
      opacity: 0.88,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    return { fireGeo: geo, fireMat: mat, fireSeeds: seeds };
  }, [perf.maxParticles]);

  useEffect(() => {
    return () => {
      terrainGeo.dispose();
      terrainMat.dispose();
      lakeGeo.dispose();
      lakeMat.dispose();
      dvrpTubeGeo.dispose();
      dvrpTubeMat.dispose();
      sulfurTubeGeo.dispose();
      sulfurTubeMat.dispose();
      fireGeo.dispose();
      fireMat.dispose();
    };
  }, [
    terrainGeo,
    terrainMat,
    lakeGeo,
    lakeMat,
    dvrpTubeGeo,
    dvrpTubeMat,
    sulfurTubeGeo,
    sulfurTubeMat,
    fireGeo,
    fireMat,
  ]);

  const fleet1Ref = useRef<THREE.Mesh>(null);
  const fleet2Ref = useRef<THREE.Mesh>(null);
  const fleet3Ref = useRef<THREE.Mesh>(null);
  const sulfurScoutRef = useRef<THREE.Mesh>(null);
  const ventBaseHeight = useMemo(() => sampleIjenHeight(1.05, -0.55), []);
  const scratchVec = useMemo(() => new THREE.Vector3(), []);

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;
    if (fleetActive) {
      fleetTimeRef.current += dt;
    }
    const ft = fleetTimeRef.current;

    terrainMat.uniforms.uTime.value = t;
    lakeMat.uniforms.uTime.value = t;

    const targetWire = CAMERA_PRESETS[preset].wireframe ? 1 : 0;
    wireProgress.current = THREE.MathUtils.lerp(wireProgress.current, targetWire, dt * 4.5);
    terrainMat.uniforms.uWireframe.value = wireProgress.current;

    if (isTransitioning.current && controlsRef.current) {
      camera.position.lerp(targetPos.current, dt * 3.8);
      controlsRef.current.target.lerp(targetLook.current, dt * 3.8);
      controlsRef.current.update();
      if (
        camera.position.distanceTo(targetPos.current) < 0.06 &&
        controlsRef.current.target.distanceTo(targetLook.current) < 0.06
      ) {
        isTransitioning.current = false;
      }
    }

    // Autonomous DVRP Waste Collection Fleet (ping-pong dispatch along Smart-Node route)
    const pingPong = (val: number) => {
      const m = val % 2;
      return m <= 1 ? m : 2 - m;
    };

    if (fleet1Ref.current) {
      dvrpCurve.getPointAt(pingPong(ft * 0.14), scratchVec);
      fleet1Ref.current.position.copy(scratchVec);
      fleet1Ref.current.position.y += 0.07;
    }
    if (fleet2Ref.current) {
      dvrpCurve.getPointAt(pingPong(ft * 0.14 + 0.68), scratchVec);
      fleet2Ref.current.position.copy(scratchVec);
      fleet2Ref.current.position.y += 0.07;
    }
    if (fleet3Ref.current) {
      dvrpCurve.getPointAt(pingPong(ft * 0.14 + 1.32), scratchVec);
      fleet3Ref.current.position.copy(scratchVec);
      fleet3Ref.current.position.y += 0.07;
    }
    if (sulfurScoutRef.current) {
      sulfurCurve.getPointAt(pingPong(ft * 0.11), scratchVec);
      sulfurScoutRef.current.position.copy(scratchVec);
      sulfurScoutRef.current.position.y += 0.07;
    }

    // Blue Fire fumarole particles
    const posAttr = fireGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < fireSeeds.length; i++) {
      const phase = (t * 0.55 + fireSeeds[i]) % 1;
      const angle = fireSeeds[i] * Math.PI * 2 + t * 1.4;
      const spread = 0.1 + phase * 0.38;
      posAttr.setXYZ(
        i,
        1.05 + Math.cos(angle) * spread,
        ventBaseHeight + 0.05 + phase * 1.15,
        -0.55 + Math.sin(angle) * spread
      );
    }
    posAttr.needsUpdate = true;
  });

  return (
    <>
      <color attach="background" args={['#0B0E11']} />
      <fog attach="fog" args={['#0B0E11', 9.5, 22]} />

      <ambientLight intensity={0.46} />
      <directionalLight position={[6, 10, 4]} intensity={1.1} color="#FFE9D2" />
      <pointLight
        position={[1.05, ventBaseHeight + 0.7, -0.55]}
        intensity={2.5}
        distance={4.8}
        color="#3B9EFF"
      />

      {/* Procedural Kawah Ijen Volcanic Topography */}
      <mesh geometry={terrainGeo} material={terrainMat} />

      {/* Glowing Acidic Turquoise Crater Lake */}
      <mesh position={[0, 0.18, 0]} geometry={lakeGeo} material={lakeMat} />

      {/* DVRP Route & Sulfur Mining Trail Splines */}
      <mesh geometry={dvrpTubeGeo} material={dvrpTubeMat} />
      <mesh geometry={sulfurTubeGeo} material={sulfurTubeMat} />

      {/* 3 Autonomous DVRP Fleet Nodes + Sulfur Trail Telemetry Node */}
      <mesh ref={fleet1Ref}>
        <sphereGeometry args={[0.11, 16, 16]} />
        <meshBasicMaterial color="#00E599" />
      </mesh>
      <mesh ref={fleet2Ref}>
        <sphereGeometry args={[0.1, 16, 16]} />
        <meshBasicMaterial color="#FF4D00" />
      </mesh>
      <mesh ref={fleet3Ref}>
        <sphereGeometry args={[0.095, 16, 16]} />
        <meshBasicMaterial color="#ECEBE6" />
      </mesh>
      <mesh ref={sulfurScoutRef}>
        <octahedronGeometry args={[0.1, 0]} />
        <meshBasicMaterial color="#FFB800" />
      </mesh>

      {/* Blue Fire Volumetric Plume */}
      <points geometry={fireGeo} material={fireMat} />

      {/* Interactive 3D Geopark & Smart-Node Bin #01–#05 Pins */}
      {SPATIAL_PINS.map((pin) => {
        const y = sampleIjenHeight(pin.x, pin.z);
        const selected = pin.id === selectedPinId;
        const isBin = pin.category === 'bin';
        const stemH = isBin ? 0.52 : 0.78;
        return (
          <group key={pin.id} position={[pin.x, y, pin.z]}>
            <mesh position={[0, stemH / 2, 0]}>
              <cylinderGeometry args={[0.013, 0.013, stemH, 8]} />
              <meshBasicMaterial color={pin.accent} />
            </mesh>
            <mesh
              position={[0, stemH + 0.05, 0]}
              onClick={(e) => {
                e.stopPropagation();
                soundEngine.playTelemetryPing();
                onSelectPin(pin.id);
              }}
            >
              {isBin ? (
                <boxGeometry args={[selected ? 0.16 : 0.11, selected ? 0.16 : 0.11, selected ? 0.16 : 0.11]} />
              ) : (
                <octahedronGeometry args={[selected ? 0.15 : 0.11, 0]} />
              )}
              <meshBasicMaterial color={selected ? '#ECEBE6' : pin.accent} />
            </mesh>
            <Html position={[0, stemH + 0.32, 0]} center distanceFactor={11.5} zIndexRange={[20, 0]}>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playTelemetryPing();
                  onSelectPin(pin.id);
                }}
                className={`whitespace-nowrap rounded px-1.5 py-0.5 font-mono text-[8.5px] font-bold tracking-wider border transition-all cursor-pointer shadow-md ${
                  selected
                    ? 'bg-[#FF4D00] border-[#ECEBE6] text-[#121212] scale-105'
                    : 'bg-[#121212]/90 border-[#3A3A3F] text-[#ECEBE6] hover:border-[#00E599]'
                }`}
              >
                {pin.shortTag}
              </button>
            </Html>
          </group>
        );
      })}

      <OrbitControls
        ref={controlsRef}
        enableDamping
        dampingFactor={0.07}
        minDistance={2.3}
        maxDistance={13.5}
        maxPolarAngle={Math.PI * 0.46}
        onStart={() => {
          isTransitioning.current = false;
        }}
      />
    </>
  );
}

export default function IjenSpatialApp({ isActive, perf }: IjenSpatialAppProps) {
  const [preset, setPreset] = useState<CameraPresetId>('orbit');
  const [selectedPinId, setSelectedPinId] = useState<string>('bluefire');
  const [fleetActive, setFleetActive] = useState(true);

  const liveSo2Ref = useRef<HTMLSpanElement>(null);
  const liveWindRef = useRef<HTMLSpanElement>(null);

  const selectedPin = SPATIAL_PINS.find((p) => p.id === selectedPinId) || SPATIAL_PINS[0];

  useEffect(() => {
    if (!isActive) return;
    const id = window.setInterval(() => {
      const base =
        selectedPin.id === 'bluefire'
          ? 14.2
          : selectedPin.id === 'rim'
            ? 5.4
            : selectedPin.category === 'bin'
              ? 2.1
              : 0.85;
      const val = (base + (Math.random() - 0.5) * 0.35).toFixed(2);
      if (liveSo2Ref.current) liveSo2Ref.current.textContent = `${val} ppm`;
      if (liveWindRef.current) {
        const kts = (11.8 + (Math.random() - 0.5) * 2.2).toFixed(1);
        liveWindRef.current.textContent = `${kts} km/h ESE`;
      }
    }, 1050);
    return () => window.clearInterval(id);
  }, [isActive, selectedPin.id, selectedPin.category]);

  return (
    <div className="relative flex flex-col h-full w-full bg-[#0B0E11] text-[#ECEBE6] overflow-hidden">
      {/* Top GIS Telemetry Bar */}
      <div className="shrink-0 z-10 flex flex-wrap items-center justify-between gap-2 px-3 py-2 bg-[#121214]/95 border-b border-[#26262C] font-mono text-[10px]">
        <div className="flex items-center gap-2 min-w-0">
          <span className="h-2 w-2 rounded-full bg-[#00E599] shadow-[0_0_8px_#00E599] led-pulse shrink-0" />
          <span className="font-bold tracking-[0.14em] text-[#ECEBE6] truncate">
            KAWAH IJEN // 8°03&apos;S 114°14&apos;E
          </span>
          <span className="hidden sm:inline-block text-[#00E599]">2,386m ASL</span>
        </div>

        <div className="flex items-center gap-3 text-[10px] tabular-nums">
          <span className="hidden md:inline-flex items-center gap-1 text-[#A7A69E]">
            <Flame className="w-3 h-3 text-[#FFB800]" />
            SO₂: <strong ref={liveSo2Ref} className="text-[#FFB800]">14.20 ppm</strong>
          </span>
          <span className="inline-flex items-center gap-1 text-[#A7A69E]">
            <Compass className="w-3 h-3 text-[#00E599]" />
            <span ref={liveWindRef} className="text-[#ECEBE6]">11.8 km/h ESE</span>
          </span>
          <span className="rounded bg-[#00E599]/15 border border-[#00E599]/40 px-1.5 py-0.5 text-[9px] font-bold text-[#00E599]">
            LAKE pH 0.28
          </span>
        </div>
      </div>

      {/* Main 3D WebGL Caldera Viewport */}
      <div className="relative flex-1 min-h-[230px] w-full">
        <WebGLErrorBoundary moduleName="IJEN-3D.GIS">
          <Canvas
            dpr={perf.dpr}
            frameloop={isActive ? 'always' : 'never'}
            camera={{ position: [6.8, 4.9, 7.2], fov: 44, near: 0.1, far: 60 }}
            gl={{ antialias: true, powerPreference: 'high-performance' }}
          >
            <IjenCalderaScene
              preset={preset}
              selectedPinId={selectedPinId}
              fleetActive={fleetActive}
              onSelectPin={setSelectedPinId}
              perf={perf}
            />
          </Canvas>
        </WebGLErrorBoundary>

        {/* Camera Fly-To Hardware Presets */}
        <div className="absolute top-2.5 left-2.5 z-10 flex flex-wrap gap-1.5 max-w-[calc(100%-20px)]">
          {(Object.keys(CAMERA_PRESETS) as CameraPresetId[]).map((key) => {
            const active = preset === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => {
                  soundEngine.playKeyClick(active ? 0.9 : 1.15);
                  setPreset(key);
                }}
                className={`hw-btn inline-flex items-center gap-1 rounded-md px-2 py-1 font-mono text-[9px] font-bold tracking-wider border backdrop-blur-md transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#FF4D00] border-[#ECEBE6] text-[#121212]'
                    : 'bg-[#121212]/82 border-[#34343A] text-[#DCDAD2] hover:border-[#00E599]'
                }`}
              >
                {key === 'wireframe' ? (
                  <Layers className="w-3 h-3" />
                ) : (
                  <Navigation className="w-3 h-3" />
                )}
                {CAMERA_PRESETS[key].label}
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => {
              soundEngine.playToggle(!fleetActive);
              setFleetActive((v) => !v);
            }}
            className={`hw-btn inline-flex items-center gap-1 rounded-md px-2 py-1 font-mono text-[9px] font-bold tracking-wider border backdrop-blur-md cursor-pointer ${
              fleetActive
                ? 'bg-[#00E599]/18 border-[#00E599]/70 text-[#00E599]'
                : 'bg-[#121212]/82 border-[#34343A] text-[#9A9992]'
            }`}
          >
            {fleetActive ? <Pause className="w-2.5 h-2.5" /> : <Play className="w-2.5 h-2.5" />}
            DVRP: {fleetActive ? 'LIVE' : 'HOLD'}
          </button>
        </div>

        {/* Live DVRP & Trail Legend */}
        <div className="hidden sm:flex absolute top-2.5 right-2.5 z-10 flex-col gap-1 rounded-lg bg-[#121212]/84 backdrop-blur-md border border-[#2C2C32] px-2.5 py-2 font-mono text-[9px]">
          <div className="flex items-center gap-1.5 text-[#00E599]">
            <span className="h-1.5 w-3 rounded-full bg-[#00E599]" />
            <span>DVRP FLEET (waste.ijencare.my.id)</span>
          </div>
          <div className="flex items-center gap-1.5 text-[#FFB800]">
            <span className="h-1.5 w-3 rounded-full bg-[#FFB800]" />
            <span>SULFUR MINING TRAIL</span>
          </div>
          <div className="flex items-center gap-1.5 text-[#4DA6FF]">
            <span className="h-1.5 w-3 rounded-full bg-[#4DA6FF]" />
            <span>BLUE FIRE FUMAROLE SECTOR</span>
          </div>
        </div>
      </div>

      {/* Bottom Interactive Pin & Smart-Node Bin #01-#05 Inspector */}
      <div className="shrink-0 z-10 bg-[#141416] border-t border-[#28282E] p-2.5 sm:p-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {SPATIAL_PINS.map((pin) => {
              const active = pin.id === selectedPinId;
              return (
                <button
                  key={pin.id}
                  type="button"
                  onClick={() => {
                    soundEngine.playTelemetryPing();
                    setSelectedPinId(pin.id);
                  }}
                  className={`shrink-0 inline-flex items-center gap-1 rounded-md px-2 py-1 font-mono text-[9px] font-bold tracking-wider border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#ECEBE6] border-[#FF4D00] text-[#121212]'
                      : 'bg-[#1D1D20] border-[#2E2E34] text-[#B8B7B0] hover:border-[#555]'
                  }`}
                >
                  {pin.category === 'bin' && <Trash2 className="w-2.5 h-2.5 text-[#FF4D00]" />}
                  {pin.label}
                </button>
              );
            })}
          </div>

          <span className="hidden xl:inline-flex items-center gap-1 font-mono text-[9px] text-[#00E599] shrink-0">
            <Radio className="w-3 h-3" />
            ORBIT · ZOOM · CLICK PINS
          </span>
        </div>

        {/* Selected Node Telemetry HUD */}
        <div className="mt-1.5 rounded-lg bg-[#1A1A1E] border border-[#2B2B32] px-3 py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="inline-block h-2 w-2 rounded-full shrink-0"
                style={{ backgroundColor: selectedPin.accent }}
              />
              <span className="font-display text-xs font-bold text-[#ECEBE6]">
                {selectedPin.label}
              </span>
              <span className="font-mono text-[9px] text-[#8E8D86]">{selectedPin.coords}</span>
              {typeof selectedPin.fillPct === 'number' && (
                <span className="rounded bg-[#FF4D00]/20 border border-[#FF4D00]/50 px-1.5 py-0.5 font-mono text-[9px] font-bold text-[#FF4D00]">
                  FILL {selectedPin.fillPct}%
                </span>
              )}
            </div>
            <p className="font-mono text-[10px] text-[#AEADA6] mt-0.5 leading-snug">
              {selectedPin.description}
            </p>
          </div>
          <div className="flex items-center gap-3 shrink-0 font-mono text-[10px] tabular-nums">
            <div className="text-right">
              <div className="text-[9px] text-[#7D7C76]">ELEVATION</div>
              <div className="font-bold text-[#ECEBE6]">{selectedPin.elevationM}m ASL</div>
            </div>
            <div className="text-right">
              <div className="text-[9px] text-[#7D7C76]">TELEMETRY</div>
              <div className="inline-flex items-center gap-1 font-bold text-[#00E599]">
                <Activity className="w-3 h-3" />
                {selectedPin.status}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
