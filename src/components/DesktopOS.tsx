'use client';

import React, { useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Grid2x2,
  Info,
  Lock,
} from 'lucide-react';
import { AppId, useOSStore } from '@/store/osStore';
import { usePerformanceTier } from '@/hooks/usePerformanceTier';
import { soundEngine } from '@/lib/soundEngine';
import BootScreen from '@/components/BootScreen';
import TelemetryBar from '@/components/TelemetryBar';
import HardwareWindow from '@/components/HardwareWindow';
import HardwareDock, { DOCK_APPS } from '@/components/HardwareDock';
import AmbientWireframeCanvas from '@/components/AmbientWireframeCanvas';
import DesktopIconsLayer, { SystemTelemetryWidget } from '@/components/DesktopWidgets';
import {
  AboutOSModal,
  DesktopContextMenu,
  LockScreenOverlay,
} from '@/components/SystemOverlays';
import MatrixOverlay from '@/components/MatrixOverlay';
import TerminalApp from '@/components/apps/TerminalApp';
import DossierApp from '@/components/apps/DossierApp';

function WebGLModuleLoader({ label }: { label: string }) {
  return (
    <div className="w-full h-full flex flex-col items-center justify-center bg-[#0C0C0E] text-[#ECEBE6] font-mono text-xs gap-2 p-4">
      <div className="h-2.5 w-2.5 rounded-full bg-[#FF4D00] animate-ping" />
      <span className="tracking-[0.16em] text-[10px] text-[#00E599]">
        INITIALIZING {label} // WEBGL2
      </span>
    </div>
  );
}

const IjenSpatialApp = dynamic(() => import('@/components/apps/IjenSpatialApp'), {
  ssr: false,
  loading: () => <WebGLModuleLoader label="IJEN-3D.GIS" />,
});

const AudioDeckApp = dynamic(() => import('@/components/apps/AudioDeckApp'), {
  ssr: false,
  loading: () => <WebGLModuleLoader label="OP-DECK.FM" />,
});

const EventCommandApp = dynamic(() => import('@/components/apps/EventCommandApp'), {
  ssr: false,
  loading: () => <WebGLModuleLoader label="AVELORA.CMD" />,
});

const PortraitInspectorApp = dynamic(() => import('@/components/apps/PortraitInspectorApp'), {
  ssr: false,
  loading: () => <WebGLModuleLoader label="OPERATOR.JPG" />,
});

export default function DesktopOS() {
  const perf = usePerformanceTier();
  const bootComplete = useOSStore((s) => s.bootComplete);
  const completeBoot = useOSStore((s) => s.completeBoot);
  const crtEnabled = useOSStore((s) => s.crtEnabled);
  const isLocked = useOSStore((s) => s.isLocked);
  const windows = useOSStore((s) => s.windows);
  const activeAppId = useOSStore((s) => s.activeAppId);
  const mobileActiveApp = useOSStore((s) => s.mobileActiveApp);
  const setMobileActiveApp = useOSStore((s) => s.setMobileActiveApp);
  const openContextMenu = useOSStore((s) => s.openContextMenu);
  const closeContextMenu = useOSStore((s) => s.closeContextMenu);
  const resetDesktopLayout = useOSStore((s) => s.resetDesktopLayout);
  const setAboutOpen = useOSStore((s) => s.setAboutOpen);
  const setLocked = useOSStore((s) => s.setLocked);

  const layoutInitialized = useRef(false);
  const swipeStartX = useRef<number | null>(null);
  const [pocketPage, setPocketPage] = useState<0 | 1>(0);

  // Unlock procedural Web Audio cleanly on first pointer/touch/key gesture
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

  // Calibrate initial desktop layout cleanly once on desktop mount
  useEffect(() => {
    if (layoutInitialized.current) return;
    if (typeof window !== 'undefined' && window.innerWidth >= 768) {
      layoutInitialized.current = true;
      resetDesktopLayout(window.innerWidth, window.innerHeight);
    }
  }, [resetDesktopLayout]);

  const cycleMobileApp = (delta: number) => {
    if (!mobileActiveApp) return;
    const order = DOCK_APPS.map((a) => a.id);
    const idx = order.indexOf(mobileActiveApp);
    const nextIdx = (idx + delta + order.length) % order.length;
    setMobileActiveApp(order[nextIdx]);
  };

  const renderAppContent = (id: AppId, isActive: boolean) => {
    switch (id) {
      case 'terminal':
        return <TerminalApp />;
      case 'ijen':
        return <IjenSpatialApp isActive={isActive} perf={perf} />;
      case 'opdeck':
        return <AudioDeckApp isActive={isActive} perf={perf} />;
      case 'dossier':
        return <DossierApp />;
      case 'avelora':
        return <EventCommandApp isActive={isActive} perf={perf} />;
      case 'operator':
        return <PortraitInspectorApp isActive={isActive} perf={perf} />;
    }
  };

  return (
    <main
      onPointerDown={() => closeContextMenu()}
      className="relative w-screen h-[100dvh] overflow-hidden aluminum-chassis text-[#121212]"
    >
      {/* 1. Hardware BIOS POST Boot Sequence (~1.5s) */}
      {!bootComplete && <BootScreen onComplete={completeBoot} />}

      {/* 2. Top Hardware Status & Telemetry Menu Bar */}
      <TelemetryBar isMobile={perf.isMobile} />

      {/* 3. Desktop Tactile Spatial Mode (>= 768px) */}
      {!perf.isMobile ? (
        <div
          onContextMenu={(e) => {
            // Only trigger custom desktop context menu when right-clicking desktop surface
            if ((e.target as HTMLElement).closest('section[aria-label]')) return;
            e.preventDefault();
            openContextMenu(e.clientX, e.clientY);
          }}
          className="relative w-full h-full pt-10 pb-20 overflow-hidden"
        >
          {/* Ambient Projected 3D Wireframe Telemetry Watermark */}
          <AmbientWireframeCanvas active={bootComplete && !isLocked && !perf.reducedMotion} />

          {/* Engraved Anodized Chassis Typography */}
          <div className="pointer-events-none select-none absolute inset-0 z-[1] flex flex-col justify-between p-6 pl-[122px]">
            <div className="flex items-start justify-between pr-[272px]">
              <div className="font-mono text-[10px] tracking-[0.2em] text-[#7D7A71]">
                <div>OPEK-OS v4.2.6 // TACTILE SPATIAL DESKTOP</div>
                <div className="text-[#9E9B92] mt-0.5">
                  OPERATOR: ACHMAD TAUFIQUR RACHMAN · SMAN 1 GIRI BANYUWANGI
                </div>
              </div>
            </div>

            <div className="flex items-end justify-between pb-16">
              <div className="font-display text-4xl xl:text-6xl font-bold tracking-tighter text-[#121212]/[0.055] leading-none">
                OPEK-OS // 4.2.6
              </div>
              <div className="font-mono text-[9px] tracking-[0.22em] text-[#8D8A80]">
                RIGHT-CLICK DESKTOP FOR CONTEXT BUS · 60-120 FPS ADAPTIVE
              </div>
            </div>
          </div>

          {/* Draggable Left-Side Desktop Shortcut Icons */}
          <DesktopIconsLayer />

          {/* Floating Right-Side Live System Telemetry Widget */}
          <SystemTelemetryWidget />

          {/* Spatial Multi-Window Manager Stack (GSAP Draggable) */}
          {(Object.keys(windows) as AppId[]).map((appId) => {
            const win = windows[appId];
            if (!win.isOpen) return null;
            const isWindowActive = bootComplete && !isLocked && win.isOpen && !win.isMinimized;
            return (
              <HardwareWindow key={appId} win={win} isFocused={activeAppId === appId}>
                {renderAppContent(appId, isWindowActive)}
              </HardwareWindow>
            );
          })}
        </div>
      ) : (
        /* 4. Mobile Tactile Pocket OS Mode (< 768px): Swipeable Home Grid + Touch-Friendly App Sheets */
        <div className="w-full h-full pt-10 pb-[60px] flex flex-col overflow-hidden touch-pan-y">
          {mobileActiveApp === null ? (
            /* Pocket OS Swipeable Home Grid */
            <div
              onTouchStart={(e) => {
                swipeStartX.current = e.touches[0]?.clientX ?? null;
              }}
              onTouchEnd={(e) => {
                if (swipeStartX.current === null) return;
                const endX = e.changedTouches[0]?.clientX ?? swipeStartX.current;
                const dx = endX - swipeStartX.current;
                swipeStartX.current = null;
                if (dx < -46 && pocketPage === 0) {
                  soundEngine.playDialTick(0.8);
                  setPocketPage(1);
                } else if (dx > 46 && pocketPage === 1) {
                  soundEngine.playDialTick(0.3);
                  setPocketPage(0);
                }
              }}
              className="flex-1 min-h-0 flex flex-col justify-between p-3.5 overflow-y-auto hw-scroll"
            >
              {pocketPage === 0 ? (
                <div className="space-y-3">
                  {/* Compact Pocket OS Hero Header */}
                  <div className="rounded-xl bg-[#121214] text-[#ECEBE6] border border-[#2C2C32] p-3.5 shadow-lg">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[9px] tracking-[0.18em] text-[#FF4D00] font-bold">
                        TACTILE POCKET OS // v4.2.6
                      </span>
                      <span className="inline-flex items-center gap-1 font-mono text-[8.5px] font-bold text-[#00E599]">
                        <span className="h-1.5 w-1.5 rounded-full bg-[#00E599] led-pulse" />
                        ONLINE
                      </span>
                    </div>
                    <h1 className="font-display text-lg font-bold tracking-tight mt-1">
                      ACHMAD TAUFIQUR RACHMAN
                    </h1>
                    <p className="font-mono text-[10px] text-[#9E9D95] mt-0.5">
                      Banyuwangi, ID · XI-2 Saintek / Arcanova · Available for Collaboration
                    </p>
                  </div>

                  {/* 6 Tactile Hardware App Cartridge Grid */}
                  <div className="grid grid-cols-2 gap-2.5">
                    {DOCK_APPS.map((app) => {
                      const Icon = app.icon;
                      return (
                        <button
                          key={app.id}
                          type="button"
                          onClick={() => setMobileActiveApp(app.id)}
                          className="hw-keycap rounded-xl bg-[#F6F5F0] border border-[#121212]/20 p-3 text-left flex flex-col justify-between min-h-[104px] active:bg-[#121212] active:text-[#ECEBE6] cursor-pointer"
                        >
                          <div className="flex items-center justify-between">
                            <div className="w-9 h-9 rounded-lg bg-[#121214] text-[#FF4D00] flex items-center justify-center">
                              <Icon className="w-4.5 h-4.5" />
                            </div>
                            <span className="font-mono text-[9px] font-bold text-[#7D7B72]">
                              {app.code}
                            </span>
                          </div>
                          <div className="mt-2.5">
                            <div className="font-mono text-[11px] font-bold tracking-wider text-[#121212]">
                              {app.fullLabel}
                            </div>
                            <div className="font-mono text-[9px] text-[#6E6C64] mt-0.5 leading-tight">
                              {app.desc}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : (
                /* Pocket OS Page 2: Live Telemetry Widget + Quick Links */
                <div className="space-y-3">
                  <SystemTelemetryWidget compact />

                  <div className="grid grid-cols-2 gap-2 font-mono text-[10px]">
                    {[
                      { label: 'GITHUB @OrangUwU', href: 'https://github.com/OrangUwU' },
                      { label: 'IG @okayopek', href: 'https://instagram.com/okayopek' },
                      { label: 'PORTFOLIO', href: 'https://portfolioopek.vercel.app' },
                      { label: 'SMART-NODE', href: 'https://waste.ijencare.my.id' },
                    ].map((link) => (
                      <a
                        key={link.label}
                        href={link.href}
                        target="_blank"
                        rel="noreferrer"
                        className="hw-keycap rounded-lg bg-[#161619] text-[#ECEBE6] border border-[#2E2E35] px-3 py-2.5 flex items-center justify-between font-bold"
                      >
                        <span className="truncate">{link.label}</span>
                        <ExternalLink className="w-3 h-3 text-[#FF4D00] shrink-0" />
                      </a>
                    ))}
                  </div>

                  <div className="grid grid-cols-2 gap-2 font-mono text-[10px]">
                    <button
                      type="button"
                      onClick={() => setAboutOpen(true)}
                      className="hw-keycap rounded-lg bg-[#F5F4EF] border border-[#121212]/20 px-3 py-2 flex items-center justify-center gap-1.5 font-bold cursor-pointer"
                    >
                      <Info className="w-3.5 h-3.5 text-[#FF4D00]" /> ABOUT OS
                    </button>
                    <button
                      type="button"
                      onClick={() => setLocked(true)}
                      className="hw-keycap rounded-lg bg-[#F5F4EF] border border-[#121212]/20 px-3 py-2 flex items-center justify-center gap-1.5 font-bold cursor-pointer"
                    >
                      <Lock className="w-3.5 h-3.5 text-[#FF4D00]" /> LOCK SCREEN
                    </button>
                  </div>
                </div>
              )}

              {/* Swipeable Page Indicator Pill Strip */}
              <div className="pt-3 flex items-center justify-center gap-2 font-mono text-[9px]">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playDialTick(0.3);
                    setPocketPage(0);
                  }}
                  className={`rounded-full px-2.5 py-1 font-bold tracking-wider border cursor-pointer ${
                    pocketPage === 0
                      ? 'bg-[#121212] border-[#FF4D00] text-[#ECEBE6]'
                      : 'bg-[#E5E3DB] border-[#121212]/20 text-[#6B6961]'
                  }`}
                >
                  01 APPS
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playDialTick(0.8);
                    setPocketPage(1);
                  }}
                  className={`rounded-full px-2.5 py-1 font-bold tracking-wider border cursor-pointer ${
                    pocketPage === 1
                      ? 'bg-[#121212] border-[#FF4D00] text-[#ECEBE6]'
                      : 'bg-[#E5E3DB] border-[#121212]/20 text-[#6B6961]'
                  }`}
                >
                  02 TELEMETRY
                </button>
              </div>
            </div>
          ) : (
            /* Full-Viewport Touch-Friendly Mobile App Sheet */
            <div className="flex-1 min-h-0 flex flex-col bg-[#121212] touch-pan-y">
              <div className="shrink-0 h-10 bg-[#E8E6DF] border-b border-[#121212]/20 px-2 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setMobileActiveApp(null)}
                  className="hw-btn inline-flex items-center gap-1 rounded-md bg-[#121212] text-[#ECEBE6] px-2 py-1 font-mono text-[9.5px] font-bold tracking-wider cursor-pointer"
                >
                  <Grid2x2 className="w-3 h-3 text-[#FF4D00]" />
                  HOME
                </button>

                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="h-2 w-2 rounded-full bg-[#FF4D00] shrink-0" />
                  <span className="font-mono text-[10px] font-bold tracking-widest text-[#121212] truncate">
                    {windows[mobileActiveApp].title}
                  </span>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => cycleMobileApp(-1)}
                    aria-label="Previous App"
                    className="hw-btn w-6 h-6 rounded bg-[#F5F4F0] border border-[#121212]/25 flex items-center justify-center text-[#121212]"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => cycleMobileApp(1)}
                    aria-label="Next App"
                    className="hw-btn w-6 h-6 rounded bg-[#F5F4F0] border border-[#121212]/25 flex items-center justify-center text-[#121212]"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Only active mobile app renders & animates WebGL */}
              <div className="flex-1 min-h-0 overflow-hidden bg-[#121212] touch-pan-y">
                {renderAppContent(mobileActiveApp, bootComplete && !isLocked)}
              </div>
            </div>
          )}
        </div>
      )}

      {/* 5. Floating Magnetic Hardware Dock (Desktop) / Sticky Bottom Nav Bar (Mobile) */}
      <HardwareDock isMobile={perf.isMobile} />

      {/* 6. Custom Desktop Context Menu, About Modal, Lock Screen, Matrix & CRT Overlays */}
      <DesktopContextMenu />
      <AboutOSModal />
      <LockScreenOverlay />
      <MatrixOverlay />

      {crtEnabled && (
        <div
          aria-hidden="true"
          className="fixed inset-0 z-[950] crt-overlay crt-flicker pointer-events-none"
        />
      )}
    </main>
  );
}
