'use client';

import React, { useEffect, useRef, useState } from 'react';
import { CloudSun, Cpu, MapPin, Radio, Wind } from 'lucide-react';
import { AppId, useOSStore } from '@/store/osStore';
import { DOCK_APPS } from '@/components/HardwareDock';
import { soundEngine } from '@/lib/soundEngine';

/** Draggable / Clickable Desktop Shortcut Icon on the Left Rail */
function DesktopShortcutIcon({
  app,
  pos,
  isRunning,
  onLaunch,
  onMove,
}: {
  app: (typeof DOCK_APPS)[number];
  pos: { x: number; y: number };
  isRunning: boolean;
  onLaunch: (id: AppId) => void;
  onMove: (id: AppId, x: number, y: number) => void;
}) {
  const Icon = app.icon;
  const elRef = useRef<HTMLButtonElement>(null);
  const dragRef = useRef<{
    active: boolean;
    moved: boolean;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  }>({ active: false, moved: false, startX: 0, startY: 0, origX: 0, origY: 0 });

  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      active: true,
      moved: false,
      startX: e.clientX,
      startY: e.clientY,
      origX: pos.x,
      origY: pos.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!dragRef.current.active || !elRef.current) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    if (Math.hypot(dx, dy) > 6) {
      dragRef.current.moved = true;
    }
    if (!dragRef.current.moved) return;

    const nx = Math.max(10, Math.min(window.innerWidth - 104, dragRef.current.origX + dx));
    const ny = Math.max(48, Math.min(window.innerHeight - 165, dragRef.current.origY + dy));
    elRef.current.style.transform = `translate3d(${nx}px, ${ny}px, 0)`;
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!dragRef.current.active) return;
    dragRef.current.active = false;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore
    }

    if (dragRef.current.moved) {
      const dx = e.clientX - dragRef.current.startX;
      const dy = e.clientY - dragRef.current.startY;
      const nx = Math.round(
        Math.max(10, Math.min(window.innerWidth - 104, dragRef.current.origX + dx))
      );
      const ny = Math.round(
        Math.max(48, Math.min(window.innerHeight - 165, dragRef.current.origY + dy))
      );
      soundEngine.playKeyClick(0.95);
      onMove(app.id, nx, ny);
    } else {
      onLaunch(app.id);
    }
  };

  return (
    <button
      ref={elRef}
      type="button"
      style={{ transform: `translate3d(${pos.x}px, ${pos.y}px, 0)` }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      title={`${app.fullLabel} — Click to launch · Drag to reposition`}
      className="group fixed top-0 left-0 z-[4] w-[86px] rounded-xl bg-[#F5F4EF]/90 hover:bg-[#121212] border border-[#121212]/18 hover:border-[#FF4D00] p-2 text-left transition-colors hw-keycap cursor-pointer select-none"
    >
      <div className="flex items-center justify-between">
        <div className="w-7 h-7 rounded-lg bg-[#E6E4DC] group-hover:bg-[#1E1E22] border border-[#121212]/12 group-hover:border-[#FF4D00]/50 flex items-center justify-center transition-colors">
          <Icon className="w-4 h-4 text-[#121212] group-hover:text-[#FF4D00] transition-colors" />
        </div>
        <span
          className={`h-2 w-2 rounded-full ${
            isRunning ? 'bg-[#FF4D00] shadow-[0_0_8px_#FF4D00]' : 'bg-[#BDBAB0]'
          }`}
        />
      </div>
      <div className="font-mono text-[9px] font-bold tracking-wider text-[#121212] group-hover:text-[#ECEBE6] mt-2 truncate">
        {app.fullLabel}
      </div>
      <div className="font-mono text-[8px] text-[#7A7870] group-hover:text-[#9A9991] mt-0.5">
        APP_{app.code}
      </div>
    </button>
  );
}

/** Floating Live System Telemetry Widget (CPU/GPU Load Graph, Banyuwangi Weather, Collab Badge) */
export function SystemTelemetryWidget({ compact = false }: { compact?: boolean }) {
  const openApp = useOSStore((s) => s.openApp);
  const graphRef = useRef<HTMLCanvasElement>(null);
  const cpuValRef = useRef<HTMLSpanElement>(null);
  const gpuValRef = useRef<HTMLSpanElement>(null);
  const [isNight, setIsNight] = useState(false);

  useEffect(() => {
    const hourWib = Number(
      new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Asia/Jakarta',
        hour: '2-digit',
        hour12: false,
      }).format(new Date())
    );
    setIsNight(hourWib >= 18 || hourWib < 5);
  }, []);

  // Live zero-rerender CPU/GPU dual-channel telemetry oscilloscope graph
  useEffect(() => {
    const canvas = graphRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const samples = 42;
    const cpuHistory = Array.from({ length: samples }, (_, i) => 26 + Math.sin(i * 0.4) * 7);
    const gpuHistory = Array.from({ length: samples }, (_, i) => 38 + Math.cos(i * 0.35) * 11);

    let tickCount = 0;
    const draw = () => {
      tickCount += 1;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const targetW = Math.max(100, Math.floor(canvas.clientWidth * dpr));
      const targetH = Math.max(40, Math.floor(canvas.clientHeight * dpr));
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      const nextCpu = Math.max(
        14,
        Math.min(68, Math.round(28 + Math.sin(tickCount * 0.25) * 9 + (Math.random() - 0.5) * 8))
      );
      const nextGpu = Math.max(
        20,
        Math.min(82, Math.round(44 + Math.cos(tickCount * 0.19) * 14 + (Math.random() - 0.5) * 9))
      );

      cpuHistory.push(nextCpu);
      cpuHistory.shift();
      gpuHistory.push(nextGpu);
      gpuHistory.shift();

      if (cpuValRef.current) cpuValRef.current.textContent = `${nextCpu}%`;
      if (gpuValRef.current) gpuValRef.current.textContent = `${nextGpu}%`;

      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      // Grid lines
      ctx.strokeStyle = 'rgba(236, 235, 230, 0.08)';
      ctx.lineWidth = 1;
      for (let g = 1; g < 3; g++) {
        const y = Math.round((h / 3) * g);
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }

      const drawSeries = (data: number[], stroke: string, fill: string) => {
        ctx.beginPath();
        const step = w / (data.length - 1);
        data.forEach((v, idx) => {
          const x = idx * step;
          const y = h - (v / 100) * (h - 6 * dpr) - 3 * dpr;
          if (idx === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        });
        ctx.strokeStyle = stroke;
        ctx.lineWidth = 1.6 * dpr;
        ctx.stroke();

        ctx.lineTo(w, h);
        ctx.lineTo(0, h);
        ctx.closePath();
        ctx.fillStyle = fill;
        ctx.fill();
      };

      drawSeries(gpuHistory, '#FF4D00', 'rgba(255, 77, 0, 0.14)');
      drawSeries(cpuHistory, '#00E599', 'rgba(0, 229, 153, 0.12)');
    };

    draw();
    const timer = window.setInterval(draw, 480);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <aside
      aria-label="Live System Telemetry Widget"
      className={`${
        compact
          ? 'w-full'
          : 'fixed right-4 top-14 z-[3] w-[252px]'
      } rounded-xl hardware-panel border border-[#121212]/22 overflow-hidden select-none`}
    >
      {/* Widget Header */}
      <div className="px-3 py-2 bg-[#E5E3DB] border-b border-[#121212]/14 flex items-center justify-between">
        <div className="flex items-center gap-1.5 font-mono text-[9.5px] font-bold tracking-[0.14em] text-[#121212]">
          <Cpu className="w-3.5 h-3.5 text-[#FF4D00]" />
          <span>SYS_TELEMETRY</span>
        </div>
        <span className="font-mono text-[8.5px] tracking-widest text-[#6D6B63]">
          NODE_BWI
        </span>
      </div>

      <div className="p-2.5 space-y-2.5 bg-[#131315] text-[#ECEBE6]">
        {/* Availability Status Badge */}
        <button
          type="button"
          onClick={() => openApp('dossier')}
          className="w-full rounded-lg bg-[#00E599]/10 hover:bg-[#00E599]/18 border border-[#00E599]/45 px-2.5 py-1.5 flex items-center justify-between gap-2 transition-colors cursor-pointer"
        >
          <span className="flex items-center gap-2 font-mono text-[9px] font-bold tracking-[0.12em] text-[#00E599]">
            <span className="h-2 w-2 rounded-full bg-[#00E599] shadow-[0_0_8px_#00E599] led-pulse shrink-0" />
            AVAILABLE FOR COLLABORATION
          </span>
          <Radio className="w-3 h-3 text-[#00E599] shrink-0" />
        </button>

        {/* CPU / GPU Live Graph */}
        <div className="rounded-lg bg-[#0C0C0E] border border-[#26262B] p-2">
          <div className="flex items-center justify-between font-mono text-[9px] mb-1.5 tabular-nums">
            <span className="text-[#00E599]">
              CPU <strong ref={cpuValRef}>28%</strong>
            </span>
            <span className="text-[#FF4D00]">
              GPU <strong ref={gpuValRef}>44%</strong>
            </span>
          </div>
          <canvas ref={graphRef} className="w-full h-12 block" />
        </div>

        {/* Banyuwangi Weather Telemetry */}
        <div className="rounded-lg bg-[#19191C] border border-[#2A2A30] p-2.5 font-mono text-[9.5px] space-y-1.5">
          <div className="flex items-center justify-between text-[#ECEBE6]">
            <span className="inline-flex items-center gap-1.5 font-bold">
              <MapPin className="w-3 h-3 text-[#FF4D00]" />
              BANYUWANGI, ID
            </span>
            <span className="inline-flex items-center gap-1 text-[#FFB800]">
              <CloudSun className="w-3 h-3" />
              {isNight ? '25.4°C' : '30.6°C'}
            </span>
          </div>
          <div className="flex items-center justify-between text-[9px] text-[#9E9D95]">
            <span>IJEN RIM (2,386m)</span>
            <span className="text-[#00E599]">{isNight ? '8.1°C BLUE FIRE' : '13.4°C MIST'}</span>
          </div>
          <div className="flex items-center justify-between text-[9px] text-[#9E9D95]">
            <span className="inline-flex items-center gap-1">
              <Wind className="w-2.5 h-2.5 text-[#00E599]" /> 12 km/h ESE
            </span>
            <span>RH 74% // -8.2162°</span>
          </div>
        </div>
      </div>
    </aside>
  );
}

export default function DesktopIconsLayer() {
  const windows = useOSStore((s) => s.windows);
  const desktopIconPositions = useOSStore((s) => s.desktopIconPositions);
  const openApp = useOSStore((s) => s.openApp);
  const updateDesktopIconPos = useOSStore((s) => s.updateDesktopIconPos);

  return (
    <div aria-label="Desktop Application Shortcuts">
      {DOCK_APPS.map((app) => (
        <DesktopShortcutIcon
          key={app.id}
          app={app}
          pos={desktopIconPositions[app.id]}
          isRunning={windows[app.id].isOpen}
          onLaunch={openApp}
          onMove={updateDesktopIconPos}
        />
      ))}
    </div>
  );
}
