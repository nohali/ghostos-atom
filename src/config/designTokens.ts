/**
 * Ghost OS v15 "Atomic" Design Tokens
 * Source of truth for JS-based styling and animations.
 */

export const IVE_SPRINGS = {
  snappy:  { stiffness: 400, damping: 30, mass: 0.8 },   // Boutons, toggles
  bouncy:  { stiffness: 300, damping: 15, mass: 1.0 },   // Dock magnification, minimize
  gentle:  { stiffness: 200, damping: 25, mass: 1.0 },   // Fenêtres, panneaux
  quick:   { stiffness: 500, damping: 35, mass: 0.5 },   // Hover, focus
  slow:    { stiffness: 100, damping: 20, mass: 1.5 },   // Wallpaper, respiration 60s
} as const;

export const GLASS = {
  ultraThin:   'glass-ultraThin',
  thin:        'glass-thin',
  regular:     'glass-regular',
  thick:       'glass-thick',
  ultraThick:  'glass-ultraThick',
  chromatic:   'glass-chromatic',
  observatory: 'glass-observatory',
  aiSubtle:    'glass-aiSubtle',
  input:       'bg-white/5 border border-white/[0.08] rounded-lg',
  button:      'bg-white/5 border border-white/[0.08] rounded-lg hover:bg-white/10 transition-colors',
  vibrancy:    'backdrop-blur-[50px] saturate-[180%] brightness-[1.1] bg-white/[0.05]',
} as const;

export const MAC_OS = {
  vibrancy: 'backdrop-blur-[50px] saturate-[180%] brightness-[1.1]',
  sidebar: 'bg-white/[0.05] backdrop-blur-[40px] border-r border-black/5',
  titlebar: 'bg-transparent backdrop-blur-[20px]',
  radius: {
    window: '12px',
    button: '6px',
    input: '6px',
    card: '10px',
    dock: '18px',
  },
  shadow: {
    window: '0 20px 50px rgba(0, 0, 0, 0.3), 0 0 0 0.5px rgba(255, 255, 255, 0.2)',
    menu: '0 10px 30px rgba(0, 0, 0, 0.2), 0 0 0 0.5px rgba(255, 255, 255, 0.1)',
    popover: '0 4px 20px rgba(0, 0, 0, 0.15)',
  }
} as const;

export const SPACING = {
  xs:   4,    // 4px
  sm:   8,    // 8px
  md:   12,   // 12px
  lg:   16,   // 16px
  xl:   24,   // 24px
  xxl:  32,   // 32px
  xxxl: 48,   // 48px
} as const;

export const Z_INDEX = {
  bootScreen: 10000,
  cognitiveFirewall: 9800,
  contextMenu: 9700,
  notifications: 9600,
  hitlGate: 9500,
  missionControl: 9300,
  launchpad: 9200,
  spotlight: 9100,
  overlay: 9050,
  menubar: 9000,
  liveActivity: 8500,
  dock: 8000,
  stageManager: 7500,
  observatory: 7000,
  windows: 100,
  desktopIcons: 10,
  wallpaper: 1,
} as const;

export const COLORS = {
  ghostBlue: '#007AFF', // macOS Blue
  phantomPurple: '#5856D6', // macOS Purple
  bioGreen: '#28CD41', // macOS Green
  alertCoral: '#FF3B30', // macOS Red
  amber: '#FF9500', // macOS Orange
  teal: '#5AC8FA', // macOS Cyan
  pink: '#FF2D55', // macOS Pink
} as const;

export const TYPOGRAPHY = {
  fontFamily: {
    sans: '"Inter", ui-sans-serif, system-ui, sans-serif',
    mono: '"JetBrains Mono", ui-monospace, SFMono-Regular, monospace',
  },
} as const;
