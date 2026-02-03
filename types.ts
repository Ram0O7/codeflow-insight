export enum AppMode {
  EXPLAINER = 'EXPLAINER',
  FREESTYLE = 'FREESTYLE'
}

export interface CodeVariation {
  title: string;
  code: string;
  complexity?: string;
}

export interface NodeMapping {
  nodeId: string;
  lines: number[];
}

export interface Vulnerability {
  severity: 'Low' | 'Medium' | 'High' | 'Critical';
  description: string;
  suggestion: string;
}

export interface EdgeCase {
  input: string;
  description: string;
  expectedBehavior: string;
}

export interface ComplexityAnalysis {
    timeComplexity: string;
    spaceComplexity: string;
    timeExplanation: string;
    spaceExplanation: string;
}

export interface HealthCheck {
    complexity: ComplexityAnalysis;
    security: Vulnerability[];
    edgeCases: EdgeCase[];
}

export interface AnalysisResult {
  valid: boolean;
  explanation: string;
  pseudocode: string;
  mermaid: string;
  codeVariations: CodeVariation[];
  nodeMapping?: NodeMapping[];
  healthCheck?: HealthCheck;
  error?: string;
}

export interface CacheEntry {
  timestamp: number;
  data: AnalysisResult;
}

export interface ChatMessage {
  role: 'user' | 'model';
  text: string;
}

export interface HistoryItem {
  id: string;
  timestamp: number;
  mode: AppMode;
  input: string;
  result: AnalysisResult;
}

export type LoadingState = 'idle' | 'analyzing' | 'generating_diagram' | 'complete' | 'error';