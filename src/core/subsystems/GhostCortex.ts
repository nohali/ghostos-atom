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
  private static instance: GhostCortex;
  private complexity: number = 0; // 0-10
  private localThreshold: number = 3;
  private cloudThreshold: number = 6;
  private manualTier: Tier | null = null;

  constructor() {
    // localStorage is forbidden in v15, use storage-atom instead
  }

  public static getInstance(): GhostCortex {
    if (!GhostCortex.instance) {
      GhostCortex.instance = new GhostCortex();
    }
    return GhostCortex.instance;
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
      const safeInput = input || '';
      const len = safeInput.length;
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
      const highKeywords = ['analyse', 'compare', 'explique', 'plan', 'résume', 'écris', 'synthèse', 'pourquoi', 'comment', 'crée', 'génère', 'traduis'];
      const foundHigh = highKeywords.filter(k => text.includes(k));
      
      // Low complexity keywords (Reflex/Action)
      const lowKeywords = ['ouvre', 'ferme', 'va', 'go', 'heure', 'date', 'stop', 'quitte', 'lance', 'coupe', 'allume'];
      const foundLow = lowKeywords.filter(k => text.includes(k));

      goalComplexityScore = Math.min(foundHigh.length * 1.5, 4);
      if (foundLow.length > 0 && foundHigh.length === 0) {
        goalComplexityScore = Math.max(0, goalComplexityScore - 1);
      }
      
      // Bonus for question marks
      if (text.includes('?')) goalComplexityScore = Math.min(goalComplexityScore + 0.5, 4);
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
    // Cortex Routing (v15)
    // 0–3: local (T0/T1/T2)
    // 4–6: cloud (T3)
    // 7–10: hybrid (T4)
    if (complexity <= 1) return 'T0';
    if (complexity <= 2) return 'T1';
    if (complexity <= 3) return 'T2';
    if (complexity <= 6) return 'T3';
    return 'T4';
  }

  public setManualTier(tier: Tier | null) {
    this.manualTier = tier;
    // In v15, this should be saved via storage-atom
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
