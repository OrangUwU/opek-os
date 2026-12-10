'use client';

import { useState } from 'react';
import {
  Award,
  Camera,
  Cpu,
  ExternalLink,
  FolderGit2,
  Globe,
  Link2,
  MapPin,
  Mountain,
  Radio,
  ScanEye,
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
  linkedApp?: 'ijen' | 'avelora' | 'opdeck' | 'operator';
  linkedAppLabel?: string;
}

const PROJECTS: ProjectSpec[] = [
  {
    code: '01 / IJEN-CARE',
    name: 'IJEN-CARE PLATFORM',
    tagline: 'Inclusive Geotourism & Localized Ride-Hailing',
    status: 'PRODUCTION ARCH',
    summary:
      'End-to-end inclusive geotourism and localized mobility platform serving the Kawah Ijen Banyuwangi corridor. Integrates real-time Mapbox GL spatial tracking, Socket.io driver/guide matching, offline-resilient SQLite trip caching, and automated Midtrans payment settlement.',
    stack: ['React Native Expo', 'Mapbox GL', 'Socket.io', 'Midtrans', 'SQLite'],
    metrics: [
      { label: 'REAL-TIME BUS', value: 'SOCKET.IO WS' },
      { label: 'CLEARING', value: 'MIDTRANS API' },
      { label: 'OFFLINE SYNC', value: 'LOCAL SQLITE' },
    ],
    linkedApp: 'ijen',
    linkedAppLabel: 'OPEN IN IJEN-3D.GIS',
  },
  {
    code: '02 / SMART-NODE LOGISTICS',
    name: 'SMART-NODE WASTE DVRP',
    tagline: 'IoT Ultrasonic Telemetry + DVRP + WhatsApp Cloud API',
    status: 'LIVE TELEMETRY',
    url: 'https://waste.ijencare.my.id',
    urlLabel: 'waste.ijencare.my.id',
    summary:
      'Autonomous geopark waste-collection network combining ultrasonic fill-level IoT bins across Kawah Ijen trailheads with a Dynamic Vehicle Routing Problem (DVRP) optimizer and automated WhatsApp Cloud API field-crew dispatch alerts.',
    stack: ['IoT Ultrasonic', 'DVRP Solver', 'WhatsApp Cloud API', 'Spatial GIS', 'Node Telemetry'],
    metrics: [
      { label: 'OPTIMIZER', value: 'LIVE DVRP' },
      { label: 'ALERTING', value: 'WA CLOUD API' },
      { label: 'LIVE NODE', value: 'IJENCARE.MY.ID' },
    ],
    linkedApp: 'ijen',
    linkedAppLabel: 'SIMULATE DVRP FLEET',
  },
  {
    code: '03 / PORTFOLIO-OPEK',
    name: 'PORTFOLIO-OPEK',
    tagline: 'Flagship Interactive 3D Web Architecture',
    status: 'DEPLOYED',
    url: 'https://portfolioopek.vercel.app',
    urlLabel: 'portfolioopek.vercel.app',
    summary:
      'High-craft editorial & spatial WebGL portfolio combining Next.js, React Three Fiber, custom GLSL shaders, and GSAP choreography engineered for silky 60–120 FPS motion across desktop and mobile devices.',
    stack: ['Next.js', 'R3F / Three.js', 'Custom GLSL', 'GSAP', 'Tailwind CSS'],
    metrics: [
      { label: 'RENDER TARGET', value: '60-120 FPS' },
      { label: 'PIPELINE', value: 'CUSTOM GLSL' },
      { label: 'DEPLOYMENT', value: 'VERCEL EDGE' },
    ],
  },
];

const RESEARCH_AND_HONORS = [
  {
    year: '2026',
    title: 'OPSI & SMA Jatim Awards 2026',
    role: 'Lead Researcher',
    detail:
      'Lead Researcher for "Intervensi Digital Inklusif pada Ekosistem Geowisata Kawah Ijen" — bridging inclusive spatial technology with Banyuwangi volcanic geopark conservation.',
    badge: 'OPSI // LEAD',
  },
  {
    year: '2026',
    title: 'IMPACT 2026',
    role: 'Lead Investigator — Stakeholder Communication Study',
    detail:
      'Kawah Ijen Stakeholder Communication Study analyzing multi-actor coordination between sulfur miners, local guides, rangers, and geopark tourism operators.',
    badge: 'IMPACT 2026',
  },
  {
    year: '2026',
    title: 'IEFC 2026',
    role: 'Systems Architect — Smart Waste Routing',
    detail:
      'Smart Waste Routing optimization uniting IoT ultrasonic bin telemetry with Dynamic Vehicle Routing Problem (DVRP) algorithms for highland terrain.',
    badge: 'IEFC // DVRP',
  },
  {
    year: '2025',
    title: 'National English Olympiad 2025',
    role: 'National Winner (Score 90/100, 6th Place) & Finalist (87/100)',
    detail:
      'Top-tier national academic distinction demonstrating precision rhetoric, scientific writing fluency, and international communication excellence.',
    badge: '90/100 // #6 NAT',
  },
  {
    year: '2025–26',
    title: 'SMAN 1 Giri Banyuwangi',
    role: 'Grade 11 (XI-2 Saintek / Arcanova) · Rank #1 Grade 10 Sem 1 & 2 · Class Secretary 1',
    detail:
      'Born July 16, 2009 in Banyuwangi, East Java. Guest Star Coordinator for AVELORA GPGNSS XLI & Dies Natalis ke-53.',
    badge: 'RANK #1',
  },
];

const DIRECT_CHANNELS = [
  {
    code: 'CH_01',
    label: 'GITHUB SOURCE',
    handle: 'github.com/OrangUwU',
    url: 'https://github.com/OrangUwU',
    desc: 'Open-source repositories, Next.js WebGL builds, GIS systems & IoT telemetry codebases.',
    icon: FolderGit2,
    accent: '#00E599',
  },
  {
    code: 'CH_02',
    label: 'INSTAGRAM',
    handle: 'instagram.com/okayopek',
    url: 'https://instagram.com/okayopek',
    desc: 'Creative technology drops, Banyuwangi visual journals & AVELORA backstage highlights.',
    icon: Camera,
    accent: '#FF4D00',
  },
  {
    code: 'CH_03',
    label: 'WEB PORTFOLIO',
    handle: 'portfolioopek.vercel.app',
    url: 'https://portfolioopek.vercel.app',
    desc: 'Primary deployed showcase featuring interactive 3D case studies & engineering logs.',
    icon: Globe,
    accent: '#ECEBE6',
  },
  {
    code: 'CH_04',
    label: 'SMART-NODE TELEMETRY',
    handle: 'waste.ijencare.my.id',
    url: 'https://waste.ijencare.my.id',
    desc: 'Live Kawah Ijen IoT ultrasonic bin fill dashboard & autonomous DVRP dispatch console.',
    icon: Mountain,
    accent: '#FFB800',
  },
];

export default function DossierApp() {
  const openApp = useOSStore((s) => s.openApp);
  const [tab, setTab] = useState<'projects' | 'research' | 'channels'>('projects');
  const [selectedIdx, setSelectedIdx] = useState(0);

  const selectedProject = PROJECTS[selectedIdx];

  return (
    <div className="flex flex-col h-full w-full bg-[#141416] text-[#ECEBE6] overflow-hidden">
      {/* Top Operator Hardware ID Banner */}
      <div className="shrink-0 bg-[#1B1B1E] border-b border-[#2C2C32] p-3 sm:p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-11 h-11 rounded-lg bg-[#FF4D00] text-[#121212] flex flex-col items-center justify-center font-mono font-bold shrink-0 shadow-[0_0_20px_rgba(255,77,0,0.3)]">
              <span className="text-[9px] leading-none">OP</span>
              <span className="text-base leading-none mt-0.5">09</span>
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
                BORN JULY 16, 2009 · XI-2 SAINTEK / ARCANOVA · SMAN 1 GIRI BANYUWANGI
              </p>
              <div className="flex flex-wrap items-center gap-3 mt-1.5 font-mono text-[10px] text-[#BDBCB4]">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3 h-3 text-[#FF4D00]" /> BANYUWANGI, EAST JAVA
                </span>
                <span className="text-[#00E599]">RANK #1 GRADE 10 (SEM 1 & 2)</span>
              </div>
            </div>
          </div>

          {/* Tabbed Spec Sheet Switcher */}
          <div className="flex flex-wrap items-center gap-1 bg-[#121214] p-1 rounded-lg border border-[#2C2C32]">
            {[
              { id: 'projects', label: 'PROJECTS [03]', icon: Cpu },
              { id: 'research', label: 'RESEARCH [05]', icon: Award },
              { id: 'channels', label: 'CHANNELS [04]', icon: Link2 },
            ].map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    soundEngine.playKeyClick(1.08);
                    setTab(item.id as 'projects' | 'research' | 'channels');
                  }}
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md font-mono text-[9.5px] font-bold tracking-wider transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#FF4D00] text-[#121212]'
                      : 'text-[#9A9992] hover:text-[#ECEBE6]'
                  }`}
                >
                  <Icon className="w-3 h-3" />
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Scrollable Specification Sheet */}
      <div className="flex-1 min-h-0 overflow-y-auto hw-scroll-dark p-3 sm:p-4">
        {tab === 'projects' && (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5">
            {/* Project Cartridges */}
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
                        : 'bg-[#1B1B1F] border-[#2C2C32] text-[#ECEBE6] hover:border-[#4F4F56]'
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
                          active ? 'bg-[#121212] text-[#ECEBE6]' : 'bg-[#26262C] text-[#A2A199]'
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

              {/* Leadership Callout */}
              <div className="rounded-lg border border-[#2C2C32] bg-[#18181B] p-3">
                <div className="flex items-center gap-1.5 font-mono text-[10px] font-bold text-[#FFB800]">
                  <UserCheck className="w-3.5 h-3.5" />
                  LEADERSHIP & CLASS OPS
                </div>
                <p className="font-mono text-[10px] text-[#A5A49C] mt-1.5 leading-relaxed">
                  Class Secretary 1 (<strong className="text-[#ECEBE6]">XI-2 Saintek / Arcanova</strong>) · Guest Star Coordinator for{' '}
                  <strong className="text-[#ECEBE6]">AVELORA GPGNSS XLI & Dies Natalis ke-53</strong>.
                </p>
              </div>
            </div>

            {/* Detailed Spec Panel */}
            <div className="md:col-span-7 rounded-xl border border-[#2D2D34] bg-[#18181B] p-4 flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#292930]">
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

                <div className="grid grid-cols-3 gap-2 mt-4">
                  {selectedProject.metrics.map((m) => (
                    <div
                      key={m.label}
                      className="rounded-lg bg-[#121214] border border-[#27272E] p-2.5"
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

                <div className="mt-4">
                  <div className="font-mono text-[9px] tracking-[0.16em] text-[#7D7C76] mb-2">
                    CORE STACK & INFRASTRUCTURE
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedProject.stack.map((tech) => (
                      <span
                        key={tech}
                        className="rounded border border-[#32323A] bg-[#202025] px-2 py-1 font-mono text-[10px] text-[#ECEBE6]"
                      >
                        {tech}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Cross-App OS Launchers */}
              <div className="pt-3 border-t border-[#292930] flex flex-wrap items-center gap-2">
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
                  className="hw-btn inline-flex items-center gap-1.5 rounded-md bg-[#242428] border border-[#383840] hover:border-[#FFB800] text-[#ECEBE6] px-3 py-1.5 font-mono text-[10px] font-bold tracking-wider cursor-pointer"
                >
                  <Radio className="w-3.5 h-3.5 text-[#FFB800]" />
                  AVELORA.CMD
                </button>
                <button
                  type="button"
                  onClick={() => openApp('operator')}
                  className="hw-btn inline-flex items-center gap-1.5 rounded-md bg-[#242428] border border-[#383840] hover:border-[#FF4D00] text-[#ECEBE6] px-3 py-1.5 font-mono text-[10px] font-bold tracking-wider cursor-pointer"
                >
                  <ScanEye className="w-3.5 h-3.5 text-[#FF4D00]" />
                  OPERATOR.JPG
                </button>
                <button
                  type="button"
                  onClick={() => openApp('terminal')}
                  className="hw-btn inline-flex items-center gap-1.5 rounded-md bg-[#242428] border border-[#383840] hover:border-[#00E599] text-[#ECEBE6] px-3 py-1.5 font-mono text-[10px] font-bold tracking-wider cursor-pointer"
                >
                  <Terminal className="w-3.5 h-3.5 text-[#00E599]" />
                  TERMINAL.SH
                </button>
              </div>
            </div>
          </div>
        )}

        {tab === 'research' && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between pb-1">
              <span className="font-mono text-[10px] tracking-[0.16em] text-[#8E8D86]">
                RESEARCH, COMPETITIONS & NATIONAL HONORS REGISTRY
              </span>
              <span className="font-mono text-[10px] text-[#00E599]">5 VERIFIED RECORDS</span>
            </div>

            {RESEARCH_AND_HONORS.map((item) => (
              <div
                key={item.title}
                className="rounded-lg border border-[#2C2C33] bg-[#19191D] hover:border-[#FF4D00]/65 p-3.5 transition-colors"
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
                <p className="font-mono text-[11px] text-[#B0AFA7] mt-1 leading-relaxed selectable">
                  {item.detail}
                </p>
              </div>
            ))}
          </div>
        )}

        {tab === 'channels' && (
          <div className="space-y-3">
            <div className="rounded-xl bg-[#00E599]/10 border border-[#00E599]/40 p-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-mono text-[10px] font-bold text-[#00E599]">
                <span className="h-2 w-2 rounded-full bg-[#00E599] shadow-[0_0_8px_#00E599] led-pulse" />
                STATUS: AVAILABLE FOR COLLABORATION · RESEARCH · FULL-STACK WEBGL
              </div>
              <span className="font-mono text-[9.5px] text-[#ECEBE6]">
                BANYUWANGI, EAST JAVA (UTC+7)
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {DIRECT_CHANNELS.map((ch) => {
                const Icon = ch.icon;
                return (
                  <a
                    key={ch.code}
                    href={ch.url}
                    target="_blank"
                    rel="noreferrer"
                    onClick={() => soundEngine.playSuccessChime()}
                    className="group rounded-xl border border-[#2D2D34] bg-[#19191D] hover:border-[#FF4D00] hover:bg-[#1F1F24] p-4 flex flex-col justify-between gap-3 transition-all"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div
                            className="w-8 h-8 rounded-lg bg-[#121214] border border-[#303038] flex items-center justify-center"
                            style={{ color: ch.accent }}
                          >
                            <Icon className="w-4 h-4" />
                          </div>
                          <div>
                            <div className="font-mono text-[9px] text-[#8E8D86]">{ch.code}</div>
                            <div className="font-display text-sm font-bold text-[#ECEBE6]">
                              {ch.label}
                            </div>
                          </div>
                        </div>
                        <ExternalLink className="w-4 h-4 text-[#7D7C76] group-hover:text-[#FF4D00] transition-colors" />
                      </div>

                      <p className="font-mono text-[10.5px] text-[#A9A8A0] mt-2.5 leading-relaxed">
                        {ch.desc}
                      </p>
                    </div>

                    <div className="pt-2 border-t border-[#27272E] flex items-center justify-between font-mono text-[10px]">
                      <span style={{ color: ch.accent }} className="font-bold truncate">
                        {ch.handle}
                      </span>
                      <span className="text-[9px] text-[#ECEBE6] group-hover:text-[#FF4D00]">
                        LAUNCH ↗
                      </span>
                    </div>
                  </a>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
