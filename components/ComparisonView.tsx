import React, { useMemo } from 'react';
import { X, ArrowRight, Zap, Clock } from 'lucide-react';
import { ExecutionTrace, PerformanceMetrics } from '../types';

interface ComparisonViewProps {
  traces: ExecutionTrace[];
  selectedIndex: number | null;
  onSelectTrace: (index: number | null) => void;
  onRemoveTrace: (index: number) => void;
  isDarkMode: boolean;
}

const ComparisonView: React.FC<ComparisonViewProps> = ({
  traces,
  selectedIndex,
  onSelectTrace,
  onRemoveTrace,
  isDarkMode,
}) => {
  const comparisonStats = useMemo(() => {
    if (traces.length < 2) return null;

    const [first, second] = traces.slice(0, 2);
    const firstMetrics = first.metrics;
    const secondMetrics = second.metrics;

    if (!firstMetrics || !secondMetrics) return null;

    return {
      firstComparisons: firstMetrics.totalComparisons,
      secondComparisons: secondMetrics.totalComparisons,
      comparisonDiff: secondMetrics.totalComparisons - firstMetrics.totalComparisons,
      
      firstTime: first.executionTime,
      secondTime: second.executionTime,
      timeDiff: second.executionTime - first.executionTime,
      
      firstMemory: firstMetrics.peakMemoryEstimate,
      secondMemory: secondMetrics.peakMemoryEstimate,
      memoryDiff: secondMetrics.peakMemoryEstimate - firstMetrics.peakMemoryEstimate,
      
      fasterTrace: firstMetrics.totalComparisons <= secondMetrics.totalComparisons ? 0 : 1,
    };
  }, [traces]);

  if (traces.length === 0) {
    return (
      <div className={`${isDarkMode ? 'bg-slate-800/50 text-slate-100' : 'bg-slate-50 text-slate-900'} border border-slate-200 dark:border-slate-700 rounded-lg p-6 text-center`}>
        <Zap size={32} className="mx-auto mb-3 opacity-30" />
        <p className="text-sm text-slate-500 dark:text-slate-400">
          No comparison traces. Run code with different inputs to compare.
        </p>
      </div>
    );
  }

  return (
    <div className={`${isDarkMode ? 'bg-slate-800/50 text-slate-100' : 'bg-slate-50 text-slate-900'} border border-slate-200 dark:border-slate-700 rounded-lg overflow-hidden`}>
      {/* Header */}
      <div className="p-4 border-b border-slate-200 dark:border-slate-700">
        <h3 className="text-xs font-bold uppercase tracking-wide text-slate-700 dark:text-slate-300 flex items-center gap-2">
          <ArrowRight size={14} className="text-brand-500" />
          Execution Comparison {traces.length > 0 && `(${traces.length} trace${traces.length !== 1 ? 's' : ''})`}
        </h3>
      </div>

      <div className="p-4 space-y-4">
        {/* Trace Cards */}
        <div className="grid grid-cols-1 gap-3 max-h-60 overflow-y-auto">
          {traces.map((trace, idx) => (
            <div
              key={trace.id}
              onClick={() => onSelectTrace(selectedIndex === idx ? null : idx)}
              className={`p-3 rounded-lg cursor-pointer border transition-all ${
                selectedIndex === idx
                  ? `${isDarkMode ? 'bg-brand-900/30 border-brand-500' : 'bg-brand-50 border-brand-400'} ring-2 ring-brand-500/50`
                  : `${isDarkMode ? 'bg-slate-700/30 border-slate-600 hover:bg-slate-700/50' : 'bg-white border-slate-200 hover:bg-slate-100'}`
              }`}
            >
              <div className="flex justify-between items-start mb-2">
                <div className="flex-1">
                  <p className="text-xs font-mono text-slate-500 dark:text-slate-400 truncate">
                    Input: {JSON.stringify(trace.input).substring(0, 40)}
                    {JSON.stringify(trace.input).length > 40 ? '...' : ''}
                  </p>
                  <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">
                    {trace.totalSteps} steps
                  </p>
                </div>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onRemoveTrace(idx);
                  }}
                  className="text-slate-400 hover:text-red-500 transition-colors"
                  title="Remove trace"
                >
                  <X size={14} />
                </button>
              </div>

              {/* Metrics Summary */}
              {trace.metrics && (
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="flex justify-between p-1.5 bg-slate-900/20 dark:bg-slate-800/50 rounded">
                    <span className="text-slate-600 dark:text-slate-400">Ops</span>
                    <span className="font-mono font-bold text-slate-900 dark:text-white">
                      {trace.metrics.totalComparisons}
                    </span>
                  </div>
                  <div className="flex justify-between p-1.5 bg-slate-900/20 dark:bg-slate-800/50 rounded">
                    <span className="text-slate-600 dark:text-slate-400">Time</span>
                    <span className="font-mono font-bold text-slate-900 dark:text-white">
                      {trace.executionTime}ms
                    </span>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Comparison Analysis */}
        {traces.length >= 2 && comparisonStats && (
          <>
            <div className="h-px bg-slate-200 dark:bg-slate-700" />

            <div className="bg-gradient-to-r from-slate-900/10 to-slate-900/5 dark:from-slate-900/50 dark:to-slate-900/30 p-3 rounded-lg border border-slate-200 dark:border-slate-700">
              <h4 className="text-xs font-bold uppercase tracking-wide text-slate-700 dark:text-slate-300 mb-2">
                Side-by-Side Metrics
              </h4>

              {/* Comparison Table */}
              <div className="space-y-2 text-xs">
                <div className="grid grid-cols-3 gap-2">
                  <div />
                  <div className="font-mono text-center font-bold text-slate-700 dark:text-slate-300">
                    Trace 1
                  </div>
                  <div className="font-mono text-center font-bold text-slate-700 dark:text-slate-300">
                    Trace 2
                  </div>
                </div>

                {/* Operations */}
                <div className="grid grid-cols-3 gap-2 items-center p-2 bg-slate-100 dark:bg-slate-800/50 rounded">
                  <span className="text-slate-600 dark:text-slate-400">Operations</span>
                  <span className="font-mono text-center text-slate-900 dark:text-white">
                    {comparisonStats.firstComparisons}
                  </span>
                  <span className={`font-mono text-center font-bold ${
                    comparisonStats.comparisonDiff < 0 ? 'text-green-600 dark:text-green-400' :
                    comparisonStats.comparisonDiff > 0 ? 'text-red-600 dark:text-red-400' :
                    'text-slate-600 dark:text-slate-400'
                  }`}>
                    {comparisonStats.secondComparisons}
                    {comparisonStats.comparisonDiff !== 0 && (
                      <span className="text-[10px] ml-1">
                        ({comparisonStats.comparisonDiff > 0 ? '+' : ''}{comparisonStats.comparisonDiff})
                      </span>
                    )}
                  </span>
                </div>

                {/* Execution Time */}
                <div className="grid grid-cols-3 gap-2 items-center p-2 bg-slate-100 dark:bg-slate-800/50 rounded">
                  <span className="text-slate-600 dark:text-slate-400">Execution</span>
                  <span className="font-mono text-center text-slate-900 dark:text-white">
                    {comparisonStats.firstTime}ms
                  </span>
                  <span className={`font-mono text-center font-bold ${
                    comparisonStats.timeDiff < 0 ? 'text-green-600 dark:text-green-400' :
                    comparisonStats.timeDiff > 0 ? 'text-red-600 dark:text-red-400' :
                    'text-slate-600 dark:text-slate-400'
                  }`}>
                    {comparisonStats.secondTime}ms
                    {comparisonStats.timeDiff !== 0 && (
                      <span className="text-[10px] ml-1">
                        ({comparisonStats.timeDiff > 0 ? '+' : ''}{comparisonStats.timeDiff}ms)
                      </span>
                    )}
                  </span>
                </div>

                {/* Memory */}
                <div className="grid grid-cols-3 gap-2 items-center p-2 bg-slate-100 dark:bg-slate-800/50 rounded">
                  <span className="text-slate-600 dark:text-slate-400">Memory</span>
                  <span className="font-mono text-center text-slate-900 dark:text-white text-[11px]">
                    {(comparisonStats.firstMemory / 1024).toFixed(1)}KB
                  </span>
                  <span className={`font-mono text-center font-bold text-[11px] ${
                    comparisonStats.memoryDiff < 0 ? 'text-green-600 dark:text-green-400' :
                    comparisonStats.memoryDiff > 0 ? 'text-red-600 dark:text-red-400' :
                    'text-slate-600 dark:text-slate-400'
                  }`}>
                    {(comparisonStats.secondMemory / 1024).toFixed(1)}KB
                    {comparisonStats.memoryDiff !== 0 && (
                      <span className="text-[9px] ml-1">
                        ({comparisonStats.memoryDiff > 0 ? '+' : ''}{(comparisonStats.memoryDiff / 1024).toFixed(1)}KB)
                      </span>
                    )}
                  </span>
                </div>
              </div>

              {/* Winner Badge */}
              <div className="mt-3 p-2 bg-brand-100 dark:bg-brand-900/30 rounded border border-brand-200 dark:border-brand-800">
                <p className="text-xs text-brand-700 dark:text-brand-400 text-center font-medium">
                  ✨ Trace {comparisonStats.fasterTrace + 1} is more efficient
                </p>
              </div>
            </div>
          </>
        )}

        {/* Tips */}
        {traces.length === 1 && (
          <div className={`p-3 rounded-lg border ${isDarkMode ? 'bg-slate-900/20 border-slate-700' : 'bg-slate-100 border-slate-200'}`}>
            <p className="text-xs text-slate-600 dark:text-slate-400 text-center">
              Run another input to enable side-by-side comparison
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default ComparisonView;
