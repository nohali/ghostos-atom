import { GhostAtomImpl } from './GhostAtomImpl';
import { GhostAtomRegistry } from './GhostAtomRegistry';
import { SignalBus } from './SignalBus';
import { DesktopAtom } from './DesktopAtom';
import { NormalizeStage } from './pipeline/NormalizeStage';
import { ClassifyStage } from './pipeline/ClassifyStage';
import { RouteStage } from './pipeline/RouteStage';
import { PlanStage } from './pipeline/PlanStage';
import { HITLGateStage } from './pipeline/HITLGateStage';
import { ExecuteStage } from './pipeline/ExecuteStage';
import { StreamStage } from './pipeline/StreamStage';
import { FeedbackStage } from './pipeline/FeedbackStage';
import { PipelineOrchestrator } from './PipelineOrchestrator';
import { GhostAtomFactory } from './GhostAtomFactory';
import { ProviderRegistry } from './ProviderRegistry';
import { DeviceAtom } from './DeviceAtom';
import { InsightsEngine } from './InsightsEngine';
import * as Orchestrators from './orchestrators';

export class BootDAG extends GhostAtomImpl {
  private static instance: BootDAG;
  private registry: GhostAtomRegistry;
  private signalBus: SignalBus;

  constructor() {
    super({
      id: 'boot-dag',
      label: 'Boot DAG',
      category: 'orchestrator',
      traits: ['boot-critical', 'ephemeral'],
      edges: [],
      level: 'L0',
      layer: 'boot',
      profile: 'slim'
    });
    this.registry = GhostAtomRegistry.getInstance();
    this.signalBus = SignalBus.getInstance();
  }

  public static getInstance(): BootDAG {
    if (!BootDAG.instance) {
      BootDAG.instance = new BootDAG();
    }
    return BootDAG.instance;
  }

  public async boot() {
    this.activate();
    this.appendJournal('Starting boot sequence...');

    try {
      // Stage 1: Core Infra (Parallel)
      this.appendJournal('Stage 1: Core Infra (Parallel)...');
      await Promise.all([
        this.bootStage(['signal-bus']),
        this.bootStage(['cache-service']),
        this.bootStage(['circuit-breaker'])
      ]);

      // Stage 1.5: Multi-device & Provider infrastructure
      this.appendJournal('Stage 1.5: Multi-device & Provider Registry...');
      const deviceAtom = DeviceAtom.getInstance();
      this.registry.register(deviceAtom);
      const providerRegistry = ProviderRegistry.getInstance();
      this.registry.register(providerRegistry);
      const insightsEngine = InsightsEngine.getInstance();
      this.registry.register(insightsEngine);
      await Promise.all([
        this.bootStage(['device-manager']),
        this.bootStage(['provider-registry']),
        this.bootStage(['insights-engine'])
      ]);

      // Stage 2: Gateways (Parallel after L0)
      this.appendJournal('Stage 2: Gateways (Parallel)...');
      await Promise.all([
        this.bootStage(['auth-gateway']),
        this.bootStage(['ai-gateway']),
        this.bootStage(['data-gateway'])
      ]);

      // Stage 3: Pipeline Stages (Parallel)
      this.appendJournal('Stage 3: Pipeline Stages (Parallel)...');
      this.registerPipelineStages();
      await this.bootStage([
        'pipeline:normalize', 'pipeline:classify', 'pipeline:route', 
        'pipeline:plan', 'pipeline:hitl', 'pipeline:execute', 
        'pipeline:stream', 'pipeline:feedback'
      ]);

      // Stage 4: Orchestrators
      this.appendJournal('Stage 4: Orchestrators...');
      this.registerOrchestrators();
      
      // Wave 1: Infra Orchestrators
      await Promise.all([
        this.bootStage(['resource-orchestrator']),
        this.bootStage(['spawn-orchestrator'])
      ]);

      // Wave 2: Core Kernel
      await this.bootStage(['kernel-meta-orchestrator']);

      // Wave 3: Cognitive Orchestrators
      await Promise.all([
        this.bootStage(['context-orchestrator']),
        this.bootStage(['persona-orchestrator']),
        this.bootStage(['skill-orchestrator']),
        this.bootStage(['memory-orchestrator'])
      ]);

      // Wave 4: Connectivity
      await Promise.all([
        this.bootStage(['connector-orchestrator']),
        this.bootStage(['protocol-orchestrator'])
      ]);

      // Wave 5: UI & World Model
      await Promise.all([
        this.bootStage(['ui-orchestrator']),
        this.bootStage(['execution-orchestrator']),
        this.bootStage(['world-model-orchestrator'])
      ]);

      const orchestrator = PipelineOrchestrator.getInstance();
      this.registry.register(orchestrator);
      orchestrator.activate();
      await this.bootStage(['kernel-core']);

      // Stage 5: Shell & Facades
      this.appendJournal('Stage 5: Shell & Facades...');
      
      // Register DesktopAtom
      const desktopAtom = DesktopAtom.getInstance();
      this.registry.register(desktopAtom);
      desktopAtom.activate();
      this.appendJournal('Activated desktop-atom');

      await this.bootStage(['auth-facade', 'ai-services-facade']);

      this.appendJournal('Boot sequence completed successfully.');
      this.signalBus.emit({ type: 'boot:completed', source: this.id });
      
      // Self-dispose after boot
      setTimeout(() => this.dispose(), 5000);
    } catch (e: any) {
      this.appendJournal(`Boot failed: ${e.message}`);
      this.signalBus.emit({ type: 'boot:failed', source: this.id, payload: e.message });
    }
  }

  private registerPipelineStages() {
    this.registry.register(new NormalizeStage());
    this.registry.register(new ClassifyStage());
    this.registry.register(new RouteStage());
    this.registry.register(new PlanStage());
    this.registry.register(new HITLGateStage());
    this.registry.register(new ExecuteStage());
    this.registry.register(new StreamStage());
    this.registry.register(new FeedbackStage());
  }

  private registerOrchestrators() {
    this.registry.register(new Orchestrators.ResourceOrchestrator());
    this.registry.register(new Orchestrators.SpawnOrchestrator());
    this.registry.register(new Orchestrators.KernelMetaOrchestrator());
    this.registry.register(new Orchestrators.ContextOrchestrator());
    this.registry.register(new Orchestrators.PersonaOrchestrator());
    this.registry.register(new Orchestrators.SkillOrchestrator());
    this.registry.register(new Orchestrators.MemoryOrchestrator());
    this.registry.register(new Orchestrators.ConnectorOrchestrator());
    this.registry.register(new Orchestrators.ProtocolOrchestrator());
    this.registry.register(new Orchestrators.UIOrchestrator());
    this.registry.register(new Orchestrators.ExecutionOrchestrator());
    this.registry.register(new Orchestrators.WorldModelOrchestrator());
  }

  private async bootStage(atomIds: string[]) {
    const promises = atomIds.map(async id => {
      const atom = this.registry.tryResolve(id);
      if (atom) {
        atom.activate();
        this.appendJournal(`Activated ${id}`);
      } else {
        this.appendJournal(`Warning: Atom ${id} not found during boot.`);
      }
    });
    await Promise.all(promises);
  }
}
