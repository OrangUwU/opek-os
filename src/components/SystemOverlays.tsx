'use client';

import { useEffect, useRef } from 'react';
import {
  ExternalLink,
  Info,
  LayoutGrid,
  Lock,
  Monitor,
  Terminal,
  Unlock,
  X,
} from 'lucide-react';
import { useOSStore } from '@/store/osStore';
import { soundEngine } from '@/lib/soundEngine';

/** Custom Right-Click Desktop Context Menu */
export function DesktopContextMenu() {
  const contextMenu = useOSStore((s) => s.contextMenu);
  const crtEnabled = useOSStore((s) => s.crtEnabled);
  const closeContextMenu = useOSStore((s) => s.closeContextMenu);
  const openApp = useOSStore((s) => s.openApp);
  const arrangeWindows = useOSStore((s) => s.arrangeWindows);
  const toggleCrt = useOSStore((s) => s.toggleCrt);
  const setAboutOpen = useOSStore((s) => s.setAboutOpen);
  const setLocked = useOSStore((s) => s.setLocked);

  useEffect(() => {
    if (!contextMenu.open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeContextMenu();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [contextMenu.open, closeContextMenu]);

  if (!contextMenu.open) return null;

  return (
    <div
      style={{ left: `${contextMenu.x}px`, top: `${contextMenu.y}px` }}
      onPointerDown={(e) => e.stopPropagation()}
      onContextMenu={(e) => e.preventDefault()}
      className="fixed z-[700] w-56 rounded-xl border border-[#383840] bg-[#141416]/96 backdrop-blur-xl p-1.5 shadow-[0_24px_60px_rgba(0,0,0,0.7)] font-mono text-[11px] text-[#ECEBE6] select-none"
    >
      <div className="px-2.5 py-1 text-[9px] tracking-[0.16em] text-[#FF4D00] font-bold border-b border-[#27272D] mb-1">
        DESKTOP // CONTEXT BUS
      </div>

      <button
        type="button"
        onClick={() => openApp('terminal')}
        className="w-full flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left hover:bg-[#FF4D00] hover:text-[#121212] transition-colors cursor-pointer"
      >
        <Terminal className="w-3.5 h-3.5 shrink-0" />
        <span>New Terminal</span>
      </button>

      <button
        type="button"
        onClick={() => arrangeWindows(window.innerWidth, window.innerHeight)}
        className="w-full flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left hover:bg-[#FF4D00] hover:text-[#121212] transition-colors cursor-pointer"
      >
        <LayoutGrid className="w-3.5 h-3.5 shrink-0" />
        <span>Arrange Windows</span>
      </button>

      <button
        type="button"
        onClick={() => {
          closeContextMenu();
          toggleCrt();
        }}
        className="w-full flex items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left hover:bg-[#FF4D00] hover:text-[#121212] transition-colors cursor-pointer"
      >
        <span className="flex items-center gap-2.5">
          <Monitor className="w-3.5 h-3.5 shrink-0" />
          <span>Toggle CRT Filter</span>
        </span>
        <span className="text-[9px] opacity-80">{crtEnabled ? 'ON' : 'OFF'}</span>
      </button>

      <a
        href="https://github.com/OrangUwU"
        target="_blank"
        rel="noreferrer"
        onClick={() => {
          soundEngine.playTelemetryPing();
          closeContextMenu();
        }}
        className="w-full flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left text-[#00E599] hover:bg-[#FF4D00] hover:text-[#121212] transition-colors cursor-pointer"
      >
        <ExternalLink className="w-3.5 h-3.5 shrink-0" />
        <span>Inspect Source @OrangUwU</span>
      </a>

      <div className="my-1 h-[1px] bg-[#28282E]" />

      <button
        type="button"
        onClick={() => setAboutOpen(true)}
        className="w-full flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left hover:bg-[#FF4D00] hover:text-[#121212] transition-colors cursor-pointer"
      >
        <Info className="w-3.5 h-3.5 shrink-0" />
        <span>About OPEK-OS</span>
      </button>

      <button
        type="button"
        onClick={() => setLocked(true)}
        className="w-full flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left text-[#FFB800] hover:bg-[#FF4D00] hover:text-[#121212] transition-colors cursor-pointer"
      >
        <Lock className="w-3.5 h-3.5 shrink-0" />
        <span>Sleep / Lock Screen</span>
      </button>
    </div>
  );
}

/** Machined About OPEK-OS Hardware Spec Modal */
export function AboutOSModal() {
  const aboutOpen = useOSStore((s) => s.aboutOpen);
  const setAboutOpen = useOSStore((s) => s.setAboutOpen);

  if (!aboutOpen) return null;

  return (
    <div
      onPointerDown={() => setAboutOpen(false)}
      className="fixed inset-0 z-[800] bg-black/65 backdrop-blur-sm flex items-center justify-center p-4 select-none"
    >
      <div
        onPointerDown={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl hardware-panel border-2 border-[#121212] overflow-hidden shadow-[0_36px_90px_rgba(0,0,0,0.7)]"
      >
        <div className="px-4 py-2.5 bg-[#E4E2DA] border-b border-[#121212]/18 flex items-center justify-between">
          <div className="flex items-center gap-2 font-mono text-[10px] font-bold tracking-[0.16em] text-[#121212]">
            <span className="h-2 w-2 rounded-full bg-[#FF4D00]" />
            ABOUT OPEK-OS // HARDWARE SPEC
          </div>
          <button
            type="button"
            onClick={() => setAboutOpen(false)}
            className="hw-btn w-6 h-6 rounded-md bg-[#FF4D00] text-[#ECEBE6] flex items-center justify-center cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="p-5 bg-[#141416] text-[#ECEBE6] space-y-4">
          <div className="flex items-center gap-3.5">
            <div className="w-14 h-14 rounded-xl bg-[#1C1C20] border-2 border-[#FF4D00] flex items-center justify-center shrink-0">
              <div className="w-7 h-7 rounded-full border-[3px] border-[#FF4D00] flex items-center justify-center">
                <div className="w-2.5 h-2.5 rounded-full bg-[#ECEBE6]" />
              </div>
            </div>
            <div>
              <h2 className="font-display text-lg font-bold tracking-tight">
                OPEK-OS // TACTILE DESKTOP
              </h2>
              <div className="font-mono text-[10px] text-[#00E599]">
                KERNEL v4.2.6 · BANYUWANGI_ID (UTC+7)
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 font-mono text-[10px]">
            <div className="rounded-lg bg-[#1B1B1F] border border-[#2B2B32] p-2.5">
              <div className="text-[#888780] text-[9px]">OPERATOR</div>
              <div className="font-bold mt-0.5">Achmad Taufiqur Rachman</div>
            </div>
            <div className="rounded-lg bg-[#1B1B1F] border border-[#2B2B32] p-2.5">
              <div className="text-[#888780] text-[9px]">AFFILIATION</div>
              <div className="font-bold mt-0.5">SMAN 1 Giri (XI-2 Saintek)</div>
            </div>
            <div className="rounded-lg bg-[#1B1B1F] border border-[#2B2B32] p-2.5">
              <div className="text-[#888780] text-[9px]">GRAPHICS ENGINE</div>
              <div className="font-bold text-[#00E599] mt-0.5">R3F + Custom GLSL + GSAP</div>
            </div>
            <div className="rounded-lg bg-[#1B1B1F] border border-[#2B2B32] p-2.5">
              <div className="text-[#888780] text-[9px]">AUDIO ENGINE</div>
              <div className="font-bold text-[#FF4D00] mt-0.5">Procedural Web Audio DSP</div>
            </div>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-[#26262C] font-mono text-[10px]">
            <a
              href="https://github.com/OrangUwU"
              target="_blank"
              rel="noreferrer"
              className="text-[#00E599] hover:text-[#FF4D00] transition-colors"
            >
              github.com/OrangUwU ↗
            </a>
            <button
              type="button"
              onClick={() => setAboutOpen(false)}
              className="hw-btn rounded-md bg-[#ECEBE6] text-[#121212] px-3 py-1.5 font-bold cursor-pointer"
            >
              CLOSE
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Sleep / Lock Screen Hardware Standby Overlay */
export function LockScreenOverlay() {
  const isLocked = useOSStore((s) => s.isLocked);
  const setLocked = useOSStore((s) => s.setLocked);
  const timeRef = useRef<HTMLDivElement>(null);
  const dateRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isLocked) return;

    const timeFmt = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Jakarta',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    });
    const dateFmt = new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Jakarta',
      weekday: 'long',
      year: 'numeric',
      month: 'short',
      day: '2-digit',
    });

    const tick = () => {
      const now = new Date();
      if (timeRef.current) timeRef.current.textContent = timeFmt.format(now);
      if (dateRef.current) dateRef.current.textContent = `${dateFmt.format(now).toUpperCase()} · WIB (UTC+7)`;
    };
    tick();
    const id = window.setInterval(tick, 500);

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') setLocked(false);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.clearInterval(id);
      window.removeEventListener('keydown', onKey);
    };
  }, [isLocked, setLocked]);

  if (!isLocked) return null;

  return (
    <div
      onClick={() => setLocked(false)}
      className="fixed inset-0 z-[900] bg-[#0D0D0F]/96 backdrop-blur-2xl text-[#ECEBE6] flex flex-col items-center justify-center p-6 select-none cursor-pointer"
    >
      <div className="flex items-center gap-2 font-mono text-[10px] tracking-[0.22em] text-[#FF4D00] mb-5">
        <span className="h-2 w-2 rounded-full bg-[#FF4D00] shadow-[0_0_12px_#FF4D00] led-pulse" />
        OPEK-OS // SLEEP STANDBY LOCKED
      </div>

      <div
        ref={timeRef}
        className="font-mono text-5xl sm:text-7xl font-bold tracking-tight text-[#ECEBE6] tabular-nums"
      >
        00:00:00
      </div>

      <div
        ref={dateRef}
        className="font-mono text-[11px] tracking-[0.2em] text-[#00E599] mt-2"
      >
        BANYUWANGI_ID · WIB (UTC+7)
      </div>

      <div className="mt-10 rounded-xl border border-[#2C2C32] bg-[#151518] px-5 py-3 flex items-center gap-3">
        <div className="w-9 h-9 rounded-lg bg-[#FF4D00] text-[#121212] flex items-center justify-center font-mono font-bold text-xs">
          OP
        </div>
        <div className="text-left">
          <div className="font-display text-xs font-bold">ACHMAD TAUFIQUR RACHMAN</div>
          <div className="font-mono text-[10px] text-[#8E8D86]">
            -8.2162° S, 114.3725° E // NODE BANYUWANGI
          </div>
        </div>
      </div>

      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setLocked(false);
        }}
        className="mt-8 hw-btn inline-flex items-center gap-2 rounded-lg bg-[#ECEBE6] text-[#121212] px-5 py-2.5 font-mono text-xs font-bold tracking-widest cursor-pointer"
      >
        <Unlock className="w-4 h-4 text-[#FF4D00]" />
        CLICK OR PRESS ENTER TO WAKE
      </button>
    </div>
  );
}
