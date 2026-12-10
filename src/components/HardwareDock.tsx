'use client';

import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import {
  Activity,
  AudioWaveform,
  FileCode2,
  Grid2x2,
  Mountain,
  Radio,
  ScanEye,
  Terminal,
} from 'lucide-react';
import { AppId, useOSStore } from '@/store/osStore';
import { soundEngine } from '@/lib/soundEngine';

export interface DockAppItem {
  id: AppId;
  shortLabel: string;
  fullLabel: string;
  code: string;
  desc: string;
  icon: typeof Terminal;
  accent: string;
}

export const DOCK_APPS: DockAppItem[] = [
  {
    id: 'terminal',
    shortLabel: 'TERM',
    fullLabel: 'TERMINAL.SH',
    code: '01',
    desc: 'Interactive CLI Shell',
    icon: Terminal,
    accent: '#00E599',
  },
  {
    id: 'ijen',
    shortLabel: 'IJEN 3D',
    fullLabel: 'IJEN-3D.GIS',
    code: '02',
    desc: '3D Caldera & DVRP Twin',
    icon: Mountain,
    accent: '#00E599',
  },
  {
    id: 'opdeck',
    shortLabel: 'OP-DECK',
    fullLabel: 'OP-DECK.FM',
    code: '03',
    desc: 'Web Audio Synth & GLSL FFT',
    icon: AudioWaveform,
    accent: '#FF4D00',
  },
  {
    id: 'dossier',
    shortLabel: 'DOSSIER',
    fullLabel: 'DOSSIER.SYS',
    code: '04',
    desc: 'Projects, Research & Honors',
    icon: FileCode2,
    accent: '#ECEBE6',
  },
  {
    id: 'avelora',
    shortLabel: 'AVELORA',
    fullLabel: 'AVELORA.CMD',
    code: '05',
    desc: '3D Stage & VIP Pass Gen',
    icon: Radio,
    accent: '#FFB800',
  },
  {
    id: 'operator',
    shortLabel: 'OPTICAL',
    fullLabel: 'OPERATOR.JPG',
    code: '06',
    desc: 'GLSL Loupe & Sobel Edge',
    icon: ScanEye,
    accent: '#FF4D00',
  },
];

interface HardwareDockProps {
  isMobile: boolean;
}

export default function HardwareDock({ isMobile }: HardwareDockProps) {
  const windows = useOSStore((s) => s.windows);
  const activeAppId = useOSStore((s) => s.activeAppId);
  const mobileActiveApp = useOSStore((s) => s.mobileActiveApp);
  const openApp = useOSStore((s) => s.openApp);
  const toggleMinimize = useOSStore((s) => s.toggleMinimize);
  const setMobileActiveApp = useOSStore((s) => s.setMobileActiveApp);

  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const quickScaleRefs = useRef<gsap.QuickToFunc[]>([]);
  const quickYRefs = useRef<gsap.QuickToFunc[]>([]);

  // GSAP quickTo magnetic spring magnification on desktop
  useEffect(() => {
    if (isMobile) return;
    quickScaleRefs.current = itemRefs.current.map((el) =>
      el
        ? gsap.quickTo(el, 'scale', { duration: 0.28, ease: 'elastic.out(1, 0.55)' })
        : ((() => {}) as unknown as gsap.QuickToFunc)
    );
    quickYRefs.current = itemRefs.current.map((el) =>
      el
        ? gsap.quickTo(el, 'y', { duration: 0.22, ease: 'power3.out' })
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
      const influence = Math.max(0, 1 - dist / 135);
      const targetScale = 1 + influence * 0.26;
      const targetY = -influence * 10;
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
      setMobileActiveApp(id);
      return;
    }
    const win = windows[id];
    if (win.isOpen && !win.isMinimized && activeAppId === id) {
      toggleMinimize(id);
    } else {
      openApp(id);
    }
  };

  // Mobile Pocket OS Sticky Bottom Hardware Navigation Bar
  if (isMobile) {
    return (
      <nav
        aria-label="Pocket OS Hardware Navigation Bar"
        className="fixed bottom-0 inset-x-0 z-[450] bg-[#121212]/96 backdrop-blur-md border-t border-[#2C2C32] px-1.5 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))]"
      >
        <div className="grid grid-cols-7 gap-1">
          {/* Home Grid Button */}
          <button
            type="button"
            onClick={() => setMobileActiveApp(null)}
            className={`relative flex flex-col items-center justify-center gap-0.5 rounded-lg py-1.5 border transition-colors cursor-pointer ${
              mobileActiveApp === null
                ? 'bg-[#ECEBE6] border-[#FF4D00] text-[#121212]'
                : 'bg-[#1A1A1E] border-[#2C2C32] text-[#CFCFC8]'
            }`}
          >
            <Grid2x2 className="w-3.5 h-3.5 shrink-0" />
            <span className="font-mono text-[8px] font-bold tracking-wider leading-none">
              HOME
            </span>
          </button>

          {DOCK_APPS.map((app) => {
            const Icon = app.icon;
            const isActive = mobileActiveApp === app.id;
            return (
              <button
                key={app.id}
                type="button"
                onClick={() => handleAppClick(app.id)}
                className={`relative flex flex-col items-center justify-center gap-0.5 rounded-lg py-1.5 border transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-[#FF4D00] border-[#FF4D00] text-[#121212]'
                    : 'bg-[#1A1A1E] border-[#2C2C32] text-[#D2D1CA]'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span className="font-mono text-[7.5px] font-bold tracking-tight leading-none truncate max-w-full px-0.5">
                  {app.shortLabel}
                </span>
                {isActive && (
                  <span className="absolute -top-0.5 h-1 w-3 rounded-full bg-[#ECEBE6]" />
                )}
              </button>
            );
          })}
        </div>
      </nav>
    );
  }

  // Desktop Floating Magnetic Hardware Dock (6 Core OS Apps)
  return (
    <div className="fixed bottom-3.5 left-1/2 -translate-x-1/2 z-[450] pointer-events-auto">
      <div
        onPointerMove={handleDockPointerMove}
        onPointerLeave={handleDockPointerLeave}
        className="flex items-center gap-2 rounded-2xl bg-[#121212]/95 backdrop-blur-xl border border-[#323238] px-3 py-2 shadow-[0_22px_55px_rgba(18,18,18,0.58),inset_0_1px_0_rgba(255,255,255,0.12)]"
      >
        {/* Hardware Bus Indicator */}
        <div className="hidden lg:flex flex-col items-center justify-center px-2 border-r border-[#2B2B30] mr-0.5">
          <Activity className="w-3.5 h-3.5 text-[#00E599]" />
          <span className="font-mono text-[8px] tracking-widest text-[#7E7D77] mt-0.5">
            6_MOD
          </span>
        </div>

        {/* 6 Core OS Applications */}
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
                onMouseEnter={() => soundEngine.playDialTick(0.18 + index * 0.13)}
                className={`group relative flex flex-col items-center justify-center w-[64px] h-[54px] rounded-xl border transition-colors cursor-pointer origin-bottom ${
                  isFocused
                    ? 'bg-[#ECEBE6] border-[#FF4D00] text-[#121212] shadow-[0_0_20px_rgba(255,77,0,0.35)]'
                    : isOpen
                      ? 'bg-[#222226] border-[#44444C] text-[#ECEBE6] hover:border-[#FF4D00]'
                      : 'bg-[#19191C] border-[#2C2C32] text-[#BDBCB4] hover:border-[#55555C] hover:text-[#ECEBE6]'
                }`}
              >
                {/* Hover Hardware Tooltip */}
                <span className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity absolute -top-10 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-md bg-[#121212] border border-[#FF4D00]/70 px-2.5 py-1 font-mono text-[10px] font-bold tracking-wider text-[#ECEBE6] shadow-xl">
                  {app.code} // {app.fullLabel}
                </span>

                <Icon className="w-[18px] h-[18px] mb-1" />
                <span className="font-mono text-[9px] font-bold tracking-wider leading-none">
                  {app.shortLabel}
                </span>

                {/* Active Safety Orange Indicator LED (#FF4D00) */}
                <span
                  className="absolute -bottom-1.5 h-1 rounded-full transition-all duration-200"
                  style={{
                    width: isFocused ? '24px' : isOpen ? '10px' : '0px',
                    backgroundColor: '#FF4D00',
                    boxShadow: isFocused
                      ? '0 0 10px #FF4D00'
                      : isOpen
                        ? '0 0 6px rgba(255,77,0,0.75)'
                        : 'none',
                  }}
                />
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
