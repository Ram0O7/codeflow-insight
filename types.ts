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

export interface ExecutionStep {
  stepNumber: number;
  nodeId?: string;
  lineNumber?: number;
  variables: Record<string, any>;
  output?: any;
  operation?: string;
  duration: number;
  timestamp: number;
  metrics?: {
    comparisons: number;
    swaps: number;
    assignments: number;
    functionCalls: number;
    arrayAccesses: number;
    memoryEstimate: number;
  };
}

export interface PerformanceMetrics {
  totalComparisons: number;
  totalSwaps: number;
  totalAssignments: number;
  totalFunctionCalls: number;
  totalArrayAccesses: number;
  peakMemoryEstimate: number;
  averageMemoryPerStep: number;
}

export interface ExecutionTrace {
  id: string;
  code: string;
  input: any;
  steps: ExecutionStep[];
  totalSteps: number;
  totalOperations: number;
  executedAt: number;
  error?: string;
  executionTime: number;
  metrics?: PerformanceMetrics;
  breakpoints?: string[];
}

export type ExecutionSpeed = 0.5 | 1 | 1.5 | 2 | 3;

export interface Breakpoint {
  id: string;
  type: 'line' | 'variable' | 'operation';
  target: string | number;
  condition?: (vars: Record<string, any>) => boolean;
  enabled: boolean;
}

export interface SimulationState {
  isPlaying: boolean;
  currentStep: number;
  executionSpeed: ExecutionSpeed;
  trace: ExecutionTrace | null;
  error: string | null;
  breakpoints: Breakpoint[];
  comparisonTraces: ExecutionTrace[];
  selectedComparisonIndex: number | null;
}

export interface InputSuggestion {
  label: string;
  value: any;
  description: string;
  category: 'empty' | 'boundary' | 'invalid' | 'performance' | 'edge-case';
}