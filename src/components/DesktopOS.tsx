'use client';

import React, { useEffect, useRef } from 'react';
import dynamic from 'next/dynamic';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { AppId, useOSStore } from '@/store/osStore';
import { usePerformanceTier } from '@/hooks/usePerformanceTier';
import { soundEngine } from '@/lib/soundEngine';
import BootScreen from '@/components/BootScreen';
import TelemetryBar from '@/components/TelemetryBar';
import HardwareWindow from '@/components/HardwareWindow';
import HardwareDock, { DOCK_APPS } from '@/components/HardwareDock';
import TerminalApp from '@/components/TerminalApp';
import DossierApp from '@/components/DossierApp';
import MatrixOverlay from '@/components/MatrixOverlay';

function WebGLModuleLoader({ label }: { label: string }) {
  return (
    <div className="w-full h-full flex flex-col items-center justify-center bg-[#0C0C0D] text-[#ECEBE6] font-mono text-xs gap-2 p-4">
      <div className="h-2.5 w-2.5 rounded-full bg-[#FF4D00] animate-ping" />
      <span className="tracking-[0.16em] text-[10px] text-[#00E599]">
        INITIALIZING {label} // WEBGL2
      </span>
    </div>
  );
}

const IjenSpatialApp = dynamic(() => import('@/components/IjenSpatialApp'), {
  ssr: false,
  loading: () => <WebGLModuleLoader label="IJEN-3D.GIS" />,
});

const AudioVisualizerApp = dynamic(() => import('@/components/AudioVisualizerApp'), {
  ssr: false,
  loading: () => <WebGLModuleLoader label="SYNTH-DECK.FM" />,
});

const EventCommandApp = dynamic(() => import('@/components/EventCommandApp'), {
  ssr: false,
  loading: () => <WebGLModuleLoader label="AVELORA.CMD" />,
});

export default function DesktopOS() {
  const perf = usePerformanceTier();
  const bootComplete = useOSStore((s) => s.bootComplete);
  const completeBoot = useOSStore((s) => s.completeBoot);
  const crtEnabled = useOSStore((s) => s.crtEnabled);
  const windows = useOSStore((s) => s.windows);
  const activeAppId = useOSStore((s) => s.activeAppId);
  const activeMobileApp = useOSStore((s) => s.activeMobileApp);
  const setActiveMobileApp = useOSStore((s) => s.setActiveMobileApp);
  const openApp = useOSStore((s) => s.openApp);
  const resetDesktopLayout = useOSStore((s) => s.resetDesktopLayout);

  const layoutInitialized = useRef(false);
  const mobileSwipeStartX = useRef<number | null>(null);

  const cycleMobileApp = (delta: number) => {
    const order = DOCK_APPS.map((a) => a.id);
    const idx = order.indexOf(activeMobileApp);
    const nextIdx = (idx + delta + order.length) % order.length;
    setActiveMobileApp(order[nextIdx]);
  };

  // Unlock Web Audio cleanly on first user interaction
  useEffect(() => {
    const unlockAudio = () => {
      soundEngine.unlock();
    };
    window.addEventListener('pointerdown', unlockAudio, { once: true, passive: true });
    window.addEventListener('keydown', unlockAudio, { once: true, passive: true });
    return () => {
      window.removeEventListener('pointerdown', unlockAudio);
      window.removeEventListener('keydown', unlockAudio);
    };
  }, []);

  // Calibrate initial desktop window geometry to actual viewport dimensions once on mount
  useEffect(() => {
    if (layoutInitialized.current) return;
    if (typeof window !== 'undefined' && window.innerWidth >= 768) {
      layoutInitialized.current = true;
      resetDesktopLayout(window.innerWidth, window.innerHeight);
    }
  }, [resetDesktopLayout]);

  const renderAppContent = (id: AppId, isActive: boolean) => {
    switch (id) {
      case 'terminal':
        return <TerminalApp />;
      case 'ijen':
        return <IjenSpatialApp isActive={isActive} perf={perf} />;
      case 'synth':
        return <AudioVisualizerApp isActive={isActive} perf={perf} />;
      case 'avelora':
        return <EventCommandApp isActive={isActive} perf={perf} />;
      case 'dossier':
        return <DossierApp />;
    }
  };

  return (
    <main className="relative w-screen h-[100dvh] overflow-hidden aluminum-chassis text-[#121212]">
      {/* POST Hardware Boot Sequence (~1.4s) */}
      {!bootComplete && <BootScreen onComplete={completeBoot} />}

      {/* Global Top Telemetry Bezel */}
      <TelemetryBar isMobile={perf.isMobile} gpuTier={perf.tier} />

      {/* Desktop Mode (>= 768px) */}
      {!perf.isMobile ? (
        <div className="relative w-full h-full pt-10 pb-20 overflow-hidden">
          {/* Swiss-Industrial Engraved Aluminum Watermark */}
          <div className="pointer-events-none select-none absolute inset-0 flex flex-col justify-between p-6 opacity-80">
            <div className="flex items-start justify-between">
              <div className="font-mono text-[10px] tracking-[0.2em] text-[#7D7A71]">
                <div>CHASSIS // OPEK-OS 4.2 SPATIAL WORKSPACE</div>
                <div className="text-[#9E9B92] mt-0.5">
                  OPERATOR: ACHMAD TAUFIQUR RACHMAN · BANYUWANGI, ID
                </div>
              </div>
              <div className="text-right font-mono text-[10px] tracking-[0.18em] text-[#8E8B82]">
                <div>CALDERA REF: 8°03&apos;S 114°14&apos;E</div>
                <div className="text-[#FF4D00] font-bold mt-0.5">2,386M ASL // TELEMETRY ACTIVE</div>
              </div>
            </div>

            <div className="flex items-end justify-between pb-16">
              <div className="font-display text-4xl xl:text-5xl font-bold tracking-tighter text-[#121212]/[0.06] leading-none">
                OPEK-OS // 04.2
              </div>
              <div className="font-mono text-[9px] tracking-[0.22em] text-[#8D8A80]">
                SWISS-INDUSTRIAL HARDWARE KERNEL · 60-120 FPS ADAPTIVE
              </div>
            </div>
          </div>

          {/* Desktop Hardware Quick-Launch Cartridges (Right Edge) */}
          <aside
            aria-label="Desktop Module Launchers"
            className="absolute right-4 top-14 z-[1] flex flex-col gap-2"
          >
            {DOCK_APPS.map((app) => {
              const Icon = app.icon;
              const isOpen = windows[app.id].isOpen && !windows[app.id].isMinimized;
              return (
                <button
                  key={app.id}
                  type="button"
                  onClick={() => openApp(app.id)}
                  className="group w-24 rounded-lg bg-[#F4F3EE]/90 hover:bg-[#121212] border border-[#121212]/18 hover:border-[#FF4D00] p-2 text-left transition-all shadow-sm cursor-pointer"
                >
                  <div className="flex items-center justify-between">
                    <Icon className="w-4 h-4 text-[#121212] group-hover:text-[#FF4D00] transition-colors" />
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        isOpen ? 'bg-[#00E599] shadow-[0_0_6px_#00E599]' : 'bg-[#B4B1A8]'
                      }`}
                    />
                  </div>
                  <div className="font-mono text-[9px] font-bold tracking-wider text-[#121212] group-hover:text-[#ECEBE6] mt-1.5 truncate">
                    {app.fullLabel}
                  </div>
                  <div className="font-mono text-[8px] text-[#7D7A71] group-hover:text-[#9A9991]">
                    MOD_{app.code}
                  </div>
                </button>
              );
            })}
          </aside>

          {/* Draggable Hardware Windows Stack */}
          {(Object.keys(windows) as AppId[]).map((appId) => {
            const win = windows[appId];
            if (!win.isOpen) return null;
            const isWindowActive = bootComplete && win.isOpen && !win.isMinimized;
            return (
              <HardwareWindow
                key={appId}
                win={win}
                isFocused={activeAppId === appId}
              >
                {renderAppContent(appId, isWindowActive)}
              </HardwareWindow>
            );
          })}
        </div>
      ) : (
        /* Mobile Adaptive Mode (< 768px): Tabbed & Swipeable Native Workspace with pan-y protection */
        <div className="w-full h-full pt-10 pb-[62px] flex flex-col bg-[#121212] touch-pan-y">
          {/* Swipeable Active Mobile App Header Strip */}
          <div
            onTouchStart={(e) => {
              mobileSwipeStartX.current = e.touches[0]?.clientX ?? null;
            }}
            onTouchEnd={(e) => {
              if (mobileSwipeStartX.current === null) return;
              const endX = e.changedTouches[0]?.clientX ?? mobileSwipeStartX.current;
              const dx = endX - mobileSwipeStartX.current;
              mobileSwipeStartX.current = null;
              if (Math.abs(dx) > 42) {
                cycleMobileApp(dx < 0 ? 1 : -1);
              }
            }}
            className="shrink-0 h-9 bg-[#E8E6DF] border-b border-[#121212]/20 px-2 flex items-center justify-between gap-2"
          >
            <button
              type="button"
              onClick={() => cycleMobileApp(-1)}
              aria-label="Previous Module"
              className="w-6 h-6 rounded bg-[#F5F4F0] border border-[#121212]/20 flex items-center justify-center text-[#121212]"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>

            <div className="flex items-center gap-2 min-w-0">
              <span className="h-2 w-2 rounded-full bg-[#FF4D00] shrink-0" />
              <span className="font-mono text-[10px] font-bold tracking-widest text-[#121212] truncate">
                {windows[activeMobileApp].code} // {windows[activeMobileApp].title}
              </span>
            </div>

            <button
              type="button"
              onClick={() => cycleMobileApp(1)}
              aria-label="Next Module"
              className="w-6 h-6 rounded bg-[#F5F4F0] border border-[#121212]/20 flex items-center justify-center text-[#121212]"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Mobile Viewport Surface (Only active app renders / animates WebGL) */}
          <div className="flex-1 min-h-0 overflow-hidden bg-[#121212] touch-pan-y">
            {renderAppContent(activeMobileApp, bootComplete)}
          </div>
        </div>
      )}

      {/* Bottom Floating Magnetic Hardware Dock (or Mobile App Switcher) */}
      <HardwareDock isMobile={perf.isMobile} />

      {/* Matrix Telemetry Rain Overlay (`matrix` terminal command) */}
      <MatrixOverlay />

      {/* Global Optional CRT Phosphor Scanline Overlay */}
      {crtEnabled && (
        <div
          aria-hidden="true"
          className="fixed inset-0 z-[950] crt-overlay crt-flicker pointer-events-none"
        />
      )}
    </main>
  );
}
