import { useState, useEffect } from 'react';

/**
 * useDeferredRender Hook
 * Delays the rendering of a component until the browser is idle or after a timeout.
 */
export function useDeferredRender(delayMs: number = 300): boolean {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    // Check if requestIdleCallback is available
    if ('requestIdleCallback' in window) {
      const id = (window as any).requestIdleCallback(() => setReady(true), { timeout: delayMs });
      return () => (window as any).cancelIdleCallback(id);
    } else {
      // Fallback to setTimeout
      const id = setTimeout(() => setReady(true), delayMs);
      return () => clearTimeout(id);
    }
  }, [delayMs]);

  return ready;
}
