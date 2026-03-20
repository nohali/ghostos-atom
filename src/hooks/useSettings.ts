import { useState, useEffect } from 'react';
import { GhostAtomRegistry } from '../core/GhostAtomRegistry';
import { SignalBus } from '../core/SignalBus';
import { logger } from '../core/logger';

export type SettingsTab = 
  | 'appearance' | 'network' | 'privacy' | 'sovereignty' | 'vault' 
  | 'sound' | 'displays' | 'hot-corners' | 'gestures' | 'dock' 
  | 'snapping' | 'shortcuts' | 'workspaces' | 'startup' | 'voice' 
  | 'accessibility' | 'audit-a11y' | 'backup' | 'trash' | 'cloud-sync' 
  | 'p2p-sync' | 'pwa' | 'audit-logs' | 'tab-behavior' | 'intelligence' 
  | 'pipelines' | 'ollama' | 'performance' | 'feature-flags' | 'kernel' | 'connectors'
  | 'wallpaper' | 'finder';

export const useSettings = () => {
  const [activeTab, setActiveTab] = useState<SettingsTab>('appearance');
  const [theme, setTheme] = useState<'light' | 'dark' | 'auto'>('auto');
  const [mute, setMute] = useState(false);
  const [skipBoot, setSkipBoot] = useState(false);
  const [wifiEnabled, setWifiEnabled] = useState(true);
  const [bluetoothEnabled, setBluetoothEnabled] = useState(true);
  
  const registry = GhostAtomRegistry.getInstance();
  const signalBus = SignalBus.getInstance();

  // Load initial state from local storage or atoms
  useEffect(() => {
    const savedSkipBoot = localStorage.getItem('ghost:skip-boot') === 'true';
    setSkipBoot(savedSkipBoot);
  }, []);

  const toggleSkipBoot = () => {
    const newValue = !skipBoot;
    setSkipBoot(newValue);
    localStorage.setItem('ghost:skip-boot', String(newValue));
    playSfx('click');
  };

  const playSfx = (type: 'click' | 'success' | 'error') => {
    // In a real app, this would trigger an audio atom
    logger.debug({ type }, 'SFX triggered');
    signalBus.emit({ type: 'ghost:sfx', source: 'settings-app', payload: { type } });
  };

  const exportBackup = () => {
    const data = {
      timestamp: new Date().toISOString(),
      registry: registry.getAll().map(a => a.toSnapshot()),
      settings: { skipBoot, mute, wifiEnabled, bluetoothEnabled }
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ghost-os-backup-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    playSfx('success');
  };

  const updateKernelConfig = (key: string, value: any) => {
    logger.info({ key, value }, 'Updating kernel config');
    // Logic to update kernel atom
    playSfx('click');
  };

  return {
    activeTab,
    setActiveTab,
    theme,
    setTheme,
    mute,
    setMute,
    skipBoot,
    toggleSkipBoot,
    wifiEnabled,
    setWifiEnabled,
    bluetoothEnabled,
    setBluetoothEnabled,
    exportBackup,
    updateKernelConfig,
    playSfx
  };
};
