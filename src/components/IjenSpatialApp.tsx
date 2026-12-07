'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Html, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { Compass, Flame, Navigation, Radio, Layers, Activity } from 'lucide-react';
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
  description: string;
  x: number;
  z: number;
  accent: string;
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
    position: [2.2, 2.3, 2.5],
    target: [0.25, 0.25, -0.15],
    wireframe: false,
  },
  dvrp: {
    label: 'DVRP ROUTE',
    position: [-5.6, 4.1, 6.2],
    target: [-1.8, 0.6, 1.8],
    wireframe: false,
  },
  wireframe: {
    label: 'WIREFRAME CAD',
    position: [0.4, 7.6, 6.4],
    target: [0, 0.2, 0],
    wireframe: true,
  },
};

const SPATIAL_PINS: SpatialPin[] = [
  {
    id: 'paltuding',
    label: 'Paltuding Basecamp',
    shortTag: 'GATE_01',
    coords: '8°03\'52"S 114°14\'38"E',
    elevationM: 1850,
    so2Ppm: '0.8 ppm',
    status: 'DISPATCH ACTIVE',
    description: 'Primary geopark staging hub, ranger check-in, and Ijen-Care shuttle dispatch depot.',
    x: -3.7,
    z: 3.3,
    accent: '#00E599',
  },
  {
    id: 'rim',
    label: 'Sulfur Crater Rim',
    shortTag: 'RIM_2386',
    coords: '8°03\'30"S 114°14\'30"E',
    elevationM: 2386,
    so2Ppm: '5.4 ppm',
    status: 'PANOPTIC TELEMETRY',
    description: 'Eastern caldera summit overlooking the hyper-acidic turquoise crater basin (pH 0.28).',
    x: -1.45,
    z: -1.45,
    accent: '#FF4D00',
  },
  {
    id: 'bluefire',
    label: 'Blue Fire Sector',
    shortTag: 'VENT_600C',
    coords: '8°03\'28"S 114°14\'35"E',
    elevationM: 2148,
    so2Ppm: '14.2 ppm',
    status: 'FUMAROLE IGNITION',
    description: 'Active volcanic sulfuric gas fumarole producing electric-blue combustion plumes at night.',
    x: 1.05,
    z: -0.55,
    accent: '#3B9EFF',
  },
  {
    id: 'smartnode',
    label: 'Smart-Node Waste Hub',
    shortTag: 'DVRP_IOT',
    coords: '8°03\'44"S 114°14\'34"E',
    elevationM: 1980,
    so2Ppm: '1.2 ppm',
    status: '78% BIN FILL // SYNCED',
    description: 'IoT ultrasonic waste bin relay connected to waste.ijencare.my.id & WhatsApp Cloud dispatch.',
    x: -2.4,
    z: 1.55,
    accent: '#FFB800',
  },
];

/** Deterministic multi-octave trigonometric fBm for Mt. Ijen volcanic topography */
function hashNoise(x: number, z: number): number {
  const n1 = Math.sin(x * 1.17 + z * 0.73) * Math.cos(z * 1.31 - x * 0.41);
  const n2 = Math.sin(x * 2.41 - z * 1.87 + 1.2) * 0.5;
  const n3 = Math.cos(x * 4.3 + z * 3.9 - 0.8) * 0.22;
  return (n1 + n2 + n3) / 1.72;
}

function sampleIjenHeight(x: number, z: number): number {
  // Slightly elliptical caldera centered near (0, 0)
  const ex = x * 0.92;
  const ez = z * 1.08;
  const r = Math.hypot(ex, ez);

  // Outer volcanic massif rise peaking around r = 2.05
  const rimPeak = Math.exp(-Math.pow((r - 2.08) / 1.35, 2)) * 2.18;

  // Deep central acid lake depression
  const craterCarve = Math.exp(-Math.pow(r / 1.32, 2.4)) * 2.25;

  // Broad sloping skirts descending toward Paltuding valley (SW)
  const massifBase = Math.exp(-Math.pow(r / 4.9, 2)) * 0.95;

  // Higher eastern/northern ridge accent
  const directionalRidge = Math.max(0, -z * 0.14 + x * 0.08) * Math.exp(-Math.pow(r / 4.2, 2));

  // Procedural volcanic ridges and erosion gullies
  const rough = hashNoise(x * 0.78, z * 0.78) * 0.34 * Math.min(1, r / 1.4);

  // Subtle sulfur mining notch on the SE crater wall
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

    // Elevation volcanic basalt -> highland ash -> sulfur rim gradient
    vec3 basalt = vec3(0.085, 0.095, 0.105);
    vec3 ash = vec3(0.24, 0.25, 0.24);
    vec3 highland = vec3(0.42, 0.40, 0.36);

    float hNorm = clamp((vElev + 0.35) / 2.55, 0.0, 1.0);
    vec3 baseCol = mix(basalt, ash, smoothstep(0.15, 0.62, hNorm));
    baseCol = mix(baseCol, highland, smoothstep(0.62, 0.96, hNorm));

    // Sulfur fumarole deposits near the Blue Fire vent
    float ventDist = length(vWorldPos.xz - uVentPos.xz);
    float sulfurMask = exp(-ventDist * ventDist * 1.45) * smoothstep(-0.1, 1.1, vElev);
    baseCol = mix(baseCol, vec3(0.84, 0.72, 0.16), sulfurMask * 0.52);

    // Bathymetric / Topographic Contour Isolines (screen-space anti-aliased)
    float majorStep = 0.26;
    float minorStep = 0.065;
    float majorLine = abs(fract(vElev / majorStep - 0.5) - 0.5) / max(fwidth(vElev / majorStep), 0.0001);
    float minorLine = abs(fract(vElev / minorStep - 0.5) - 0.5) / max(fwidth(vElev / minorStep), 0.0001);
    float majorMask = 1.0 - min(majorLine, 1.0);
    float minorMask = (1.0 - min(minorLine, 1.0)) * 0.35;

    // Radial telemetry radar pulse expanding across caldera
    float radialDist = length(vWorldPos.xz);
    float pulseRadius = mod(uTime * 1.45, 7.2);
    float pulseRing = smoothstep(0.26, 0.0, abs(radialDist - pulseRadius)) * (1.0 - pulseRadius / 7.2);

    vec3 shaded = baseCol * (0.36 + diff * 0.85) + vec3(0.08, 0.12, 0.14) * rimLight;
    vec3 contourColor = mix(vec3(0.0, 0.90, 0.60), vec3(1.0, 0.30, 0.0), smoothstep(1.2, 2.2, vElev));
    shaded = mix(shaded, contourColor, clamp(majorMask * 0.55 + minorMask * 0.22, 0.0, 0.8));
    shaded += vec3(0.0, 0.9, 0.6) * pulseRing * 0.32;

    // Wireframe CAD Mode Blend
    float gridX = abs(fract(vWorldPos.x * 2.0 - 0.5) - 0.5) / max(fwidth(vWorldPos.x * 2.0), 0.0001);
    float gridZ = abs(fract(vWorldPos.z * 2.0 - 0.5) - 0.5) / max(fwidth(vWorldPos.z * 2.0), 0.0001);
    float cadGrid = 1.0 - min(min(gridX, gridZ), 1.0);
    vec3 cadColor = vec3(0.05, 0.06, 0.065)
      + vec3(0.0, 0.90, 0.60) * cadGrid * 0.52
      + vec3(1.0, 0.30, 0.0) * majorMask * 0.85
      + vec3(0.0, 0.90, 0.60) * pulseRing * 0.5;

    vec3 finalCol = mix(shaded, cadColor, uWireframe);

    // Edge radial vignette fade into obsidian void
    float edgeFade = 1.0 - smoothstep(4.6, 5.5, max(abs(vWorldPos.x), abs(vWorldPos.z)));
    finalCol *= mix(0.25, 1.0, edgeFade);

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

    vec3 deepAcid = vec3(0.02, 0.36, 0.44);
    vec3 turquoise = vec3(0.0, 0.84, 0.78);
    vec3 sulfurFoam = vec3(0.45, 0.97, 0.80);

    vec3 col = mix(deepAcid, turquoise, clamp(0.45 + caustic * 0.55 - r * 0.25, 0.0, 1.0));
    float shoreRing = smoothstep(0.68, 0.95, r);
    col = mix(col, sulfurFoam, shoreRing * 0.55);

    gl_FragColor = vec4(col, 0.92);
  }
`;

interface IjenSceneProps {
  preset: CameraPresetId;
  selectedPinId: string;
  onSelectPin: (id: string) => void;
  perf: PerformanceTier;
}

function IjenCalderaScene({ preset, selectedPinId, onSelectPin, perf }: IjenSceneProps) {
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const { camera } = useThree();
  const isTransitioning = useRef(true);
  const targetPos = useRef(new THREE.Vector3(...CAMERA_PRESETS[preset].position));
  const targetLook = useRef(new THREE.Vector3(...CAMERA_PRESETS[preset].target));
  const wireProgress = useRef(CAMERA_PRESETS[preset].wireframe ? 1 : 0);

  // Update camera preset target whenever preset changes
  useEffect(() => {
    const cfg = CAMERA_PRESETS[preset];
    targetPos.current.set(...cfg.position);
    targetLook.current.set(...cfg.target);
    isTransitioning.current = true;
  }, [preset]);

  // 1. Procedural Mt. Ijen Terrain Geometry + Shader Material (memoized + disposed)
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

  // 2. Turquoise Acid Crater Lake Mesh
  const { lakeGeo, lakeMat } = useMemo(() => {
    const geo = new THREE.CircleGeometry(1.55, 48);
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

  // 3. Autonomous DVRP Waste-Routing Spline & Sulfur Trail Spline
  const { dvrpCurve, dvrpTubeGeo, dvrpTubeMat, beaconCurve, beaconTubeGeo, beaconTubeMat } =
    useMemo(() => {
      const makeTerrainPoint = (x: number, z: number, lift = 0.12) =>
        new THREE.Vector3(x, sampleIjenHeight(x, z) + lift, z);

      // DVRP Route: Paltuding -> Smart-Node Waste Hub -> Crater Rim -> Sulfur Descent
      const dvrpPts = [
        makeTerrainPoint(-3.7, 3.3, 0.1),
        makeTerrainPoint(-3.0, 2.35, 0.11),
        makeTerrainPoint(-2.4, 1.55, 0.12),
        makeTerrainPoint(-1.85, 0.25, 0.12),
        makeTerrainPoint(-1.45, -1.45, 0.12),
        makeTerrainPoint(-0.2, -1.9, 0.12),
        makeTerrainPoint(1.05, -0.55, 0.14),
      ];
      const curveA = new THREE.CatmullRomCurve3(dvrpPts, false);
      const tubeA = new THREE.TubeGeometry(curveA, 72, 0.032, 8, false);
      const matA = new THREE.MeshBasicMaterial({
        color: '#00E599',
        transparent: true,
        opacity: 0.85,
      });

      // Geotourism Safety Beacon Perimeter Loop
      const beaconPts = [
        makeTerrainPoint(-2.4, 1.55, 0.16),
        makeTerrainPoint(-0.8, 2.35, 0.16),
        makeTerrainPoint(1.55, 1.85, 0.16),
        makeTerrainPoint(2.2, -0.1, 0.16),
        makeTerrainPoint(1.3, -2.05, 0.16),
        makeTerrainPoint(-1.45, -1.45, 0.16),
      ];
      const curveB = new THREE.CatmullRomCurve3(beaconPts, true);
      const tubeB = new THREE.TubeGeometry(curveB, 84, 0.02, 6, true);
      const matB = new THREE.MeshBasicMaterial({
        color: '#FF4D00',
        transparent: true,
        opacity: 0.55,
      });

      return {
        dvrpCurve: curveA,
        dvrpTubeGeo: tubeA,
        dvrpTubeMat: matA,
        beaconCurve: curveB,
        beaconTubeGeo: tubeB,
        beaconTubeMat: matB,
      };
    }, []);

  // 4. Blue Fire Rising Particles at the Fumarole Vent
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
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    return { fireGeo: geo, fireMat: mat, fireSeeds: seeds };
  }, [perf.maxParticles]);

  // Explicitly dispose all geometries & materials on unmount
  useEffect(() => {
    return () => {
      terrainGeo.dispose();
      terrainMat.dispose();
      lakeGeo.dispose();
      lakeMat.dispose();
      dvrpTubeGeo.dispose();
      dvrpTubeMat.dispose();
      beaconTubeGeo.dispose();
      beaconTubeMat.dispose();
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
    beaconTubeGeo,
    beaconTubeMat,
    fireGeo,
    fireMat,
  ]);

  const dvrpNode1Ref = useRef<THREE.Mesh>(null);
  const dvrpNode2Ref = useRef<THREE.Mesh>(null);
  const safetyBeaconRef = useRef<THREE.Mesh>(null);
  const ventBaseHeight = useMemo(() => sampleIjenHeight(1.05, -0.55), []);
  const scratchVec = useMemo(() => new THREE.Vector3(), []);

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;

    // Shader uniforms
    terrainMat.uniforms.uTime.value = t;
    lakeMat.uniforms.uTime.value = t;

    const targetWire = CAMERA_PRESETS[preset].wireframe ? 1 : 0;
    wireProgress.current = THREE.MathUtils.lerp(wireProgress.current, targetWire, dt * 4.5);
    terrainMat.uniforms.uWireframe.value = wireProgress.current;

    // Smooth camera fly-to presets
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

    // Autonomous DVRP Waste-Routing Vehicles gliding along spline
    if (dvrpNode1Ref.current) {
      const u1 = (t * 0.095) % 1;
      dvrpCurve.getPointAt(u1, scratchVec);
      dvrpNode1Ref.current.position.copy(scratchVec);
      dvrpNode1Ref.current.position.y += 0.06;
    }
    if (dvrpNode2Ref.current) {
      const u2 = (t * 0.095 + 0.5) % 1;
      dvrpCurve.getPointAt(u2, scratchVec);
      dvrpNode2Ref.current.position.copy(scratchVec);
      dvrpNode2Ref.current.position.y += 0.06;
    }

    // Perimeter Geotourism Safety Beacon
    if (safetyBeaconRef.current) {
      const u3 = (t * 0.06) % 1;
      beaconCurve.getPointAt(u3, scratchVec);
      safetyBeaconRef.current.position.copy(scratchVec);
      safetyBeaconRef.current.position.y += 0.08;
    }

    // Animate Blue Fire rising fumarole plumes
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

      <ambientLight intensity={0.45} />
      <directionalLight position={[6, 10, 4]} intensity={1.1} color="#FFE9D2" />
      <pointLight position={[1.05, ventBaseHeight + 0.7, -0.55]} intensity={2.4} distance={4.5} color="#3B9EFF" />

      {/* Procedural Kawah Ijen Terrain */}
      <mesh geometry={terrainGeo} material={terrainMat} />

      {/* Acidic Turquoise Crater Lake */}
      <mesh position={[0, 0.18, 0]} geometry={lakeGeo} material={lakeMat} />

      {/* Autonomous DVRP Spline & Safety Perimeter */}
      <mesh geometry={dvrpTubeGeo} material={dvrpTubeMat} />
      <mesh geometry={beaconTubeGeo} material={beaconTubeMat} />

      {/* Animated Autonomous DVRP Nodes */}
      <mesh ref={dvrpNode1Ref}>
        <sphereGeometry args={[0.11, 16, 16]} />
        <meshBasicMaterial color="#00E599" />
      </mesh>
      <mesh ref={dvrpNode2Ref}>
        <sphereGeometry args={[0.095, 16, 16]} />
        <meshBasicMaterial color="#FFB800" />
      </mesh>
      <mesh ref={safetyBeaconRef}>
        <octahedronGeometry args={[0.11, 0]} />
        <meshBasicMaterial color="#FF4D00" />
      </mesh>

      {/* Blue Fire Volumetric Plume Particles */}
      <points geometry={fireGeo} material={fireMat} />

      {/* Interactive 3D Geopark Pins */}
      {SPATIAL_PINS.map((pin) => {
        const y = sampleIjenHeight(pin.x, pin.z);
        const selected = pin.id === selectedPinId;
        return (
          <group key={pin.id} position={[pin.x, y, pin.z]}>
            {/* Vertical Laser Stem */}
            <mesh position={[0, 0.36, 0]}>
              <cylinderGeometry args={[0.015, 0.015, 0.72, 8]} />
              <meshBasicMaterial color={pin.accent} />
            </mesh>
            {/* Pin Node Head */}
            <mesh
              position={[0, 0.76, 0]}
              onClick={(e) => {
                e.stopPropagation();
                soundEngine.playTelemetryPing();
                onSelectPin(pin.id);
              }}
            >
              <octahedronGeometry args={[selected ? 0.14 : 0.1, 0]} />
              <meshBasicMaterial color={selected ? '#ECEBE6' : pin.accent} />
            </mesh>
            {/* Crisp 3D Floating Telemetry Tag */}
            <Html position={[0, 1.04, 0]} center distanceFactor={11} zIndexRange={[20, 0]}>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playTelemetryPing();
                  onSelectPin(pin.id);
                }}
                className={`whitespace-nowrap rounded px-1.5 py-0.5 font-mono text-[9px] font-bold tracking-wider border transition-all cursor-pointer shadow-md ${
                  selected
                    ? 'bg-[#FF4D00] border-[#ECEBE6] text-[#121212] scale-105'
                    : 'bg-[#121212]/90 border-[#3A3A3A] text-[#ECEBE6] hover:border-[#00E599]'
                }`}
              >
                {pin.shortTag} · {pin.elevationM}m
              </button>
            </Html>
          </group>
        );
      })}

      <OrbitControls
        ref={controlsRef}
        enableDamping
        dampingFactor={0.07}
        minDistance={2.4}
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

  const liveSo2Ref = useRef<HTMLSpanElement>(null);
  const liveWindRef = useRef<HTMLSpanElement>(null);

  const selectedPin = SPATIAL_PINS.find((p) => p.id === selectedPinId) || SPATIAL_PINS[0];

  // Live sensor jitter via direct DOM refs (zero React re-renders)
  useEffect(() => {
    if (!isActive) return;
    const id = window.setInterval(() => {
      const base = selectedPin.id === 'bluefire' ? 14.2 : selectedPin.id === 'rim' ? 5.4 : 1.1;
      const val = (base + (Math.random() - 0.5) * 0.35).toFixed(2);
      if (liveSo2Ref.current) liveSo2Ref.current.textContent = `${val} ppm`;
      if (liveWindRef.current) {
        const kts = (11.5 + (Math.random() - 0.5) * 2.2).toFixed(1);
        liveWindRef.current.textContent = `${kts} km/h ESE`;
      }
    }, 1100);
    return () => window.clearInterval(id);
  }, [isActive, selectedPin.id]);

  return (
    <div className="relative flex flex-col h-full w-full bg-[#0B0E11] text-[#ECEBE6] overflow-hidden">
      {/* Top GIS Telemetry Bar */}
      <div className="shrink-0 z-10 flex flex-wrap items-center justify-between gap-2 px-3 py-2 bg-[#121212]/95 border-b border-[#262626] font-mono text-[10px]">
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

      {/* Main 3D WebGL Caldera Canvas */}
      <div className="relative flex-1 min-h-[240px] w-full">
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
              onSelectPin={setSelectedPinId}
              perf={perf}
            />
          </Canvas>
        </WebGLErrorBoundary>

        {/* Camera Fly-To Hardware Presets (Top-Left Overlay) */}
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
                    : 'bg-[#121212]/80 border-[#343434] text-[#DCDAD2] hover:border-[#00E599]'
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
        </div>

        {/* Live DVRP Route Legend (Top-Right Overlay) */}
        <div className="hidden sm:flex absolute top-2.5 right-2.5 z-10 flex-col gap-1 rounded-lg bg-[#121212]/82 backdrop-blur-md border border-[#2C2C2C] px-2.5 py-2 font-mono text-[9px]">
          <div className="flex items-center gap-1.5 text-[#00E599]">
            <span className="h-1.5 w-3 rounded-full bg-[#00E599]" />
            <span>DVRP ROUTE (waste.ijencare.my.id)</span>
          </div>
          <div className="flex items-center gap-1.5 text-[#FF4D00]">
            <span className="h-1.5 w-3 rounded-full bg-[#FF4D00]" />
            <span>GEOTOURISM SAFETY BEACON</span>
          </div>
          <div className="flex items-center gap-1.5 text-[#4DA6FF]">
            <span className="h-1.5 w-3 rounded-full bg-[#4DA6FF]" />
            <span>BLUE FIRE FUMAROLE VENT</span>
          </div>
        </div>
      </div>

      {/* Bottom Interactive Pin Inspector & Sector Switcher */}
      <div className="shrink-0 z-10 bg-[#141414] border-t border-[#282828] p-2.5 sm:p-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          {/* Pin Selector Chips */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 sm:pb-0">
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
                  className={`shrink-0 rounded-md px-2 py-1 font-mono text-[9px] font-bold tracking-wider border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#ECEBE6] border-[#FF4D00] text-[#121212]'
                      : 'bg-[#1D1D1D] border-[#2E2E2E] text-[#B8B7B0] hover:border-[#555]'
                  }`}
                >
                  {pin.label}
                </button>
              );
            })}
          </div>

          <span className="hidden lg:inline-flex items-center gap-1 font-mono text-[9px] text-[#00E599] shrink-0">
            <Radio className="w-3 h-3" />
            DRAG TO ORBIT · SCROLL TO ZOOM
          </span>
        </div>

        {/* Selected Sector Telemetry Card */}
        <div className="mt-2 rounded-lg bg-[#1A1A1A] border border-[#2B2B2B] px-3 py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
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
              <div className="text-[9px] text-[#7D7C76]">STATUS</div>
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
