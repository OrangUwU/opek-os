'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Aperture, Eye, RotateCcw, ScanLine, Upload } from 'lucide-react';
import { PerformanceTier } from '@/hooks/usePerformanceTier';
import { soundEngine } from '@/lib/soundEngine';
import WebGLErrorBoundary from '@/components/WebGLErrorBoundary';

interface PortraitInspectorAppProps {
  isActive: boolean;
  perf: PerformanceTier;
}

type InspectorMode = 'rgb' | 'lens' | 'sobel';

/**
 * Generates a high-resolution (1024x1024) natural-color editorial studio operator portrait
 * with crisp studio key/rim lighting, optical glasses reflection, anodized collar details,
 * and subtle technical registration marks so all 3 shader modes (Natural RGB, Optical Lens,
 * and #FF4D00 Sobel CAD Edge) exhibit extraordinary visual clarity.
 */
function generateProceduralOperatorPortrait(): HTMLCanvasElement {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  // 1. Warm studio cyclorama background (natural editorial dark slate + subtle studio key falloff)
  const bgGrad = ctx.createRadialGradient(540, 390, 60, 512, 512, 740);
  bgGrad.addColorStop(0, '#3D4249');
  bgGrad.addColorStop(0.42, '#22252A');
  bgGrad.addColorStop(0.82, '#131518');
  bgGrad.addColorStop(1, '#0B0C0E');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, size, size);

  // Subtle architectural studio backdrop rings
  ctx.strokeStyle = 'rgba(236, 235, 230, 0.08)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(512, 435, 315, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255, 77, 0, 0.16)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(512, 435, 355, -Math.PI * 0.72, Math.PI * 0.15);
  ctx.stroke();

  // Warm orange side rim bounce glow (right) + cool cyan rim bounce (left)
  const rimOrange = ctx.createRadialGradient(780, 420, 10, 780, 420, 340);
  rimOrange.addColorStop(0, 'rgba(255, 118, 48, 0.34)');
  rimOrange.addColorStop(1, 'rgba(255, 77, 0, 0)');
  ctx.fillStyle = rimOrange;
  ctx.fillRect(0, 0, size, size);

  const rimCyan = ctx.createRadialGradient(230, 440, 10, 230, 440, 320);
  rimCyan.addColorStop(0, 'rgba(0, 229, 153, 0.18)');
  rimCyan.addColorStop(1, 'rgba(0, 229, 153, 0)');
  ctx.fillStyle = rimCyan;
  ctx.fillRect(0, 0, size, size);

  // 2. Techwear Jacket / Shoulders Silhouette
  ctx.save();
  const jacketGrad = ctx.createLinearGradient(220, 620, 800, 1024);
  jacketGrad.addColorStop(0, '#2B2F36');
  jacketGrad.addColorStop(0.5, '#1D2025');
  jacketGrad.addColorStop(1, '#121417');
  ctx.fillStyle = jacketGrad;
  ctx.beginPath();
  ctx.moveTo(145, 1024);
  ctx.quadraticCurveTo(185, 755, 345, 692);
  ctx.lineTo(432, 652);
  ctx.lineTo(592, 652);
  ctx.lineTo(679, 692);
  ctx.quadraticCurveTo(839, 755, 879, 1024);
  ctx.closePath();
  ctx.fill();

  // Jacket structural seam lines & high tech collar
  ctx.strokeStyle = '#4B505A';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(345, 692);
  ctx.lineTo(418, 920);
  ctx.lineTo(418, 1024);
  ctx.moveTo(679, 692);
  ctx.lineTo(606, 920);
  ctx.lineTo(606, 1024);
  ctx.stroke();

  // Inner warm aluminum crew tee
  ctx.fillStyle = '#DBD9D0';
  ctx.beginPath();
  ctx.moveTo(430, 660);
  ctx.quadraticCurveTo(512, 748, 594, 660);
  ctx.lineTo(574, 835);
  ctx.lineTo(450, 835);
  ctx.closePath();
  ctx.fill();

  // Safety orange AVELORA lanyard strap draped across chest
  ctx.fillStyle = '#FF4D00';
  ctx.beginPath();
  ctx.moveTo(418, 666);
  ctx.lineTo(446, 662);
  ctx.lineTo(506, 945);
  ctx.lineTo(476, 945);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(606, 666);
  ctx.lineTo(578, 662);
  ctx.lineTo(518, 945);
  ctx.lineTo(548, 945);
  ctx.closePath();
  ctx.fill();

  // Chest badge clip
  ctx.fillStyle = '#141518';
  ctx.strokeStyle = '#ECEBE6';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(458, 928, 108, 72, 8);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#00E599';
  ctx.font = '700 18px monospace';
  ctx.fillText('OP-01', 484, 962);
  ctx.fillStyle = '#FF4D00';
  ctx.font = '700 13px monospace';
  ctx.fillText('BWI_NODE', 479, 984);
  ctx.restore();

  // 3. Neck (Natural warm Indonesian skin tone with realistic key/shadow gradient)
  const neckGrad = ctx.createLinearGradient(445, 540, 585, 680);
  neckGrad.addColorStop(0, '#9B6C4E');
  neckGrad.addColorStop(0.55, '#C8926E');
  neckGrad.addColorStop(1, '#7D5137');
  ctx.fillStyle = neckGrad;
  ctx.beginPath();
  ctx.roundRect(452, 542, 120, 150, 36);
  ctx.fill();

  // Cast jaw shadow on neck
  ctx.fillStyle = 'rgba(42, 22, 12, 0.36)';
  ctx.beginPath();
  ctx.ellipse(512, 578, 62, 34, 0, 0, Math.PI * 2);
  ctx.fill();

  // 4. Ears
  ctx.fillStyle = '#B8815E';
  ctx.beginPath();
  ctx.ellipse(362, 434, 24, 46, -0.1, 0, Math.PI * 2);
  ctx.ellipse(662, 434, 24, 46, 0.1, 0, Math.PI * 2);
  ctx.fill();

  // 5. Head & Natural Facial Modeling
  const faceGrad = ctx.createRadialGradient(482, 392, 30, 512, 425, 205);
  faceGrad.addColorStop(0, '#E1AC86');
  faceGrad.addColorStop(0.58, '#C8906B');
  faceGrad.addColorStop(1, '#8C5B3E');
  ctx.fillStyle = faceGrad;
  ctx.beginPath();
  ctx.moveTo(370, 372);
  ctx.bezierCurveTo(366, 245, 426, 204, 512, 204);
  ctx.bezierCurveTo(598, 204, 658, 245, 654, 372);
  ctx.bezierCurveTo(652, 488, 608, 566, 512, 588);
  ctx.bezierCurveTo(416, 566, 372, 488, 370, 372);
  ctx.closePath();
  ctx.fill();

  // Warm studio rim highlight on right cheek/jaw
  ctx.strokeStyle = 'rgba(255, 168, 108, 0.55)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(646, 368);
  ctx.bezierCurveTo(644, 474, 600, 548, 526, 578);
  ctx.stroke();

  // 6. Styled Modern Textured Hair
  const hairGrad = ctx.createLinearGradient(360, 165, 660, 360);
  hairGrad.addColorStop(0, '#1B1C20');
  hairGrad.addColorStop(0.5, '#2A2B31');
  hairGrad.addColorStop(1, '#121316');
  ctx.fillStyle = hairGrad;
  ctx.beginPath();
  ctx.moveTo(358, 385);
  ctx.bezierCurveTo(342, 278, 384, 174, 512, 168);
  ctx.bezierCurveTo(644, 164, 682, 270, 666, 385);
  ctx.lineTo(644, 370);
  ctx.bezierCurveTo(638, 310, 615, 275, 566, 278);
  ctx.bezierCurveTo(516, 282, 482, 304, 444, 294);
  ctx.bezierCurveTo(405, 284, 384, 318, 378, 372);
  ctx.closePath();
  ctx.fill();

  // Subtle hair sheen strokes
  ctx.strokeStyle = 'rgba(236, 235, 230, 0.14)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(418, 224);
  ctx.quadraticCurveTo(510, 198, 598, 230);
  ctx.moveTo(436, 250);
  ctx.quadraticCurveTo(520, 228, 608, 256);
  ctx.stroke();

  // 7. Eyebrows, Eyes, Nose, Subtle Confident Smile
  ctx.fillStyle = '#1C1A19';
  // Brows
  ctx.beginPath();
  ctx.roundRect(410, 360, 74, 11, 5);
  ctx.roundRect(540, 360, 74, 11, 5);
  ctx.fill();

  // Eyes (natural sclera + deep brown iris + specular studio catchlight)
  const drawEye = (cx: number, cy: number) => {
    ctx.fillStyle = '#F3EFEA';
    ctx.beginPath();
    ctx.ellipse(cx, cy, 24, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#261A14';
    ctx.beginPath();
    ctx.arc(cx, cy, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0B0908';
    ctx.beginPath();
    ctx.arc(cx, cy, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(cx - 3.5, cy - 3.5, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#2B1D16';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx - 25, cy - 1);
    ctx.quadraticCurveTo(cx, cy - 16, cx + 25, cy - 1);
    ctx.stroke();
  };
  drawEye(448, 405);
  drawEye(576, 405);

  // Nose bridge + subtle highlight
  ctx.strokeStyle = 'rgba(92, 54, 34, 0.55)';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(510, 396);
  ctx.lineTo(504, 466);
  ctx.quadraticCurveTo(512, 478, 526, 470);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 224, 198, 0.35)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(515, 400);
  ctx.lineTo(515, 460);
  ctx.stroke();

  // Mouth
  ctx.strokeStyle = '#7C4838';
  ctx.lineWidth = 4.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(472, 518);
  ctx.quadraticCurveTo(512, 534, 552, 517);
  ctx.stroke();

  // 8. Architectural Titanium Frame Glasses with subtle studio lens reflection
  ctx.save();
  ctx.strokeStyle = '#17171A';
  ctx.lineWidth = 6.5;
  ctx.fillStyle = 'rgba(180, 232, 224, 0.08)';
  ctx.beginPath();
  ctx.roundRect(398, 376, 98, 60, 14);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.roundRect(528, 376, 98, 60, 14);
  ctx.fill();
  ctx.stroke();
  // Bridge & temples
  ctx.beginPath();
  ctx.moveTo(496, 400);
  ctx.quadraticCurveTo(512, 392, 528, 400);
  ctx.moveTo(398, 396);
  ctx.lineTo(368, 402);
  ctx.moveTo(626, 396);
  ctx.lineTo(656, 402);
  ctx.stroke();
  // Diagonal glass reflection highlights
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(414, 424);
  ctx.lineTo(444, 386);
  ctx.moveTo(544, 424);
  ctx.lineTo(574, 386);
  ctx.stroke();
  ctx.restore();

  // 9. Studio Monitoring Headphones resting around neck
  ctx.save();
  ctx.fillStyle = '#25262B';
  ctx.strokeStyle = '#ECEBE6';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(360, 622, 58, 86, 20);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.roundRect(606, 622, 58, 86, 20);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#FF4D00';
  ctx.fillRect(382, 650, 14, 28);
  ctx.fillRect(628, 650, 14, 28);
  ctx.restore();

  // 10. Crisp Swiss Optical Registration Marks & Corner Telemetry
  ctx.strokeStyle = 'rgba(236, 235, 230, 0.42)';
  ctx.lineWidth = 2;
  const mark = 32;
  const pad = 42;
  // Top-left & bottom-right L brackets
  ctx.beginPath();
  ctx.moveTo(pad, pad + mark);
  ctx.lineTo(pad, pad);
  ctx.lineTo(pad + mark, pad);
  ctx.moveTo(size - pad - mark, pad);
  ctx.lineTo(size - pad, pad);
  ctx.lineTo(size - pad, pad + mark);
  ctx.moveTo(pad, size - pad - mark);
  ctx.lineTo(pad, size - pad);
  ctx.lineTo(pad + mark, size - pad);
  ctx.moveTo(size - pad - mark, size - pad);
  ctx.lineTo(size - pad, size - pad);
  ctx.lineTo(size - pad, size - pad - mark);
  ctx.stroke();

  ctx.fillStyle = 'rgba(236, 235, 230, 0.65)';
  ctx.font = '700 20px monospace';
  ctx.fillText('OPERATOR // ACHMAD TAUFIQUR RACHMAN', 56, 84);
  ctx.fillStyle = '#00E599';
  ctx.font = '700 18px monospace';
  ctx.fillText('BANYUWANGI_ID · XI-2 ARCANOVA · 50MM F/1.8', 56, size - 60);

  return canvas;
}

const INSPECTOR_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    // Full-bleed clip-space quad (guarantees exact 100% canvas coverage at any viewport size)
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const INSPECTOR_FRAGMENT = /* glsl */ `
  uniform sampler2D uTexture;
  uniform vec2 uMouse;
  uniform vec2 uTexelSize;
  uniform float uImgAspect;
  uniform int uMode;       // 0 = NATURAL RGB, 1 = OPTICAL LENS, 2 = #FF4D00 SOBEL CAD EDGE
  uniform float uZoom;     // Optical magnifier factor (1.4 .. 4.0)
  uniform float uEdgeGain; // Sobel edge gain (0.6 .. 3.0)
  uniform float uExposure; // Exposure boost (0.7 .. 1.4)
  uniform float uTime;

  varying vec2 vUv;

  // Center-crop cover UV mapping so arbitrary portrait uploads never stretch
  vec2 coverUv(vec2 uv) {
    vec2 centered = uv - 0.5;
    if (uImgAspect > 1.0) {
      centered.x /= uImgAspect;
    } else if (uImgAspect > 0.0 && uImgAspect < 1.0) {
      centered.y *= uImgAspect;
    }
    return clamp(centered + 0.5, 0.001, 0.999);
  }

  float luma(vec3 c) {
    return dot(c, vec3(0.299, 0.587, 0.114));
  }

  vec3 sampleSobel(vec2 uv) {
    vec2 t = uTexelSize * 1.25;
    float tl = luma(texture2D(uTexture, coverUv(uv + vec2(-t.x,  t.y))).rgb);
    float tm = luma(texture2D(uTexture, coverUv(uv + vec2( 0.0,  t.y))).rgb);
    float tr = luma(texture2D(uTexture, coverUv(uv + vec2( t.x,  t.y))).rgb);
    float ml = luma(texture2D(uTexture, coverUv(uv + vec2(-t.x,  0.0))).rgb);
    float mr = luma(texture2D(uTexture, coverUv(uv + vec2( t.x,  0.0))).rgb);
    float bl = luma(texture2D(uTexture, coverUv(uv + vec2(-t.x, -t.y))).rgb);
    float bm = luma(texture2D(uTexture, coverUv(uv + vec2( 0.0, -t.y))).rgb);
    float br = luma(texture2D(uTexture, coverUv(uv + vec2( t.x, -t.y))).rgb);

    float gx = -tl - 2.0 * ml - bl + tr + 2.0 * mr + br;
    float gy = -tl - 2.0 * tm - tr + bl + 2.0 * bm + br;
    float edge = sqrt(gx * gx + gy * gy) * uEdgeGain;

    // Dark obsidian CAD blueprint grid + phosphor scan sweep
    float gridX = step(0.965, fract(uv.x * 24.0));
    float gridY = step(0.965, fract(uv.y * 24.0));
    float grid = max(gridX, gridY);
    float scan = smoothstep(0.03, 0.0, abs(fract(uv.y - uTime * 0.18) - 0.5));

    vec3 bg = vec3(0.045, 0.048, 0.055) + vec3(0.0, 0.898, 0.6) * grid * 0.09;
    vec3 safetyOrange = vec3(1.0, 0.302, 0.0);
    vec3 phosphor = vec3(0.0, 0.898, 0.6);

    vec3 col = mix(bg, safetyOrange, clamp(edge * 1.45, 0.0, 1.0));
    col += vec3(1.0, 0.78, 0.45) * smoothstep(0.65, 1.25, edge) * 0.55;
    col += phosphor * scan * (0.08 + clamp(edge, 0.0, 1.0) * 0.5);
    return col;
  }

  void main() {
    vec2 uv = vUv;
    vec3 naturalCol = texture2D(uTexture, coverUv(uv)).rgb * uExposure;

    if (uMode == 0) {
      float vig = 1.0 - smoothstep(0.45, 0.92, length(uv - 0.5));
      gl_FragColor = vec4(naturalCol * (0.86 + vig * 0.14), 1.0);
      return;
    }

    if (uMode == 2) {
      vec3 cad = sampleSobel(uv);
      float d = length(uv - uMouse);
      float ring = smoothstep(0.008, 0.0, abs(d - 0.14));
      cad += vec3(0.0, 0.898, 0.6) * ring * 0.65;
      gl_FragColor = vec4(cad, 1.0);
      return;
    }

    // Mode 1: INTERACTIVE GLSL OPTICAL LENS MAGNIFIER
    float lensRadius = 0.21;
    vec2 delta = uv - uMouse;
    float dist = length(delta);

    vec3 col = naturalCol * 0.84;

    if (dist < lensRadius) {
      float normR = dist / lensRadius;
      float barrel = mix(1.0 / uZoom, 1.0 / (uZoom * 0.78), normR * normR);
      vec2 sampleUv = clamp(uMouse + delta * barrel, 0.002, 0.998);

      float ca = normR * normR * 0.0055;
      float rCh = texture2D(uTexture, coverUv(clamp(sampleUv + delta * ca, 0.0, 1.0))).r;
      float gCh = texture2D(uTexture, coverUv(sampleUv)).g;
      float bCh = texture2D(uTexture, coverUv(clamp(sampleUv - delta * ca, 0.0, 1.0))).b;
      col = vec3(rCh, gCh, bCh) * (uExposure * 1.06);

      float crossH = smoothstep(0.0022, 0.0, abs(delta.y)) * step(0.02, abs(delta.x)) * step(abs(delta.x), 0.08);
      float crossV = smoothstep(0.0022, 0.0, abs(delta.x)) * step(0.02, abs(delta.y)) * step(abs(delta.y), 0.08);
      col = mix(col, vec3(0.0, 0.898, 0.6), max(crossH, crossV) * 0.65);

      float glint = smoothstep(0.16, 0.0, length(delta - vec2(-0.07, 0.08))) * 0.16;
      col += vec3(1.0) * glint;
    }

    float bezel = smoothstep(0.006, 0.0, abs(dist - lensRadius));
    float outerRing = smoothstep(0.003, 0.0, abs(dist - (lensRadius + 0.012)));
    col = mix(col, vec3(1.0, 0.302, 0.0), bezel * 0.95);
    col = mix(col, vec3(0.92, 0.92, 0.90), outerRing * 0.55);

    gl_FragColor = vec4(col, 1.0);
  }
`;

interface OpticalQuadProps {
  texture: THREE.Texture;
  mode: InspectorMode;
  zoom: number;
  edgeGain: number;
  exposure: number;
  mouseUvRef: React.MutableRefObject<{ x: number; y: number }>;
}

function OpticalShaderQuad({
  texture,
  mode,
  zoom,
  edgeGain,
  exposure,
  mouseUvRef,
}: OpticalQuadProps) {
  const matRef = useRef<THREE.ShaderMaterial>(null);
  const smoothMouse = useRef(new THREE.Vector2(0.5, 0.54));

  const uniforms = useMemo(
    () => ({
      uTexture: { value: texture },
      uMouse: { value: new THREE.Vector2(0.5, 0.54) },
      uTexelSize: { value: new THREE.Vector2(1 / 1024, 1 / 1024) },
      uImgAspect: { value: 1.0 },
      uMode: { value: 1 },
      uZoom: { value: 2.3 },
      uEdgeGain: { value: 1.55 },
      uExposure: { value: 1.0 },
      uTime: { value: 0 },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  useEffect(() => {
    if (!matRef.current) return;
    matRef.current.uniforms.uTexture.value = texture;
    const img = texture.image as { width?: number; height?: number } | undefined;
    const tw = img?.width || 1024;
    const th = img?.height || 1024;
    matRef.current.uniforms.uTexelSize.value.set(1 / tw, 1 / th);
    matRef.current.uniforms.uImgAspect.value = tw / Math.max(1, th);
  }, [texture]);

  useFrame((state, rawDelta) => {
    if (!matRef.current) return;
    const dt = Math.min(rawDelta, 0.05);
    smoothMouse.current.x = THREE.MathUtils.lerp(
      smoothMouse.current.x,
      mouseUvRef.current.x,
      dt * 12
    );
    smoothMouse.current.y = THREE.MathUtils.lerp(
      smoothMouse.current.y,
      mouseUvRef.current.y,
      dt * 12
    );

    matRef.current.uniforms.uMouse.value.copy(smoothMouse.current);
    matRef.current.uniforms.uMode.value = mode === 'rgb' ? 0 : mode === 'lens' ? 1 : 2;
    matRef.current.uniforms.uZoom.value = zoom;
    matRef.current.uniforms.uEdgeGain.value = edgeGain;
    matRef.current.uniforms.uExposure.value = exposure;
    matRef.current.uniforms.uTime.value = state.clock.elapsedTime;
  });

  return (
    <mesh frustumCulled={false}>
      <planeGeometry args={[2, 2]} />
      <shaderMaterial
        ref={matRef}
        vertexShader={INSPECTOR_VERTEX}
        fragmentShader={INSPECTOR_FRAGMENT}
        uniforms={uniforms}
      />
    </mesh>
  );
}

export default function PortraitInspectorApp({ isActive, perf }: PortraitInspectorAppProps) {
  const [mode, setMode] = useState<InspectorMode>('lens');
  const [zoom, setZoom] = useState(2.35);
  const [edgeGain, setEdgeGain] = useState(1.65);
  const [exposure, setExposure] = useState(1.02);
  const [sourceLabel, setSourceLabel] = useState('OPERATOR_PORTRAIT_RAW.JPG (1024×1024)');
  const [customTexture, setCustomTexture] = useState<THREE.Texture | null>(null);

  const mouseUvRef = useRef({ x: 0.5, y: 0.58 });
  const uvReadoutRef = useRef<HTMLSpanElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const proceduralTexture = useMemo(() => {
    const canvas = generateProceduralOperatorPortrait();
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.needsUpdate = true;
    return tex;
  }, []);

  useEffect(() => {
    return () => {
      proceduralTexture.dispose();
    };
  }, [proceduralTexture]);

  useEffect(() => {
    return () => {
      customTexture?.dispose();
    };
  }, [customTexture]);

  const activeTexture = customTexture ?? proceduralTexture;

  const handleImageUpload = (file: File | undefined) => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const tex = new THREE.Texture(img);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.minFilter = THREE.LinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.needsUpdate = true;
      setCustomTexture((prev) => {
        prev?.dispose();
        return tex;
      });
      setSourceLabel(`${file.name.toUpperCase()} (${img.naturalWidth}×${img.naturalHeight})`);
      soundEngine.playSuccessChime();
      URL.revokeObjectURL(url);
    };
    img.onerror = () => {
      soundEngine.playErrorChime();
      URL.revokeObjectURL(url);
    };
    img.src = url;
  };

  const handleViewportPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const u = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width)));
    const v = Math.max(0, Math.min(1, 1 - (e.clientY - rect.top) / Math.max(1, rect.height)));
    mouseUvRef.current.x = u;
    mouseUvRef.current.y = v;
    if (uvReadoutRef.current) {
      uvReadoutRef.current.textContent = `UV ${u.toFixed(2)}, ${v.toFixed(2)}`;
    }
  };

  return (
    <div className="flex flex-col h-full w-full bg-[#111113] text-[#ECEBE6] overflow-hidden">
      {/* Top Optical Telemetry Header */}
      <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 px-3 py-2 bg-[#18181B] border-b border-[#2B2B31] font-mono text-[10px]">
        <div className="flex items-center gap-2 min-w-0">
          <Aperture className="w-3.5 h-3.5 text-[#FF4D00] shrink-0" />
          <span className="font-bold tracking-[0.12em] truncate">{sourceLabel}</span>
        </div>
        <div className="flex items-center gap-2.5 shrink-0 tabular-nums">
          <span ref={uvReadoutRef} className="text-[#00E599]">
            UV 0.50, 0.58
          </span>
          <span className="rounded bg-[#FF4D00]/18 border border-[#FF4D00]/45 px-1.5 py-0.5 text-[9px] font-bold text-[#FF4D00]">
            {mode === 'rgb' ? 'NATURAL RGB' : mode === 'lens' ? 'OPTICAL LENS' : '#FF4D00 CAD EDGE'}
          </span>
        </div>
      </div>

      {/* Main Split: GLSL Optical Viewport + Calibration Sidebar */}
      <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-12 overflow-y-auto md:overflow-hidden hw-scroll-dark">
        {/* Square WebGL2 Optical Quad Viewport */}
        <div className="md:col-span-8 flex items-center justify-center bg-[#0A0A0C] p-3 border-b md:border-b-0 md:border-r border-[#27272D]">
          <div
            onPointerMove={handleViewportPointerMove}
            className="relative w-full max-w-[430px] aspect-square rounded-lg overflow-hidden border border-[#2F2F36] shadow-[0_18px_48px_rgba(0,0,0,0.65)] cursor-crosshair touch-none"
          >
            <WebGLErrorBoundary moduleName="OPERATOR.JPG">
              <Canvas
                dpr={perf.dpr}
                frameloop={isActive ? 'always' : 'never'}
                orthographic
                camera={{ left: -1, right: 1, top: 1, bottom: -1, near: 0.1, far: 10, position: [0, 0, 1] }}
                gl={{ antialias: true, powerPreference: 'high-performance' }}
              >
                <OpticalShaderQuad
                  texture={activeTexture}
                  mode={mode}
                  zoom={zoom}
                  edgeGain={edgeGain}
                  exposure={exposure}
                  mouseUvRef={mouseUvRef}
                />
              </Canvas>
            </WebGLErrorBoundary>

            <div className="pointer-events-none absolute bottom-2 left-2 right-2 flex items-center justify-between font-mono text-[8.5px]">
              <span className="rounded bg-[#121214]/82 border border-[#303038] px-2 py-0.5 text-[#ECEBE6]">
                {mode === 'lens'
                  ? `MOVE CURSOR TO MAGNIFY (${zoom.toFixed(1)}X)`
                  : mode === 'sobel'
                    ? '3×3 SOBEL CONVOLUTION KERNEL ACTIVE'
                    : 'NATURAL COLOR OPTICAL PASS'}
              </span>
              <span className="rounded bg-[#121214]/82 border border-[#303038] px-2 py-0.5 text-[#00E599]">
                GLSL2
              </span>
            </div>
          </div>
        </div>

        {/* Right Optical Calibration Controls */}
        <div className="md:col-span-4 flex flex-col justify-between gap-3 p-3.5 bg-[#161619]">
          <div className="space-y-3">
            {/* Shader Mode Selector */}
            <div>
              <div className="font-mono text-[9px] tracking-[0.16em] text-[#8E8D86] mb-1.5">
                OPTICAL SHADER MODE
              </div>
              <div className="space-y-1.5">
                {[
                  { id: 'rgb', label: 'NATURAL RGB', sub: 'True studio color pass', icon: Eye },
                  { id: 'lens', label: 'OPTICAL LENS', sub: 'Interactive chromatic loupe', icon: Aperture },
                  { id: 'sobel', label: '#FF4D00 CAD EDGE', sub: '3×3 Sobel edge detector', icon: ScanLine },
                ].map((item) => {
                  const Icon = item.icon;
                  const active = mode === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        soundEngine.playKeyClick(1.1);
                        setMode(item.id as InspectorMode);
                      }}
                      className={`hw-btn w-full text-left rounded-lg border px-2.5 py-2 transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#ECEBE6] border-[#FF4D00] text-[#121212]'
                          : 'bg-[#1F1F24] border-[#303037] text-[#DCDAD2] hover:border-[#555]'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold tracking-wider">
                          <Icon className="w-3.5 h-3.5 text-[#FF4D00]" />
                          {item.label}
                        </span>
                        <span
                          className={`h-2 w-2 rounded-full ${
                            active ? 'bg-[#FF4D00]' : 'bg-[#3C3C42]'
                          }`}
                        />
                      </div>
                      <div
                        className={`font-mono text-[9px] mt-0.5 ${
                          active ? 'text-[#54534D]' : 'text-[#898880]'
                        }`}
                      >
                        {item.sub}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Shader Uniform Calibration Faders */}
            <div className="rounded-xl bg-[#111113] border border-[#2B2B32] p-3 space-y-2.5 font-mono text-[9.5px]">
              <div className="text-[9px] tracking-[0.16em] text-[#7D7C76]">
                GLSL UNIFORM CALIBRATION
              </div>

              <div>
                <div className="flex justify-between mb-1">
                  <span className="text-[#A9A8A0]">LOUPE ZOOM</span>
                  <span className="text-[#00E599] font-bold tabular-nums">{zoom.toFixed(2)}x</span>
                </div>
                <input
                  type="range"
                  min={1.4}
                  max={4.0}
                  step={0.05}
                  value={zoom}
                  onChange={(e) => setZoom(parseFloat(e.target.value))}
                  className="w-full accent-[#FF4D00] cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between mb-1">
                  <span className="text-[#A9A8A0]">SOBEL EDGE GAIN</span>
                  <span className="text-[#FF4D00] font-bold tabular-nums">{edgeGain.toFixed(2)}</span>
                </div>
                <input
                  type="range"
                  min={0.6}
                  max={3.0}
                  step={0.05}
                  value={edgeGain}
                  onChange={(e) => setEdgeGain(parseFloat(e.target.value))}
                  className="w-full accent-[#FF4D00] cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between mb-1">
                  <span className="text-[#A9A8A0]">EXPOSURE</span>
                  <span className="text-[#ECEBE6] font-bold tabular-nums">{exposure.toFixed(2)} EV</span>
                </div>
                <input
                  type="range"
                  min={0.7}
                  max={1.4}
                  step={0.02}
                  value={exposure}
                  onChange={(e) => setExposure(parseFloat(e.target.value))}
                  className="w-full accent-[#00E599] cursor-pointer"
                />
              </div>
            </div>
          </div>

          {/* Upload / Reset Portrait Actions */}
          <div className="space-y-2">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="hw-btn w-full flex items-center justify-center gap-1.5 rounded-lg bg-[#FF4D00] text-[#121212] py-2 px-3 font-mono text-[10px] font-bold tracking-wider cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              INSPECT CUSTOM IMAGE
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => handleImageUpload(e.target.files?.[0])}
            />
            {customTexture && (
              <button
                type="button"
                onClick={() => {
                  soundEngine.playKeyClick(0.95);
                  setCustomTexture((prev) => {
                    prev?.dispose();
                    return null;
                  });
                  setSourceLabel('OPERATOR_PORTRAIT_RAW.JPG (1024×1024)');
                }}
                className="hw-btn w-full flex items-center justify-center gap-1.5 rounded-lg bg-[#222227] border border-[#383842] text-[#ECEBE6] py-1.5 px-3 font-mono text-[9.5px] font-bold tracking-wider cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                RESTORE DEFAULT PORTRAIT
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
