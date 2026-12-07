'use client';

import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { soundEngine } from '@/lib/soundEngine';

interface BootScreenProps {
  onComplete: () => void;
}

interface BootLogLine {
  atMs: number;
  tag: string;
  text: string;
  status: string;
  tone: 'phosphor' | 'orange' | 'neutral';
}

const BOOT_SEQUENCE: BootLogLine[] = [
  {
    atMs: 80,
    tag: '0x001',
    text: 'OPEK-OS KERNEL v4.2 // BANYUWANGI_NODE',
    status: 'BOOT',
    tone: 'orange',
  },
  {
    atMs: 260,
    tag: '0x014',
    text: 'WEBGL2: OK [ADAPTIVE GPU TIER ENGAGED]',
    status: 'OK',
    tone: 'phosphor',
  },
  {
    atMs: 510,
    tag: '0x02A',
    text: 'AUDIO_DSP: READY [WEB AUDIO SYNTH ENGINE]',
    status: 'READY',
    tone: 'phosphor',
  },
  {
    atMs: 790,
    tag: '0x04F',
    text: 'GIS_SAT_LINK: SYNCED [8°03\'S 114°14\'E // IJEN]',
    status: 'SYNCED',
    tone: 'phosphor',
  },
  {
    atMs: 1050,
    tag: '0x07C',
    text: 'MOUNTING SPATIAL COMMAND WORKSPACE...',
    status: '100%',
    tone: 'neutral',
  },
];

export default function BootScreen({ onComplete }: BootScreenProps) {
  const [visibleCount, setVisibleCount] = useState(1);
  const [progress, setProgress] = useState(8);
  const [unlocking, setUnlocking] = useState(false);

  const rootRef = useRef<HTMLDivElement>(null);
  const topCurtainRef = useRef<HTMLDivElement>(null);
  const bottomCurtainRef = useRef<HTMLDivElement>(null);
  const consoleRef = useRef<HTMLDivElement>(null);
  const finishedRef = useRef(false);

  const triggerUnlock = () => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    setUnlocking(true);
    setProgress(100);
    setVisibleCount(BOOT_SEQUENCE.length);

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
        scale: 0.97,
        duration: 0.22,
        ease: 'power2.in',
      });
    }

    if (topCurtainRef.current && bottomCurtainRef.current) {
      tl.to(
        topCurtainRef.current,
        {
          yPercent: -102,
          duration: 0.44,
          ease: 'expo.inOut',
        },
        '-=0.05'
      ).to(
        bottomCurtainRef.current,
        {
          yPercent: 102,
          duration: 0.44,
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

    BOOT_SEQUENCE.forEach((line, idx) => {
      const t = window.setTimeout(() => {
        setVisibleCount((prev) => Math.max(prev, idx + 1));
        setProgress(Math.min(100, Math.round(((idx + 1) / BOOT_SEQUENCE.length) * 96)));
      }, line.atMs);
      timers.push(t);
    });

    // Target ~1.4s total POST before curtain unlock
    const doneTimer = window.setTimeout(() => {
      triggerUnlock();
    }, 1360);
    timers.push(doneTimer);

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') {
        triggerUnlock();
      }
    };
    window.addEventListener('keydown', handleKey);

    return () => {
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
      aria-label="OPEK-OS Hardware Boot Sequence"
    >
      {/* Split mechanical hardware curtains */}
      <div
        ref={topCurtainRef}
        className="absolute inset-x-0 top-0 h-1/2 bg-[#121212] border-b border-[#FF4D00]/40"
      />
      <div
        ref={bottomCurtainRef}
        className="absolute inset-x-0 bottom-0 h-1/2 bg-[#121212] border-t border-[#262626]"
      />

      {/* Center BIOS POST Bezel */}
      <div
        ref={consoleRef}
        className="relative z-10 w-[min(92vw,580px)] rounded-xl border border-[#2C2C2C] bg-[#161616] p-5 sm:p-6 shadow-[0_30px_80px_rgba(0,0,0,0.85)]"
      >
        {/* Top hardware strip */}
        <div className="flex items-center justify-between border-b border-[#2A2A2A] pb-3 mb-4">
          <div className="flex items-center gap-2.5">
            <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#FF4D00] shadow-[0_0_10px_#FF4D00]" />
            <span className="font-mono text-[11px] font-bold tracking-[0.18em] text-[#ECEBE6]">
              OPEK-OS // HARDWARE POST
            </span>
          </div>
          <span className="font-mono text-[10px] tracking-[0.14em] text-[#00E599] tabular-nums">
            REV 4.2.0-BWI
          </span>
        </div>

        {/* POST Telemetry Stream */}
        <div className="space-y-2 font-mono text-[11px] sm:text-xs min-h-[148px]">
          {BOOT_SEQUENCE.slice(0, visibleCount).map((line) => (
            <div
              key={line.tag}
              className="flex items-center justify-between gap-2 text-[#D5D4CE]"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="text-[#66655F] shrink-0">{line.tag}</span>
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

        {/* Segmented LED Hardware Progress Bar */}
        <div className="mt-5 pt-4 border-t border-[#262626]">
          <div className="flex items-center justify-between mb-2 font-mono text-[10px] tracking-widest text-[#8B8A84]">
            <span>KERNEL INTEGRITY CHECK</span>
            <span className="text-[#ECEBE6] tabular-nums">{progress}%</span>
          </div>
          <div className="grid grid-cols-24 gap-1">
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
                      : '#242424',
                    boxShadow: active
                      ? isHot
                        ? '0 0 8px rgba(255,77,0,0.6)'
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
              [TAP / ENTER TO UNLOCK]
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
