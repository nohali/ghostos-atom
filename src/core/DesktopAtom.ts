import { GhostAtomImpl } from './GhostAtomImpl';

/**
 * DesktopAtom
 * Manages the visual state and genes of the Ghost OS Desktop.
 */
export class DesktopAtom extends GhostAtomImpl {
  private static instance: DesktopAtom;

  constructor() {
    super({
      id: 'desktop-atom',
      label: 'Desktop Shell',
      category: 'orchestrator',
      traits: ['boot-critical', 'user-facing'],
      edges: [],
      level: 'L2',
      layer: 'shell',
      profile: 'full',
      genes: {
        ui_density: { value: 12, range: [4, 24], mutationRate: 0.05 },
        ui_font_scale: { value: 1.0, range: [0.85, 1.2], mutationRate: 0.02 },
        ui_border_radius_scale: { value: 1.0, range: [0, 2], mutationRate: 0.03 },
        ui_animation_speed: { value: 1.0, range: [0.5, 2], mutationRate: 0.05 },
        ui_accent_hue: { value: 228, range: [0, 360], mutationRate: 0.05 },
        ui_accent_saturation: { value: 93, range: [0, 100], mutationRate: 0.05 },
        ui_blur_intensity: { value: 80, range: [0, 120], mutationRate: 0.05 },
        ui_glass_opacity: { value: 0.7, range: [0.3, 0.95], mutationRate: 0.05 },
        ui_show_fitness: { value: 1, range: [0, 1], mutationRate: 0.01 },
        wallpaper_id: { value: 'default', range: ['default', 'calm'], mutationRate: 0.01 }
      }
    });
  }

  public static getInstance(): DesktopAtom {
    if (!DesktopAtom.instance) {
      DesktopAtom.instance = new DesktopAtom();
    }
    return DesktopAtom.instance;
  }
}
