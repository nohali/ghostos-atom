import { z } from 'zod';

export type RiskLevel = 'low' | 'medium' | 'high' | 'critical';

export interface Axiom {
  id: string;
  category: string;
  executor: (params: any) => Promise<AxiomResult>;
  requiredParams: string[];
  reflexTriggers: RegExp[];
  domEvents: string[];
  zodSchema?: z.ZodSchema;
  riskLevel: RiskLevel;
}

export interface AxiomResult {
  success: boolean;
  data?: any;
  error?: string;
  signals?: string[];
  sfx?: string;
}

export interface DispatchPayload {
  action: string;
  entities: Record<string, any>;
  risk: RiskLevel;
  confidence: number;
  matchedPattern?: string;
  tier: 'T0' | 'T1' | 'T2' | 'T3' | 'T4';
}

export interface ExecutionContext {
  input: any;
  context: {
    action: string | null;
    risk: RiskLevel;
    traceId: string;
    fallback?: string;
  };
}

export interface ExecutionResult {
  success: boolean;
  output?: any;
  error?: string;
  durationMs: number;
}
