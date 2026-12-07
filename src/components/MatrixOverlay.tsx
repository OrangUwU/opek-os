'use client';

import { useEffect, useRef } from 'react';
import { useOSStore } from '@/store/osStore';

export default function MatrixOverlay() {
  const active = useOSStore((s) => s.matrixOverlay);
  const toggleMatrix = useOSStore((s) => s.toggleMatrix);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!active) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const chars = '01OPEK-IJEN8°03S114°14E2386MΔΣλ#FF4D00';
    const fontSize = 14;
    let columns = 0;
    let drops: number[] = [];

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      columns = Math.ceil(canvas.width / fontSize);
      drops = Array.from({ length: columns }, () => Math.random() * -40);
    };
    resize();
    window.addEventListener('resize', resize);

    let rafId = 0;
    let lastDraw = 0;

    const draw = (ts: number) => {
      rafId = window.requestAnimationFrame(draw);
      if (ts - lastDraw < 42) return;
      lastDraw = ts;

      ctx.fillStyle = 'rgba(18, 18, 18, 0.14)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.font = `600 ${fontSize}px monospace`;
      for (let i = 0; i < drops.length; i++) {
        const ch = chars[Math.floor(Math.random() * chars.length)];
        const isOrange = Math.random() > 0.94;
        ctx.fillStyle = isOrange ? '#FF4D00' : '#00E599';
        ctx.fillText(ch, i * fontSize, drops[i] * fontSize);

        if (drops[i] * fontSize > canvas.height && Math.random() > 0.975) {
          drops[i] = 0;
        }
        drops[i] += 1;
      }
    };

    rafId = window.requestAnimationFrame(draw);

    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') toggleMatrix(false);
    };
    window.addEventListener('keydown', onEsc);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('keydown', onEsc);
    };
  }, [active, toggleMatrix]);

  if (!active) return null;

  return (
    <div
      onClick={() => toggleMatrix(false)}
      className="fixed inset-0 z-[900] cursor-pointer bg-[#121212]/40 backdrop-blur-[1px]"
      title="Click or press Esc to disengage Matrix Telemetry Rain"
    >
      <canvas ref={canvasRef} className="w-full h-full block opacity-85" />
      <div className="fixed top-14 left-1/2 -translate-x-1/2 rounded-full bg-[#121212]/90 border border-[#00E599] px-4 py-1.5 font-mono text-[11px] font-bold tracking-widest text-[#00E599] shadow-lg">
        OPEK MATRIX TELEMETRY RAIN // CLICK OR PRESS ESC TO EXIT
      </div>
    </div>
  );
}
