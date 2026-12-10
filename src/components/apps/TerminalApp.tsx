'use client';

import React, { useEffect, useRef, useState } from 'react';
import { AppId, TerminalTheme, useOSStore } from '@/store/osStore';
import { soundEngine } from '@/lib/soundEngine';

interface TerminalLine {
  id: number;
  type: 'input' | 'output' | 'accent' | 'phosphor' | 'warn' | 'dim' | 'banner';
  text: string;
}

const VALID_COMMANDS = [
  'help',
  'whoami',
  'bio',
  'projects',
  'skills',
  'awards',
  'ijen',
  'avelora',
  'socials',
  'neofetch',
  'theme',
  'open',
  'weather',
  'matrix',
  'clear',
];

const APP_TARGETS: AppId[] = ['terminal', 'ijen', 'opdeck', 'dossier', 'avelora', 'operator'];
const THEME_TARGETS: TerminalTheme[] = ['amber', 'green', 'clean'];

const QUICK_CHIPS = [
  'neofetch',
  'whoami',
  'bio',
  'projects',
  'awards',
  'ijen',
  'avelora',
  'socials',
  'theme amber',
  'open opdeck',
];

const ASCII_BANNER: TerminalLine[] = [
  { id: 1, type: 'banner', text: ' ██████╗ ██████╗ ███████╗██╗  ██╗       ██████╗ ███████╗' },
  { id: 2, type: 'banner', text: '██╔═══██╗██╔══██╗██╔════╝██║ ██╔╝      ██╔═══██╗██╔════╝' },
  { id: 3, type: 'banner', text: '██║   ██║██████╔╝█████╗  █████╔╝ █████╗██║   ██║███████╗' },
  { id: 4, type: 'banner', text: '██║   ██║██╔═══╝ ██╔══╝  ██╔═██╗ ╚════╝██║   ██║╚════██║' },
  { id: 5, type: 'banner', text: '╚██████╔╝██║     ███████╗██║  ██╗      ╚██████╔╝███████║' },
  { id: 6, type: 'banner', text: ' ╚═════╝ ╚═╝     ╚══════╝╚═╝  ╚═╝       ╚═════╝ ╚══════╝' },
  { id: 7, type: 'accent', text: 'KERNEL v4.2.6 // NODE: BANYUWANGI_ID (-8.2162° S, 114.3725° E)' },
  { id: 8, type: 'phosphor', text: 'OPERATOR: ACHMAD TAUFIQUR RACHMAN (TAUFIQ // OPEK) — ONLINE' },
  { id: 9, type: 'dim', text: 'Type `help` or `neofetch`, use Tab to autocomplete, ↑/↓ for history.' },
];

const THEME_PALETTES: Record<
  TerminalTheme,
  {
    bg: string;
    headerBg: string;
    inputBg: string;
    primaryText: string;
    accent: string;
    phosphor: string;
    warn: string;
    dim: string;
    prompt: string;
    label: string;
  }
> = {
  clean: {
    bg: '#111113',
    headerBg: '#17171A',
    inputBg: '#0D0D0F',
    primaryText: '#ECEBE6',
    accent: '#FF4D00',
    phosphor: '#00E599',
    warn: '#FFB800',
    dim: '#87867F',
    prompt: '#00E599',
    label: 'CLEAN_SWISS',
  },
  green: {
    bg: '#09110D',
    headerBg: '#0D1913',
    inputBg: '#060D09',
    primaryText: '#9DF7CC',
    accent: '#00FFAA',
    phosphor: '#00E599',
    warn: '#79F2B8',
    dim: '#3B7A5D',
    prompt: '#00FFAA',
    label: 'PHOSPHOR_P31',
  },
  amber: {
    bg: '#140F08',
    headerBg: '#1D150A',
    inputBg: '#0E0A05',
    primaryText: '#FFD993',
    accent: '#FF8A00',
    phosphor: '#FFB800',
    warn: '#FF5E00',
    dim: '#8D6938',
    prompt: '#FFB800',
    label: 'CRT_AMBER_P3',
  },
};

export default function TerminalApp() {
  const openApp = useOSStore((s) => s.openApp);
  const toggleMatrix = useOSStore((s) => s.toggleMatrix);
  const matrixOverlay = useOSStore((s) => s.matrixOverlay);
  const terminalTheme = useOSStore((s) => s.terminalTheme);
  const setTerminalTheme = useOSStore((s) => s.setTerminalTheme);

  const [lines, setLines] = useState<TerminalLine[]>(ASCII_BANNER);
  const [input, setInput] = useState('');
  const [history, setHistory] = useState<string[]>([]);
  const [histIdx, setHistIdx] = useState<number>(-1);

  const nextIdRef = useRef(20);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const pal = THEME_PALETTES[terminalTheme];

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

    setHistory((prev) => [trimmed, ...prev.slice(0, 39)]);
    setHistIdx(-1);

    const [cmdRaw, ...args] = trimmed.split(/\s+/);
    const cmd = cmdRaw.toLowerCase();
    const arg = args.join(' ').toLowerCase();

    const out: Omit<TerminalLine, 'id'>[] = [
      { type: 'input', text: `opek@banyuwangi:~$ ${trimmed}` },
    ];

    switch (cmd) {
      case 'help':
        soundEngine.playKeyClick(1.1);
        out.push(
          { type: 'accent', text: '┌── OPEK-OS v4.2.6 COMMAND REGISTRY ───────────────────────' },
          { type: 'output', text: '│ help                      Show all supported shell commands' },
          { type: 'output', text: '│ whoami                    Operator quick identity readout' },
          { type: 'output', text: '│ bio                       Full biography & academic profile' },
          { type: 'output', text: '│ projects                  Flagship engineering deployments' },
          { type: 'output', text: '│ skills                    Technical proficiency telemetry' },
          { type: 'output', text: '│ awards                    Research & national honors record' },
          { type: 'output', text: '│ ijen                      Kawah Ijen caldera & DVRP status' },
          { type: 'output', text: '│ avelora                   AVELORA GPGNSS XLI stage ops brief' },
          { type: 'output', text: '│ socials                   Direct GitHub, IG & live portals' },
          { type: 'output', text: '│ neofetch                  Hardware kernel & OS spec readout' },
          { type: 'output', text: '│ theme <amber|green|clean> Switch terminal phosphor palette' },
          { type: 'output', text: '│ open <app>                Launch: terminal|ijen|opdeck|dossier|avelora|operator' },
          { type: 'output', text: '│ weather / matrix / clear  Atmosphere feed / rain / flush' },
          { type: 'accent', text: '└──────────────────────────────────────────────────────────' }
        );
        break;

      case 'whoami':
        soundEngine.playKeyClick(1.1);
        out.push(
          { type: 'accent', text: 'OPERATOR // ACHMAD TAUFIQUR RACHMAN (TAUFIQ // OPEK)' },
          { type: 'output', text: 'BORN     : July 16, 2009 · Banyuwangi, East Java, Indonesia' },
          { type: 'output', text: 'SCHOOL   : SMAN 1 Giri Banyuwangi — Grade 11 (XI-2 Saintek / Arcanova)' },
          { type: 'phosphor', text: 'HONORS   : Rank #1 Grade 10 (Sem 1 & 2) · Class Secretary 1' },
          { type: 'output', text: 'ROLES    : Creative Technologist · Lead Researcher · Guest Star Coord' },
          { type: 'phosphor', text: 'STATUS   : AVAILABLE FOR COLLABORATION // @OrangUwU' }
        );
        break;

      case 'bio':
        soundEngine.playKeyClick(1.1);
        out.push(
          { type: 'accent', text: '── OPERATOR BIOGRAPHY // BANYUWANGI_ID ───────────────────' },
          { type: 'output', text: 'Achmad Taufiqur Rachman (Taufiq // Opek) — born July 16, 2009 in' },
          { type: 'output', text: 'Banyuwangi, East Java. Currently a Grade 11 student in XI-2 Saintek' },
          { type: 'output', text: '(Arcanova) at SMAN 1 Giri Banyuwangi, serving as Class Secretary 1' },
          { type: 'output', text: 'after achieving Academic Rank #1 in Grade 10 (Semester 1 & 2).' },
          { type: 'dim', text: '----------------------------------------------------------' },
          { type: 'phosphor', text: 'FOCUS: Full-stack WebGL/GIS systems, inclusive geotourism research' },
          { type: 'phosphor', text: 'at Kawah Ijen (OPSI, SMA Jatim, IMPACT, IEFC 2026), IoT DVRP waste' },
          { type: 'phosphor', text: 'logistics, and large-scale live concert coordination (AVELORA).' }
        );
        break;

      case 'projects':
        soundEngine.playKeyClick(1.1);
        out.push(
          { type: 'accent', text: 'ENGINEERING ARCHIVE // DEPLOYED SYSTEMS [04]' },
          { type: 'phosphor', text: '01 / IJEN-CARE          Inclusive Geotourism & Ride-Hailing' },
          { type: 'dim', text: '     React Native Expo · Mapbox GL · Socket.io · Midtrans · SQLite' },
          { type: 'phosphor', text: '02 / SMART-NODE         IoT Ultrasonic Telemetry + DVRP Routing' },
          { type: 'dim', text: '     https://waste.ijencare.my.id · WhatsApp Cloud API' },
          { type: 'phosphor', text: '03 / PORTFOLIO-OPEK     Spatial 3D Editorial Web Portfolio' },
          { type: 'dim', text: '     https://portfolioopek.vercel.app · Next.js · R3F · GLSL · GSAP' },
          { type: 'phosphor', text: '04 / OPEK-OS v4.2.6     Tactile Spatial Desktop OS (Running Now)' },
          { type: 'dim', text: '     Next.js 16 · R3F · Custom GLSL · GSAP Draggable · Web Audio DSP' },
          { type: 'warn', text: 'TIP: Run `open dossier` or `open ijen` to explore interactively.' }
        );
        break;

      case 'skills':
        soundEngine.playKeyClick(1.1);
        out.push(
          { type: 'accent', text: 'TECHNICAL TELEMETRY MATRIX' },
          { type: 'output', text: 'NEXT.JS / REACT / TS    [██████████] 95%' },
          { type: 'output', text: 'WEBGL / R3F / GLSL      [█████████░] 92%' },
          { type: 'output', text: 'GIS / MAPBOX / DVRP     [█████████░] 91%' },
          { type: 'output', text: 'REACT NATIVE / EXPO     [█████████░] 89%' },
          { type: 'output', text: 'IOT / SOCKET / APIs     [████████░░] 87%' },
          { type: 'output', text: 'WEB AUDIO / STAGE OPS   [█████████░] 90%' }
        );
        break;

      case 'awards':
        soundEngine.playKeyClick(1.1);
        out.push(
          { type: 'accent', text: 'RESEARCH, COMPETITIONS & NATIONAL HONORS' },
          { type: 'phosphor', text: '★ OPSI & SMA Jatim Awards 2026 — Lead Researcher' },
          { type: 'dim', text: '  "Intervensi Digital Inklusif pada Ekosistem Geowisata Kawah Ijen"' },
          { type: 'phosphor', text: '★ IMPACT 2026 — Kawah Ijen Stakeholder Communication Study' },
          { type: 'phosphor', text: '★ IEFC 2026 — Smart Waste Routing Systems Architecture' },
          { type: 'phosphor', text: '★ National English Olympiad 2025 — Winner (90/100, 6th Place)' },
          { type: 'output', text: '  & National Finalist (87/100)' },
          { type: 'output', text: '• SMAN 1 Giri Banyuwangi — Rank #1 Grade 10 (Semester 1 & 2)' }
        );
        break;

      case 'ijen':
        soundEngine.playKeyClick(1.1);
        out.push(
          { type: 'accent', text: 'KAWAH IJEN DIGITAL TWIN & SMART-NODE TELEMETRY' },
          { type: 'output', text: 'LOCATION    : 8°03\'S 114°14\'E // SUMMIT RIM: 2,386m ASL' },
          { type: 'phosphor', text: 'CRATER LAKE : pH 0.28 // SURFACE 38.4°C // TURQUOISE ACID' },
          { type: 'warn', text: 'SO2 FLUX    : 0.8 ppm (PALTUDING) // 14.2 ppm (BLUE FIRE VENT)' },
          { type: 'phosphor', text: 'SMART-NODES : Bins #01–#05 ONLINE (waste.ijencare.my.id)' },
          { type: 'output', text: 'DVRP FLEET  : 3 Autonomous Dispatch Units Routing Live' },
          { type: 'dim', text: 'Run `open ijen` to inspect the interactive 3D caldera.' }
        );
        break;

      case 'avelora':
        soundEngine.playKeyClick(1.1);
        out.push(
          { type: 'accent', text: 'AVELORA GPGNSS XLI & DIES NATALIS KE-53 SMAN 1 GIRI' },
          { type: 'output', text: 'ROLE        : Guest Star Coordinator & Production Ops' },
          { type: 'phosphor', text: 'SCOPE       : Artist Rider, Green-Room Logistics, Escort Convoy,' },
          { type: 'phosphor', text: '              FOH Patch Liaison, Showcaller Cues & VIP Passes' },
          { type: 'dim', text: 'Run `open avelora` to launch the 3D Stage & VIP Pass Generator.' }
        );
        break;

      case 'socials':
        soundEngine.playKeyClick(1.1);
        out.push(
          { type: 'accent', text: 'DIRECT OPERATOR CHANNELS' },
          { type: 'phosphor', text: 'GITHUB      : https://github.com/OrangUwU' },
          { type: 'phosphor', text: 'INSTAGRAM   : https://instagram.com/okayopek' },
          { type: 'phosphor', text: 'PORTFOLIO   : https://portfolioopek.vercel.app' },
          { type: 'phosphor', text: 'SMART-NODE  : https://waste.ijencare.my.id' },
          { type: 'dim', text: 'Run `open dossier` for one-click launch buttons.' }
        );
        break;

      case 'neofetch': {
        soundEngine.playSuccessChime();
        const res =
          typeof window !== 'undefined'
            ? `${window.innerWidth}x${window.innerHeight}`
            : '1440x900';
        out.push(
          { type: 'accent', text: '    ╭──────────╮     opek@banyuwangi-node' },
          { type: 'accent', text: '    │  ╭────╮  │     ──────────────────────────────' },
          { type: 'accent', text: '    │  │ ●● │  │     OS: OPEK-OS v4.2.6 Tactile Desktop' },
          { type: 'accent', text: '    │  ╰────╯  │     HOST: SMAN 1 Giri // XI-2 Arcanova' },
          { type: 'accent', text: '    ╰──────────╯     KERNEL: Next.js 16 + R3F + GLSL2' },
          { type: 'phosphor', text: '    [OPEK-FIELD]     SHELL: TERMINAL.SH (UTF-8)' },
          { type: 'output', text: `                     RESOLUTION: ${res} @ 60-120Hz` },
          { type: 'output', text: `                     THEME: ${pal.label}` },
          { type: 'output', text: '                     DSP: Procedural Web Audio API' },
          { type: 'phosphor', text: '                     COORDS: -8.2162° S, 114.3725° E' }
        );
        break;
      }

      case 'theme': {
        if (arg === 'amber' || arg === 'green' || arg === 'clean') {
          setTerminalTheme(arg);
          out.push({
            type: 'phosphor',
            text: `DISPLAY PHOSPHOR CALIBRATED -> [${arg.toUpperCase()}] OK`,
          });
        } else {
          soundEngine.playErrorChime();
          out.push({
            type: 'warn',
            text: 'USAGE: theme <amber | green | clean>',
          });
        }
        break;
      }

      case 'weather': {
        soundEngine.playKeyClick(1.1);
        const hourWib = Number(
          new Intl.DateTimeFormat('en-GB', {
            timeZone: 'Asia/Jakarta',
            hour: '2-digit',
            hour12: false,
          }).format(new Date())
        );
        const isNight = hourWib >= 18 || hourWib < 5;
        out.push(
          { type: 'accent', text: 'BANYUWANGI ATMOSPHERIC TELEMETRY (WIB)' },
          {
            type: 'output',
            text: `CITY CENTER (25m)      : ${isNight ? '25.4°C CLEAR NIGHT' : '30.6°C COASTAL BREEZE'} · RH 74%`,
          },
          {
            type: 'phosphor',
            text: `PALTUDING BASE (1850m) : ${isNight ? '11.4°C COOL MIST' : '16.5°C PARTLY CLOUDY'} · 12 km/h ESE`,
          },
          {
            type: 'warn',
            text: `CRATER RIM (2386m)     : ${isNight ? '8.1°C BLUE FIRE PRIME' : '13.4°C SULFUR PLUME SW'}`,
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
            ? 'MATRIX TELEMETRY OVERLAY: ENGAGED [Click overlay or run `matrix` to disable]'
            : 'MATRIX TELEMETRY OVERLAY: DISENGAGED',
        });
        break;
      }

      case 'clear':
        soundEngine.playKeyClick(0.95);
        setLines([
          { id: nextIdRef.current++, type: 'dim', text: 'SCREEN BUFFER FLUSHED // OPEK-OS READY.' },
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
          opdeck: 'opdeck',
          'op-deck': 'opdeck',
          'op-deck.fm': 'opdeck',
          synth: 'opdeck',
          audio: 'opdeck',
          dossier: 'dossier',
          'dossier.sys': 'dossier',
          archive: 'dossier',
          avelora: 'avelora',
          'avelora.cmd': 'avelora',
          stage: 'avelora',
          operator: 'operator',
          'operator.jpg': 'operator',
          portrait: 'operator',
          optical: 'operator',
        };
        const target = aliasMap[arg];
        if (!target) {
          soundEngine.playErrorChime();
          out.push({
            type: 'warn',
            text: 'USAGE: open <terminal | ijen | opdeck | dossier | avelora | operator>',
          });
        } else {
          openApp(target);
          out.push({
            type: 'phosphor',
            text: `LAUNCHING MODULE [${target.toUpperCase()}] -> FOREGROUND BUS OK`,
          });
        }
        break;
      }

      default:
        soundEngine.playErrorChime();
        out.push({
          type: 'warn',
          text: `ERR_CMD_NOT_FOUND: '${cmd}'. Run 'help' for available commands.`,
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
      const raw = input.toLowerCase();
      const parts = raw.split(/\s+/);
      if (parts.length === 1 && parts[0]) {
        const match = VALID_COMMANDS.find((c) => c.startsWith(parts[0]));
        if (match) {
          soundEngine.playDialTick(0.7);
          setInput(match === 'open' || match === 'theme' ? `${match} ` : match);
        }
      } else if (parts[0] === 'open') {
        const sub = parts[1] || '';
        const match = APP_TARGETS.find((a) => a.startsWith(sub));
        if (match) {
          soundEngine.playDialTick(0.8);
          setInput(`open ${match}`);
        }
      } else if (parts[0] === 'theme') {
        const sub = parts[1] || '';
        const match = THEME_TARGETS.find((t) => t.startsWith(sub));
        if (match) {
          soundEngine.playDialTick(0.8);
          setInput(`theme ${match}`);
        }
      }
    } else if (e.key.length === 1) {
      soundEngine.playKeyClick(0.92 + Math.random() * 0.16);
    }
  };

  return (
    <div
      style={{ backgroundColor: pal.bg, color: pal.primaryText }}
      className="flex flex-col h-full w-full font-mono text-xs transition-colors duration-200"
      onClick={() => inputRef.current?.focus()}
    >
      {/* Terminal Telemetry Sub-Header */}
      <div
        style={{ backgroundColor: pal.headerBg }}
        className="shrink-0 flex items-center justify-between gap-2 px-3 py-2 border-b border-white/10"
      >
        <div className="flex items-center gap-2 min-w-0">
          <span
            style={{ backgroundColor: pal.phosphor, boxShadow: `0 0 8px ${pal.phosphor}` }}
            className="h-2 w-2 rounded-full shrink-0"
          />
          <span className="text-[10px] tracking-[0.14em] opacity-80 truncate">
            TTY0 // /HOME/OPEK/BANYUWANGI_ID
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {THEME_TARGETS.map((t) => (
            <button
              key={t}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setTerminalTheme(t);
              }}
              className={`rounded px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider border cursor-pointer transition-opacity ${
                terminalTheme === t
                  ? 'border-white/50 bg-white/15 opacity-100'
                  : 'border-white/10 opacity-50 hover:opacity-85'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {/* Scrollable Output Buffer */}
      <div
        ref={scrollRef}
        className="flex-1 min-h-0 overflow-y-auto hw-scroll-dark px-3.5 py-3 space-y-1 selectable"
      >
        {lines.map((line) => {
          const color =
            line.type === 'banner'
              ? pal.accent
              : line.type === 'input'
                ? pal.primaryText
                : line.type === 'accent'
                  ? pal.accent
                  : line.type === 'phosphor'
                    ? pal.phosphor
                    : line.type === 'warn'
                      ? pal.warn
                      : line.type === 'dim'
                        ? pal.dim
                        : pal.primaryText;

          return (
            <div
              key={line.id}
              style={{ color }}
              className={
                line.type === 'banner'
                  ? 'text-[7.5px] sm:text-[9.5px] leading-[1.15] font-bold tracking-tight overflow-x-hidden'
                  : line.type === 'input'
                    ? 'font-bold pt-1.5'
                    : line.type === 'accent'
                      ? 'font-bold tracking-wide'
                      : ''
              }
            >
              <span className="whitespace-pre-wrap break-words leading-relaxed">{line.text}</span>
            </div>
          );
        })}
      </div>

      {/* Quick Command Chip Strip */}
      <div
        style={{ backgroundColor: pal.headerBg }}
        className="shrink-0 flex items-center gap-1.5 overflow-x-auto px-3 py-2 border-t border-white/10"
      >
        <span style={{ color: pal.dim }} className="text-[9px] tracking-widest shrink-0 mr-0.5">
          CMDS:
        </span>
        {QUICK_CHIPS.map((chip) => (
          <button
            key={chip}
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              executeCommand(chip);
            }}
            className="shrink-0 rounded border border-white/15 bg-white/5 hover:border-[#FF4D00] hover:text-[#FF4D00] px-2 py-0.5 text-[10px] transition-colors cursor-pointer"
          >
            {chip}
          </button>
        ))}
      </div>

      {/* Live Interactive CLI Input Prompt */}
      <form
        onSubmit={handleSubmit}
        style={{ backgroundColor: pal.inputBg }}
        className="shrink-0 flex items-center gap-2 px-3.5 py-2.5 border-t border-white/12"
      >
        <span style={{ color: pal.prompt }} className="font-bold shrink-0">
          opek@bwi:~$
        </span>
        <input
          ref={inputRef}
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          spellCheck={false}
          autoComplete="off"
          placeholder="help · bio · neofetch · theme amber · open ijen..."
          aria-label="OPEK-OS Terminal Input"
          style={{ color: pal.primaryText }}
          className="flex-1 min-w-0 bg-transparent placeholder-white/25 outline-none font-mono text-xs"
        />
        <span
          style={{ backgroundColor: pal.accent }}
          className="inline-block w-2 h-3.5 cursor-blink shrink-0"
        />
      </form>
    </div>
  );
}
