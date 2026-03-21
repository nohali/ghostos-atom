/**
 * ScreenCapture - Browser-side screenshot capture using html2canvas
 *
 * Captures the Ghost OS desktop as a base64 PNG image.
 * Runs in the browser context and communicates with the server via WebSocket bridge.
 */

import html2canvas from 'html2canvas';

export class ScreenCapture {
  private static instance: ScreenCapture;
  private lastCapture: string | null = null;
  private lastCaptureTime = 0;
  private capturing = false;

  static getInstance(): ScreenCapture {
    if (!ScreenCapture.instance) {
      ScreenCapture.instance = new ScreenCapture();
    }
    return ScreenCapture.instance;
  }

  /**
   * Capture the current desktop as a base64 PNG string.
   */
  async capture(quality = 0.8): Promise<{ data: string; timestamp: number }> {
    if (this.capturing) {
      // Return last capture if already capturing (debounce)
      return {
        data: this.lastCapture || '',
        timestamp: this.lastCaptureTime,
      };
    }

    this.capturing = true;
    try {
      const target = this.getDesktopElement();
      if (!target) {
        throw new Error('Desktop element not found. Is Ghost OS rendered?');
      }

      const canvas = await html2canvas(target, {
        useCORS: true,
        allowTaint: false,
        scale: 1,
        logging: false,
        backgroundColor: null,
        removeContainer: true,
        imageTimeout: 5000,
      });

      const data = canvas.toDataURL('image/png', quality);
      const timestamp = Date.now();

      this.lastCapture = data;
      this.lastCaptureTime = timestamp;

      return { data, timestamp };
    } finally {
      this.capturing = false;
    }
  }

  /**
   * Capture a specific window by its ID.
   */
  async captureWindow(windowId: string, quality = 0.8): Promise<{ data: string; timestamp: number }> {
    const windowEl = document.querySelector(`[data-window-id="${windowId}"]`) as HTMLElement;
    if (!windowEl) {
      throw new Error(`Window element not found: ${windowId}`);
    }

    const canvas = await html2canvas(windowEl, {
      useCORS: true,
      allowTaint: false,
      scale: 1,
      logging: false,
      backgroundColor: null,
      removeContainer: true,
    });

    return {
      data: canvas.toDataURL('image/png', quality),
      timestamp: Date.now(),
    };
  }

  /**
   * Get the desktop root element for capture.
   * Looks for #ghost-desktop or falls back to document.body.
   */
  private getDesktopElement(): HTMLElement | null {
    return (
      document.getElementById('ghost-desktop') ||
      document.querySelector('[data-ghost-desktop]') ||
      document.body
    );
  }

  /**
   * Get the last captured screenshot without re-capturing.
   */
  getLastCapture(): { data: string; timestamp: number } | null {
    if (!this.lastCapture) return null;
    return { data: this.lastCapture, timestamp: this.lastCaptureTime };
  }
}
