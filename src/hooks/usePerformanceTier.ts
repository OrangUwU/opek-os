'use client';

import { useEffect, useState } from 'react';

export type GpuTier = 'high' | 'medium' | 'low';

export interface PerformanceTier {
  tier: GpuTier;
  isMobile: boolean;
  dpr: [number, number];
  terrainSegments: number;
  orbSubdivision: number;
  maxParticles: number;
  reducedMotion: boolean;
  rendererLabel: string;
}

const DEFAULT_TIER: PerformanceTier = {
  tier: 'high',
  isMobile: false,
  dpr: [1, 1.5],
  terrainSegments: 112,
  orbSubdivision: 48,
  maxParticles: 90,
  reducedMotion: false,
  rendererLabel: 'WEBGL2_ADAPTIVE',
};

function detectPerformanceTier(): PerformanceTier {
  if (typeof window === 'undefined') return DEFAULT_TIER;

  const isMobile = window.innerWidth < 768;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cores = typeof navigator !== 'undefined' ? navigator.hardwareConcurrency || 4 : 4;
  const navWithMem = navigator as Navigator & { deviceMemory?: number };
  const memory = navWithMem.deviceMemory || 8;

  let rendererLabel = 'WEBGL2_STD';
  let softwareGpu = false;

  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (gl) {
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      if (ext) {
        const raw = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '');
        rendererLabel = raw.slice(0, 28).toUpperCase() || 'WEBGL2_HW';
        if (/swiftshader|llvmpipe|software|mesa offscreen/i.test(raw)) {
          softwareGpu = true;
        }
      }
      // Explicitly release probing context
      const loseCtx = gl.getExtension('WEBGL_lose_context');
      loseCtx?.loseContext();
    }
  } catch {
    rendererLabel = 'WEBGL2_SAFE';
  }

  let tier: GpuTier = 'high';
  if (softwareGpu || reducedMotion || cores <= 2 || memory <= 2) {
    tier = 'low';
  } else if (isMobile || cores <= 4 || memory <= 4) {
    tier = 'medium';
  }

  const dpr: [number, number] = isMobile
    ? [1, 1.25]
    : tier === 'low'
      ? [1, 1.15]
      : [1, 1.5];

  return {
    tier,
    isMobile,
    dpr,
    terrainSegments: tier === 'high' ? 112 : tier === 'medium' ? 80 : 56,
    orbSubdivision: tier === 'high' ? 48 : tier === 'medium' ? 32 : 20,
    maxParticles: tier === 'high' ? 96 : tier === 'medium' ? 56 : 28,
    reducedMotion,
    rendererLabel,
  };
}

export function usePerformanceTier(): PerformanceTier {
  const [perf, setPerf] = useState<PerformanceTier>(DEFAULT_TIER);

  useEffect(() => {
    const update = () => {
      setPerf(detectPerformanceTier());
    };
    update();

    let resizeTimer: number | null = null;
    const handleResize = () => {
      if (resizeTimer !== null) window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(update, 160);
    };

    window.addEventListener('resize', handleResize, { passive: true });
    return () => {
      window.removeEventListener('resize', handleResize);
      if (resizeTimer !== null) window.clearTimeout(resizeTimer);
    };
  }, []);

  return perf;
}
