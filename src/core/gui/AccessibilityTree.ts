/**
 * AccessibilityTree - DOM to GUIElement tree extraction
 *
 * Extracts a structured accessibility tree from the Ghost OS DOM,
 * providing AI agents with semantic understanding of the GUI state.
 */

import type { GUIElement, ElementRole, ElementBounds, ElementState, WindowInfo } from '../../types/gui-control';

export class AccessibilityTree {
  private static instance: AccessibilityTree;

  static getInstance(): AccessibilityTree {
    if (!AccessibilityTree.instance) {
      AccessibilityTree.instance = new AccessibilityTree();
    }
    return AccessibilityTree.instance;
  }

  /**
   * Extract the full accessibility tree from the desktop.
   */
  extract(windowId?: string): GUIElement[] {
    if (windowId) {
      const windowEl = document.querySelector(`[data-window-id="${windowId}"]`) as HTMLElement;
      if (!windowEl) return [];
      return [this.processElement(windowEl, 0)].filter(Boolean) as GUIElement[];
    }

    const desktop = document.getElementById('ghost-desktop')
      || document.querySelector('[data-ghost-desktop]')
      || document.body;

    return this.processChildren(desktop, 0);
  }

  /**
   * Extract window information from the DOM.
   */
  getWindowInfo(): WindowInfo[] {
    const windows: WindowInfo[] = [];
    const windowElements = document.querySelectorAll('[data-window-id]');

    windowElements.forEach((el) => {
      const htmlEl = el as HTMLElement;
      const rect = htmlEl.getBoundingClientRect();
      const style = window.getComputedStyle(htmlEl);

      windows.push({
        id: htmlEl.dataset.windowId || '',
        title: htmlEl.dataset.windowTitle || htmlEl.querySelector('[data-titlebar]')?.textContent?.trim() || '',
        appId: htmlEl.dataset.appId || htmlEl.dataset.windowId || '',
        bounds: {
          x: rect.left,
          y: rect.top,
          width: rect.width,
          height: rect.height,
        },
        isMinimized: htmlEl.dataset.minimized === 'true' || style.display === 'none',
        isMaximized: htmlEl.dataset.maximized === 'true',
        isFocused: htmlEl.dataset.focused === 'true' || htmlEl.contains(document.activeElement),
        zIndex: parseInt(style.zIndex) || 0,
      });
    });

    return windows.sort((a, b) => b.zIndex - a.zIndex);
  }

  /**
   * Find elements at a specific coordinate.
   */
  elementsAt(x: number, y: number): GUIElement[] {
    const elements = document.elementsFromPoint(x, y);
    return elements
      .filter((el) => this.isInteresting(el as HTMLElement))
      .map((el) => this.processElement(el as HTMLElement, 0))
      .filter(Boolean) as GUIElement[];
  }

  // ─── Private Methods ────────────────────────────────────────────

  private processChildren(parent: Element, depth: number): GUIElement[] {
    if (depth > 15) return []; // prevent infinite recursion

    const results: GUIElement[] = [];
    const children = parent.children;

    for (let i = 0; i < children.length; i++) {
      const child = children[i] as HTMLElement;
      const processed = this.processElement(child, depth);
      if (processed) {
        results.push(processed);
      }
    }

    return results;
  }

  private processElement(el: HTMLElement, depth: number): GUIElement | null {
    if (!this.isVisible(el)) return null;
    if (this.shouldSkip(el)) return null;

    const role = this.inferRole(el);
    const label = this.inferLabel(el);
    const bounds = this.getBounds(el);

    // Skip elements with zero area
    if (bounds.width === 0 && bounds.height === 0) return null;

    const children = this.processChildren(el, depth + 1);

    // Skip generic containers with no label and only one child
    if (role === 'generic' && !label && children.length <= 1 && !this.isInteractive(el)) {
      return children[0] || null;
    }

    return {
      id: el.id || el.dataset.elementId || this.generateId(el),
      role,
      label,
      text: this.getTextContent(el),
      value: this.getValue(el),
      bounds,
      state: this.getState(el),
      attributes: this.getAttributes(el),
      children: children.length > 0 ? children : undefined,
    };
  }

  private inferRole(el: HTMLElement): ElementRole {
    // Check data attributes first (Ghost OS specific)
    if (el.dataset.role) return el.dataset.role as ElementRole;
    if (el.dataset.windowId) return 'window';
    if (el.dataset.titlebar !== undefined) return 'titlebar';
    if (el.dataset.dockItem !== undefined) return 'dock-item';

    // Check ARIA role
    const ariaRole = el.getAttribute('role');
    if (ariaRole) return this.mapAriaRole(ariaRole);

    // Infer from tag
    const tag = el.tagName.toLowerCase();
    const roleMap: Record<string, ElementRole> = {
      button: 'button',
      input: 'input',
      textarea: 'textarea',
      select: 'select',
      option: 'option',
      a: 'link',
      img: 'image',
      nav: 'menubar',
      ul: 'list',
      ol: 'list',
      li: 'listitem',
      dialog: 'dialog',
      label: 'text',
      h1: 'text', h2: 'text', h3: 'text', h4: 'text', h5: 'text', h6: 'text',
      p: 'text', span: 'text',
    };

    if (roleMap[tag]) return roleMap[tag];

    // Check for specific class patterns (Ghost OS conventions)
    const className = el.className?.toString() || '';
    if (className.includes('dock')) return 'dock';
    if (className.includes('menu-bar') || className.includes('menubar')) return 'menubar';
    if (className.includes('menu-item') || className.includes('menuitem')) return 'menuitem';
    if (className.includes('toolbar')) return 'toolbar';
    if (className.includes('tab')) return 'tab';
    if (className.includes('scroll')) return 'scrollarea';

    // Check if interactive
    if (el.onclick || el.hasAttribute('tabindex') || el.contentEditable === 'true') {
      return 'button';
    }

    return 'generic';
  }

  private inferLabel(el: HTMLElement): string {
    // Explicit labels
    if (el.getAttribute('aria-label')) return el.getAttribute('aria-label')!;
    if (el.title) return el.title;
    if (el.dataset.label) return el.dataset.label;

    // aria-labelledby
    const labelledBy = el.getAttribute('aria-labelledby');
    if (labelledBy) {
      const labelEl = document.getElementById(labelledBy);
      if (labelEl) return labelEl.textContent?.trim() || '';
    }

    // For inputs, check associated label
    if (el instanceof HTMLInputElement || el instanceof HTMLSelectElement || el instanceof HTMLTextAreaElement) {
      if (el.id) {
        const label = document.querySelector(`label[for="${el.id}"]`);
        if (label) return label.textContent?.trim() || '';
      }
      if ('placeholder' in el && el.placeholder) return el.placeholder;
    }

    // For buttons, use text content
    if (el.tagName === 'BUTTON' || el.getAttribute('role') === 'button') {
      return el.textContent?.trim() || '';
    }

    // Window title
    if (el.dataset.windowTitle) return el.dataset.windowTitle;

    // Alt text for images
    if (el instanceof HTMLImageElement) return el.alt || '';

    return '';
  }

  private getTextContent(el: HTMLElement): string | undefined {
    // Only return direct text, not nested children's text
    let text = '';
    for (const node of el.childNodes) {
      if (node.nodeType === Node.TEXT_NODE) {
        text += node.textContent?.trim() || '';
      }
    }
    return text || undefined;
  }

  private getValue(el: HTMLElement): string | undefined {
    if (el instanceof HTMLInputElement) return el.value;
    if (el instanceof HTMLTextAreaElement) return el.value;
    if (el instanceof HTMLSelectElement) return el.value;
    if (el.contentEditable === 'true') return el.textContent?.trim();
    return undefined;
  }

  private getBounds(el: HTMLElement): ElementBounds {
    const rect = el.getBoundingClientRect();
    return {
      x: Math.round(rect.left),
      y: Math.round(rect.top),
      width: Math.round(rect.width),
      height: Math.round(rect.height),
    };
  }

  private getState(el: HTMLElement): ElementState {
    const isDisabled = el.hasAttribute('disabled') || el.getAttribute('aria-disabled') === 'true';

    return {
      focused: document.activeElement === el,
      disabled: isDisabled,
      checked: el instanceof HTMLInputElement && (el.type === 'checkbox' || el.type === 'radio') ? el.checked : undefined,
      selected: el.getAttribute('aria-selected') === 'true' || undefined,
      expanded: el.getAttribute('aria-expanded') ? el.getAttribute('aria-expanded') === 'true' : undefined,
      visible: this.isVisible(el),
      interactive: this.isInteractive(el),
    };
  }

  private getAttributes(el: HTMLElement): Record<string, string> {
    const attrs: Record<string, string> = {};
    // Only include data attributes and key ARIA attributes
    for (const attr of el.attributes) {
      if (attr.name.startsWith('data-') || attr.name.startsWith('aria-')) {
        attrs[attr.name] = attr.value;
      }
    }
    if (el instanceof HTMLInputElement) {
      attrs['type'] = el.type;
    }
    return attrs;
  }

  private isVisible(el: HTMLElement): boolean {
    if (!el.offsetParent && el !== document.body && el !== document.documentElement) {
      // Check if it's a fixed/sticky positioned element
      const style = window.getComputedStyle(el);
      if (style.position !== 'fixed' && style.position !== 'sticky') {
        return false;
      }
    }
    const style = window.getComputedStyle(el);
    return style.display !== 'none' && style.visibility !== 'hidden' && parseFloat(style.opacity) > 0;
  }

  private isInteractive(el: HTMLElement): boolean {
    const interactiveTags = ['INPUT', 'TEXTAREA', 'SELECT', 'BUTTON', 'A'];
    if (interactiveTags.includes(el.tagName)) return true;
    if (el.hasAttribute('tabindex')) return true;
    if (el.contentEditable === 'true') return true;
    if (el.onclick) return true;
    if (el.getAttribute('role') === 'button') return true;
    return false;
  }

  private isInteresting(el: HTMLElement): boolean {
    return this.isInteractive(el) || !!this.inferLabel(el) || el.dataset.windowId !== undefined;
  }

  private shouldSkip(el: HTMLElement): boolean {
    // Skip script, style, and other non-visual elements
    const skipTags = ['SCRIPT', 'STYLE', 'LINK', 'META', 'NOSCRIPT', 'BR', 'HR'];
    if (skipTags.includes(el.tagName)) return true;
    // Skip ghost-gui-bridge (our own infrastructure)
    if (el.id === 'ghost-gui-bridge') return true;
    return false;
  }

  private mapAriaRole(role: string): ElementRole {
    const map: Record<string, ElementRole> = {
      button: 'button',
      textbox: 'input',
      searchbox: 'input',
      combobox: 'select',
      listbox: 'list',
      option: 'option',
      menubar: 'menubar',
      menu: 'menu',
      menuitem: 'menuitem',
      tab: 'tab',
      tabpanel: 'tabpanel',
      dialog: 'dialog',
      toolbar: 'toolbar',
      navigation: 'menubar',
      region: 'region',
      group: 'group',
      link: 'link',
      checkbox: 'checkbox',
      radio: 'radio',
      slider: 'slider',
      img: 'image',
      scrollbar: 'scrollarea',
    };
    return map[role] || 'generic';
  }

  private generateId(el: HTMLElement): string {
    const tag = el.tagName.toLowerCase();
    const classList = el.className?.toString().split(' ').filter(Boolean).slice(0, 2).join('-') || '';
    const index = el.parentElement
      ? Array.from(el.parentElement.children).indexOf(el)
      : 0;
    return `${tag}${classList ? '-' + classList : ''}-${index}`;
  }
}
