'use client';

import { useEffect, useRef } from 'react';

interface AmbientWireframeCanvasProps {
  active: boolean;
}

/**
 * Lightweight 60-120fps projected 3D wireframe caldera + telemetry azimuth watermark
 * Uses 2D Canvas 3D projection so zero additional WebGL contexts are consumed.
 */
export default function AmbientWireframeCanvas({ active }: AmbientWireframeCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!active) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let pointerX = 0;
    let pointerY = 0;
    let smoothX = 0;
    let smoothY = 0;

    const onMove = (e: PointerEvent) => {
      pointerX = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
      pointerY = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
    };
    window.addEventListener('pointermove', onMove, { passive: true });

    // Precompute low-poly 3D caldera topography wireframe vertices
    const gridN = 18;
    const half = (gridN - 1) / 2;
    const points: [number, number, number][] = [];
    for (let gz = 0; gz < gridN; gz++) {
      for (let gx = 0; gx < gridN; gx++) {
        const x = (gx - half) * 0.42;
        const z = (gz - half) * 0.42;
        const r = Math.hypot(x, z);
        const rim = Math.exp(-Math.pow((r - 1.5) / 1.0, 2)) * 1.45;
        const crater = Math.exp(-Math.pow(r / 0.95, 2.3)) * 1.4;
        const y = rim - crater + Math.sin(x * 1.6) * Math.cos(z * 1.5) * 0.14;
        points.push([x, y, z]);
      }
    }

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize, { passive: true });

    const start = performance.now();

    const render = (now: number) => {
      rafId = window.requestAnimationFrame(render);
      const t = (now - start) * 0.001;
      const w = window.innerWidth;
      const h = window.innerHeight;

      smoothX += (pointerX - smoothX) * 0.04;
      smoothY += (pointerY - smoothY) * 0.04;

      ctx.clearRect(0, 0, w, h);

      const cx = w * 0.52;
      const cy = h * 0.52;
      const scale = Math.min(w, h) * 0.125;

      const rotY = t * 0.14 + smoothX * 0.28;
      const rotX = 0.62 + smoothY * 0.14;
      const cosY = Math.cos(rotY);
      const sinY = Math.sin(rotY);
      const cosX = Math.cos(rotX);
      const sinX = Math.sin(rotX);

      const project = (x: number, y: number, z: number): [number, number] => {
        const x1 = x * cosY - z * sinY;
        const z1 = x * sinY + z * cosY;
        const y2 = y * cosX - z1 * sinX;
        const z2 = y * sinX + z1 * cosX;
        const persp = 8.2 / (8.2 + z2);
        return [cx + x1 * scale * persp, cy - y2 * scale * persp];
      };

      // Subtle azimuth radar ring
      ctx.strokeStyle = 'rgba(18, 18, 18, 0.075)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let i = 0; i <= 64; i++) {
        const a = (i / 64) * Math.PI * 2;
        const [px, py] = project(Math.cos(a) * 4.1, -0.15, Math.sin(a) * 4.1);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      // Projected wireframe caldera grid
      const projected: [number, number][] = points.map(([x, y, z]) => project(x, y, z));
      ctx.strokeStyle = 'rgba(18, 18, 18, 0.068)';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      for (let gz = 0; gz < gridN; gz++) {
        for (let gx = 0; gx < gridN; gx++) {
          const idx = gz * gridN + gx;
          const [px, py] = projected[idx];
          if (gx < gridN - 1) {
            const [nx, ny] = projected[idx + 1];
            ctx.moveTo(px, py);
            ctx.lineTo(nx, ny);
          }
          if (gz < gridN - 1) {
            const [dx, dy] = projected[idx + gridN];
            ctx.moveTo(px, py);
            ctx.lineTo(dx, dy);
          }
        }
      }
      ctx.stroke();

      // Subtle safety-orange summit telemetry reticle
      const [rx, ry] = project(Math.cos(t * 0.5) * 1.45, 0.95, Math.sin(t * 0.5) * 1.45);
      ctx.strokeStyle = 'rgba(255, 77, 0, 0.34)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(rx, ry, 7, 0, Math.PI * 2);
      ctx.moveTo(rx - 13, ry);
      ctx.lineTo(rx + 13, ry);
      ctx.moveTo(rx, ry - 13);
      ctx.lineTo(rx, ry + 13);
      ctx.stroke();
    };

    rafId = window.requestAnimationFrame(render);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('resize', resize);
    };
  }, [active]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 w-full h-full"
    />
  );
}
