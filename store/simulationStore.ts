import { create } from 'zustand';
import { ExecutionTrace, ExecutionSpeed, SimulationState, Breakpoint } from '../types';
import {
  stepBackward,
  stepForward,
  jumpToStep,
  createExecutionTrace,
} from '../services/executionEngine';

interface SimulationStore extends SimulationState {
  // State modifiers
  setCurrentStep: (step: number) => void;
  playExecution: () => void;
  pauseExecution: () => void;
  stopExecution: () => void;
  rewindExecution: () => void;
  setExecutionSpeed: (speed: ExecutionSpeed) => void;
  setTrace: (trace: ExecutionTrace | null) => void;
  setError: (error: string | null) => void;

  // Execution helpers
  stepBackward: () => void;
  stepForward: () => void;
  generateTrace: (
    code: string,
    input: any,
    nodeMapping?: any[]
  ) => Promise<void>;

  // Comparison mode
  addComparisonTrace: (trace: ExecutionTrace) => void;
  removeComparisonTrace: (index: number) => void;
  selectComparisonTrace: (index: number | null) => void;
  clearComparisons: () => void;

  // Breakpoints
  addBreakpoint: (breakpoint: Breakpoint) => void;
  removeBreakpoint: (id: string) => void;
  toggleBreakpoint: (id: string) => void;
  clearBreakpoints: () => void;

  // Reset
  reset: () => void;
}

const initialState: SimulationState = {
  isPlaying: false,
  currentStep: 0,
  executionSpeed: 1,
  trace: null,
  error: null,
  breakpoints: [],
  comparisonTraces: [],
  selectedComparisonIndex: null,
};

export const useSimulationStore = create<SimulationStore>((set, get) => ({
  ...initialState,

  setCurrentStep: (step: number) => {
    const trace = get().trace;
    if (trace) {
      set({ currentStep: jumpToStep(trace, step) });
    }
  },

  playExecution: () => {
    const trace = get().trace;
    if (trace && get().currentStep < trace.totalSteps - 1) {
      set({ isPlaying: true });
    }
  },

  pauseExecution: () => {
    set({ isPlaying: false });
  },

  stopExecution: () => {
    set({ isPlaying: false, currentStep: 0 });
  },

  rewindExecution: () => {
    set({ isPlaying: false, currentStep: 0 });
  },

  setExecutionSpeed: (speed: ExecutionSpeed) => {
    set({ executionSpeed: speed });
  },

  setTrace: (trace: ExecutionTrace | null) => {
    set({
      trace,
      currentStep: 0,
      isPlaying: false,
      error: null,
    });
  },

  setError: (error: string | null) => {
    set({ error, isPlaying: false });
  },

  stepBackward: () => {
    const trace = get().trace;
    if (trace) {
      set({
        currentStep: stepBackward(trace, get().currentStep),
        isPlaying: false,
      });
    }
  },

  stepForward: () => {
    const trace = get().trace;
    if (trace) {
      set({
        currentStep: stepForward(trace, get().currentStep),
      });
    }
  },

  generateTrace: async (code: string, input: any, nodeMapping: any[] = []) => {
    set({ isPlaying: false, currentStep: 0, error: null });
    try {
      const trace = await createExecutionTrace(code, input, nodeMapping);
      set({ trace, error: null });
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : String(error),
        trace: null,
      });
    }
  },

  addComparisonTrace: (trace: ExecutionTrace) => {
    set((state) => ({
      comparisonTraces: [...state.comparisonTraces, trace],
    }));
  },

  removeComparisonTrace: (index: number) => {
    set((state) => ({
      comparisonTraces: state.comparisonTraces.filter((_, i) => i !== index),
      selectedComparisonIndex: state.selectedComparisonIndex === index 
        ? null 
        : state.selectedComparisonIndex,
    }));
  },

  selectComparisonTrace: (index: number | null) => {
    set({ selectedComparisonIndex: index });
  },

  clearComparisons: () => {
    set({ comparisonTraces: [], selectedComparisonIndex: null });
  },

  addBreakpoint: (breakpoint: Breakpoint) => {
    set((state) => ({
      breakpoints: [...state.breakpoints, breakpoint],
    }));
  },

  removeBreakpoint: (id: string) => {
    set((state) => ({
      breakpoints: state.breakpoints.filter((bp) => bp.id !== id),
    }));
  },

  toggleBreakpoint: (id: string) => {
    set((state) => ({
      breakpoints: state.breakpoints.map((bp) =>
        bp.id === id ? { ...bp, enabled: !bp.enabled } : bp
      ),
    }));
  },

  clearBreakpoints: () => {
    set({ breakpoints: [] });
  },

  reset: () => {
    set(initialState);
  },
}));
