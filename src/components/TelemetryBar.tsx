'use client';

import { useEffect, useRef } from 'react';
import { LayoutGrid, Monitor, Volume2, VolumeX } from 'lucide-react';
import { useOSStore } from '@/store/osStore';

interface TelemetryBarProps {
  isMobile: boolean;
  gpuTier: string;
}

export default function TelemetryBar({ isMobile, gpuTier }: TelemetryBarProps) {
  const sfxEnabled = useOSStore((s) => s.sfxEnabled);
  const crtEnabled = useOSStore((s) => s.crtEnabled);
  const toggleSfx = useOSStore((s) => s.toggleSfx);
  const toggleCrt = useOSStore((s) => s.toggleCrt);
  const tileOpenWindows = useOSStore((s) => s.tileOpenWindows);

  const fpsRef = useRef<HTMLSpanElement>(null);
  const cpuBarRef = useRef<HTMLDivElement>(null);
  const cpuTextRef = useRef<HTMLSpanElement>(null);
  const clockRef = useRef<HTMLSpanElement>(null);

  // Zero React re-render loop: updates FPS, simulated CPU load, and live WIB clock directly via DOM refs
  useEffect(() => {
    let rafId = 0;
    let frames = 0;
    let lastSample = performance.now();
    let smoothedFps = 60;

    const wibFormatter = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Jakarta',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    });

    const updateClock = () => {
      if (clockRef.current) {
        clockRef.current.textContent = `${wibFormatter.format(new Date())} WIB`;
      }
    };
    updateClock();
    const clockInterval = window.setInterval(updateClock, 500);

    const tick = (now: number) => {
      frames += 1;
      const elapsed = now - lastSample;
      if (elapsed >= 450) {
        const currentFps = Math.round((frames * 1000) / elapsed);
        smoothedFps = Math.round(smoothedFps * 0.4 + currentFps * 0.6);
        frames = 0;
        lastSample = now;

        if (fpsRef.current) {
          fpsRef.current.textContent = `${Math.min(144, smoothedFps)} FPS`;
          fpsRef.current.style.color = smoothedFps >= 48 ? '#00E599' : '#FFB800';
        }

        // Subtle telemetry CPU oscillation based on frame headroom
        const cpuPct = Math.max(
          11,
          Math.min(72, Math.round(22 + (60 - Math.min(60, smoothedFps)) * 0.9 + Math.sin(now * 0.002) * 5))
        );
        if (cpuTextRef.current) {
          cpuTextRef.current.textContent = `${cpuPct}%`;
        }
        if (cpuBarRef.current) {
          cpuBarRef.current.style.width = `${cpuPct}%`;
        }
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearInterval(clockInterval);
    };
  }, []);

  return (
    <header className="fixed top-0 inset-x-0 z-50 h-10 bg-[#121212] text-[#ECEBE6] border-b border-[#2C2C2C] px-3 sm:px-4 flex items-center justify-between gap-2 select-none">
      {/* Left Hardware Brand & Node LED */}
      <div className="flex items-center gap-2.5 min-w-0">
        <div className="flex items-center gap-1.5 shrink-0">
          <span className="inline-block h-2 w-2 rounded-full bg-[#00E599] shadow-[0_0_8px_#00E599] led-pulse" />
          <span className="font-mono text-[11px] font-bold tracking-[0.16em] text-[#ECEBE6]">
            OPEK-OS
          </span>
          <span className="hidden sm:inline-block rounded bg-[#FF4D00] px-1.5 py-0.5 font-mono text-[9px] font-bold tracking-wider text-[#121212]">
            v4.2
          </span>
        </div>

        <span className="hidden md:inline-block h-3.5 w-[1px] bg-[#2F2F2F]" />

        <span className="hidden md:inline-block font-mono text-[10px] tracking-[0.12em] text-[#9A9992] truncate">
          BANYUWANGI_NODE // GPU:{gpuTier.toUpperCase()}
        </span>
      </div>

      {/* Center Spatial Telemetry Readouts (Direct DOM refs — 0 re-renders) */}
      <div className="flex items-center gap-3 sm:gap-4 font-mono text-[10px] tracking-wider tabular-nums">
        <div className="hidden lg:flex items-center gap-1.5 text-[#A4A39B]">
          <span className="text-[#FF4D00]">●</span>
          <span>LAT -8.2162° LON 114.3725°</span>
        </div>

        <div className="hidden sm:flex items-center gap-1.5">
          <span className="text-[#7E7D76]">CPU</span>
          <div className="w-12 h-1.5 rounded-full bg-[#262626] overflow-hidden">
            <div
              ref={cpuBarRef}
              className="h-full bg-[#FF4D00] transition-[width] duration-300"
              style={{ width: '24%' }}
            />
          </div>
          <span ref={cpuTextRef} className="w-7 text-[#D6D5CE]">
            24%
          </span>
        </div>

        <span ref={fpsRef} className="font-bold text-[#00E599]">
          60 FPS
        </span>

        <span className="h-3.5 w-[1px] bg-[#2F2F2F]" />

        <span ref={clockRef} className="text-[#ECEBE6] font-medium">
          --:--:-- WIB
        </span>
      </div>

      {/* Right Quick Hardware Switches */}
      <div className="flex items-center gap-1.5">
        {!isMobile && (
          <button
            type="button"
            onClick={() => tileOpenWindows(window.innerWidth, window.innerHeight)}
            title="Auto-Tile Active Windows"
            className="flex items-center gap-1 rounded border border-[#303030] bg-[#1C1C1C] hover:border-[#FF4D00] hover:text-[#FF4D00] px-2 py-1 font-mono text-[10px] text-[#D8D7D0] transition-colors cursor-pointer"
          >
            <LayoutGrid className="w-3 h-3" />
            <span className="hidden xl:inline">TILE</span>
          </button>
        )}

        <button
          type="button"
          onClick={toggleSfx}
          title={sfxEnabled ? 'Mute Hardware SFX' : 'Enable Hardware SFX'}
          className={`flex items-center gap-1 rounded border px-2 py-1 font-mono text-[10px] transition-colors cursor-pointer ${
            sfxEnabled
              ? 'border-[#00E599]/40 bg-[#00E599]/10 text-[#00E599]'
              : 'border-[#303030] bg-[#1A1A1A] text-[#7D7C76]'
          }`}
        >
          {sfxEnabled ? <Volume2 className="w-3 h-3" /> : <VolumeX className="w-3 h-3" />}
          <span className="hidden sm:inline">{sfxEnabled ? 'SFX' : 'MUTE'}</span>
        </button>

        <button
          type="button"
          onClick={toggleCrt}
          title="Toggle CRT Phosphor Scanline Filter"
          className={`flex items-center gap-1 rounded border px-2 py-1 font-mono text-[10px] transition-colors cursor-pointer ${
            crtEnabled
              ? 'border-[#FF4D00]/60 bg-[#FF4D00]/15 text-[#FF4D00]'
              : 'border-[#303030] bg-[#1A1A1A] text-[#9A9992]'
          }`}
        >
          <Monitor className="w-3 h-3" />
          <span className="hidden sm:inline">{crtEnabled ? 'CRT' : 'CLN'}</span>
        </button>
      </div>
    </header>
  );
}
