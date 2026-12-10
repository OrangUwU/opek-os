'use client';

import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { soundEngine } from '@/lib/soundEngine';

interface BootScreenProps {
  onComplete: () => void;
}

interface BootLogLine {
  atMs: number;
  addr: string;
  text: string;
  status: string;
  tone: 'orange' | 'phosphor' | 'neutral';
}

const BOOT_SEQUENCE: BootLogLine[] = [
  {
    atMs: 70,
    addr: '0x001',
    text: 'OPEK-OS KERNEL v4.2.6 // NODE: BANYUWANGI_ID',
    status: 'INIT',
    tone: 'orange',
  },
  {
    atMs: 280,
    addr: '0x01C',
    text: 'CPU: APPLE_SILICON / WEBGL2_OK',
    status: 'PASS',
    tone: 'phosphor',
  },
  {
    atMs: 540,
    addr: '0x038',
    text: 'DSP_SYNTH: INITIALIZED [PROC_AUDIO_BUS]',
    status: 'READY',
    tone: 'phosphor',
  },
  {
    atMs: 820,
    addr: '0x064',
    text: 'SAT_TELEMETRY: -8.2162°, 114.3725° [IJEN_LOCK]',
    status: 'SYNCED',
    tone: 'phosphor',
  },
  {
    atMs: 1120,
    addr: '0x09F',
    text: 'MOUNTING TACTILE SPATIAL DESKTOP [6 MODULES]...',
    status: 'OK',
    tone: 'neutral',
  },
];

export default function BootScreen({ onComplete }: BootScreenProps) {
  const [visibleCount, setVisibleCount] = useState(1);
  const [progress, setProgress] = useState(6);
  const [unlocking, setUnlocking] = useState(false);

  const rootRef = useRef<HTMLDivElement>(null);
  const topBezelRef = useRef<HTMLDivElement>(null);
  const bottomBezelRef = useRef<HTMLDivElement>(null);
  const consoleRef = useRef<HTMLDivElement>(null);
  const memReadoutRef = useRef<HTMLSpanElement>(null);
  const finishedRef = useRef(false);

  const triggerUnlock = () => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    setUnlocking(true);
    setProgress(100);
    setVisibleCount(BOOT_SEQUENCE.length);
    if (memReadoutRef.current) {
      memReadoutRef.current.textContent = '16384 MB // ECC OK';
    }

    soundEngine.unlock();
    soundEngine.playBootRelay();

    const tl = gsap.timeline({
      onComplete: () => {
        onComplete();
      },
    });

    if (consoleRef.current) {
      tl.to(consoleRef.current, {
        opacity: 0,
        scale: 0.96,
        duration: 0.2,
        ease: 'power2.in',
      });
    }

    if (topBezelRef.current && bottomBezelRef.current) {
      tl.to(
        topBezelRef.current,
        {
          yPercent: -102,
          duration: 0.46,
          ease: 'expo.inOut',
        },
        '-=0.04'
      ).to(
        bottomBezelRef.current,
        {
          yPercent: 102,
          duration: 0.46,
          ease: 'expo.inOut',
        },
        '<'
      );
    } else if (rootRef.current) {
      tl.to(rootRef.current, { opacity: 0, duration: 0.35 });
    }
  };

  useEffect(() => {
    const timers: number[] = [];
    const startTs = performance.now();
    let rafId = 0;

    // Animated memory diagnostic counter (zero React re-renders via DOM ref)
    const tickMem = (now: number) => {
      if (finishedRef.current) return;
      const elapsed = now - startTs;
      const ratio = Math.min(1, elapsed / 1280);
      const eased = 1 - Math.pow(1 - ratio, 2.2);
      const mb = Math.round(64 + eased * (16384 - 64));
      if (memReadoutRef.current) {
        memReadoutRef.current.textContent =
          ratio >= 0.99
            ? '16384 MB // ECC OK'
            : `${String(mb).padStart(5, '0')} MB TESTING...`;
      }
      if (ratio < 1) {
        rafId = window.requestAnimationFrame(tickMem);
      }
    };
    rafId = window.requestAnimationFrame(tickMem);

    BOOT_SEQUENCE.forEach((line, idx) => {
      const t = window.setTimeout(() => {
        setVisibleCount((prev) => Math.max(prev, idx + 1));
        setProgress(Math.min(98, Math.round(((idx + 1) / BOOT_SEQUENCE.length) * 96)));
      }, line.atMs);
      timers.push(t);
    });

    // ~1.5s hardware POST boot before split-bezel reveal
    const doneTimer = window.setTimeout(() => {
      triggerUnlock();
    }, 1480);
    timers.push(doneTimer);

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') {
        triggerUnlock();
      }
    };
    window.addEventListener('keydown', handleKey);

    return () => {
      window.cancelAnimationFrame(rafId);
      timers.forEach((id) => window.clearTimeout(id));
      window.removeEventListener('keydown', handleKey);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const segments = 24;
  const filledSegments = Math.round((progress / 100) * segments);

  return (
    <div
      ref={rootRef}
      onPointerDown={() => {
        soundEngine.unlock();
        if (!unlocking && progress > 30) {
          triggerUnlock();
        }
      }}
      className="fixed inset-0 z-[9999] flex items-center justify-center overflow-hidden select-none"
      role="status"
      aria-label="OPEK-OS Hardware BIOS POST Boot Sequence"
    >
      {/* Split CNC Mechanical Bezel Curtains */}
      <div
        ref={topBezelRef}
        className="absolute inset-x-0 top-0 h-1/2 bg-[#111113] border-b border-[#FF4D00]/50 flex flex-col justify-between p-5"
      >
        <div className="flex items-center justify-between font-mono text-[9px] tracking-[0.22em] text-[#565550]">
          <span>BIOS // OPEK-FIELD-ROM</span>
          <span>BANYUWANGI_ID · UTC+7</span>
        </div>
        <div className="h-[1px] w-full bg-gradient-to-r from-transparent via-[#FF4D00]/45 to-transparent" />
      </div>

      <div
        ref={bottomBezelRef}
        className="absolute inset-x-0 bottom-0 h-1/2 bg-[#111113] border-t border-[#26262A] flex flex-col justify-end p-5"
      >
        <div className="flex items-center justify-between font-mono text-[9px] tracking-[0.22em] text-[#565550]">
          <span>CHASSIS: CNC-ALUMINUM #ECEBE6</span>
          <span>DSP: WEB_AUDIO_API</span>
        </div>
      </div>

      {/* Center Hardware POST Diagnostic Console */}
      <div
        ref={consoleRef}
        className="relative z-10 w-[min(92vw,600px)] rounded-xl border border-[#2D2D32] bg-[#161618] p-5 sm:p-6 shadow-[0_32px_90px_rgba(0,0,0,0.9)]"
      >
        {/* Top Hardware Header */}
        <div className="flex items-center justify-between border-b border-[#29292E] pb-3 mb-4">
          <div className="flex items-center gap-2.5">
            <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#FF4D00] shadow-[0_0_12px_#FF4D00]" />
            <span className="font-mono text-[11px] font-bold tracking-[0.18em] text-[#ECEBE6]">
              OPEK-OS // HARDWARE POST
            </span>
          </div>
          <span className="font-mono text-[10px] tracking-[0.14em] text-[#00E599] tabular-nums">
            KERNEL v4.2.6
          </span>
        </div>

        {/* Animated Memory Check Strip */}
        <div className="mb-3.5 rounded-md bg-[#101012] border border-[#252529] px-3 py-2 flex items-center justify-between font-mono text-[10px] tabular-nums">
          <span className="text-[#888780]">UNIFIED MEMORY DIAGNOSTIC</span>
          <span ref={memReadoutRef} className="font-bold text-[#00E599]">
            00640 MB TESTING...
          </span>
        </div>

        {/* Monospace Diagnostic Stream */}
        <div className="space-y-2 font-mono text-[11px] sm:text-xs min-h-[150px]">
          {BOOT_SEQUENCE.slice(0, visibleCount).map((line) => (
            <div
              key={line.addr}
              className="flex items-center justify-between gap-2 text-[#D8D7D0]"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="text-[#66655F] shrink-0">{line.addr}</span>
                <span className="truncate">{line.text}</span>
              </div>
              <span
                className={
                  line.tone === 'phosphor'
                    ? 'shrink-0 rounded bg-[#00E599]/15 px-1.5 py-0.5 text-[10px] font-bold text-[#00E599]'
                    : line.tone === 'orange'
                      ? 'shrink-0 rounded bg-[#FF4D00]/20 px-1.5 py-0.5 text-[10px] font-bold text-[#FF4D00]'
                      : 'shrink-0 rounded bg-[#ECEBE6]/10 px-1.5 py-0.5 text-[10px] font-bold text-[#ECEBE6]'
                }
              >
                {line.status}
              </span>
            </div>
          ))}
        </div>

        {/* Segmented LED Progress Bar */}
        <div className="mt-5 pt-4 border-t border-[#27272C]">
          <div className="flex items-center justify-between mb-2 font-mono text-[10px] tracking-widest text-[#8B8A84]">
            <span>SPATIAL KERNEL HANDSHAKE</span>
            <span className="text-[#ECEBE6] tabular-nums">{progress}%</span>
          </div>
          <div
            className="grid gap-1"
            style={{ gridTemplateColumns: `repeat(${segments}, minmax(0, 1fr))` }}
          >
            {Array.from({ length: segments }).map((_, i) => {
              const active = i < filledSegments;
              const isHot = i >= segments - 4;
              return (
                <div
                  key={i}
                  className="h-2.5 rounded-[2px] transition-colors duration-75"
                  style={{
                    backgroundColor: active
                      ? isHot
                        ? '#FF4D00'
                        : '#00E599'
                      : '#242428',
                    boxShadow: active
                      ? isHot
                        ? '0 0 8px rgba(255,77,0,0.65)'
                        : '0 0 6px rgba(0,229,153,0.45)'
                      : 'none',
                  }}
                />
              );
            })}
          </div>
          <div className="mt-3 flex items-center justify-between font-mono text-[10px] text-[#6D6C66]">
            <span>OPERATOR: ACHMAD TAUFIQUR RACHMAN</span>
            <button
              type="button"
              onClick={triggerUnlock}
              className="text-[#FF4D00] hover:text-[#ECEBE6] transition-colors cursor-pointer"
            >
              [TAP / ENTER TO ENGAGE]
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
