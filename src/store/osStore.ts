'use client';

import { create } from 'zustand';
import { soundEngine } from '@/lib/soundEngine';
import { synthEngine } from '@/lib/synthEngine';

export type AppId = 'terminal' | 'ijen' | 'synth' | 'avelora' | 'dossier';

export interface WindowState {
  id: AppId;
  code: string;
  title: string;
  subtitle: string;
  x: number;
  y: number;
  width: number;
  height: number;
  minWidth: number;
  minHeight: number;
  isOpen: boolean;
  isMinimized: boolean;
  isMaximized: boolean;
  zIndex: number;
}

export interface OSStoreState {
  bootComplete: boolean;
  sfxEnabled: boolean;
  crtEnabled: boolean;
  matrixOverlay: boolean;
  activeAppId: AppId | null;
  activeMobileApp: AppId;
  topZIndex: number;
  windows: Record<AppId, WindowState>;

  completeBoot: () => void;
  toggleSfx: () => void;
  toggleCrt: () => void;
  toggleMatrix: (force?: boolean) => void;
  setActiveMobileApp: (id: AppId) => void;

  openApp: (id: AppId) => void;
  closeApp: (id: AppId) => void;
  focusWindow: (id: AppId) => void;
  toggleMinimize: (id: AppId) => void;
  toggleMaximize: (id: AppId) => void;
  updateWindowPosition: (id: AppId, x: number, y: number) => void;
  updateWindowSize: (id: AppId, width: number, height: number) => void;
  tileOpenWindows: (viewportW: number, viewportH: number) => void;
  resetDesktopLayout: (viewportW: number, viewportH: number) => void;
}

function createInitialWindows(): Record<AppId, WindowState> {
  return {
    terminal: {
      id: 'terminal',
      code: 'APP_01',
      title: 'TERMINAL.SH',
      subtitle: 'COMMAND SHELL // BANYUWANGI_NODE',
      x: 32,
      y: 56,
      width: 500,
      height: 490,
      minWidth: 360,
      minHeight: 320,
      isOpen: true,
      isMinimized: false,
      isMaximized: false,
      zIndex: 11,
    },
    ijen: {
      id: 'ijen',
      code: 'APP_02',
      title: 'IJEN-3D.GIS',
      subtitle: 'KAWAH IJEN SPATIAL TELEMETRY TWIN',
      x: 552,
      y: 52,
      width: 720,
      height: 550,
      minWidth: 460,
      minHeight: 380,
      isOpen: true,
      isMinimized: false,
      isMaximized: false,
      zIndex: 12,
    },
    synth: {
      id: 'synth',
      code: 'APP_03',
      title: 'SYNTH-DECK.FM',
      subtitle: 'AUDIO-REACTIVE GLSL & DSP LAB',
      x: 110,
      y: 78,
      width: 760,
      height: 540,
      minWidth: 480,
      minHeight: 400,
      isOpen: false,
      isMinimized: false,
      isMaximized: false,
      zIndex: 10,
    },
    avelora: {
      id: 'avelora',
      code: 'APP_04',
      title: 'AVELORA.CMD',
      subtitle: 'LIVE EVENT & STAGE COMMAND CENTER',
      x: 165,
      y: 66,
      width: 820,
      height: 560,
      minWidth: 520,
      minHeight: 420,
      isOpen: false,
      isMinimized: false,
      isMaximized: false,
      zIndex: 10,
    },
    dossier: {
      id: 'dossier',
      code: 'APP_05',
      title: 'DOSSIER.SYS',
      subtitle: 'ENGINEERING ARCHIVE & HONORS',
      x: 220,
      y: 72,
      width: 740,
      height: 540,
      minWidth: 460,
      minHeight: 380,
      isOpen: false,
      isMinimized: false,
      isMaximized: false,
      zIndex: 10,
    },
  };
}

export const useOSStore = create<OSStoreState>((set, get) => ({
  bootComplete: false,
  sfxEnabled: true,
  crtEnabled: false,
  matrixOverlay: false,
  activeAppId: 'ijen',
  activeMobileApp: 'ijen',
  topZIndex: 15,
  windows: createInitialWindows(),

  completeBoot: () => set({ bootComplete: true }),

  toggleSfx: () => {
    const next = !get().sfxEnabled;
    soundEngine.setEnabled(next);
    if (next) {
      soundEngine.unlock();
      soundEngine.playToggle(true);
    }
    set({ sfxEnabled: next });
  },

  toggleCrt: () => {
    const next = !get().crtEnabled;
    soundEngine.playToggle(next);
    set({ crtEnabled: next });
  },

  toggleMatrix: (force) => {
    const next = typeof force === 'boolean' ? force : !get().matrixOverlay;
    soundEngine.playTelemetryPing();
    set({ matrixOverlay: next });
  },

  setActiveMobileApp: (id) => {
    soundEngine.playKeyClick(1.05);
    set((state) => ({
      activeMobileApp: id,
      activeAppId: id,
      windows: {
        ...state.windows,
        [id]: {
          ...state.windows[id],
          isOpen: true,
          isMinimized: false,
        },
      },
    }));
  },

  openApp: (id) => {
    const state = get();
    const target = state.windows[id];
    const nextZ = state.topZIndex + 1;

    if (!target.isOpen || target.isMinimized) {
      soundEngine.playWindowChirp('up');
    } else if (state.activeAppId !== id) {
      soundEngine.playWindowFocus();
    }

    // Clamp window into current desktop bounds if needed
    let x = target.x;
    let y = target.y;
    let width = target.width;
    let height = target.height;

    if (typeof window !== 'undefined' && window.innerWidth >= 768) {
      const maxW = Math.max(target.minWidth, window.innerWidth - 40);
      const maxH = Math.max(target.minHeight, window.innerHeight - 138);
      width = Math.min(width, maxW);
      height = Math.min(height, maxH);
      x = Math.max(16, Math.min(x, window.innerWidth - width - 16));
      y = Math.max(48, Math.min(y, window.innerHeight - height - 88));
    }

    set({
      topZIndex: nextZ,
      activeAppId: id,
      activeMobileApp: id,
      windows: {
        ...state.windows,
        [id]: {
          ...target,
          x,
          y,
          width,
          height,
          isOpen: true,
          isMinimized: false,
          zIndex: nextZ,
        },
      },
    });
  },

  closeApp: (id) => {
    soundEngine.playWindowChirp('down');
    if (id === 'synth') {
      synthEngine.stop();
    }
    set((state) => {
      const nextWindows = {
        ...state.windows,
        [id]: {
          ...state.windows[id],
          isOpen: false,
          isMinimized: false,
          isMaximized: false,
        },
      };
      const remaining = Object.values(nextWindows)
        .filter((w) => w.isOpen && !w.isMinimized)
        .sort((a, b) => b.zIndex - a.zIndex);
      return {
        windows: nextWindows,
        activeAppId: remaining[0]?.id ?? null,
      };
    });
  },

  focusWindow: (id) => {
    const state = get();
    if (state.activeAppId === id && state.windows[id].zIndex === state.topZIndex) return;
    soundEngine.playWindowFocus();
    const nextZ = state.topZIndex + 1;
    set({
      topZIndex: nextZ,
      activeAppId: id,
      windows: {
        ...state.windows,
        [id]: {
          ...state.windows[id],
          isMinimized: false,
          zIndex: nextZ,
        },
      },
    });
  },

  toggleMinimize: (id) => {
    const state = get();
    const target = state.windows[id];
    const nextMin = !target.isMinimized;
    soundEngine.playWindowChirp(nextMin ? 'down' : 'up');
    const nextZ = nextMin ? target.zIndex : state.topZIndex + 1;

    set((s) => {
      const nextWindows = {
        ...s.windows,
        [id]: {
          ...s.windows[id],
          isMinimized: nextMin,
          zIndex: nextZ,
        },
      };
      const remaining = Object.values(nextWindows)
        .filter((w) => w.isOpen && !w.isMinimized)
        .sort((a, b) => b.zIndex - a.zIndex);

      return {
        topZIndex: Math.max(s.topZIndex, nextZ),
        windows: nextWindows,
        activeAppId: nextMin ? (remaining[0]?.id ?? null) : id,
      };
    });
  },

  toggleMaximize: (id) => {
    const state = get();
    const target = state.windows[id];
    const nextMax = !target.isMaximized;
    soundEngine.playWindowChirp(nextMax ? 'up' : 'down');
    const nextZ = state.topZIndex + 1;
    set({
      topZIndex: nextZ,
      activeAppId: id,
      windows: {
        ...state.windows,
        [id]: {
          ...target,
          isMaximized: nextMax,
          isMinimized: false,
          zIndex: nextZ,
        },
      },
    });
  },

  updateWindowPosition: (id, x, y) => {
    set((state) => ({
      windows: {
        ...state.windows,
        [id]: {
          ...state.windows[id],
          x,
          y,
        },
      },
    }));
  },

  updateWindowSize: (id, width, height) => {
    set((state) => {
      const win = state.windows[id];
      return {
        windows: {
          ...state.windows,
          [id]: {
            ...win,
            width: Math.max(win.minWidth, width),
            height: Math.max(win.minHeight, height),
          },
        },
      };
    });
  },

  tileOpenWindows: (viewportW, viewportH) => {
    soundEngine.playToggle(true);
    set((state) => {
      const openList = Object.values(state.windows).filter((w) => w.isOpen && !w.isMinimized);
      if (openList.length === 0) return state;

      const pad = 16;
      const topOffset = 52;
      const bottomOffset = 94;
      const usableW = Math.max(360, viewportW - pad * 2);
      const usableH = Math.max(320, viewportH - topOffset - bottomOffset);

      const cols = openList.length === 1 ? 1 : openList.length <= 2 ? 2 : 2;
      const rows = Math.ceil(openList.length / cols);
      const cellW = Math.floor((usableW - (cols - 1) * pad) / cols);
      const cellH = Math.floor((usableH - (rows - 1) * pad) / rows);

      const updated = { ...state.windows };
      openList.forEach((win, i) => {
        const col = i % cols;
        const row = Math.floor(i / cols);
        const isLastAlone = i === openList.length - 1 && openList.length % 2 === 1 && cols === 2;
        updated[win.id] = {
          ...win,
          isMaximized: false,
          x: pad + col * (cellW + pad),
          y: topOffset + row * (cellH + pad),
          width: isLastAlone ? usableW : cellW,
          height: cellH,
        };
      });

      return { windows: updated };
    });
  },

  resetDesktopLayout: (viewportW, viewportH) => {
    const pad = 18;
    const topOffset = 52;
    const bottomOffset = 96;
    const rightRailReserve = viewportW >= 1120 ? 116 : 0;
    const usableW = Math.max(700, viewportW - pad * 2 - rightRailReserve);
    const usableH = Math.max(420, viewportH - topOffset - bottomOffset);

    const leftW = Math.max(360, Math.min(480, Math.floor(usableW * 0.39)));
    const rightW = Math.max(420, usableW - leftW - pad);
    const base = createInitialWindows();

    base.terminal.x = pad;
    base.terminal.y = topOffset;
    base.terminal.width = leftW;
    base.terminal.height = Math.min(usableH, 540);

    base.ijen.x = pad + leftW + pad;
    base.ijen.y = topOffset;
    base.ijen.width = rightW;
    base.ijen.height = Math.min(usableH, 580);

    // Center the remaining apps nicely when launched
    (['synth', 'avelora', 'dossier'] as AppId[]).forEach((appId, idx) => {
      const w = Math.min(base[appId].width, usableW - 24);
      const h = Math.min(base[appId].height, usableH - 16);
      base[appId].width = w;
      base[appId].height = h;
      base[appId].x = Math.max(pad, Math.floor((viewportW - rightRailReserve - w) / 2) + idx * 24 - 24);
      base[appId].y = Math.max(topOffset, topOffset + 12 + idx * 18);
    });

    set({ windows: base, activeAppId: 'ijen', topZIndex: 15 });
  },
}));
