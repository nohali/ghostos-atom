import { BaseHandler } from './BaseHandler';
import { SignalBus } from '../SignalBus';
import { GhostAtomRegistry } from '../GhostAtomRegistry';
import { WindowManager } from '../WindowManager';

export class MissionControlHandler extends BaseHandler {
  constructor() {
    super('handler:navigation:mission-control', 'Mission Control Handler', 'navigation', 'MISSION_CONTROL');
  }

  public async execute(entities: any): Promise<any> {
    SignalBus.getInstance().emit({ type: 'SIG_MISSION_CONTROL', source: this.id, payload: entities });
    return { success: true, signals: ['SIG_MISSION_CONTROL'], sfx: 'click.mp3' };
  }
}

export class ThemeToggleHandler extends BaseHandler {
  constructor() {
    super('handler:navigation:theme-toggle', 'Theme Toggle Handler', 'navigation', 'TOGGLE_THEME');
  }

  public async execute(_entities: any): Promise<any> {
    const desktopAtom = GhostAtomRegistry.getInstance().tryResolve('desktop-atom');
    if (desktopAtom) {
      const currentTheme = desktopAtom.genome?.genes['ui_theme']?.value ?? 0;
      desktopAtom.setGene('ui_theme', currentTheme === 0 ? 1 : 0);
      return { success: true, signals: ['SIG_THEME_TOGGLE'], data: { mode: currentTheme === 0 ? 'dark' : 'light' } };
    }
    return { success: false, error: 'Desktop atom not found' };
  }
}

export class OpenAppHandler extends BaseHandler {
  constructor() {
    super('handler:navigation:open-app', 'Open App Handler', 'navigation', 'OPEN_APP');
  }

  public async execute(entities: any): Promise<any> {
    const appId = entities.appId;
    if (appId) {
      const windowManager = WindowManager.getInstance();
      const title = appId.split('-')[0].charAt(0).toUpperCase() + appId.split('-')[0].slice(1);
      windowManager.openApp(appId, title);
      return { success: true, signals: ['SIG_APP_OPEN'], data: { appId } };
    }
    return { success: false, error: 'No appId provided' };
  }
}
