'use client';

import React, { useRef } from 'react';
import { Maximize2, Minimize2, Minus, X } from 'lucide-react';
import { AppId, useOSStore, WindowState } from '@/store/osStore';
import { soundEngine } from '@/lib/soundEngine';

interface HardwareWindowProps {
  win: WindowState;
  isFocused: boolean;
  children: React.ReactNode;
}

function ScrewHead({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 12 12"
      className={`w-2.5 h-2.5 text-[#8E8C84] shrink-0 pointer-events-none ${className}`}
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
  const dragState = useRef<{
    dragging: boolean;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    lastX: number;
    lastY: number;
  }>({
    dragging: false,
    startX: 0,
    startY: 0,
    origX: 0,
    origY: 0,
    lastX: 0,
    lastY: 0,
  });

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

  const handleHeaderPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    focusWindow(win.id);
    if (win.isMaximized) return;

    e.currentTarget.setPointerCapture(e.pointerId);
    dragState.current = {
      dragging: true,
      startX: e.clientX,
      startY: e.clientY,
      origX: win.x,
      origY: win.y,
      lastX: e.clientX,
      lastY: e.clientY,
    };
  };

  const handleHeaderPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragState.current.dragging) return;
    const dx = e.clientX - dragState.current.startX;
    const dy = e.clientY - dragState.current.startY;

    const stepDist = Math.hypot(
      e.clientX - dragState.current.lastX,
      e.clientY - dragState.current.lastY
    );
    if (stepDist > 10) {
      soundEngine.playFaderSlide(stepDist);
      dragState.current.lastX = e.clientX;
      dragState.current.lastY = e.clientY;
    }

    const maxX = Math.max(24, window.innerWidth - 160);
    const maxY = Math.max(60, window.innerHeight - 130);
    const nextX = Math.max(-win.width + 160, Math.min(maxX, dragState.current.origX + dx));
    const nextY = Math.max(44, Math.min(maxY, dragState.current.origY + dy));

    if (windowRef.current) {
      windowRef.current.style.transform = `translate3d(${nextX}px, ${nextY}px, 0)`;
    }
  };

  const handleHeaderPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragState.current.dragging) return;
    dragState.current.dragging = false;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore if capture already released
    }

    const dx = e.clientX - dragState.current.startX;
    const dy = e.clientY - dragState.current.startY;
    const maxX = Math.max(24, window.innerWidth - 160);
    const maxY = Math.max(60, window.innerHeight - 130);
    const nextX = Math.max(-win.width + 160, Math.min(maxX, dragState.current.origX + dx));
    const nextY = Math.max(44, Math.min(maxY, dragState.current.origY + dy));
    updateWindowPosition(win.id, Math.round(nextX), Math.round(nextY));
  };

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
    const nextW = Math.max(
      win.minWidth,
      Math.min(window.innerWidth - 24, resizeState.current.origW + (e.clientX - resizeState.current.startX))
    );
    const nextH = Math.max(
      win.minHeight,
      Math.min(window.innerHeight - 120, resizeState.current.origH + (e.clientY - resizeState.current.startY))
    );
    windowRef.current.style.width = `${nextW}px`;
    windowRef.current.style.height = `${nextH}px`;
  };

  const handleResizePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!resizeState.current.resizing) return;
    resizeState.current.resizing = false;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore
    }
    const nextW = Math.max(
      win.minWidth,
      Math.min(window.innerWidth - 24, resizeState.current.origW + (e.clientX - resizeState.current.startX))
    );
    const nextH = Math.max(
      win.minHeight,
      Math.min(window.innerHeight - 120, resizeState.current.origH + (e.clientY - resizeState.current.startY))
    );
    updateWindowSize(win.id, Math.round(nextW), Math.round(nextH));
  };

  if (!win.isOpen) return null;

  const style: React.CSSProperties = win.isMaximized
    ? {
        transform: 'translate3d(12px, 48px, 0)',
        width: 'calc(100vw - 24px)',
        height: 'calc(100vh - 138px)',
        zIndex: win.zIndex,
      }
    : {
        transform: `translate3d(${win.x}px, ${win.y}px, 0)`,
        width: `${win.width}px`,
        height: `${win.height}px`,
        zIndex: win.zIndex,
      };

  return (
    <section
      ref={windowRef}
      style={style}
      onPointerDown={() => focusWindow(win.id as AppId)}
      className={`fixed top-0 left-0 flex flex-col rounded-xl hardware-panel overflow-hidden transition-opacity duration-150 will-change-transform ${
        isFocused ? 'hardware-window-active' : 'hardware-window-idle'
      } ${win.isMinimized ? 'opacity-0 pointer-events-none scale-95' : 'opacity-100'}`}
      aria-label={win.title}
    >
      {/* Hardware Titlebar Bezel (Draggable Handle) */}
      <div
        onPointerDown={handleHeaderPointerDown}
        onPointerMove={handleHeaderPointerMove}
        onPointerUp={handleHeaderPointerUp}
        onDoubleClick={() => toggleMaximize(win.id)}
        className={`h-10 shrink-0 px-2.5 flex items-center justify-between gap-2 border-b cursor-grab active:cursor-grabbing ${
          isFocused
            ? 'bg-[#E5E3DB] border-[#121212]/20'
            : 'bg-[#ECEAE3] border-[#121212]/10'
        }`}
      >
        <div className="flex items-center gap-2 min-w-0">
          <ScrewHead />
          <span
            className={`inline-block h-2 w-2 rounded-full shrink-0 ${
              isFocused
                ? 'bg-[#FF4D00] shadow-[0_0_8px_rgba(255,77,0,0.8)]'
                : 'bg-[#9D9B93]'
            }`}
          />
          <span className="font-mono text-[10px] font-bold tracking-[0.14em] text-[#6B6961] shrink-0">
            {win.code}
          </span>
          <span className="font-display text-xs font-bold tracking-[0.06em] text-[#121212] truncate">
            {win.title}
          </span>
          <span className="hidden sm:inline-block font-mono text-[10px] text-[#7D7B72] truncate">
            // {win.subtitle}
          </span>
        </div>

        {/* Hardware Control Keys */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              toggleMinimize(win.id);
            }}
            title="Minimize Module"
            className="hw-btn w-6 h-6 rounded-md bg-[#F6F5F1] border border-[#121212]/25 hover:border-[#121212] flex items-center justify-center text-[#121212] cursor-pointer"
          >
            <Minus className="w-3 h-3" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              toggleMaximize(win.id);
            }}
            title={win.isMaximized ? 'Restore Size' : 'Maximize Module'}
            className="hw-btn w-6 h-6 rounded-md bg-[#F6F5F1] border border-[#121212]/25 hover:border-[#121212] flex items-center justify-center text-[#121212] cursor-pointer"
          >
            {win.isMaximized ? <Minimize2 className="w-3 h-3" /> : <Maximize2 className="w-3 h-3" />}
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              closeApp(win.id);
            }}
            title="Terminate Module"
            className="hw-btn w-6 h-6 rounded-md bg-[#FF4D00] border border-[#121212]/30 hover:bg-[#e54500] flex items-center justify-center text-[#ECEBE6] cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
          <ScrewHead className="ml-0.5" />
        </div>
      </div>

      {/* Recessed Module Chassis Content */}
      <div className="relative flex-1 min-h-0 overflow-hidden bg-[#121212] p-1.5">
        <div className="w-full h-full rounded-lg overflow-hidden obsidian-screen relative">
          {children}
        </div>
      </div>

      {/* Bottom Micro-Chassis Rail with Screws & Resize Grip */}
      <div className="h-5 shrink-0 bg-[#E6E4DC] border-t border-[#121212]/12 px-2.5 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <ScrewHead />
          <span className="font-mono text-[9px] tracking-[0.14em] text-[#7D7B73] tabular-nums">
            {win.isMaximized ? 'FULL_SPAN' : `${win.width}×${win.height}PX`} // Z:{win.zIndex}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <span className="font-mono text-[9px] tracking-widest text-[#8E8C84]">
            {isFocused ? 'ACTIVE_BUS' : 'STANDBY'}
          </span>
          {!win.isMaximized ? (
            <div
              onPointerDown={handleResizePointerDown}
              onPointerMove={handleResizePointerMove}
              onPointerUp={handleResizePointerUp}
              title="Drag to resize module"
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
