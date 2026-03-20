import { BaseOrchestrator } from './BaseOrchestrator';
import { SignalBus } from '../SignalBus';
import { GhostAtomRegistry } from '../GhostAtomRegistry';
import { SpawnOrchestrator } from './SpawnOrchestrator';

export class WorldModelOrchestrator extends BaseOrchestrator {
  constructor() {
    super('world-model-orchestrator', 'World Model Orchestrator', ['world-model', 'cognitive', 'evolvable']);
    
    // Entity Management Genes
    this.setGene('world_max_entities', {
      value: 1000,
      range: [100, 10000],
      mutationRate: 0
    });

    this.setGene('world_entity_decay_rate', {
      value: 0.99,
      range: [0.9, 1],
      mutationRate: 0.02
    });

    this.setGene('world_entity_confidence_min', {
      value: 0.1,
      range: [0.01, 0.3],
      mutationRate: 0.02
    });

    // Relation Inference Genes
    this.setGene('world_inference_enabled', {
      value: 1,
      range: [0, 1],
      mutationRate: 0
    });

    this.setGene('world_inference_threshold', {
      value: 3,
      range: [2, 10],
      mutationRate: 0.03
    });

    this.setGene('world_inference_confidence_min', {
      value: 0.5,
      range: [0.3, 0.8],
      mutationRate: 0.03
    });

    // Prediction Genes
    this.setGene('world_prediction_enabled', {
      value: 1,
      range: [0, 1],
      mutationRate: 0
    });

    this.setGene('world_prediction_horizon_ms', {
      value: 300000, // 5 min
      range: [60000, 1800000],
      mutationRate: 0.02
    });

    this.setGene('world_prediction_confidence_min', {
      value: 0.6,
      range: [0.3, 0.9],
      mutationRate: 0.04
    });
  }

  async registerEntity(entityId: string, type: string, confidence: number = 1.0) {
    this.appendJournal(`Registering entity: ${entityId} (type: ${type}, confidence: ${confidence})`);
    
    const registry = GhostAtomRegistry.getInstance();
    const spawnOrchestrator = registry.resolve('spawn-orchestrator') as SpawnOrchestrator;

    const config = {
      id: entityId,
      label: `Entity: ${type}`,
      category: 'service',
      profile: 'slim',
      layer: 'L2',
      traits: ['world-model', 'entity', type],
      genes: {
        existence_confidence: { value: confidence, range: [0, 1], mutationRate: 0 },
        importance: { value: 0.5, range: [0, 1], mutationRate: 0.03 }
      },
      metadata: { entity_type: type, last_observed_at: Date.now() }
    };

    await spawnOrchestrator.spawnAtom(config, this.id);
    
    SignalBus.getInstance().emit({
      type: 'viz:world:entity-registered',
      source: this.id,
      payload: {
        entityId,
        type,
        confidence
      }
    });
  }

  async inferRelation(from: string, to: string, relationType: string, confidence: number = 0.5) {
    this.appendJournal(`Inferring relation: ${from} ${relationType} ${to} (confidence: ${confidence})`);
    
    const registry = GhostAtomRegistry.getInstance();
    const spawnOrchestrator = registry.resolve('spawn-orchestrator') as SpawnOrchestrator;

    const config = {
      id: `relation:${from}:${relationType}:${to}`,
      label: `Relation: ${relationType}`,
      category: 'service',
      profile: 'slim',
      layer: 'L2',
      traits: ['world-model', 'relation'],
      edges: [
        { target: from, type: 'dependency', metadata: { role: 'relation-from' } },
        { target: to, type: 'dependency', metadata: { role: 'relation-to' } }
      ],
      genes: {
        strength: { value: 0.5, range: [0, 1], mutationRate: 0.04 },
        confidence: { value: confidence, range: [0, 1], mutationRate: 0 }
      },
      metadata: { relation_type: relationType, inferred: true }
    };

    await spawnOrchestrator.spawnAtom(config, this.id);
    
    SignalBus.getInstance().emit({
      type: 'viz:world:relation-inferred',
      source: this.id,
      payload: {
        from,
        to,
        relationType,
        confidence
      }
    });
  }

  async predictNextAction(userId: string) {
    if (!this.getGeneValue('world_prediction_enabled', 1)) return null;

    this.appendJournal(`Predicting next action for user: ${userId}`);
    
    const prediction = {
      action: 'open:notes',
      confidence: 0.75,
      horizon: 300000
    };

    SignalBus.getInstance().emit({
      type: 'viz:world:prediction',
      source: this.id,
      payload: {
        prediction: prediction.action,
        confidence: prediction.confidence,
        horizon: prediction.horizon
      }
    });

    return prediction;
  }
}
