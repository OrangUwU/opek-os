'use client';

import { useState } from 'react';
import {
  Award,
  Cpu,
  ExternalLink,
  FolderGit2,
  MapPin,
  Mountain,
  Radio,
  Terminal,
  UserCheck,
} from 'lucide-react';
import { useOSStore } from '@/store/osStore';
import { soundEngine } from '@/lib/soundEngine';

interface ProjectSpec {
  code: string;
  name: string;
  tagline: string;
  status: string;
  url?: string;
  urlLabel?: string;
  summary: string;
  stack: string[];
  metrics: { label: string; value: string }[];
  linkedApp?: 'ijen' | 'avelora' | 'synth';
  linkedAppLabel?: string;
}

const PROJECTS: ProjectSpec[] = [
  {
    code: '01 / IJEN-CARE',
    name: 'IJEN-CARE PLATFORM',
    tagline: 'Inclusive Geotourism & Ride-Hailing Ecosystem',
    status: 'PRODUCTION ARCH',
    summary:
      'End-to-end inclusive geotourism and localized mobility platform serving the Kawah Ijen corridor. Integrates live spatial tracking, driver/guide matching, offline-resilient trip caching, and automated Indonesian payment clearing.',
    stack: ['React Native Expo', 'Mapbox GL', 'Socket.io', 'Midtrans', 'SQLite'],
    metrics: [
      { label: 'TRANSPORT', value: 'REAL-TIME WS' },
      { label: 'PAYMENTS', value: 'MIDTRANS API' },
      { label: 'STORAGE', value: 'OFFLINE SQLITE' },
    ],
    linkedApp: 'ijen',
    linkedAppLabel: 'INSPECT IN IJEN-3D.GIS',
  },
  {
    code: '02 / SMART-NODE LOGISTICS',
    name: 'SMART-NODE WASTE DVRP',
    tagline: 'IoT Ultrasonic Telemetry + Dynamic Vehicle Routing',
    status: 'LIVE TELEMETRY',
    url: 'https://waste.ijencare.my.id',
    urlLabel: 'waste.ijencare.my.id',
    summary:
      'Autonomous geopark waste-management network pairing ultrasonic fill-level IoT nodes with a Dynamic Vehicle Routing Problem (DVRP) optimizer and automated WhatsApp Cloud API field-crew dispatch alerts.',
    stack: ['IoT Ultrasonic', 'DVRP Routing', 'WhatsApp Cloud API', 'Spatial GIS', 'Telemetry'],
    metrics: [
      { label: 'ROUTING', value: 'DVRP SOLVER' },
      { label: 'DISPATCH', value: 'WA CLOUD API' },
      { label: 'DOMAIN', value: 'IJENCARE.MY.ID' },
    ],
    linkedApp: 'ijen',
    linkedAppLabel: 'TRACE DVRP SPLINES',
  },
  {
    code: '03 / PORTFOLIO-OPEK',
    name: 'PORTFOLIO-OPEK',
    tagline: 'Spatial 3D Editorial Web Portfolio',
    status: 'DEPLOYED',
    url: 'https://portfolioopek.vercel.app',
    urlLabel: 'portfolioopek.vercel.app',
    summary:
      'Interactive 3D editorial showcase blending Swiss grid typography, real-time WebGL shaders, adaptive GPU rendering, and kinetic scroll choreography built for 60–120 FPS across desktop and mobile.',
    stack: ['Next.js', 'Three.js / R3F', 'Custom GLSL', 'GSAP', 'Tailwind CSS'],
    metrics: [
      { label: 'FRAME TARGET', value: '60-120 FPS' },
      { label: 'SHADER', value: 'CUSTOM GLSL' },
      { label: 'HOSTING', value: 'VERCEL EDGE' },
    ],
  },
];

const HONORS = [
  {
    year: '2026',
    title: 'OPSI & SMA Jatim Awards 2026',
    role: 'Lead Researcher',
    detail: 'National student scientific research innovation & applied spatial technology architecture.',
    badge: 'RESEARCH LEAD',
  },
  {
    year: '2026',
    title: 'IMPACT 2026 — Kawah Ijen Study',
    role: 'Spatial & Environmental Investigator',
    detail: 'Geopark telemetry, sustainable geotourism logistics, and sulfur-corridor analytics.',
    badge: 'GEOPARK STUDY',
  },
  {
    year: '2026',
    title: 'IEFC 2026',
    role: 'Systems Architect',
    detail: 'Full-stack infrastructure design, real-time data pipelines, and resilient deployment systems.',
    badge: 'ARCHITECTURE',
  },
  {
    year: '2025',
    title: 'National English Olympiad 2025',
    role: 'National Winner — 6th Place (90/100)',
    detail: 'Top-tier national distinction demonstrating technical fluency and academic rhetoric.',
    badge: '90/100 // #6 NAT',
  },
  {
    year: '2025–26',
    title: 'SMAN 1 Giri Banyuwangi',
    role: 'Rank #1 Grade 10 · XI-2 Saintek · Class Secretary 1',
    detail: 'Guest Star Coordinator for AVELORA GPGNSS XLI & Dies Natalis ke-53.',
    badge: 'RANK #1',
  },
];

export default function DossierApp() {
  const openApp = useOSStore((s) => s.openApp);
  const [section, setSection] = useState<'systems' | 'honors'>('systems');
  const [selectedIdx, setSelectedIdx] = useState(0);

  const selectedProject = PROJECTS[selectedIdx];

  return (
    <div className="flex flex-col h-full w-full bg-[#141414] text-[#ECEBE6] overflow-hidden">
      {/* Top Operator Hardware ID Strip */}
      <div className="shrink-0 bg-[#1B1B1B] border-b border-[#2C2C2C] p-3 sm:p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-11 h-11 rounded-lg bg-[#FF4D00] text-[#121212] flex flex-col items-center justify-center font-mono font-bold shrink-0 shadow-[0_0_20px_rgba(255,77,0,0.3)]">
              <span className="text-[9px] leading-none">OP</span>
              <span className="text-base leading-none mt-0.5">01</span>
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-sm sm:text-base font-bold tracking-tight text-[#ECEBE6]">
                  ACHMAD TAUFIQUR RACHMAN
                </h2>
                <span className="rounded bg-[#00E599]/15 border border-[#00E599]/40 px-1.5 py-0.5 font-mono text-[9px] font-bold text-[#00E599]">
                  TAUFIQ // OPEK
                </span>
              </div>
              <p className="font-mono text-[10px] sm:text-[11px] text-[#9E9D95] mt-0.5">
                SMAN 1 GIRI BANYUWANGI (XI-2 SAINTEK) · FULL-STACK & SPATIAL ENGINEER
              </p>
              <div className="flex flex-wrap items-center gap-3 mt-1.5 font-mono text-[10px] text-[#BDBCB4]">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3 h-3 text-[#FF4D00]" /> BANYUWANGI, ID
                </span>
                <a
                  href="https://github.com/OrangUwU"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 hover:text-[#FF4D00] transition-colors"
                >
                  <FolderGit2 className="w-3 h-3 text-[#00E599]" /> @OrangUwU
                </a>
                <a
                  href="https://portfolioopek.vercel.app"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 hover:text-[#FF4D00] transition-colors"
                >
                  <ExternalLink className="w-3 h-3 text-[#FF4D00]" /> portfolioopek.vercel.app
                </a>
              </div>
            </div>
          </div>

          {/* Mode Toggle Switches */}
          <div className="flex items-center gap-1.5 bg-[#121212] p-1 rounded-lg border border-[#2C2C2C]">
            <button
              type="button"
              onClick={() => {
                soundEngine.playKeyClick(1.05);
                setSection('systems');
              }}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md font-mono text-[10px] font-bold tracking-wider transition-colors cursor-pointer ${
                section === 'systems'
                  ? 'bg-[#ECEBE6] text-[#121212]'
                  : 'text-[#9A9992] hover:text-[#ECEBE6]'
              }`}
            >
              <Cpu className="w-3.5 h-3.5" />
              SYSTEMS [03]
            </button>
            <button
              type="button"
              onClick={() => {
                soundEngine.playKeyClick(1.15);
                setSection('honors');
              }}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md font-mono text-[10px] font-bold tracking-wider transition-colors cursor-pointer ${
                section === 'honors'
                  ? 'bg-[#FF4D00] text-[#121212]'
                  : 'text-[#9A9992] hover:text-[#ECEBE6]'
              }`}
            >
              <Award className="w-3.5 h-3.5" />
              HONORS [05]
            </button>
          </div>
        </div>
      </div>

      {/* Main Scrollable Spec Area */}
      <div className="flex-1 min-h-0 overflow-y-auto hw-scroll-dark p-3 sm:p-4">
        {section === 'systems' ? (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5">
            {/* Project Cartridge Selector List */}
            <div className="md:col-span-5 space-y-2">
              {PROJECTS.map((proj, idx) => {
                const active = idx === selectedIdx;
                return (
                  <button
                    key={proj.code}
                    type="button"
                    onClick={() => {
                      soundEngine.playKeyClick(0.95 + idx * 0.1);
                      setSelectedIdx(idx);
                    }}
                    className={`w-full text-left rounded-lg border p-3 transition-all cursor-pointer ${
                      active
                        ? 'bg-[#ECEBE6] border-[#FF4D00] text-[#121212] shadow-[0_8px_24px_rgba(0,0,0,0.4)]'
                        : 'bg-[#1B1B1B] border-[#2C2C2C] text-[#ECEBE6] hover:border-[#4F4F4A]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`font-mono text-[10px] font-bold tracking-[0.14em] ${
                          active ? 'text-[#FF4D00]' : 'text-[#00E599]'
                        }`}
                      >
                        {proj.code}
                      </span>
                      <span
                        className={`font-mono text-[9px] px-1.5 py-0.5 rounded ${
                          active
                            ? 'bg-[#121212] text-[#ECEBE6]'
                            : 'bg-[#262626] text-[#A2A199]'
                        }`}
                      >
                        {proj.status}
                      </span>
                    </div>
                    <div className="font-display text-sm font-bold mt-1">{proj.name}</div>
                    <div
                      className={`font-mono text-[10px] mt-0.5 ${
                        active ? 'text-[#4D4C46]' : 'text-[#8C8B84]'
                      }`}
                    >
                      {proj.tagline}
                    </div>
                  </button>
                );
              })}

              {/* Quick Leadership Snapshot Card */}
              <div className="rounded-lg border border-[#2C2C2C] bg-[#181818] p-3">
                <div className="flex items-center gap-1.5 font-mono text-[10px] font-bold text-[#FFB800]">
                  <UserCheck className="w-3.5 h-3.5" />
                  OPERATIONAL LEADERSHIP
                </div>
                <p className="font-mono text-[10px] text-[#A5A49C] mt-1.5 leading-relaxed">
                  Guest Star Coordinator for <strong className="text-[#ECEBE6]">AVELORA GPGNSS XLI</strong> &{' '}
                  <strong className="text-[#ECEBE6]">Dies Natalis ke-53</strong> · Class Secretary 1 (XI-2 Saintek) · Instagram <span className="text-[#00E599]">@okayopek</span>.
                </p>
              </div>
            </div>

            {/* Selected Hardware Spec Sheet */}
            <div className="md:col-span-7 rounded-xl border border-[#2D2D2D] bg-[#181818] p-4 flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#292929]">
                  <div>
                    <div className="font-mono text-[10px] tracking-[0.16em] text-[#FF4D00] font-bold">
                      SPECIFICATION // {selectedProject.code}
                    </div>
                    <h3 className="font-display text-lg font-bold text-[#ECEBE6] mt-0.5">
                      {selectedProject.name}
                    </h3>
                  </div>
                  {selectedProject.url && (
                    <a
                      href={selectedProject.url}
                      target="_blank"
                      rel="noreferrer"
                      onClick={() => soundEngine.playTelemetryPing()}
                      className="inline-flex items-center gap-1.5 rounded-md bg-[#FF4D00] hover:bg-[#e54500] px-2.5 py-1.5 font-mono text-[10px] font-bold text-[#121212] transition-colors shrink-0"
                    >
                      {selectedProject.urlLabel}
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>

                <p className="font-mono text-xs text-[#D1D0C8] leading-relaxed mt-3 selectable">
                  {selectedProject.summary}
                </p>

                {/* Metrics Grid */}
                <div className="grid grid-cols-3 gap-2 mt-4">
                  {selectedProject.metrics.map((m) => (
                    <div
                      key={m.label}
                      className="rounded-lg bg-[#121212] border border-[#272727] p-2.5"
                    >
                      <div className="font-mono text-[9px] text-[#7D7C76] tracking-wider">
                        {m.label}
                      </div>
                      <div className="font-mono text-[11px] font-bold text-[#00E599] mt-0.5">
                        {m.value}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Stack Pills */}
                <div className="mt-4">
                  <div className="font-mono text-[9px] tracking-[0.16em] text-[#7D7C76] mb-2">
                    HARDWARE & SOFTWARE ARCHITECTURE
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedProject.stack.map((tech) => (
                      <span
                        key={tech}
                        className="rounded border border-[#323232] bg-[#202020] px-2 py-1 font-mono text-[10px] text-[#ECEBE6]"
                      >
                        {tech}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Direct OS Cross-Module Launchers */}
              <div className="pt-3 border-t border-[#292929] flex flex-wrap items-center gap-2">
                {selectedProject.linkedApp && (
                  <button
                    type="button"
                    onClick={() => openApp(selectedProject.linkedApp!)}
                    className="hw-btn inline-flex items-center gap-1.5 rounded-md bg-[#00E599] text-[#121212] px-3 py-1.5 font-mono text-[10px] font-bold tracking-wider cursor-pointer"
                  >
                    <Mountain className="w-3.5 h-3.5" />
                    {selectedProject.linkedAppLabel}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => openApp('avelora')}
                  className="hw-btn inline-flex items-center gap-1.5 rounded-md bg-[#242424] border border-[#383838] hover:border-[#FFB800] text-[#ECEBE6] px-3 py-1.5 font-mono text-[10px] font-bold tracking-wider cursor-pointer"
                >
                  <Radio className="w-3.5 h-3.5 text-[#FFB800]" />
                  AVELORA.CMD
                </button>
                <button
                  type="button"
                  onClick={() => openApp('terminal')}
                  className="hw-btn inline-flex items-center gap-1.5 rounded-md bg-[#242424] border border-[#383838] hover:border-[#00E599] text-[#ECEBE6] px-3 py-1.5 font-mono text-[10px] font-bold tracking-wider cursor-pointer"
                >
                  <Terminal className="w-3.5 h-3.5 text-[#00E599]" />
                  TERMINAL.SH
                </button>
              </div>
            </div>
          </div>
        ) : (
          /* Research & Honors Registry View */
          <div className="space-y-2.5">
            <div className="flex items-center justify-between pb-1">
              <span className="font-mono text-[10px] tracking-[0.16em] text-[#8E8D86]">
                VERIFIED RESEARCH & ACADEMIC HONORS REGISTRY
              </span>
              <span className="font-mono text-[10px] text-[#00E599]">5 RECORDS INDEXED</span>
            </div>

            {HONORS.map((item) => (
              <div
                key={item.title}
                className="rounded-lg border border-[#2C2C2C] bg-[#191919] hover:border-[#FF4D00]/60 p-3.5 transition-colors"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono text-[10px] font-bold text-[#FF4D00] tabular-nums">
                      [{item.year}]
                    </span>
                    <h4 className="font-display text-sm font-bold text-[#ECEBE6]">{item.title}</h4>
                  </div>
                  <span className="rounded bg-[#00E599]/12 border border-[#00E599]/35 px-2 py-0.5 font-mono text-[9px] font-bold text-[#00E599]">
                    {item.badge}
                  </span>
                </div>
                <div className="font-mono text-[11px] font-semibold text-[#FFB800] mt-1">
                  {item.role}
                </div>
                <p className="font-mono text-[11px] text-[#A9A8A0] mt-1 leading-relaxed">
                  {item.detail}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
