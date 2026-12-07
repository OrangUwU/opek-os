'use client';

import React, { useEffect, useRef, useState } from 'react';
import { AppId, useOSStore } from '@/store/osStore';
import { soundEngine } from '@/lib/soundEngine';

interface TerminalLine {
  id: number;
  type: 'input' | 'output' | 'accent' | 'phosphor' | 'warn' | 'dim';
  text: string;
}

const VALID_COMMANDS = [
  'help',
  'whoami',
  'projects',
  'skills',
  'awards',
  'ijen',
  'weather',
  'matrix',
  'clear',
  'open',
];

const QUICK_CHIPS = ['whoami', 'projects', 'skills', 'awards', 'ijen', 'weather', 'matrix', 'open synth'];

const INITIAL_BANNER: TerminalLine[] = [
  { id: 1, type: 'accent', text: 'OPEK-OS SHELL v4.2.0 // BANYUWANGI_NODE (UTC+7)' },
  { id: 2, type: 'dim', text: 'OPERATOR: ACHMAD TAUFIQUR RACHMAN (TAUFIQ // OPEK)' },
  { id: 3, type: 'phosphor', text: 'STATUS: ONLINE // GIS + DSP + STAGE BUS LINKED' },
  { id: 4, type: 'dim', text: 'Type `help` or tap a command chip below to inspect modules.' },
];

export default function TerminalApp() {
  const openApp = useOSStore((s) => s.openApp);
  const toggleMatrix = useOSStore((s) => s.toggleMatrix);
  const matrixOverlay = useOSStore((s) => s.matrixOverlay);

  const [lines, setLines] = useState<TerminalLine[]>(INITIAL_BANNER);
  const [input, setInput] = useState('');
  const [history, setHistory] = useState<string[]>([]);
  const [histIdx, setHistIdx] = useState<number>(-1);

  const nextIdRef = useRef(10);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [lines]);

  const pushLines = (entries: Omit<TerminalLine, 'id'>[]) => {
    setLines((prev) => [
      ...prev,
      ...entries.map((entry) => ({ ...entry, id: nextIdRef.current++ })),
    ]);
  };

  const executeCommand = (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed) return;

    soundEngine.playKeyClick(1.1);
    setHistory((prev) => [trimmed, ...prev.slice(0, 29)]);
    setHistIdx(-1);

    const [cmdRaw, ...args] = trimmed.split(/\s+/);
    const cmd = cmdRaw.toLowerCase();
    const arg = args.join(' ').toLowerCase();

    const out: Omit<TerminalLine, 'id'>[] = [
      { type: 'input', text: `opek@banyuwangi:~$ ${trimmed}` },
    ];

    switch (cmd) {
      case 'help':
        out.push(
          { type: 'accent', text: '┌── OPEK-OS COMMAND REGISTRY ─────────────────────────' },
          { type: 'output', text: '│ help        Display available hardware shell commands' },
          { type: 'output', text: '│ whoami      Operator dossier & Banyuwangi credentials' },
          { type: 'output', text: '│ projects    Flagship engineering systems & links' },
          { type: 'output', text: '│ skills      Technical stack & spatial/DSP capabilities' },
          { type: 'output', text: '│ awards      National honors & academic research record' },
          { type: 'output', text: '│ ijen        Live Kawah Ijen caldera & DVRP telemetry' },
          { type: 'output', text: '│ weather     Banyuwangi & Ijen Highlands atmospheric feed' },
          { type: 'output', text: '│ matrix      Toggle spatial phosphor telemetry rain' },
          { type: 'output', text: '│ open <app>  Launch app: terminal|ijen|synth|avelora|dossier' },
          { type: 'output', text: '│ clear       Flush terminal screen buffer' },
          { type: 'accent', text: '└─────────────────────────────────────────────────────' }
        );
        break;

      case 'whoami':
        out.push(
          { type: 'accent', text: 'IDENTITY // ACHMAD TAUFIQUR RACHMAN (TAUFIQ // OPEK)' },
          { type: 'output', text: 'ROLE     : Full-Stack & Spatial Systems Engineer' },
          { type: 'output', text: 'SCHOOL   : SMAN 1 Giri Banyuwangi — XI-2 Saintek' },
          { type: 'phosphor', text: 'ACADEMIC : Rank #1 Grade 10 // Class Secretary 1' },
          { type: 'output', text: 'EVENTS   : Guest Star Coordinator — AVELORA GPGNSS XLI' },
          { type: 'output', text: '           & Dies Natalis ke-53 SMAN 1 Giri' },
          { type: 'output', text: 'HANDLES  : GitHub @OrangUwU // IG @okayopek' },
          { type: 'phosphor', text: 'PORTAL   : https://portfolioopek.vercel.app' }
        );
        break;

      case 'projects':
        out.push(
          { type: 'accent', text: 'ACTIVE ENGINEERING DEPLOYMENTS [04]' },
          { type: 'phosphor', text: '01 / IJEN-CARE          Inclusive Geotourism & Ride-Hailing' },
          { type: 'dim', text: '     React Native Expo · Mapbox GL · Socket.io · Midtrans · SQLite' },
          { type: 'phosphor', text: '02 / SMART-NODE         IoT Ultrasonic Telemetry + DVRP Routing' },
          { type: 'dim', text: '     waste.ijencare.my.id · WhatsApp Cloud API · Geo-Optimization' },
          { type: 'phosphor', text: '03 / PORTFOLIO-OPEK     Spatial 3D Editorial Web Portfolio' },
          { type: 'dim', text: '     portfolioopek.vercel.app · WebGL · Kinetic Typography' },
          { type: 'phosphor', text: '04 / OPEK-OS v4.2       Tactile Spatial Command Workspace' },
          { type: 'dim', text: '     Next.js · R3F Custom GLSL · Web Audio DSP · GSAP' },
          { type: 'warn', text: 'TIP: Run `open dossier` or `open ijen` to inspect interactively.' }
        );
        break;

      case 'skills':
        out.push(
          { type: 'accent', text: 'TECHNICAL MATRIX // CALIBRATION TELEMETRY' },
          { type: 'output', text: 'WEBGL / R3F / GLSL     [█████████░] 92%' },
          { type: 'output', text: 'TYPESCRIPT / NEXT.JS   [█████████░] 94%' },
          { type: 'output', text: 'REACT NATIVE / EXPO    [████████░░] 88%' },
          { type: 'output', text: 'GIS / MAPBOX / DVRP    [█████████░] 90%' },
          { type: 'output', text: 'IOT / SOCKET / APIs    [████████░░] 86%' },
          { type: 'output', text: 'WEB AUDIO / STAGE OPS  [████████░░] 87%' }
        );
        break;

      case 'awards':
        out.push(
          { type: 'accent', text: 'HONORS & RESEARCH ARCHIVE' },
          { type: 'phosphor', text: '★ OPSI & SMA Jatim Awards 2026 — Lead Researcher' },
          { type: 'phosphor', text: '★ IMPACT 2026 — Kawah Ijen Environmental & Spatial Study' },
          { type: 'phosphor', text: '★ IEFC 2026 — Systems Architect' },
          { type: 'phosphor', text: '★ National English Olympiad 2025 — Winner (90/100, 6th Place)' },
          { type: 'output', text: '• SMAN 1 Giri Banyuwangi — Academic Rank #1 (Grade 10)' }
        );
        break;

      case 'ijen':
        out.push(
          { type: 'accent', text: 'KAWAH IJEN VOLCANIC & DVRP TELEMETRY SNAPSHOT' },
          { type: 'output', text: 'COORDS      : 8°03\'S 114°14\'E // ELEVATION: 2,386m ASL' },
          { type: 'phosphor', text: 'CRATER LAKE : pH 0.28 // SURFACE TEMP: 38.4°C // TURQUOISE' },
          { type: 'warn', text: 'SO2 FLUX    : 1.84 ppm (PALTUDING) // 14.2 ppm (BLUE FIRE VENT)' },
          { type: 'phosphor', text: 'SMART-NODE  : 4/4 IoT Ultrasonic Bins Synced (waste.ijencare.my.id)' },
          { type: 'dim', text: 'Run `open ijen` to fly over the 3D elevation caldera.' }
        );
        break;

      case 'weather': {
        const hourWib = Number(
          new Intl.DateTimeFormat('en-GB', {
            timeZone: 'Asia/Jakarta',
            hour: '2-digit',
            hour12: false,
          }).format(new Date())
        );
        const isNight = hourWib >= 18 || hourWib < 5;
        out.push(
          { type: 'accent', text: 'BANYUWANGI METEOROLOGICAL TELEMETRY' },
          {
            type: 'output',
            text: `BANYUWANGI CITY (25m)   : ${isNight ? '25.4°C CLEAR NIGHT' : '30.8°C COASTAL BREEZE'} // RH 76%`,
          },
          {
            type: 'phosphor',
            text: `PALTUDING BASE (1,850m) : ${isNight ? '11.2°C COOL MIST' : '16.5°C PARTLY CLOUDY'} // WIND 12 km/h ESE`,
          },
          {
            type: 'warn',
            text: `IJEN CRATER RIM (2,386m): ${isNight ? '7.8°C BLUE FIRE PRIME' : '13.1°C SULFUR PLUME SW'} // VIS 6.4km`,
          }
        );
        break;
      }

      case 'matrix': {
        const nextState = !matrixOverlay;
        toggleMatrix(nextState);
        out.push({
          type: 'phosphor',
          text: nextState
            ? 'MATRIX TELEMETRY OVERLAY: ENGAGED [Click overlay or type `matrix` to disengage]'
            : 'MATRIX TELEMETRY OVERLAY: DISENGAGED',
        });
        break;
      }

      case 'clear':
        setLines([
          { id: nextIdRef.current++, type: 'dim', text: 'BUFFER FLUSHED // OPEK-OS READY.' },
        ]);
        return;

      case 'open': {
        const aliasMap: Record<string, AppId> = {
          terminal: 'terminal',
          'terminal.sh': 'terminal',
          term: 'terminal',
          ijen: 'ijen',
          'ijen-3d': 'ijen',
          'ijen-3d.gis': 'ijen',
          gis: 'ijen',
          synth: 'synth',
          'synth-deck': 'synth',
          'synth-deck.fm': 'synth',
          audio: 'synth',
          avelora: 'avelora',
          'avelora.cmd': 'avelora',
          stage: 'avelora',
          event: 'avelora',
          dossier: 'dossier',
          'dossier.sys': 'dossier',
          archive: 'dossier',
        };
        const target = aliasMap[arg];
        if (!target) {
          out.push({
            type: 'warn',
            text: 'USAGE: open <terminal | ijen | synth | avelora | dossier>',
          });
        } else {
          openApp(target);
          out.push({
            type: 'phosphor',
            text: `DISPATCHING MODULE [${target.toUpperCase()}] TO FOREGROUND BUS... OK`,
          });
        }
        break;
      }

      default:
        out.push({
          type: 'warn',
          text: `ERR_UNKNOWN_CMD: '${cmd}'. Type 'help' for supported instructions.`,
        });
        break;
    }

    pushLines(out);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    executeCommand(input);
    setInput('');
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (history.length === 0) return;
      const next = Math.min(history.length - 1, histIdx + 1);
      setHistIdx(next);
      setInput(history[next]);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (histIdx <= 0) {
        setHistIdx(-1);
        setInput('');
      } else {
        const next = histIdx - 1;
        setHistIdx(next);
        setInput(history[next]);
      }
    } else if (e.key === 'Tab') {
      e.preventDefault();
      const val = input.trim().toLowerCase();
      if (!val) return;
      const match = VALID_COMMANDS.find((c) => c.startsWith(val));
      if (match) {
        soundEngine.playDialTick(0.7);
        setInput(match === 'open' ? 'open ' : match);
      }
    } else if (e.key.length === 1) {
      soundEngine.playKeyClick(0.92 + Math.random() * 0.16);
    }
  };

  return (
    <div
      className="flex flex-col h-full w-full bg-[#111111] text-[#ECEBE6] font-mono text-xs"
      onClick={() => inputRef.current?.focus()}
    >
      {/* Terminal Telemetry Sub-Header */}
      <div className="shrink-0 flex items-center justify-between gap-2 px-3 py-2 border-b border-[#252525] bg-[#161616]">
        <div className="flex items-center gap-2 min-w-0">
          <span className="h-2 w-2 rounded-full bg-[#00E599] shadow-[0_0_8px_#00E599]" />
          <span className="text-[10px] tracking-[0.14em] text-[#B8B7B0] truncate">
            TTY0 // /HOME/OPEK/BANYUWANGI_NODE
          </span>
        </div>
        <span className="text-[10px] text-[#FF4D00] tracking-widest shrink-0">UTF-8</span>
      </div>

      {/* Scrollable Output Buffer */}
      <div
        ref={scrollRef}
        className="flex-1 min-h-0 overflow-y-auto hw-scroll-dark px-3.5 py-3 space-y-1.5 selectable"
      >
        {lines.map((line) => (
          <div
            key={line.id}
            className={
              line.type === 'input'
                ? 'text-[#ECEBE6] font-bold pt-1.5'
                : line.type === 'accent'
                  ? 'text-[#FF4D00] font-bold tracking-wide'
                  : line.type === 'phosphor'
                    ? 'text-[#00E599]'
                    : line.type === 'warn'
                      ? 'text-[#FFB800]'
                      : line.type === 'dim'
                        ? 'text-[#84837C]'
                        : 'text-[#D8D7D0]'
            }
          >
            <span className="whitespace-pre-wrap break-words leading-relaxed">{line.text}</span>
          </div>
        ))}
      </div>

      {/* Quick Command Chip Strip */}
      <div className="shrink-0 flex items-center gap-1.5 overflow-x-auto px-3 py-2 border-t border-[#222222] bg-[#151515]">
        <span className="text-[9px] tracking-widest text-[#6D6C66] shrink-0 mr-1">CMDS:</span>
        {QUICK_CHIPS.map((chip) => (
          <button
            key={chip}
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              executeCommand(chip);
            }}
            className="shrink-0 rounded border border-[#2F2F2F] bg-[#1D1D1D] hover:border-[#FF4D00] hover:text-[#FF4D00] px-2 py-0.5 text-[10px] text-[#CECDC5] transition-colors cursor-pointer"
          >
            {chip}
          </button>
        ))}
      </div>

      {/* Live Input Prompt */}
      <form
        onSubmit={handleSubmit}
        className="shrink-0 flex items-center gap-2 px-3.5 py-2.5 border-t border-[#282828] bg-[#0D0D0D]"
      >
        <span className="text-[#00E599] font-bold shrink-0">opek@bwi:~$</span>
        <input
          ref={inputRef}
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          spellCheck={false}
          autoComplete="off"
          placeholder="type `help`, `whoami`, `ijen`, `open synth`..."
          aria-label="OPEK-OS Terminal Input"
          className="flex-1 min-w-0 bg-transparent text-[#ECEBE6] placeholder-[#55544F] outline-none font-mono text-xs"
        />
        <span className="inline-block w-2 h-3.5 bg-[#FF4D00] cursor-blink shrink-0" />
      </form>
    </div>
  );
}
