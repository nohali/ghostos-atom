/**
 * ActionInjector - Programmatic DOM event injection for AI GUI control
 *
 * Injects mouse, keyboard, and scroll events into the Ghost OS DOM,
 * simulating real user interactions for AI agent control.
 */

import type { GUIAction, KeyModifier } from '../../types/gui-control';

export class ActionInjector {
  private static instance: ActionInjector;
  private cursorX = 0;
  private cursorY = 0;

  static getInstance(): ActionInjector {
    if (!ActionInjector.instance) {
      ActionInjector.instance = new ActionInjector();
    }
    return ActionInjector.instance;
  }

  getCursorPosition(): { x: number; y: number } {
    return { x: this.cursorX, y: this.cursorY };
  }

  /**
   * Execute a GUI action by dispatching DOM events.
   */
  async execute(action: GUIAction): Promise<{ success: boolean; error?: string }> {
    try {
      switch (action.type) {
        case 'click':
          await this.click(action.x, action.y, 'left');
          break;
        case 'double_click':
          await this.doubleClick(action.x, action.y);
          break;
        case 'right_click':
          await this.click(action.x, action.y, 'right');
          break;
        case 'type':
          await this.type(action.text, action.clear);
          break;
        case 'keypress':
          await this.keypress(action.key, action.modifiers);
          break;
        case 'scroll':
          await this.scroll(action.x, action.y, action.deltaX, action.deltaY);
          break;
        case 'drag':
          await this.drag(action.fromX, action.fromY, action.toX, action.toY);
          break;
        case 'move_cursor':
          await this.moveCursor(action.x, action.y);
          break;
        case 'wait':
          await this.wait(action.ms);
          break;
        // screenshot, get_elements, open_app, close_app, focus_window
        // are handled by GUIBridge directly, not by ActionInjector
        default:
          return { success: true };
      }
      return { success: true };
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      return { success: false, error: message };
    }
  }

  // ─── Mouse Actions ──────────────────────────────────────────────

  private async click(x: number, y: number, button: 'left' | 'right') {
    this.cursorX = x;
    this.cursorY = y;

    const target = this.elementAt(x, y);
    const buttonCode = button === 'right' ? 2 : 0;
    const opts: MouseEventInit = {
      clientX: x,
      clientY: y,
      button: buttonCode,
      bubbles: true,
      cancelable: true,
      view: window,
    };

    target.dispatchEvent(new MouseEvent('mousedown', opts));
    target.dispatchEvent(new MouseEvent('mouseup', opts));
    target.dispatchEvent(new MouseEvent('click', opts));

    // Focus the element if it's focusable
    if (target instanceof HTMLElement && this.isFocusable(target)) {
      target.focus();
    }
  }

  private async doubleClick(x: number, y: number) {
    this.cursorX = x;
    this.cursorY = y;

    const target = this.elementAt(x, y);
    const opts: MouseEventInit = {
      clientX: x,
      clientY: y,
      button: 0,
      bubbles: true,
      cancelable: true,
      view: window,
    };

    target.dispatchEvent(new MouseEvent('mousedown', opts));
    target.dispatchEvent(new MouseEvent('mouseup', opts));
    target.dispatchEvent(new MouseEvent('click', opts));
    target.dispatchEvent(new MouseEvent('mousedown', opts));
    target.dispatchEvent(new MouseEvent('mouseup', opts));
    target.dispatchEvent(new MouseEvent('click', opts));
    target.dispatchEvent(new MouseEvent('dblclick', opts));
  }

  private async drag(fromX: number, fromY: number, toX: number, toY: number) {
    const steps = 10;
    const deltaX = (toX - fromX) / steps;
    const deltaY = (toY - fromY) / steps;

    const source = this.elementAt(fromX, fromY);

    // Mouse down at source
    source.dispatchEvent(new MouseEvent('mousedown', {
      clientX: fromX, clientY: fromY, button: 0, bubbles: true, cancelable: true, view: window,
    }));

    // Move in steps
    for (let i = 1; i <= steps; i++) {
      const cx = fromX + deltaX * i;
      const cy = fromY + deltaY * i;
      const moveTarget = this.elementAt(cx, cy);

      moveTarget.dispatchEvent(new MouseEvent('mousemove', {
        clientX: cx, clientY: cy, button: 0, bubbles: true, cancelable: true, view: window,
      }));

      await this.wait(16); // ~60fps
    }

    // Mouse up at destination
    const dest = this.elementAt(toX, toY);
    dest.dispatchEvent(new MouseEvent('mouseup', {
      clientX: toX, clientY: toY, button: 0, bubbles: true, cancelable: true, view: window,
    }));

    this.cursorX = toX;
    this.cursorY = toY;
  }

  private async moveCursor(x: number, y: number) {
    const target = this.elementAt(x, y);
    target.dispatchEvent(new MouseEvent('mousemove', {
      clientX: x, clientY: y, bubbles: true, cancelable: true, view: window,
    }));
    this.cursorX = x;
    this.cursorY = y;
  }

  // ─── Keyboard Actions ──────────────────────────────────────────

  private async type(text: string, clear?: boolean) {
    const activeEl = document.activeElement as HTMLElement;
    if (!activeEl) return;

    // Clear field if requested
    if (clear && activeEl instanceof HTMLInputElement || clear && activeEl instanceof HTMLTextAreaElement) {
      (activeEl as HTMLInputElement).value = '';
      activeEl.dispatchEvent(new Event('input', { bubbles: true }));
    }

    for (const char of text) {
      const keyOpts: KeyboardEventInit = {
        key: char,
        code: `Key${char.toUpperCase()}`,
        bubbles: true,
        cancelable: true,
        view: window,
      };

      activeEl.dispatchEvent(new KeyboardEvent('keydown', keyOpts));
      activeEl.dispatchEvent(new KeyboardEvent('keypress', keyOpts));

      // For input elements, update value directly
      if (activeEl instanceof HTMLInputElement || activeEl instanceof HTMLTextAreaElement) {
        activeEl.value += char;
        activeEl.dispatchEvent(new Event('input', { bubbles: true }));
      } else {
        // For contenteditable or other elements
        activeEl.dispatchEvent(new InputEvent('input', {
          data: char,
          inputType: 'insertText',
          bubbles: true,
          cancelable: true,
        }));
      }

      activeEl.dispatchEvent(new KeyboardEvent('keyup', keyOpts));

      // Small delay between keystrokes for natural feel
      await this.wait(10);
    }
  }

  private async keypress(key: string, modifiers?: KeyModifier[]) {
    const target = document.activeElement || document.body;
    const mods = modifiers || [];

    const opts: KeyboardEventInit = {
      key,
      code: this.keyToCode(key),
      ctrlKey: mods.includes('ctrl'),
      altKey: mods.includes('alt'),
      shiftKey: mods.includes('shift'),
      metaKey: mods.includes('meta'),
      bubbles: true,
      cancelable: true,
      view: window,
    };

    target.dispatchEvent(new KeyboardEvent('keydown', opts));
    target.dispatchEvent(new KeyboardEvent('keypress', opts));
    target.dispatchEvent(new KeyboardEvent('keyup', opts));
  }

  // ─── Scroll ─────────────────────────────────────────────────────

  private async scroll(x: number, y: number, deltaX: number, deltaY: number) {
    const target = this.elementAt(x, y);

    target.dispatchEvent(new WheelEvent('wheel', {
      clientX: x,
      clientY: y,
      deltaX,
      deltaY,
      deltaMode: 0, // pixels
      bubbles: true,
      cancelable: true,
      view: window,
    }));

    // Also try scrolling the nearest scrollable ancestor
    const scrollable = this.findScrollableParent(target);
    if (scrollable) {
      scrollable.scrollBy({ left: deltaX, top: deltaY, behavior: 'smooth' });
    }
  }

  // ─── Utilities ──────────────────────────────────────────────────

  private async wait(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, Math.min(ms, 10000)));
  }

  private elementAt(x: number, y: number): Element {
    const el = document.elementFromPoint(x, y);
    if (!el) throw new Error(`No element found at coordinates (${x}, ${y})`);
    return el;
  }

  private isFocusable(el: HTMLElement): boolean {
    const focusableTags = ['INPUT', 'TEXTAREA', 'SELECT', 'BUTTON', 'A'];
    if (focusableTags.includes(el.tagName)) return true;
    if (el.hasAttribute('tabindex')) return true;
    if (el.contentEditable === 'true') return true;
    return false;
  }

  private findScrollableParent(el: Element): Element | null {
    let current: Element | null = el;
    while (current && current !== document.documentElement) {
      const style = window.getComputedStyle(current);
      const overflowY = style.overflowY;
      const overflowX = style.overflowX;
      if (overflowY === 'scroll' || overflowY === 'auto' || overflowX === 'scroll' || overflowX === 'auto') {
        return current;
      }
      current = current.parentElement;
    }
    return document.documentElement;
  }

  private keyToCode(key: string): string {
    const codeMap: Record<string, string> = {
      'Enter': 'Enter',
      'Tab': 'Tab',
      'Backspace': 'Backspace',
      'Delete': 'Delete',
      'Escape': 'Escape',
      'ArrowUp': 'ArrowUp',
      'ArrowDown': 'ArrowDown',
      'ArrowLeft': 'ArrowLeft',
      'ArrowRight': 'ArrowRight',
      'Home': 'Home',
      'End': 'End',
      'PageUp': 'PageUp',
      'PageDown': 'PageDown',
      ' ': 'Space',
      'F1': 'F1', 'F2': 'F2', 'F3': 'F3', 'F4': 'F4',
      'F5': 'F5', 'F6': 'F6', 'F7': 'F7', 'F8': 'F8',
      'F9': 'F9', 'F10': 'F10', 'F11': 'F11', 'F12': 'F12',
    };
    return codeMap[key] || `Key${key.toUpperCase()}`;
  }
}
