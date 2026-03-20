import { GhostAtomImpl } from './GhostAtomImpl';
import { GhostAtomRegistry } from './GhostAtomRegistry';
import { SignalBus } from './SignalBus';

export type SnapMode = 'none' | 'left' | 'right' | 'top' | 'bottom' | 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right' | 'maximize';

export interface WindowState {
  id: string;
  title: string;
  icon?: string;
  isOpen: boolean;
  isMinimized: boolean;
  isMaximized: boolean;
  snapMode: SnapMode;
  zIndex: number;
  appId: string;
  yamlContent?: string;
  position: { x: number; y: number };
  size: { width: number; height: number };
}

export class WindowManager extends GhostAtomImpl {
  private static instance: WindowManager;
  private windows: Map<string, WindowState> = new Map();
  private nextZIndex: number = 100;
  private signalBus: SignalBus;

  constructor() {
    super({
      id: 'window-manager',
      label: 'Window Manager',
      category: 'orchestrator',
      traits: ['boot-critical', 'ui-domain'],
      edges: [],
      level: 'L2',
      layer: 'ui',
      profile: 'full'
    });
    this.signalBus = SignalBus.getInstance();
    this.initSignalListeners();
    this.activate();
  }

  private initSignalListeners() {
    this.signalBus.subscribe('ghost:app:open', (signal) => {
      const { name, title, yaml } = signal.payload;
      this.openApp(name, title || name, yaml);
    });

    this.signalBus.subscribe('ghost:app:close', (signal) => {
      const { name } = signal.payload;
      this.closeWindow(name);
    });

    // Global keyboard shortcuts for snapping
    window.addEventListener('keydown', (e) => {
      if (e.altKey) {
        const activeWin = this.getWindows().reverse().find(w => !w.isMinimized);
        if (!activeWin) return;

        if (e.key === 'ArrowLeft') {
          e.preventDefault();
          this.snapWindow(activeWin.id, 'left');
        } else if (e.key === 'ArrowRight') {
          e.preventDefault();
          this.snapWindow(activeWin.id, 'right');
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          this.snapWindow(activeWin.id, 'maximize');
        } else if (e.key === 'ArrowDown') {
          e.preventDefault();
          this.snapWindow(activeWin.id, 'none');
        }
      }
    });
  }

  public static getInstance(): WindowManager {
    if (!WindowManager.instance) {
      WindowManager.instance = new WindowManager();
    }
    return WindowManager.instance;
  }

  public openApp(appId: string, title: string, yamlContent?: string) {
    const existing = this.windows.get(appId);
    if (existing) {
      this.focusWindow(appId);
      return;
    }

    const newWindow: WindowState = {
      id: appId,
      title,
      isOpen: true,
      isMinimized: false,
      isMaximized: false,
      snapMode: 'none',
      zIndex: this.nextZIndex++,
      appId,
      yamlContent,
      position: { x: 100 + (this.windows.size * 40), y: 100 + (this.windows.size * 40) },
      size: { width: 800, height: 600 }
    };

    this.windows.set(appId, newWindow);
    this.appendJournal(`Opened app: ${appId}`);
    this.notify();
  }

  public snapWindow(id: string, mode: SnapMode) {
    const win = this.windows.get(id);
    if (win) {
      win.snapMode = mode;
      if (mode === 'maximize') {
        win.isMaximized = true;
      } else if (mode !== 'none') {
        win.isMaximized = false;
      }
      this.notify();
    }
  }

  public minimizeWindow(id: string) {
    const win = this.windows.get(id);
    if (win) {
      win.isMinimized = true;
      this.notify();
    }
  }

  public restoreWindow(id: string) {
    const win = this.windows.get(id);
    if (win) {
      win.isMinimized = false;
      this.focusWindow(id);
    }
  }

  public closeWindow(id: string) {
    this.windows.delete(id);
    this.appendJournal(`Closed window: ${id}`);
    this.notify();
  }

  public focusWindow(id: string) {
    const win = this.windows.get(id);
    if (win) {
      win.zIndex = this.nextZIndex++;
      win.isMinimized = false;
      this.notify();
    }
  }

  public updateWindow(id: string, updates: Partial<WindowState>) {
    const win = this.windows.get(id);
    if (win) {
      Object.assign(win, updates);
      this.notify();
    }
  }

  public getWindows(): WindowState[] {
    return Array.from(this.windows.values()).sort((a, b) => a.zIndex - b.zIndex);
  }
}
