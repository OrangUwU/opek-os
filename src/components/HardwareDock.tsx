'use client';

import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import {
  Activity,
  AudioWaveform,
  FileCode2,
  Mountain,
  Radio,
  Terminal,
  Volume2,
  VolumeX,
  Monitor,
} from 'lucide-react';
import { AppId, useOSStore } from '@/store/osStore';
import { soundEngine } from '@/lib/soundEngine';

export interface DockAppItem {
  id: AppId;
  shortLabel: string;
  fullLabel: string;
  code: string;
  icon: typeof Terminal;
  accent: string;
}

export const DOCK_APPS: DockAppItem[] = [
  {
    id: 'terminal',
    shortLabel: 'TERM',
    fullLabel: 'TERMINAL.SH',
    code: '01',
    icon: Terminal,
    accent: '#00E599',
  },
  {
    id: 'ijen',
    shortLabel: 'IJEN 3D',
    fullLabel: 'IJEN-3D.GIS',
    code: '02',
    icon: Mountain,
    accent: '#00E599',
  },
  {
    id: 'synth',
    shortLabel: 'SYNTH',
    fullLabel: 'SYNTH-DECK.FM',
    code: '03',
    icon: AudioWaveform,
    accent: '#FF4D00',
  },
  {
    id: 'avelora',
    shortLabel: 'STAGE',
    fullLabel: 'AVELORA.CMD',
    code: '04',
    icon: Radio,
    accent: '#FFB800',
  },
  {
    id: 'dossier',
    shortLabel: 'DOSSIER',
    fullLabel: 'DOSSIER.SYS',
    code: '05',
    icon: FileCode2,
    accent: '#ECEBE6',
  },
];

interface HardwareDockProps {
  isMobile: boolean;
}

export default function HardwareDock({ isMobile }: HardwareDockProps) {
  const windows = useOSStore((s) => s.windows);
  const activeAppId = useOSStore((s) => s.activeAppId);
  const activeMobileApp = useOSStore((s) => s.activeMobileApp);
  const sfxEnabled = useOSStore((s) => s.sfxEnabled);
  const crtEnabled = useOSStore((s) => s.crtEnabled);

  const openApp = useOSStore((s) => s.openApp);
  const toggleMinimize = useOSStore((s) => s.toggleMinimize);
  const setActiveMobileApp = useOSStore((s) => s.setActiveMobileApp);
  const toggleSfx = useOSStore((s) => s.toggleSfx);
  const toggleCrt = useOSStore((s) => s.toggleCrt);

  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const quickScaleRefs = useRef<gsap.QuickToFunc[]>([]);
  const quickYRefs = useRef<gsap.QuickToFunc[]>([]);

  // Initialize GSAP quickTo magnetic spring scaling on desktop
  useEffect(() => {
    if (isMobile) return;
    quickScaleRefs.current = itemRefs.current.map((el) =>
      el
        ? gsap.quickTo(el, 'scale', { duration: 0.28, ease: 'elastic.out(1, 0.55)' })
        : ((() => {}) as unknown as gsap.QuickToFunc)
    );
    quickYRefs.current = itemRefs.current.map((el) =>
      el
        ? gsap.quickTo(el, 'y', { duration: 0.24, ease: 'power3.out' })
        : ((() => {}) as unknown as gsap.QuickToFunc)
    );
  }, [isMobile]);

  const handleDockPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isMobile) return;
    const pointerX = e.clientX;
    itemRefs.current.forEach((el, idx) => {
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const center = rect.left + rect.width / 2;
      const dist = Math.abs(pointerX - center);
      const influence = Math.max(0, 1 - dist / 120);
      const targetScale = 1 + influence * 0.24;
      const targetY = -influence * 8;
      quickScaleRefs.current[idx]?.(targetScale);
      quickYRefs.current[idx]?.(targetY);
    });
  };

  const handleDockPointerLeave = () => {
    if (isMobile) return;
    itemRefs.current.forEach((_, idx) => {
      quickScaleRefs.current[idx]?.(1);
      quickYRefs.current[idx]?.(0);
    });
  };

  const handleAppClick = (id: AppId) => {
    if (isMobile) {
      setActiveMobileApp(id);
      return;
    }
    const win = windows[id];
    if (win.isOpen && !win.isMinimized && activeAppId === id) {
      toggleMinimize(id);
    } else {
      openApp(id);
    }
  };

  // Mobile Adaptive Bottom Hardware Switcher
  if (isMobile) {
    return (
      <nav
        aria-label="Mobile OS App Switcher"
        className="fixed bottom-0 inset-x-0 z-50 bg-[#121212] border-t border-[#2C2C2C] px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))]"
      >
        <div className="grid grid-cols-5 gap-1.5">
          {DOCK_APPS.map((app) => {
            const Icon = app.icon;
            const isActive = activeMobileApp === app.id;
            return (
              <button
                key={app.id}
                type="button"
                onClick={() => handleAppClick(app.id)}
                className={`flex flex-col items-center justify-center gap-1 rounded-lg py-1.5 px-1 border transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-[#FF4D00] border-[#FF4D00] text-[#121212]'
                    : 'bg-[#1B1B1B] border-[#2C2C2C] text-[#D2D1CA]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="font-mono text-[9px] font-bold tracking-wider leading-none">
                  {app.shortLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    );
  }

  // Desktop Floating Magnetic Hardware Dock
  return (
    <div className="fixed bottom-3.5 left-1/2 -translate-x-1/2 z-[100] pointer-events-auto">
      <div
        onPointerMove={handleDockPointerMove}
        onPointerLeave={handleDockPointerLeave}
        className="flex items-center gap-2 rounded-2xl bg-[#121212]/95 backdrop-blur-md border border-[#323232] px-3 py-2 shadow-[0_20px_50px_rgba(18,18,18,0.55),inset_0_1px_0_rgba(255,255,255,0.12)]"
      >
        {/* Status Indicator Module */}
        <div className="hidden lg:flex flex-col items-center justify-center px-2 border-r border-[#2B2B2B] mr-0.5">
          <Activity className="w-3.5 h-3.5 text-[#00E599]" />
          <span className="font-mono text-[8px] tracking-widest text-[#7E7D77] mt-0.5">
            BUS
          </span>
        </div>

        {/* 5 Core Interactive Modules */}
        <div className="flex items-end gap-2">
          {DOCK_APPS.map((app, index) => {
            const Icon = app.icon;
            const win = windows[app.id];
            const isOpen = win.isOpen;
            const isFocused = activeAppId === app.id && win.isOpen && !win.isMinimized;

            return (
              <button
                key={app.id}
                ref={(el) => {
                  itemRefs.current[index] = el;
                }}
                type="button"
                onClick={() => handleAppClick(app.id)}
                onMouseEnter={() => soundEngine.playDialTick(0.2 + index * 0.14)}
                className={`group relative flex flex-col items-center justify-center w-[62px] h-[52px] rounded-xl border transition-colors cursor-pointer origin-bottom ${
                  isFocused
                    ? 'bg-[#ECEBE6] border-[#FF4D00] text-[#121212] shadow-[0_0_18px_rgba(255,77,0,0.3)]'
                    : isOpen
                      ? 'bg-[#222222] border-[#424242] text-[#ECEBE6] hover:border-[#FF4D00]'
                      : 'bg-[#191919] border-[#2C2C2C] text-[#BDBCB4] hover:border-[#555550] hover:text-[#ECEBE6]'
                }`}
              >
                {/* Floating Tooltip */}
                <span className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity absolute -top-9 left-1/2 -translate-x-1/2 whitespace-nowrap rounded bg-[#121212] border border-[#FF4D00]/60 px-2 py-0.5 font-mono text-[10px] font-bold tracking-wider text-[#ECEBE6] shadow-lg">
                  {app.code} // {app.fullLabel}
                </span>

                <Icon className="w-[18px] h-[18px] mb-1" />
                <span className="font-mono text-[9px] font-bold tracking-wider leading-none">
                  {app.shortLabel}
                </span>

                {/* Active Hardware LED Bar */}
                <span
                  className="absolute -bottom-1 h-1 rounded-full transition-all"
                  style={{
                    width: isFocused ? '22px' : isOpen ? '10px' : '0px',
                    backgroundColor: isFocused ? '#FF4D00' : '#00E599',
                    boxShadow: isFocused
                      ? '0 0 8px #FF4D00'
                      : isOpen
                        ? '0 0 6px #00E599'
                        : 'none',
                  }}
                />
              </button>
            );
          })}
        </div>

        {/* Hardware Divider */}
        <div className="h-9 w-[1px] bg-[#2C2C2C] mx-1" />

        {/* Quick Hardware Toggles: [SFX ON/OFF] & [CRT / CLEAN] */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={toggleSfx}
            className={`hw-btn flex flex-col items-center justify-center w-14 h-[52px] rounded-xl border font-mono text-[9px] font-bold tracking-wider transition-colors cursor-pointer ${
              sfxEnabled
                ? 'bg-[#192822] border-[#00E599]/60 text-[#00E599]'
                : 'bg-[#1A1A1A] border-[#2F2F2F] text-[#7D7C76]'
            }`}
            title="Toggle Synthesized Hardware SFX"
          >
            {sfxEnabled ? <Volume2 className="w-4 h-4 mb-1" /> : <VolumeX className="w-4 h-4 mb-1" />}
            <span>{sfxEnabled ? 'SFX ON' : 'SFX OFF'}</span>
          </button>

          <button
            type="button"
            onClick={toggleCrt}
            className={`hw-btn flex flex-col items-center justify-center w-14 h-[52px] rounded-xl border font-mono text-[9px] font-bold tracking-wider transition-colors cursor-pointer ${
              crtEnabled
                ? 'bg-[#2B1912] border-[#FF4D00]/70 text-[#FF4D00]'
                : 'bg-[#1A1A1A] border-[#2F2F2F] text-[#9A9991]'
            }`}
            title="Toggle CRT / Clean Display Mode"
          >
            <Monitor className="w-4 h-4 mb-1" />
            <span>{crtEnabled ? 'CRT' : 'CLEAN'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
