import React, { useEffect } from 'react';
import { Play, Pause, RotateCcw, StepBack, StepForward, FastForward } from 'lucide-react';
import { useSimulationStore } from '../store/simulationStore';
import { ExecutionSpeed } from '../types';

interface SimulationControlsProps {
  disabled?: boolean;
  onSpeedChange?: (speed: ExecutionSpeed) => void;
}

const SimulationControls: React.FC<SimulationControlsProps> = ({
  disabled = false,
  onSpeedChange,
}) => {
  const {
    isPlaying,
    currentStep,
    trace,
    executionSpeed,
    playExecution,
    pauseExecution,
    stopExecution,
    stepBackward,
    stepForward,
    setExecutionSpeed,
  } = useSimulationStore();

  // Auto-advance on interval when playing
  useEffect(() => {
    if (!isPlaying || !trace || currentStep >= trace.totalSteps - 1) return;

    const speedMultiplier = 1 / executionSpeed;
    const intervalTime = Math.max(100, 500 * speedMultiplier);

    const interval = setInterval(() => {
      stepForward();
    }, intervalTime);

    return () => clearInterval(interval);
  }, [isPlaying, trace, currentStep, executionSpeed, stepForward]);

  // Stop when reaching end
  useEffect(() => {
    if (trace && currentStep >= trace.totalSteps - 1 && isPlaying) {
      pauseExecution();
    }
  }, [currentStep, trace, isPlaying, pauseExecution]);

  const handleSpeedChange = (speed: ExecutionSpeed) => {
    setExecutionSpeed(speed);
    onSpeedChange?.(speed);
  };

  if (!trace) {
    return (
      <div className="text-xs text-slate-400 p-3">
        No execution trace available. Analyze code first.
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4 p-4 bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-700 rounded-lg">
      {/* Progress bar */}
      <div className="space-y-1">
        <div className="flex justify-between items-center">
          <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
            Execution Progress
          </span>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            {currentStep + 1} / {trace.totalSteps}
          </span>
        </div>
        <div className="w-full h-2 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-brand-500 to-brand-600 transition-all duration-200"
            style={{
              width: `${((currentStep + 1) / trace.totalSteps) * 100}%`,
            }}
          />
        </div>
      </div>

      {/* Control buttons */}
      <div className="flex items-center gap-2 justify-center">
        <button
          onClick={stopExecution}
          disabled={disabled || currentStep === 0}
          className="p-2 rounded-lg bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 disabled:opacity-50 disabled:cursor-not-allowed text-slate-600 dark:text-slate-300 transition-colors"
          title="Rewind to start"
        >
          <RotateCcw size={18} />
        </button>

        <button
          onClick={stepBackward}
          disabled={disabled || currentStep === 0}
          className="p-2 rounded-lg bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 disabled:opacity-50 disabled:cursor-not-allowed text-slate-600 dark:text-slate-300 transition-colors"
          title="Previous step"
        >
          <StepBack size={18} />
        </button>

        <button
          onClick={isPlaying ? pauseExecution : playExecution}
          disabled={disabled}
          className="p-3 rounded-lg bg-brand-600 hover:bg-brand-500 disabled:opacity-50 disabled:cursor-not-allowed text-white transition-colors"
          title={isPlaying ? 'Pause' : 'Play'}
        >
          {isPlaying ? <Pause size={20} /> : <Play size={20} fill="currentColor" />}
        </button>

        <button
          onClick={stepForward}
          disabled={disabled || currentStep >= trace.totalSteps - 1}
          className="p-2 rounded-lg bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 disabled:opacity-50 disabled:cursor-not-allowed text-slate-600 dark:text-slate-300 transition-colors"
          title="Next step"
        >
          <StepForward size={18} />
        </button>

        <button
          disabled={disabled}
          className="p-2 rounded-lg bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300"
          title="Speed controls (click to expand)"
        >
          <FastForward size={18} />
        </button>
      </div>

      {/* Speed selector */}
      <div className="flex items-center gap-2 justify-center">
        <span className="text-xs text-slate-500 dark:text-slate-400">Speed:</span>
        <div className="flex gap-1">
          {([0.5, 1, 1.5, 2, 3] as ExecutionSpeed[]).map((speed) => (
            <button
              key={speed}
              onClick={() => handleSpeedChange(speed)}
              className={`px-2.5 py-1 rounded text-xs font-medium transition-colors ${
                executionSpeed === speed
                  ? 'bg-brand-600 text-white'
                  : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-300 dark:hover:bg-slate-600'
              }`}
            >
              {speed}x
            </button>
          ))}
        </div>
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-2 gap-2 text-xs">
        <div className="bg-white dark:bg-slate-900/50 p-2 rounded border border-slate-200 dark:border-slate-700">
          <span className="text-slate-500 dark:text-slate-400">Total Steps:</span>
          <span className="ml-1 font-semibold text-slate-700 dark:text-slate-200">
            {trace.totalSteps}
          </span>
        </div>
        <div className="bg-white dark:bg-slate-900/50 p-2 rounded border border-slate-200 dark:border-slate-700">
          <span className="text-slate-500 dark:text-slate-400">Exec Time:</span>
          <span className="ml-1 font-semibold text-slate-700 dark:text-slate-200">
            {trace.executionTime.toFixed(2)}ms
          </span>
        </div>
        <div className="bg-white dark:bg-slate-900/50 p-2 rounded border border-slate-200 dark:border-slate-700">
          <span className="text-slate-500 dark:text-slate-400">Operations:</span>
          <span className="ml-1 font-semibold text-slate-700 dark:text-slate-200">
            {trace.totalOperations}
          </span>
        </div>
        <div className="bg-white dark:bg-slate-900/50 p-2 rounded border border-slate-200 dark:border-slate-700">
          <span className="text-slate-500 dark:text-slate-400">Progress:</span>
          <span className="ml-1 font-semibold text-slate-700 dark:text-slate-200">
            {Math.round(((currentStep + 1) / trace.totalSteps) * 100)}%
          </span>
        </div>
      </div>
    </div>
  );
};

export default SimulationControls;
