/**
 * Ghost OS v15 Atomic - DeviceAtom
 * Multi-device detection, registration, and synchronization
 *
 * Detects current device capabilities, manages a registry of known devices,
 * and provides device-aware routing for AI providers.
 */

import { GhostAtomImpl } from './GhostAtomImpl';
import { SignalBus } from './SignalBus';
import { DeviceInfo, DeviceCapability } from '../types/provider';

export class DeviceAtom extends GhostAtomImpl {
  private static instance: DeviceAtom;
  private devices: Map<string, DeviceInfo> = new Map();
  private currentDeviceId: string;

  constructor() {
    super({
      id: 'device-manager',
      label: 'Device Manager',
      category: 'service',
      traits: ['boot-critical', 'multi-device', 'hardware'],
      edges: ['dependency:signal-bus'],
      level: 'L0',
      layer: 'infra',
      profile: 'standard',
    });

    this.setGene('sync_interval_ms', {
      value: 30000,
      range: [5000, 120000],
      mutationRate: 0.02,
    });
    this.setGene('device_ttl_ms', {
      value: 86400000, // 24h
      range: [3600000, 604800000],
      mutationRate: 0.01,
    });

    this.currentDeviceId = this.generateDeviceId();
    this.detectCurrentDevice();
    this.activate();
  }

  public static getInstance(): DeviceAtom {
    if (!DeviceAtom.instance) {
      DeviceAtom.instance = new DeviceAtom();
    }
    return DeviceAtom.instance;
  }

  /**
   * Detect and register the current device
   */
  private detectCurrentDevice() {
    const isBrowser = typeof window !== 'undefined';
    const info: DeviceInfo = {
      id: this.currentDeviceId,
      type: this.detectDeviceType(),
      platform: this.detectPlatform(),
      capabilities: this.detectCapabilities(),
      lastSeen: Date.now(),
      isCurrentDevice: true,
    };

    if (isBrowser) {
      info.userAgent = navigator.userAgent;
      info.screen = {
        width: window.screen?.width ?? 0,
        height: window.screen?.height ?? 0,
      };
      info.gpu = this.detectGPU();
    }

    this.devices.set(this.currentDeviceId, info);
    this.appendJournal(
      `Current device detected: ${info.type} (${info.platform}) — ${info.capabilities.length} capabilities`
    );

    SignalBus.getInstance().emit({
      type: 'device:detected',
      source: this.id,
      payload: info,
    });
  }

  /**
   * Detect device type from user agent and screen
   */
  private detectDeviceType(): DeviceInfo['type'] {
    if (typeof window === 'undefined') return 'server';
    const ua = navigator.userAgent.toLowerCase();

    if (/mobile|android|iphone|ipod/.test(ua)) return 'mobile';
    if (/ipad|tablet/.test(ua)) return 'tablet';
    if (window.screen?.width >= 1024) return 'desktop';
    return 'unknown';
  }

  /**
   * Detect platform
   */
  private detectPlatform(): string {
    if (typeof window === 'undefined') {
      return `node-${process.platform}`;
    }

    const ua = navigator.userAgent;
    if (/Mac/.test(ua)) return 'macOS';
    if (/Win/.test(ua)) return 'Windows';
    if (/Linux/.test(ua)) return 'Linux';
    if (/Android/.test(ua)) return 'Android';
    if (/iPhone|iPad/.test(ua)) return 'iOS';
    return 'unknown';
  }

  /**
   * Detect available device capabilities
   */
  private detectCapabilities(): DeviceCapability[] {
    const caps: DeviceCapability[] = [];
    if (typeof window === 'undefined') return caps;

    if ((navigator as any).gpu) caps.push('webgpu');
    if (typeof WebGLRenderingContext !== 'undefined') caps.push('webgl');
    if (typeof WebAssembly !== 'undefined') caps.push('wasm');
    if ('serviceWorker' in navigator) caps.push('service-worker');
    if ('Notification' in window) caps.push('notifications');
    if ('geolocation' in navigator) caps.push('geolocation');
    if ('bluetooth' in navigator) caps.push('bluetooth');
    if ('usb' in navigator) caps.push('usb');
    if (navigator.mediaDevices) caps.push('audio', 'camera');

    return caps;
  }

  /**
   * Detect GPU info
   */
  private detectGPU(): DeviceInfo['gpu'] {
    if (typeof document === 'undefined') return undefined;
    try {
      const canvas = document.createElement('canvas');
      const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
      if (!gl) return undefined;

      const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
      if (!debugInfo) return { vendor: 'unknown', renderer: 'unknown', backend: 'WebGL' };

      return {
        vendor: gl.getParameter(debugInfo.UNMASKED_VENDOR_WEBGL) || 'unknown',
        renderer: gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL) || 'unknown',
        backend: (navigator as any).gpu ? 'WebGPU' : 'WebGL',
      };
    } catch {
      return undefined;
    }
  }

  /**
   * Generate a stable device ID
   */
  private generateDeviceId(): string {
    if (typeof window === 'undefined') {
      const os = require('os');
      return `srv-${os.hostname()}`;
    }

    // Use localStorage for stable browser ID
    const stored = localStorage.getItem('ghost-device-id');
    if (stored) return stored;

    const id = `dev-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
    localStorage.setItem('ghost-device-id', id);
    return id;
  }

  // Public API

  getCurrentDevice(): DeviceInfo {
    return this.devices.get(this.currentDeviceId)!;
  }

  getCurrentDeviceId(): string {
    return this.currentDeviceId;
  }

  getAllDevices(): DeviceInfo[] {
    return Array.from(this.devices.values());
  }

  getActiveDevices(): DeviceInfo[] {
    const ttl = this.genome?.genes['device_ttl_ms']?.value ?? 86400000;
    const cutoff = Date.now() - ttl;
    return this.getAllDevices().filter(d => d.lastSeen > cutoff);
  }

  /**
   * Register a remote device (from sync)
   */
  registerRemoteDevice(device: DeviceInfo): void {
    device.isCurrentDevice = false;
    this.devices.set(device.id, device);
    this.appendJournal(`Remote device registered: ${device.id} (${device.type}/${device.platform})`);

    SignalBus.getInstance().emit({
      type: 'device:remote-registered',
      source: this.id,
      payload: device,
    });
  }

  /**
   * Check if current device has a specific capability
   */
  hasCapability(cap: DeviceCapability): boolean {
    const current = this.getCurrentDevice();
    return current.capabilities.includes(cap);
  }

  /**
   * Check if any device has a capability (for cross-device routing)
   */
  anyDeviceHasCapability(cap: DeviceCapability): boolean {
    return this.getActiveDevices().some(d => d.capabilities.includes(cap));
  }

  /**
   * Get devices by type
   */
  getDevicesByType(type: DeviceInfo['type']): DeviceInfo[] {
    return this.getActiveDevices().filter(d => d.type === type);
  }

  /**
   * Heartbeat to keep device alive
   */
  heartbeat(): void {
    const current = this.devices.get(this.currentDeviceId);
    if (current) {
      current.lastSeen = Date.now();
    }
  }

  toSnapshot() {
    return {
      ...super.toSnapshot(),
      currentDeviceId: this.currentDeviceId,
      devices: Array.from(this.devices.entries()).map(([id, d]) => ({
        id,
        type: d.type,
        platform: d.platform,
        capabilities: d.capabilities,
        lastSeen: d.lastSeen,
        isCurrentDevice: d.isCurrentDevice,
        gpu: d.gpu,
      })),
    };
  }
}
