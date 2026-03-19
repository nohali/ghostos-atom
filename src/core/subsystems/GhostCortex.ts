export type Tier = 'T0' | 'T1' | 'T2' | 'T3' | 'T4';

export interface CortexDecision {
  complexity: number;
  tier: Tier;
  isManual: boolean;
  factors: {
    inputLength: number;
    goalComplexity: number;
    contextDepth: number;
  };
}

export class GhostCortex {
  private complexity: number = 0; // 0-10
  private localThreshold: number = 3;
  private cloudThreshold: number = 6;
  private manualTier: Tier | null = null;

  constructor() {
    const saved = localStorage.getItem('ghost_manual_tier');
    if (saved && ['T0', 'T1', 'T2', 'T3', 'T4'].includes(saved)) {
      this.manualTier = saved as Tier;
    }
  }

  /**
   * Scores the complexity of a request (0-10) based on Sprint 1 roadmap factors.
   */
  public analyze(input: any, context: any = {}): CortexDecision {
    if (this.manualTier) {
      return {
        complexity: this.complexity,
        tier: this.manualTier,
        isManual: true,
        factors: {
          inputLength: 0,
          goalComplexity: 0,
          contextDepth: 0
        }
      };
    }

    let inputLengthScore = 0;
    let goalComplexityScore = 0;
    let contextDepthScore = 0;

    // 1. inputLength (0-3 points)
    if (typeof input === 'string') {
      const len = input.length;
      if (len < 15) inputLengthScore = 0.5;
      else if (len < 50) inputLengthScore = 1.5;
      else if (len < 200) inputLengthScore = 2.5;
      else inputLengthScore = 3;
    } else if (input && typeof input === 'object') {
      const keys = Object.keys(input).length;
      inputLengthScore = Math.min(keys / 2, 3);
    }

    // 2. goalComplexity (0-4 points)
    if (typeof input === 'string') {
      const text = input.toLowerCase();
      
      // High complexity keywords (Reasoning/Analysis)
      const highKeywords = ['analyse', 'compare', 'explique', 'plan', 'résume', 'écris', 'synthèse', 'pourquoi', 'comment'];
      const foundHigh = highKeywords.filter(k => text.includes(k));
      
      // Low complexity keywords (Reflex/Action)
      const lowKeywords = ['ouvre', 'ferme', 'va', 'go', 'heure', 'date', 'stop', 'quitte', 'lance'];
      const foundLow = lowKeywords.filter(k => text.includes(k));

      goalComplexityScore = Math.min(foundHigh.length * 1.5, 4);
      if (foundLow.length > 0 && foundHigh.length === 0) {
        goalComplexityScore = Math.max(0, goalComplexityScore - 1);
      }
    }

    // 3. contextDepth (0-3 points)
    if (context && typeof context === 'object') {
      const depth = this.getObjectDepth(context);
      contextDepthScore = Math.min(depth * 0.5, 3);
    }

    const totalComplexity = Math.min(inputLengthScore + goalComplexityScore + contextDepthScore, 10);
    this.complexity = totalComplexity;

    return {
      complexity: totalComplexity,
      tier: this.getTier(totalComplexity),
      isManual: false,
      factors: {
        inputLength: inputLengthScore,
        goalComplexity: goalComplexityScore,
        contextDepth: contextDepthScore
      }
    };
  }

  private getObjectDepth(obj: any): number {
    if (typeof obj !== 'object' || obj === null) return 0;
    let maxDepth = 0;
    for (const key in obj) {
      if (Object.prototype.hasOwnProperty.call(obj, key)) {
        maxDepth = Math.max(maxDepth, this.getObjectDepth(obj[key]));
      }
    }
    return 1 + maxDepth;
  }

  public getTier(complexity: number): Tier {
    if (complexity <= 2) return 'T0';
    if (complexity <= 4) return 'T1';
    if (complexity <= 6) return 'T2';
    if (complexity <= 8) return 'T3';
    return 'T4';
  }

  public setManualTier(tier: Tier | null) {
    this.manualTier = tier;
    if (tier) {
      localStorage.setItem('ghost_manual_tier', tier);
    } else {
      localStorage.removeItem('ghost_manual_tier');
    }
  }

  public getManualTier(): Tier | null {
    return this.manualTier;
  }

  public setThresholds(local: number, cloud: number) {
    this.localThreshold = local;
    this.cloudThreshold = cloud;
  }

  public getComplexity(): number {
    return this.complexity;
  }
}
