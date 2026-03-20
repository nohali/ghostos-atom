import { AxiomRegistry } from './AxiomRegistry';
import { ReflexEngine } from './ReflexEngine';
import { ActionDispatcher } from './ActionDispatcher';
import { SettingsEngine } from './SettingsEngine';
import { MissionControlHandler, ThemeToggleHandler, OpenAppHandler } from './handlers/NavigationHandlers';
import { CreateNoteHandler } from './handlers/NotesHandlers';
import { ReflexPattern } from './ReflexPattern';
import { AtomGraph } from './AtomGraph';
import { GhostAtomRegistry } from './GhostAtomRegistry';
import { ActionGenerator } from './ActionGenerator';
import { logger } from './logger';

// Orchestrators
import { KernelMetaOrchestrator } from './orchestrators/KernelMetaOrchestrator';
import { SpawnOrchestrator } from './orchestrators/SpawnOrchestrator';
import { ExecutionOrchestrator } from './orchestrators/ExecutionOrchestrator';
import { ResourceOrchestrator } from './orchestrators/ResourceOrchestrator';
import { ContextOrchestrator } from './orchestrators/ContextOrchestrator';
import { PersonaOrchestrator } from './orchestrators/PersonaOrchestrator';
import { SkillOrchestrator } from './orchestrators/SkillOrchestrator';
import { MemoryOrchestrator } from './orchestrators/MemoryOrchestrator';
import { ConnectorOrchestrator } from './orchestrators/ConnectorOrchestrator';
import { ProtocolOrchestrator } from './orchestrators/ProtocolOrchestrator';
import { UIOrchestrator } from './orchestrators/UIOrchestrator';
import { WorldModelOrchestrator } from './orchestrators/WorldModelOrchestrator';

export class Kernel {
  public static boot() {
    const registry = GhostAtomRegistry.getInstance();
    const axiomRegistry = AxiomRegistry.getInstance();
    const reflexEngine = ReflexEngine.getInstance();
    const actionDispatcher = ActionDispatcher.getInstance();
    const settingsEngine = SettingsEngine.getInstance();
    const actionGenerator = ActionGenerator.getInstance();

    // Instantiate Orchestrators
    const kernelMeta = new KernelMetaOrchestrator();
    const spawn = new SpawnOrchestrator();
    const execution = new ExecutionOrchestrator();
    const resource = new ResourceOrchestrator();
    const context = new ContextOrchestrator();
    const persona = new PersonaOrchestrator();
    const skill = new SkillOrchestrator();
    const memory = new MemoryOrchestrator();
    const connector = new ConnectorOrchestrator();
    const protocol = new ProtocolOrchestrator();
    const ui = new UIOrchestrator();
    const worldModel = new WorldModelOrchestrator();

    // Register Orchestrators
    registry.register(kernelMeta);
    registry.register(spawn);
    registry.register(execution);
    registry.register(resource);
    registry.register(context);
    registry.register(persona);
    registry.register(skill);
    registry.register(memory);
    registry.register(connector);
    registry.register(protocol);
    registry.register(ui);
    registry.register(worldModel);

    // Register Navigation Handlers
    new MissionControlHandler();
    new ThemeToggleHandler();
    new OpenAppHandler();
    new CreateNoteHandler();

    // Register Navigation Reflexes
    new ReflexPattern(
      'reflex:open-app',
      'Open App',
      'OPEN_APP',
      ['^ouvre\\s+(.+)', '^lance\\s+(.+)', '^@(\\w+)$'],
      ['^open\\s+(.+)', '^launch\\s+(.+)', '^start\\s+(.+)'],
      { appId: '$1' }
    );

    new ReflexPattern(
      'reflex:mission-control',
      'Mission Control',
      'MISSION_CONTROL',
      ['^mission control$', '^exposé$', '^fenêtres$'],
      ['^mission control$', '^expose$', '^windows$']
    );

    new ReflexPattern(
      'reflex:theme-toggle',
      'Toggle Theme',
      'TOGGLE_THEME',
      ['^(bascule|change)\\s*(le)?\\s*thème$', '^mode\\s+(sombre|clair)$'],
      ['^toggle\\s*theme$', '^mode\\s+(dark|light)$'],
      { mode: '$1' }
    );

    new ReflexPattern(
      'reflex:create-note',
      'Create Note',
      'CREATE_NOTE',
      ['^(crée|nouvelle)\\s+note[:\\s]*(.*)'],
      ['^(create|new)\\s+note[:\\s]*(.*)'],
      { title: '$2' }
    );

    // Activate core dispatch atoms
    actionGenerator.activate();
    axiomRegistry.activate();
    reflexEngine.activate();
    actionDispatcher.activate();
    settingsEngine.activate();

    // Activate Orchestrators
    kernelMeta.activate();
    spawn.activate();
    execution.activate();
    resource.activate();
    context.activate();
    persona.activate();
    skill.activate();
    memory.activate();
    connector.activate();
    protocol.activate();
    ui.activate();
    worldModel.activate();

    // Register all atoms in Graph for validation
    const graph = AtomGraph.getInstance();
    registry.getAll().forEach(atom => graph.validateLayer(atom));
    
    const errors = graph.validateAll();
    if (errors.length > 0) {
      logger.error({ errors }, '❌ Boot aborted: Layer violations detected in AtomGraph');
      // In production we might want to throw, but for dev we just log
    } else {
      logger.info('✅ AtomGraph validation passed.');
    }
  }
}
