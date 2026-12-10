'use client';

import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { Draggable } from 'gsap/Draggable';
import { Maximize2, Minimize2, Minus, X } from 'lucide-react';
import { AppId, useOSStore, WindowState } from '@/store/osStore';
import { soundEngine } from '@/lib/soundEngine';

if (typeof window !== 'undefined') {
  gsap.registerPlugin(Draggable);
}

interface HardwareWindowProps {
  win: WindowState;
  isFocused: boolean;
  children: React.ReactNode;
}

function ScrewHead({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 12 12"
      className={`w-2.5 h-2.5 shrink-0 pointer-events-none ${className}`}
      fill="none"
      aria-hidden="true"
    >
      <circle cx="6" cy="6" r="5" fill="#D5D2C8" stroke="#9B988F" strokeWidth="1" />
      <path d="M3.2 6H8.8M6 3.2V8.8" stroke="#74726B" strokeWidth="1.1" strokeLinecap="round" />
    </svg>
  );
}

export default function HardwareWindow({ win, isFocused, children }: HardwareWindowProps) {
  const focusWindow = useOSStore((s) => s.focusWindow);
  const closeApp = useOSStore((s) => s.closeApp);
  const toggleMinimize = useOSStore((s) => s.toggleMinimize);
  const toggleMaximize = useOSStore((s) => s.toggleMaximize);
  const updateWindowPosition = useOSStore((s) => s.updateWindowPosition);
  const updateWindowSize = useOSStore((s) => s.updateWindowSize);

  const windowRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLDivElement>(null);
  const coordReadoutRef = useRef<HTMLSpanElement>(null);
  const draggableRef = useRef<Draggable | null>(null);
  const isMountedRef = useRef(false);
  const prevMinimizedRef = useRef(win.isMinimized);

  const resizeState = useRef<{
    resizing: boolean;
    startX: number;
    startY: number;
    origW: number;
    origH: number;
  }>({
    resizing: false,
    startX: 0,
    startY: 0,
    origW: 0,
    origH: 0,
  });

  // Mount entrance spring animation
  useEffect(() => {
    const el = windowRef.current;
    if (!el) return;

    const targetX = win.isMaximized ? 12 : win.x;
    const targetY = win.isMaximized ? 48 : win.y;

    if (!isMountedRef.current) {
      isMountedRef.current = true;
      gsap.fromTo(
        el,
        { x: targetX, y: targetY + 18, scale: 0.94, opacity: 0 },
        {
          x: targetX,
          y: targetY,
          scale: 1,
          opacity: 1,
          duration: 0.34,
          ease: 'back.out(1.2)',
        }
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // GSAP Draggable spatial binding (zero React re-renders during drag)
  useEffect(() => {
    const el = windowRef.current;
    const trigger = headerRef.current;
    if (!el || !trigger) return;

    if (win.isMaximized) {
      draggableRef.current?.kill();
      draggableRef.current = null;
      gsap.to(el, {
        x: 12,
        y: 48,
        duration: 0.28,
        ease: 'power3.out',
      });
      return;
    }

    let lastSoundX = win.x;
    let lastSoundY = win.y;

    const [instance] = Draggable.create(el, {
      trigger,
      type: 'x,y',
      allowContextMenu: true,
      dragClickables: false,
      bounds: {
        minX: -win.width + 180,
        maxX: Math.max(40, window.innerWidth - 180),
        minY: 44,
        maxY: Math.max(64, window.innerHeight - 134),
      },
      onPress() {
        focusWindow(win.id);
        lastSoundX = Number(gsap.getProperty(el, 'x'));
        lastSoundY = Number(gsap.getProperty(el, 'y'));
      },
      onDrag() {
        const curX = Math.round(this.x);
        const curY = Math.round(this.y);
        const dist = Math.hypot(curX - lastSoundX, curY - lastSoundY);
        if (dist > 14) {
          soundEngine.playFaderSlide(dist);
          lastSoundX = curX;
          lastSoundY = curY;
        }
        if (coordReadoutRef.current) {
          coordReadoutRef.current.textContent = `${win.width}×${win.height}PX · X:${curX} Y:${curY}`;
        }
      },
      onDragEnd() {
        updateWindowPosition(win.id, Math.round(this.x), Math.round(this.y));
      },
    });

    draggableRef.current = instance;

    return () => {
      instance.kill();
      draggableRef.current = null;
    };
  }, [win.id, win.isMaximized, win.width, focusWindow, updateWindowPosition]);

  // Smoothly animate programmatic x/y changes (Arrange Windows, Center, Reset Layout)
  useEffect(() => {
    const el = windowRef.current;
    if (!el || !isMountedRef.current || win.isMaximized || win.isMinimized) return;
    const curX = Number(gsap.getProperty(el, 'x'));
    const curY = Number(gsap.getProperty(el, 'y'));
    if (Math.abs(curX - win.x) > 1 || Math.abs(curY - win.y) > 1) {
      gsap.to(el, {
        x: win.x,
        y: win.y,
        duration: 0.34,
        ease: 'power3.out',
        onComplete: () => {
          draggableRef.current?.update();
        },
      });
    }
  }, [win.x, win.y, win.isMaximized, win.isMinimized]);

  // Minimize-to-dock spring physics
  useEffect(() => {
    const el = windowRef.current;
    if (!el) return;
    if (prevMinimizedRef.current === win.isMinimized) return;
    prevMinimizedRef.current = win.isMinimized;

    const targetX = win.isMaximized ? 12 : win.x;
    const targetY = win.isMaximized ? 48 : win.y;

    if (win.isMinimized) {
      const dockX = window.innerWidth / 2 - win.width * 0.16;
      const dockY = window.innerHeight - 64;
      gsap.to(el, {
        x: dockX,
        y: dockY,
        scale: 0.24,
        opacity: 0,
        duration: 0.32,
        ease: 'power3.in',
      });
    } else {
      gsap.fromTo(
        el,
        { scale: 0.28, opacity: 0 },
        {
          x: targetX,
          y: targetY,
          scale: 1,
          opacity: 1,
          duration: 0.42,
          ease: 'back.out(1.25)',
          onComplete: () => {
            draggableRef.current?.update();
          },
        }
      );
    }
  }, [win.isMinimized, win.isMaximized, win.x, win.y, win.width]);

  const handleResizePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (win.isMaximized) return;
    e.stopPropagation();
    focusWindow(win.id);
    e.currentTarget.setPointerCapture(e.pointerId);
    resizeState.current = {
      resizing: true,
      startX: e.clientX,
      startY: e.clientY,
      origW: win.width,
      origH: win.height,
    };
  };

  const handleResizePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!resizeState.current.resizing || !windowRef.current) return;
    const nextW = Math.round(
      Math.max(
        win.minWidth,
        Math.min(window.innerWidth - 24, resizeState.current.origW + (e.clientX - resizeState.current.startX))
      )
    );
    const nextH = Math.round(
      Math.max(
        win.minHeight,
        Math.min(window.innerHeight - 122, resizeState.current.origH + (e.clientY - resizeState.current.startY))
      )
    );
    windowRef.current.style.width = `${nextW}px`;
    windowRef.current.style.height = `${nextH}px`;
    if (coordReadoutRef.current) {
      coordReadoutRef.current.textContent = `${nextW}×${nextH}PX · X:${win.x} Y:${win.y}`;
    }
  };

  const handleResizePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!resizeState.current.resizing) return;
    resizeState.current.resizing = false;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore already released capture
    }
    const nextW = Math.max(
      win.minWidth,
      Math.min(window.innerWidth - 24, resizeState.current.origW + (e.clientX - resizeState.current.startX))
    );
    const nextH = Math.max(
      win.minHeight,
      Math.min(window.innerHeight - 122, resizeState.current.origH + (e.clientY - resizeState.current.startY))
    );
    updateWindowSize(win.id, Math.round(nextW), Math.round(nextH));
  };

  if (!win.isOpen) return null;

  const sizeStyle: React.CSSProperties = win.isMaximized
    ? {
        width: 'calc(100vw - 24px)',
        height: 'calc(100vh - 140px)',
        zIndex: win.zIndex,
      }
    : {
        width: `${win.width}px`,
        height: `${win.height}px`,
        zIndex: win.zIndex,
      };

  return (
    <section
      ref={windowRef}
      style={sizeStyle}
      onPointerDown={() => focusWindow(win.id as AppId)}
      className={`fixed top-0 left-0 flex flex-col rounded-xl hardware-panel overflow-hidden will-change-transform origin-bottom ${
        isFocused ? 'hardware-window-active' : 'hardware-window-idle'
      } ${win.isMinimized ? 'pointer-events-none' : ''}`}
      aria-label={win.title}
    >
      {/* CNC-Machined Aluminum Titlebar (GSAP Draggable Handle) */}
      <div
        ref={headerRef}
        onDoubleClick={() => toggleMaximize(win.id)}
        className={`h-10 shrink-0 px-2.5 flex items-center justify-between gap-2 border-b cursor-grab active:cursor-grabbing ${
          isFocused
            ? 'bg-[#E4E2DA] border-[#121212]/20'
            : 'bg-[#ECEAE3] border-[#121212]/10'
        }`}
      >
        <div className="flex items-center gap-2 min-w-0 pointer-events-none">
          <ScrewHead />
          <span
            className={`inline-block h-2 w-2 rounded-full shrink-0 ${
              isFocused
                ? 'bg-[#FF4D00] shadow-[0_0_8px_rgba(255,77,0,0.85)]'
                : 'bg-[#9D9B93]'
            }`}
          />
          <span className="font-mono text-[10px] font-bold tracking-[0.14em] text-[#6B6961] shrink-0">
            {win.code}
          </span>
          <span className="font-display text-xs font-bold tracking-[0.06em] text-[#121212] truncate">
            {win.title}
          </span>
          <span className="hidden sm:inline-block font-mono text-[10px] text-[#7A786F] truncate">
            // {win.subtitle}
          </span>
        </div>

        {/* Physical 3D Keycap Hardware Controls */}
        <div className="flex items-center gap-1.5 shrink-0" data-clickable="true">
          <button
            type="button"
            data-clickable="true"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              toggleMinimize(win.id);
            }}
            title="Minimize to Dock"
            className="hw-btn w-6 h-6 rounded-md bg-[#F6F5F1] border border-[#121212]/25 hover:border-[#121212] flex items-center justify-center text-[#121212] cursor-pointer"
          >
            <Minus className="w-3 h-3" />
          </button>
          <button
            type="button"
            data-clickable="true"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              toggleMaximize(win.id);
            }}
            title={win.isMaximized ? 'Restore Window' : 'Maximize Window'}
            className="hw-btn w-6 h-6 rounded-md bg-[#F6F5F1] border border-[#121212]/25 hover:border-[#121212] flex items-center justify-center text-[#121212] cursor-pointer"
          >
            {win.isMaximized ? <Minimize2 className="w-3 h-3" /> : <Maximize2 className="w-3 h-3" />}
          </button>
          <button
            type="button"
            data-clickable="true"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              closeApp(win.id);
            }}
            title="Close Application"
            className="hw-btn w-6 h-6 rounded-md bg-[#FF4D00] border border-[#121212]/35 hover:bg-[#e54500] flex items-center justify-center text-[#ECEBE6] cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
          <ScrewHead className="ml-0.5" />
        </div>
      </div>

      {/* Recessed Obsidian Glass Module Bezel */}
      <div className="relative flex-1 min-h-0 overflow-hidden bg-[#121212] p-1.5">
        <div className="w-full h-full rounded-lg overflow-hidden obsidian-screen relative">
          {children}
        </div>
      </div>

      {/* Bottom Anodized Micro-Chassis Telemetry Rail + Resize Grip */}
      <div className="h-5 shrink-0 bg-[#E6E4DC] border-t border-[#121212]/12 px-2.5 flex items-center justify-between">
        <div className="flex items-center gap-2 min-w-0">
          <ScrewHead />
          <span
            ref={coordReadoutRef}
            className="font-mono text-[9px] tracking-[0.12em] text-[#74726A] tabular-nums truncate"
          >
            {win.isMaximized
              ? 'FULL_SPAN // LOCKED'
              : `${win.width}×${win.height}PX · X:${win.x} Y:${win.y}`}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="font-mono text-[9px] tracking-widest text-[#8B8980] tabular-nums">
            Z:{win.zIndex} · {isFocused ? 'FOCUS' : 'IDLE'}
          </span>
          {!win.isMaximized ? (
            <div
              onPointerDown={handleResizePointerDown}
              onPointerMove={handleResizePointerMove}
              onPointerUp={handleResizePointerUp}
              title="Drag corner to resize window"
              className="w-4 h-4 flex items-center justify-center cursor-nwse-resize text-[#6F6D65] hover:text-[#FF4D00]"
            >
              <svg viewBox="0 0 10 10" className="w-2.5 h-2.5" fill="none">
                <path d="M2 9L9 2M5.5 9L9 5.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
              </svg>
            </div>
          ) : (
            <ScrewHead />
          )}
        </div>
      </div>
    </section>
  );
}
