import { GhostAtomImpl } from './GhostAtomImpl';
import { GhostAtomRegistry } from './GhostAtomRegistry';
import { NaturalSelectionEngine } from './NaturalSelectionEngine';

export class TerminalAtom extends GhostAtomImpl {
  private static instance: TerminalAtom;
  private registry: GhostAtomRegistry;
  private history: string[] = [];
  private currentSession: string = 'bash';

  private constructor() {
    super({
      id: 'terminal-service',
      label: 'Terminal Service',
      category: 'service',
      traits: ['user-facing', 'shell', 'local-first'],
      edges: [],
      level: 'L1',
      layer: 'infra',
      profile: 'standard'
    });
    this.registry = GhostAtomRegistry.getInstance();
    this.updateUIState({
      history: this.history,
      session: this.currentSession
    });
  }

  public static getInstance(): TerminalAtom {
    if (!TerminalAtom.instance) {
      TerminalAtom.instance = new TerminalAtom();
    }
    return TerminalAtom.instance;
  }

  public executeCommand(command: string): string {
    this.history.push(command);
    this.appendJournal(`Command executed: ${command}`);
    
    const args = command.split(' ');
    const cmd = args[0].toLowerCase();

    let output = '';
    switch (cmd) {
      case 'help':
        output = 'Commandes disponibles: help, clear, atom census, evolution --status, whoami, date';
        break;
      case 'clear':
        this.history = [];
        output = '';
        break;
      case 'whoami':
        output = 'rachid@ghost-os (GETLOOD Founder)';
        break;
      case 'date':
        output = new Date().toLocaleString();
        break;
      case 'atom':
        if (args[1] === 'census') {
          const atoms = this.registry.getAll();
          const levels = { L0: 0, L1: 0, L2: 0, L3: 0, L4: 0 };
          const categories = new Map<string, number>();
          const layers = new Map<string, number>();
          
          atoms.forEach(a => {
            levels[a.level as keyof typeof levels]++;
            categories.set(a.category, (categories.get(a.category) || 0) + 1);
            layers.set(a.layer, (layers.get(a.layer) || 0) + 1);
          });
          
          output = `--- Ghost OS Atom Census ---\n`;
          output += `Total Population: ${atoms.length} atoms\n\n`;
          output += `Levels:\n`;
          output += `[L0] ${levels.L0} atoms (Infrastructure)\n`;
          output += `[L1] ${levels.L1} atoms (Domain)\n`;
          output += `[L2] ${levels.L2} atoms (Orchestration)\n`;
          output += `[L3] ${levels.L3} atoms (Facade)\n`;
          output += `[L4] ${levels.L4} atoms (User Apps)\n\n`;
          
          output += `Categories:\n`;
          categories.forEach((count, cat) => output += `- ${cat}: ${count}\n`);
          
          output += `\nLayers:\n`;
          layers.forEach((count, layer) => output += `- ${layer}: ${count}\n`);
        } else {
          output = 'Usage: atom census';
        }
        break;
      case 'evolution':
        if (args[1] === '--status') {
          const engine = NaturalSelectionEngine.getInstance();
          const status = engine.getStatus();
          output = `${status.isStable ? '●' : '○'} Population ${status.isStable ? 'Stable' : 'Unstable'} (Avg Fitness: ${status.avgFitness.toFixed(2)})\n`;
          output += `● ${status.highFitness} atoms promoted (T4)\n`;
          output += `● ${status.lowFitness} atoms scheduled for mutation/extinction\n`;
          output += `● ${status.critical} boot-critical atoms protected`;
        } else {
          output = 'Usage: evolution --status';
        }
        break;
      default:
        output = `Command not found: ${cmd}`;
    }

    this.updateUIState({
      history: [...this.history],
      lastOutput: output
    });

    return output;
  }
}
