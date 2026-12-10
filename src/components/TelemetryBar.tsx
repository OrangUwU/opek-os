'use client';

import { useEffect, useRef, useState } from 'react';
import {
  Command,
  Info,
  LayoutGrid,
  Lock,
  Maximize2,
  Minus,
  Monitor,
  RotateCcw,
  Volume2,
  VolumeX,
  X,
  Crosshair,
  ChevronDown,
} from 'lucide-react';
import { useOSStore } from '@/store/osStore';
import { soundEngine } from '@/lib/soundEngine';

interface TelemetryBarProps {
  isMobile: boolean;
}

export default function TelemetryBar({ isMobile }: TelemetryBarProps) {
  const sfxEnabled = useOSStore((s) => s.sfxEnabled);
  const crtEnabled = useOSStore((s) => s.crtEnabled);
  const activeAppId = useOSStore((s) => s.activeAppId);
  const windows = useOSStore((s) => s.windows);

  const toggleSfx = useOSStore((s) => s.toggleSfx);
  const toggleCrt = useOSStore((s) => s.toggleCrt);
  const setAboutOpen = useOSStore((s) => s.setAboutOpen);
  const setLocked = useOSStore((s) => s.setLocked);
  const arrangeWindows = useOSStore((s) => s.arrangeWindows);
  const resetDesktopLayout = useOSStore((s) => s.resetDesktopLayout);
  const toggleMinimize = useOSStore((s) => s.toggleMinimize);
  const toggleMaximize = useOSStore((s) => s.toggleMaximize);
  const centerWindow = useOSStore((s) => s.centerWindow);
  const closeApp = useOSStore((s) => s.closeApp);

  const [openMenu, setOpenMenu] = useState<'system' | 'app' | null>(null);
  const menuContainerRef = useRef<HTMLDivElement>(null);

  const fpsRef = useRef<HTMLSpanElement>(null);
  const clockRef = useRef<HTMLSpanElement>(null);

  // Close dropdown menus on outside pointer click or Escape
  useEffect(() => {
    if (!openMenu) return;
    const onDown = (e: PointerEvent) => {
      if (menuContainerRef.current && !menuContainerRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenMenu(null);
    };
    window.addEventListener('pointerdown', onDown);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [openMenu]);

  // Zero-rerender telemetry loop: updates live FPS and WIB (UTC+7) clock directly via DOM refs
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
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearInterval(clockInterval);
    };
  }, []);

  const focusedWindow = activeAppId ? windows[activeAppId] : null;

  return (
    <header className="fixed top-0 inset-x-0 z-[500] h-10 bg-[#121212]/96 backdrop-blur-md text-[#ECEBE6] border-b border-[#2B2B2F] px-2.5 sm:px-3.5 flex items-center justify-between gap-2 select-none">
      {/* Left: [OPEK-OS ⌘] System Menu + Focused App Quick Menu */}
      <div ref={menuContainerRef} className="relative flex items-center gap-1.5 sm:gap-2 min-w-0">
        {/* System Menu Trigger */}
        <button
          type="button"
          onClick={() => {
            soundEngine.playKeyClick(1.1);
            setOpenMenu((prev) => (prev === 'system' ? null : 'system'));
          }}
          className={`flex items-center gap-1.5 rounded-md border px-2 py-1 font-mono text-[10px] font-bold tracking-[0.14em] transition-colors cursor-pointer shrink-0 ${
            openMenu === 'system'
              ? 'bg-[#FF4D00] border-[#FF4D00] text-[#121212]'
              : 'bg-[#1B1B1E] border-[#323238] text-[#ECEBE6] hover:border-[#FF4D00]'
          }`}
          aria-expanded={openMenu === 'system'}
        >
          <span className="inline-block h-1.5 w-1.5 rounded-full bg-[#00E599] shadow-[0_0_8px_#00E599] led-pulse" />
          <span>OPEK-OS</span>
          <Command className="w-3 h-3" />
        </button>

        {/* System Menu Dropdown */}
        {openMenu === 'system' && (
          <div className="absolute top-10 left-0 z-[600] w-60 rounded-xl border border-[#34343A] bg-[#161618]/98 backdrop-blur-xl p-1.5 shadow-[0_22px_50px_rgba(0,0,0,0.65)] font-mono text-[11px]">
            <div className="px-2.5 py-1.5 border-b border-[#27272C] mb-1">
              <div className="text-[10px] font-bold tracking-[0.16em] text-[#FF4D00]">
                OPEK-OS KERNEL v4.2.6
              </div>
              <div className="text-[9px] text-[#8A8982] mt-0.5">
                NODE: BANYUWANGI_ID // TACTILE DESKTOP
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setOpenMenu(null);
                setAboutOpen(true);
              }}
              className="w-full flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left text-[#ECEBE6] hover:bg-[#FF4D00] hover:text-[#121212] transition-colors cursor-pointer"
            >
              <Info className="w-3.5 h-3.5 shrink-0" />
              <span>About OPEK-OS</span>
            </button>

            {!isMobile && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setOpenMenu(null);
                    arrangeWindows(window.innerWidth, window.innerHeight);
                  }}
                  className="w-full flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left text-[#ECEBE6] hover:bg-[#FF4D00] hover:text-[#121212] transition-colors cursor-pointer"
                >
                  <LayoutGrid className="w-3.5 h-3.5 shrink-0" />
                  <span>Arrange Open Windows</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setOpenMenu(null);
                    soundEngine.playSuccessChime();
                    resetDesktopLayout(window.innerWidth, window.innerHeight);
                  }}
                  className="w-full flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left text-[#ECEBE6] hover:bg-[#FF4D00] hover:text-[#121212] transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                  <span>Reset Window Layout</span>
                </button>
              </>
            )}

            <button
              type="button"
              onClick={() => {
                setOpenMenu(null);
                toggleCrt();
              }}
              className="w-full flex items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-[#ECEBE6] hover:bg-[#FF4D00] hover:text-[#121212] transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-2.5">
                <Monitor className="w-3.5 h-3.5 shrink-0" />
                <span>CRT Scanline Overlay</span>
              </span>
              <span className="text-[9px] font-bold opacity-80">{crtEnabled ? 'ON' : 'OFF'}</span>
            </button>

            <div className="my-1 h-[1px] bg-[#28282D]" />

            <button
              type="button"
              onClick={() => {
                setOpenMenu(null);
                setLocked(true);
              }}
              className="w-full flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left text-[#FFB800] hover:bg-[#FF4D00] hover:text-[#121212] transition-colors cursor-pointer"
            >
              <Lock className="w-3.5 h-3.5 shrink-0" />
              <span>Sleep / Lock Screen</span>
            </button>
          </div>
        )}

        {/* Active Focused App Title & Quick App Menu (Desktop) */}
        {!isMobile && focusedWindow && focusedWindow.isOpen && !focusedWindow.isMinimized && (
          <>
            <span className="h-3.5 w-[1px] bg-[#2F2F35]" />
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playKeyClick(1.0);
                  setOpenMenu((prev) => (prev === 'app' ? null : 'app'));
                }}
                className={`flex items-center gap-1.5 rounded-md px-2 py-1 font-mono text-[10px] tracking-wider transition-colors cursor-pointer ${
                  openMenu === 'app'
                    ? 'bg-[#ECEBE6] text-[#121212] font-bold'
                    : 'text-[#DCDAD2] hover:bg-[#1E1E22]'
                }`}
              >
                <span className="text-[#FF4D00] font-bold">{focusedWindow.title}</span>
                <ChevronDown className="w-3 h-3 opacity-70" />
              </button>

              {openMenu === 'app' && (
                <div className="absolute top-9 left-0 z-[600] w-52 rounded-xl border border-[#34343A] bg-[#161618]/98 backdrop-blur-xl p-1.5 shadow-[0_22px_50px_rgba(0,0,0,0.65)] font-mono text-[11px]">
                  <div className="px-2.5 py-1 text-[9px] text-[#8E8D86] border-b border-[#27272C] mb-1 truncate">
                    {focusedWindow.code} // {focusedWindow.subtitle}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setOpenMenu(null);
                      toggleMinimize(focusedWindow.id);
                    }}
                    className="w-full flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-[#ECEBE6] hover:bg-[#FF4D00] hover:text-[#121212] cursor-pointer"
                  >
                    <Minus className="w-3.5 h-3.5" /> Minimize to Dock
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setOpenMenu(null);
                      toggleMaximize(focusedWindow.id);
                    }}
                    className="w-full flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-[#ECEBE6] hover:bg-[#FF4D00] hover:text-[#121212] cursor-pointer"
                  >
                    <Maximize2 className="w-3.5 h-3.5" />
                    {focusedWindow.isMaximized ? 'Restore Window' : 'Maximize Window'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setOpenMenu(null);
                      centerWindow(focusedWindow.id, window.innerWidth, window.innerHeight);
                    }}
                    className="w-full flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-[#ECEBE6] hover:bg-[#FF4D00] hover:text-[#121212] cursor-pointer"
                  >
                    <Crosshair className="w-3.5 h-3.5" /> Center on Desktop
                  </button>
                  <div className="my-1 h-[1px] bg-[#28282D]" />
                  <button
                    type="button"
                    onClick={() => {
                      setOpenMenu(null);
                      closeApp(focusedWindow.id);
                    }}
                    className="w-full flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-[#FF4D00] hover:bg-[#FF4D00] hover:text-[#121212] cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" /> Quit {focusedWindow.title}
                  </button>
                </div>
              )}
            </div>
          </>
        )}
      </div>

      {/* Right: Live FPS, Banyuwangi Coords, [CRT: ON/OFF], [AUDIO: ON/OFF], Live WIB Clock */}
      <div className="flex items-center gap-1.5 sm:gap-2.5 font-mono text-[10px] tracking-wider tabular-nums shrink-0">
        {/* Live FPS counter via direct DOM ref */}
        <span
          ref={fpsRef}
          className="font-bold text-[#00E599] px-1.5 py-0.5 rounded bg-[#18181B] border border-[#28282E]"
        >
          60 FPS
        </span>

        {/* Live Banyuwangi Coordinates */}
        <div className="hidden lg:flex items-center gap-1.5 text-[#B4B3AB]">
          <span className="text-[#FF4D00]">●</span>
          <span>-8.2162° S, 114.3725° E</span>
        </div>

        {/* [CRT: ON/OFF] Toggle */}
        <button
          type="button"
          onClick={toggleCrt}
          title="Toggle CRT Phosphor Scanline Overlay"
          className={`flex items-center gap-1 rounded border px-1.5 sm:px-2 py-1 font-mono text-[9.5px] font-bold transition-colors cursor-pointer ${
            crtEnabled
              ? 'border-[#FF4D00]/70 bg-[#FF4D00]/15 text-[#FF4D00]'
              : 'border-[#303036] bg-[#1A1A1D] text-[#9A9992] hover:border-[#555]'
          }`}
        >
          <Monitor className="w-3 h-3" />
          <span className="hidden sm:inline">CRT: {crtEnabled ? 'ON' : 'OFF'}</span>
        </button>

        {/* [AUDIO / SFX: ON/OFF] Global Hardware Switch */}
        <button
          type="button"
          onClick={toggleSfx}
          title={sfxEnabled ? 'Mute Procedural Audio SFX' : 'Enable Procedural Audio SFX'}
          className={`flex items-center gap-1 rounded border px-1.5 sm:px-2 py-1 font-mono text-[9.5px] font-bold transition-colors cursor-pointer ${
            sfxEnabled
              ? 'border-[#00E599]/50 bg-[#00E599]/12 text-[#00E599]'
              : 'border-[#303036] bg-[#1A1A1D] text-[#7D7C76] hover:border-[#555]'
          }`}
        >
          {sfxEnabled ? <Volume2 className="w-3 h-3" /> : <VolumeX className="w-3 h-3" />}
          <span className="hidden sm:inline">SFX: {sfxEnabled ? 'ON' : 'OFF'}</span>
        </button>

        <span className="hidden sm:inline-block h-3.5 w-[1px] bg-[#2F2F35]" />

        {/* Live WIB (UTC+7) Clock via direct DOM ref */}
        <span ref={clockRef} className="text-[#ECEBE6] font-semibold">
          --:--:-- WIB
        </span>
      </div>
    </header>
  );
}
