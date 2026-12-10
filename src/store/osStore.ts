'use client';

import { create } from 'zustand';
import { soundEngine } from '@/lib/soundEngine';
import { synthEngine } from '@/lib/synthEngine';

export type AppId = 'terminal' | 'ijen' | 'opdeck' | 'dossier' | 'avelora' | 'operator';
export type TerminalTheme = 'amber' | 'green' | 'clean';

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

export interface DesktopContextMenuState {
  open: boolean;
  x: number;
  y: number;
}

export interface OSStoreState {
  bootComplete: boolean;
  sfxEnabled: boolean;
  crtEnabled: boolean;
  isLocked: boolean;
  aboutOpen: boolean;
  matrixOverlay: boolean;
  terminalTheme: TerminalTheme;
  activeAppId: AppId | null;
  mobileActiveApp: AppId | null;
  topZIndex: number;
  contextMenu: DesktopContextMenuState;
  desktopIconPositions: Record<AppId, { x: number; y: number }>;
  windows: Record<AppId, WindowState>;

  completeBoot: () => void;
  toggleSfx: () => void;
  toggleCrt: () => void;
  setLocked: (locked: boolean) => void;
  setAboutOpen: (open: boolean) => void;
  toggleMatrix: (force?: boolean) => void;
  setTerminalTheme: (theme: TerminalTheme) => void;
  setMobileActiveApp: (id: AppId | null) => void;
  openContextMenu: (x: number, y: number) => void;
  closeContextMenu: () => void;
  updateDesktopIconPos: (id: AppId, x: number, y: number) => void;

  openApp: (id: AppId) => void;
  closeApp: (id: AppId) => void;
  focusWindow: (id: AppId) => void;
  toggleMinimize: (id: AppId) => void;
  toggleMaximize: (id: AppId) => void;
  centerWindow: (id: AppId, viewportW: number, viewportH: number) => void;
  updateWindowPosition: (id: AppId, x: number, y: number) => void;
  updateWindowSize: (id: AppId, width: number, height: number) => void;
  arrangeWindows: (viewportW: number, viewportH: number) => void;
  resetDesktopLayout: (viewportW: number, viewportH: number) => void;
}

export function createInitialIconPositions(): Record<AppId, { x: number; y: number }> {
  return {
    terminal: { x: 18, y: 56 },
    ijen: { x: 18, y: 146 },
    opdeck: { x: 18, y: 236 },
    dossier: { x: 18, y: 326 },
    avelora: { x: 18, y: 416 },
    operator: { x: 18, y: 506 },
  };
}

function createInitialWindows(): Record<AppId, WindowState> {
  return {
    terminal: {
      id: 'terminal',
      code: 'APP_01',
      title: 'TERMINAL.SH',
      subtitle: 'COMMAND SHELL // BANYUWANGI_ID',
      x: 122,
      y: 54,
      width: 500,
      height: 500,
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
      subtitle: 'KAWAH IJEN GEOPARK TELEMETRY TWIN',
      x: 638,
      y: 54,
      width: 660,
      height: 540,
      minWidth: 460,
      minHeight: 380,
      isOpen: true,
      isMinimized: false,
      isMaximized: false,
      zIndex: 12,
    },
    opdeck: {
      id: 'opdeck',
      code: 'APP_03',
      title: 'OP-DECK.FM',
      subtitle: 'AUDIO SYNTH & GLSL FFT VISUALIZER',
      x: 156,
      y: 74,
      width: 780,
      height: 530,
      minWidth: 480,
      minHeight: 400,
      isOpen: false,
      isMinimized: false,
      isMaximized: false,
      zIndex: 10,
    },
    dossier: {
      id: 'dossier',
      code: 'APP_04',
      title: 'DOSSIER.SYS',
      subtitle: 'ENGINEERING ARCHIVE, RESEARCH & HONORS',
      x: 204,
      y: 66,
      width: 780,
      height: 550,
      minWidth: 480,
      minHeight: 400,
      isOpen: false,
      isMinimized: false,
      isMaximized: false,
      zIndex: 10,
    },
    avelora: {
      id: 'avelora',
      code: 'APP_05',
      title: 'AVELORA.CMD',
      subtitle: 'LIVE EVENT & 3D STAGE COMMAND CENTER',
      x: 180,
      y: 60,
      width: 820,
      height: 565,
      minWidth: 520,
      minHeight: 430,
      isOpen: false,
      isMinimized: false,
      isMaximized: false,
      zIndex: 10,
    },
    operator: {
      id: 'operator',
      code: 'APP_06',
      title: 'OPERATOR.JPG',
      subtitle: 'GLSL OPTICAL MAGNIFIER & SOBEL INSPECTOR',
      x: 256,
      y: 72,
      width: 700,
      height: 540,
      minWidth: 440,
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
  isLocked: false,
  aboutOpen: false,
  matrixOverlay: false,
  terminalTheme: 'clean',
  activeAppId: 'ijen',
  mobileActiveApp: null,
  topZIndex: 15,
  contextMenu: { open: false, x: 0, y: 0 },
  desktopIconPositions: createInitialIconPositions(),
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

  setLocked: (locked) => {
    if (locked) {
      soundEngine.playWindowWhoosh('close');
    } else {
      soundEngine.unlock();
      soundEngine.playSuccessChime();
    }
    set({ isLocked: locked, contextMenu: { open: false, x: 0, y: 0 } });
  },

  setAboutOpen: (open) => {
    soundEngine.playKeyClick(open ? 1.15 : 0.9);
    set({ aboutOpen: open, contextMenu: { open: false, x: 0, y: 0 } });
  },

  toggleMatrix: (force) => {
    const next = typeof force === 'boolean' ? force : !get().matrixOverlay;
    soundEngine.playTelemetryPing();
    set({ matrixOverlay: next });
  },

  setTerminalTheme: (theme) => {
    soundEngine.playSuccessChime();
    set({ terminalTheme: theme });
  },

  setMobileActiveApp: (id) => {
    if (id === null) {
      soundEngine.playWindowWhoosh('close');
      set({ mobileActiveApp: null });
      return;
    }
    soundEngine.playWindowWhoosh('open');
    set((state) => ({
      mobileActiveApp: id,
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

  openContextMenu: (x, y) => {
    soundEngine.playKeyClick(1.1);
    const clampedX = typeof window !== 'undefined' ? Math.min(x, window.innerWidth - 236) : x;
    const clampedY = typeof window !== 'undefined' ? Math.min(y, window.innerHeight - 230) : y;
    set({ contextMenu: { open: true, x: Math.max(8, clampedX), y: Math.max(46, clampedY) } });
  },

  closeContextMenu: () => {
    if (!get().contextMenu.open) return;
    set({ contextMenu: { open: false, x: 0, y: 0 } });
  },

  updateDesktopIconPos: (id, x, y) => {
    set((state) => ({
      desktopIconPositions: {
        ...state.desktopIconPositions,
        [id]: { x, y },
      },
    }));
  },

  openApp: (id) => {
    const state = get();
    const target = state.windows[id];
    const nextZ = state.topZIndex + 1;

    if (!target.isOpen || target.isMinimized) {
      soundEngine.playWindowWhoosh('open');
    } else if (state.activeAppId !== id) {
      soundEngine.playWindowFocus();
    }

    let x = target.x;
    let y = target.y;
    let width = target.width;
    let height = target.height;

    if (typeof window !== 'undefined' && window.innerWidth >= 768) {
      const maxW = Math.max(target.minWidth, window.innerWidth - 40);
      const maxH = Math.max(target.minHeight, window.innerHeight - 142);
      width = Math.min(width, maxW);
      height = Math.min(height, maxH);
      x = Math.max(16, Math.min(x, window.innerWidth - width - 16));
      y = Math.max(48, Math.min(y, window.innerHeight - height - 92));
    }

    set({
      topZIndex: nextZ,
      activeAppId: id,
      mobileActiveApp: id,
      contextMenu: { open: false, x: 0, y: 0 },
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
    soundEngine.playWindowWhoosh('close');
    if (id === 'opdeck') {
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
    if (state.activeAppId === id && state.windows[id].zIndex === state.topZIndex && !state.windows[id].isMinimized) {
      if (state.contextMenu.open) set({ contextMenu: { open: false, x: 0, y: 0 } });
      return;
    }
    soundEngine.playWindowFocus();
    const nextZ = state.topZIndex + 1;
    set({
      topZIndex: nextZ,
      activeAppId: id,
      contextMenu: { open: false, x: 0, y: 0 },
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
    soundEngine.playWindowWhoosh(nextMin ? 'close' : 'open');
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
    soundEngine.playWindowWhoosh(nextMax ? 'open' : 'close');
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

  centerWindow: (id, viewportW, viewportH) => {
    const state = get();
    const target = state.windows[id];
    const nextZ = state.topZIndex + 1;
    soundEngine.playToggle(true);
    const x = Math.max(18, Math.round((viewportW - target.width) / 2));
    const y = Math.max(50, Math.round((viewportH - 96 - target.height) / 2) + 20);
    set({
      topZIndex: nextZ,
      activeAppId: id,
      windows: {
        ...state.windows,
        [id]: {
          ...target,
          isMaximized: false,
          isMinimized: false,
          x,
          y,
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

  arrangeWindows: (viewportW, viewportH) => {
    soundEngine.playSuccessChime();
    set((state) => {
      const openList = Object.values(state.windows).filter((w) => w.isOpen && !w.isMinimized);
      if (openList.length === 0) return { ...state, contextMenu: { open: false, x: 0, y: 0 } };

      const leftReserve = viewportW >= 1100 ? 116 : 16;
      const pad = 16;
      const topOffset = 52;
      const bottomOffset = 98;
      const usableW = Math.max(420, viewportW - leftReserve - pad);
      const usableH = Math.max(320, viewportH - topOffset - bottomOffset);

      const cols = openList.length === 1 ? 1 : openList.length <= 4 ? 2 : 3;
      const rows = Math.ceil(openList.length / cols);
      const cellW = Math.floor((usableW - (cols - 1) * pad) / cols);
      const cellH = Math.floor((usableH - (rows - 1) * pad) / rows);

      const updated = { ...state.windows };
      openList.forEach((win, i) => {
        const col = i % cols;
        const row = Math.floor(i / cols);
        const isLastAlone = i === openList.length - 1 && openList.length % cols === 1 && cols > 1;
        updated[win.id] = {
          ...win,
          isMaximized: false,
          x: leftReserve + col * (cellW + pad),
          y: topOffset + row * (cellH + pad),
          width: isLastAlone ? usableW : cellW,
          height: cellH,
        };
      });

      return { windows: updated, contextMenu: { open: false, x: 0, y: 0 } };
    });
  },

  resetDesktopLayout: (viewportW, viewportH) => {
    const leftRailReserve = viewportW >= 1040 ? 116 : 18;
    const rightWidgetReserve = viewportW >= 1420 ? 270 : 18;
    const pad = 16;
    const topOffset = 52;
    const bottomOffset = 100;

    const usableW = Math.max(660, viewportW - leftRailReserve - rightWidgetReserve - pad);
    const usableH = Math.max(410, viewportH - topOffset - bottomOffset);

    const termW = Math.max(360, Math.min(470, Math.floor(usableW * 0.42)));
    const ijenW = Math.max(440, usableW - termW - pad);
    const base = createInitialWindows();

    base.terminal.x = leftRailReserve;
    base.terminal.y = topOffset;
    base.terminal.width = termW;
    base.terminal.height = Math.min(usableH, 520);

    base.ijen.x = leftRailReserve + termW + pad;
    base.ijen.y = topOffset;
    base.ijen.width = ijenW;
    base.ijen.height = Math.min(usableH, 560);

    (['opdeck', 'dossier', 'avelora', 'operator'] as AppId[]).forEach((appId, idx) => {
      const w = Math.min(base[appId].width, Math.max(base[appId].minWidth, viewportW - leftRailReserve - 40));
      const h = Math.min(base[appId].height, Math.max(base[appId].minHeight, usableH - 12));
      base[appId].width = w;
      base[appId].height = h;
      base[appId].x = Math.max(
        leftRailReserve + 10,
        Math.floor((viewportW - w) / 2) + (idx - 1.5) * 26
      );
      base[appId].y = Math.max(topOffset, topOffset + 14 + idx * 18);
    });

    set({
      windows: base,
      desktopIconPositions: createInitialIconPositions(),
      activeAppId: 'ijen',
      topZIndex: 15,
      contextMenu: { open: false, x: 0, y: 0 },
    });
  },
}));
