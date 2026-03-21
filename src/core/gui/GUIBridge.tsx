/**
 * GUIBridge - React component that bridges server API with browser DOM
 *
 * This invisible component runs inside the Ghost OS React app and handles:
 * - Screenshot capture via html2canvas
 * - DOM event injection via ActionInjector
 * - Accessibility tree extraction
 * - Communication with GUIControlAtom
 */

import { useEffect, useRef } from 'react';
import { ScreenCapture } from './ScreenCapture';
import { ActionInjector } from './ActionInjector';
import { AccessibilityTree } from './AccessibilityTree';
import { GUIControlAtom } from './GUIControlAtom';
import type { BridgeCommand, BridgeResponse } from '../../types/gui-control';

export function GUIBridge() {
  const registeredRef = useRef(false);

  useEffect(() => {
    if (registeredRef.current) return;
    registeredRef.current = true;

    const screenCapture = ScreenCapture.getInstance();
    const actionInjector = ActionInjector.getInstance();
    const accessibilityTree = AccessibilityTree.getInstance();
    const guiControl = GUIControlAtom.getInstance();

    /**
     * Handle bridge commands from the server.
     */
    async function handleCommand(cmd: BridgeCommand): Promise<BridgeResponse> {
      try {
        switch (cmd.type) {
          case 'capture_screenshot': {
            const { data, timestamp } = await screenCapture.capture(cmd.quality);
            return { type: 'screenshot', data, timestamp };
          }

          case 'get_elements': {
            const elements = accessibilityTree.extract(cmd.windowId);
            return { type: 'elements', data: elements, timestamp: Date.now() };
          }

          case 'inject_action': {
            const result = await actionInjector.execute(cmd.action);
            return {
              type: 'action_complete',
              action: cmd.action,
              success: result.success,
              error: result.error,
            };
          }

          case 'get_window_info': {
            const windows = accessibilityTree.getWindowInfo();
            return { type: 'window_info', windows };
          }

          default:
            return { type: 'error', message: `Unknown command: ${(cmd as any).type}` };
        }
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        return { type: 'error', message };
      }
    }

    // Register the bridge with GUIControlAtom
    guiControl.registerBridge(handleCommand);

    return () => {
      guiControl.unregisterBridge();
      registeredRef.current = false;
    };
  }, []);

  // Render nothing - this is an invisible bridge component
  return null;
}
