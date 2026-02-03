import React from 'react';
import { useSimulationStore } from '../store/simulationStore';

interface ExecutionTimelineProps {
  isDarkMode?: boolean;
}

const ExecutionTimeline: React.FC<ExecutionTimelineProps> = ({ isDarkMode = true }) => {
  const { trace, currentStep, setCurrentStep } = useSimulationStore();
  const timelineRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (timelineRef.current && trace) {
      const activeElement = timelineRef.current.querySelector('[data-active="true"]');
      if (activeElement) {
        activeElement.scrollIntoView({
          behavior: 'smooth',
          block: 'nearest',
          inline: 'center',
        });
      }
    }
  }, [currentStep, trace]);

  if (!trace || trace.totalSteps === 0) {
    return null;
  }

  const visibleSteps = Math.min(20, trace.totalSteps);
  const stepInterval = Math.ceil(trace.totalSteps / visibleSteps);

  return (
    <div className="h-full flex flex-col bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800">
      <div className="p-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50">
        <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300">
          Execution Timeline
        </h3>
      </div>

      <div
        ref={timelineRef}
        className="flex-1 overflow-x-auto overflow-y-hidden p-4 flex items-center gap-2"
      >
        {Array.from({ length: visibleSteps }).map((_, idx) => {
          const stepNum = Math.min(
            idx * stepInterval,
            trace.totalSteps - 1
          );
          const step = trace.steps[stepNum];
          const isActive = stepNum === currentStep;
          const isPassed = stepNum < currentStep;

          return (
            <div key={stepNum} className="flex flex-col items-center gap-1 shrink-0">
              <button
                onClick={() => setCurrentStep(stepNum)}
                data-active={isActive}
                className={`w-10 h-10 rounded-full flex items-center justify-center text-xs font-semibold transition-all ${
                  isActive
                    ? 'bg-brand-600 text-white ring-2 ring-brand-400 shadow-lg scale-110'
                    : isPassed
                      ? 'bg-green-500 text-white hover:bg-green-600'
                      : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-300 dark:hover:bg-slate-600'
                }`}
                title={`Step ${stepNum + 1}: ${step.operation}`}
              >
                {stepNum + 1}
              </button>
              <div className="text-[10px] text-center text-slate-500 dark:text-slate-400 max-w-12 truncate">
                {step.operation?.split(' ')[0] || 'step'}
              </div>
              <div className="text-[9px] text-slate-400">
                {step.duration.toFixed(0)}ms
              </div>
            </div>
          );
        })}
      </div>

      <div className="p-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50">
        <div className="flex justify-between items-center text-xs text-slate-600 dark:text-slate-400">
          <span>
            Step <span className="font-semibold">{currentStep + 1}</span> of{' '}
            <span className="font-semibold">{trace.totalSteps}</span>
          </span>
          <span className="font-mono">
            {trace.executionTime.toFixed(2)}ms total
          </span>
        </div>

        {/* Detailed step info */}
        {trace.steps[currentStep] && (
          <div className="mt-2 text-xs space-y-1">
            <div className="flex justify-between">
              <span className="text-slate-500 dark:text-slate-400">Operation:</span>
              <span className="font-mono text-slate-700 dark:text-slate-200">
                {trace.steps[currentStep].operation}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500 dark:text-slate-400">Duration:</span>
              <span className="font-mono text-slate-700 dark:text-slate-200">
                {trace.steps[currentStep].duration.toFixed(2)}ms
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ExecutionTimeline;
