import { ExecutionTrace, ExecutionStep, NodeMapping, PerformanceMetrics } from '../types';

interface InstrumentationContext {
  steps: ExecutionStep[];
  currentStep: number;
  startTime: number;
  variables: Record<string, any>;
  nodeMapping: NodeMapping[];
  metrics: {
    comparisons: number;
    swaps: number;
    assignments: number;
    functionCalls: number;
    arrayAccesses: number;
    memoryEstimate: number;
  };
}

export const createExecutionTrace = async (
  code: string,
  input: any,
  nodeMapping: NodeMapping[] = []
): Promise<ExecutionTrace> => {
  return new Promise((resolve, reject) => {
    const startTime = performance.now();
    const id = `trace_${Date.now()}`;

    try {
      const trace: ExecutionTrace = {
        id,
        code,
        input,
        steps: [],
        totalSteps: 0,
        totalOperations: 0,
        executedAt: Date.now(),
        executionTime: 0,
        metrics: undefined,
      };

      const context: InstrumentationContext = {
        steps: [],
        currentStep: 0,
        startTime,
        variables: {},
        nodeMapping,
        metrics: {
          comparisons: 0,
          swaps: 0,
          assignments: 0,
          functionCalls: 0,
          arrayAccesses: 0,
          memoryEstimate: 0,
        },
      };

      // Execute with instrumentation
      executeInstrumented(code, input, context);

      trace.steps = context.steps;
      trace.totalSteps = context.steps.length;
      trace.totalOperations = countOperations(context.steps);
      trace.executionTime = performance.now() - startTime;
      
      // Calculate aggregate metrics
      trace.metrics = calculateMetrics(context.steps);

      resolve(trace);
    } catch (error) {
      reject({
        id,
        code,
        input,
        steps: [],
        totalSteps: 0,
        totalOperations: 0,
        executedAt: Date.now(),
        error: error instanceof Error ? error.message : String(error),
        executionTime: performance.now() - startTime,
      } as ExecutionTrace);
    }
  });
};

function executeInstrumented(
  code: string,
  input: any,
  context: InstrumentationContext
): void {
  const createTrackingProxy = (obj: any): any => {
    if (obj === null || typeof obj !== 'object') return obj;

    return new Proxy(obj, {
      get: (target, prop) => {
        const value = target[prop];
        recordStep(context, `get ${String(prop)}`, target);
        return value;
      },
      set: (target, prop, value) => {
        target[prop] = value;
        recordStep(context, `set ${String(prop)}`, { [String(prop)]: value });
        return true;
      },
    });
  };

  const globalContext = {
    __trace: (message: string, vars: Record<string, any>) => {
      recordStep(context, message, vars);
    },
    __trackVariable: (name: string, value: any) => {
      context.variables[name] = value;
      recordStep(context, `assign ${name}`, { [name]: value });
    },
  };

  // Create instrumented function signature matching the input
  // Wrap the user code to capture its return value
  let funcCode = `
    return function(${getInputParamName(input)}) {
      const __startTime = performance.now();
      let __opCount = 0;
      let __result;
      
      try {
        ${code}
      } catch(e) {
        throw e;
      }
      
      return __result;
    }
  `;

  try {
    console.log('[ExecutionEngine] Creating function with code:', code.substring(0, 100));
    const func = new Function(funcCode).call(globalContext);
    recordStep(context, 'function_call_start', { input });

    const result = func(input);
    console.log('[ExecutionEngine] Function executed, result:', result);

    recordStep(context, 'function_call_end', { result });
    context.variables.__result = result;
  } catch (error) {
    console.error('[ExecutionEngine] Execution error:', error);
    recordStep(
      context,
      'error',
      { errorMessage: error instanceof Error ? error.message : String(error) }
    );
    throw error;
  }
}

function recordStep(
  context: InstrumentationContext,
  operation: string,
  variables: Record<string, any>
): void {
  const step: ExecutionStep = {
    stepNumber: context.steps.length + 1,
    operation,
    variables: { ...context.variables, ...variables },
    duration: performance.now() - context.startTime,
    timestamp: Date.now(),
  };

  // Try to map to flowchart node
  const lineNumber = extractLineNumber(operation);
  if (lineNumber && context.nodeMapping.length > 0) {
    const mapping = context.nodeMapping.find((m) =>
      m.lines.includes(lineNumber)
    );
    if (mapping) {
      step.nodeId = mapping.nodeId;
      step.lineNumber = lineNumber;
    }
  }

  context.steps.push(step);
}

function getInputParamName(input: any): string {
  if (Array.isArray(input)) return 'arr';
  if (typeof input === 'object' && input !== null) return 'obj';
  if (typeof input === 'string') return 'str';
  return 'input';
}

function extractLineNumber(operation: string): number | null {
  // Try to extract line number from operation
  const match = operation.match(/line:(\d+)/);
  return match ? parseInt(match[1], 10) : null;
}

function countOperations(steps: ExecutionStep[]): number {
  // Count significant operations (assignments, comparisons, returns)
  return steps.filter((s) =>
    /^(set|assign|compare|call|return)/.test(s.operation || '')
  ).length;
}

export const generateInputSuggestions = (
  edgeCases: Array<{ input: string; description: string }> = []
) => {
  const suggestions = [
    {
      label: 'Empty Array',
      value: [],
      description: 'Test with empty input',
      category: 'empty' as const,
    },
    {
      label: 'Single Element',
      value: [1],
      description: 'Test with minimal input',
      category: 'boundary' as const,
    },
    {
      label: 'Null/Undefined',
      value: null,
      description: 'Test null handling',
      category: 'invalid' as const,
    },
    {
      label: 'Large Input (1000 items)',
      value: Array.from({ length: 1000 }, (_, i) => i),
      description: 'Performance test',
      category: 'performance' as const,
    },
  ];

  // Add edge cases from healthCheck
  edgeCases.forEach((ec, idx) => {
    try {
      // Parse the input string if it looks like code
      let parsedInput = ec.input;
      if (ec.input.startsWith('[') || ec.input.startsWith('{')) {
        parsedInput = JSON.parse(ec.input);
      }

      suggestions.push({
        label: ec.description || `Edge Case ${idx + 1}`,
        value: parsedInput,
        description: ec.description,
        category: 'edge-case' as const,
      });
    } catch {
      // Skip unparseable edge cases
    }
  });

  return suggestions;
};

export const stepBackward = (trace: ExecutionTrace, currentStep: number): number => {
  return Math.max(0, currentStep - 1);
};

export const stepForward = (trace: ExecutionTrace, currentStep: number): number => {
  return Math.min(trace.totalSteps - 1, currentStep + 1);
};

export const jumpToStep = (trace: ExecutionTrace, step: number): number => {
  return Math.max(0, Math.min(trace.totalSteps - 1, step));
};

function calculateMetrics(steps: ExecutionStep[]): PerformanceMetrics {
  let totalComparisons = 0;
  let totalSwaps = 0;
  let totalAssignments = 0;
  let totalFunctionCalls = 0;
  let totalArrayAccesses = 0;
  let peakMemory = 0;
  let memorySum = 0;

  steps.forEach((step) => {
    if (step.metrics) {
      totalComparisons += step.metrics.comparisons;
      totalSwaps += step.metrics.swaps;
      totalAssignments += step.metrics.assignments;
      totalFunctionCalls += step.metrics.functionCalls;
      totalArrayAccesses += step.metrics.arrayAccesses;
      peakMemory = Math.max(peakMemory, step.metrics.memoryEstimate);
      memorySum += step.metrics.memoryEstimate;
    }
  });

  return {
    totalComparisons,
    totalSwaps,
    totalAssignments,
    totalFunctionCalls,
    totalArrayAccesses,
    peakMemoryEstimate: peakMemory,
    averageMemoryPerStep: steps.length > 0 ? memorySum / steps.length : 0,
  };
}

export function estimateMemoryUsage(variables: Record<string, any>): number {
  let bytes = 0;

  const sizeOf = (obj: any): number => {
    if (obj === null || obj === undefined) return 8;
    if (typeof obj === 'string') return obj.length * 2 + 16;
    if (typeof obj === 'number') return 8;
    if (typeof obj === 'boolean') return 4;
    if (typeof obj === 'object') {
      if (Array.isArray(obj)) {
        return 24 + obj.reduce((sum, item) => sum + sizeOf(item), 0);
      }
      // Object
      return (
        24 +
        Object.entries(obj).reduce(
          (sum, [key, value]) => sum + sizeOf(key) + sizeOf(value),
          0
        )
      );
    }
    return 0;
  };

  Object.values(variables).forEach((value) => {
    bytes += sizeOf(value);
  });

  return Math.min(bytes, 1024 * 1024); // Cap at 1MB estimate
}

export type { PerformanceMetrics };
