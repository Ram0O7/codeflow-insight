import React, { useMemo } from 'react';
import { BarChart3, Zap, Database, Activity } from 'lucide-react';
import { PerformanceMetrics, ExecutionStep } from '../types';

interface PerformanceMetricsPanelProps {
  metrics?: PerformanceMetrics;
  steps?: ExecutionStep[];
  isDarkMode: boolean;
}

const PerformanceMetricsPanel: React.FC<PerformanceMetricsPanelProps> = ({
  metrics,
  steps = [],
  isDarkMode
}) => {
  // Calculate per-step averages
  const perStepAverages = useMemo(() => {
    if (!steps || steps.length === 0) {
      return {
        avgComparisons: 0,
        avgSwaps: 0,
        avgAssignments: 0,
        avgFunctionCalls: 0,
        avgArrayAccesses: 0,
      };
    }

    const totals = steps.reduce(
      (acc, step) => ({
        comparisons: acc.comparisons + (step.metrics?.comparisons || 0),
        swaps: acc.swaps + (step.metrics?.swaps || 0),
        assignments: acc.assignments + (step.metrics?.assignments || 0),
        functionCalls: acc.functionCalls + (step.metrics?.functionCalls || 0),
        arrayAccesses: acc.arrayAccesses + (step.metrics?.arrayAccesses || 0),
      }),
      { comparisons: 0, swaps: 0, assignments: 0, functionCalls: 0, arrayAccesses: 0 }
    );

    return {
      avgComparisons: Math.round(totals.comparisons / steps.length),
      avgSwaps: Math.round(totals.swaps / steps.length),
      avgAssignments: Math.round(totals.assignments / steps.length),
      avgFunctionCalls: Math.round(totals.functionCalls / steps.length),
      avgArrayAccesses: Math.round(totals.arrayAccesses / steps.length),
    };
  }, [steps]);

  if (!metrics) {
    return (
      <div className="p-6 text-slate-400 dark:text-slate-500 text-center">
        <BarChart3 size={32} className="mx-auto mb-3 opacity-50" />
        <p className="text-sm">No metrics available</p>
      </div>
    );
  }

  const formatBytes = (bytes: number): string => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  // Metric cards with icons and colors
  const metricCards = [
    {
      label: 'Comparisons',
      value: metrics.totalComparisons,
      icon: Zap,
      color: 'from-blue-500 to-blue-600',
      bgColor: 'bg-blue-50 dark:bg-blue-900/10',
      textColor: 'text-blue-700 dark:text-blue-400',
    },
    {
      label: 'Swaps',
      value: metrics.totalSwaps,
      icon: Activity,
      color: 'from-purple-500 to-purple-600',
      bgColor: 'bg-purple-50 dark:bg-purple-900/10',
      textColor: 'text-purple-700 dark:text-purple-400',
    },
    {
      label: 'Assignments',
      value: metrics.totalAssignments,
      icon: Database,
      color: 'from-green-500 to-green-600',
      bgColor: 'bg-green-50 dark:bg-green-900/10',
      textColor: 'text-green-700 dark:text-green-400',
    },
    {
      label: 'Function Calls',
      value: metrics.totalFunctionCalls,
      icon: Zap,
      color: 'from-orange-500 to-orange-600',
      bgColor: 'bg-orange-50 dark:bg-orange-900/10',
      textColor: 'text-orange-700 dark:text-orange-400',
    },
    {
      label: 'Array Accesses',
      value: metrics.totalArrayAccesses,
      icon: Database,
      color: 'from-pink-500 to-pink-600',
      bgColor: 'bg-pink-50 dark:bg-pink-900/10',
      textColor: 'text-pink-700 dark:text-pink-400',
    },
  ];

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center gap-2 mb-6">
        <BarChart3 className="text-brand-500" size={20} />
        <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
          Performance Metrics
        </h3>
      </div>

      {/* Operation Counters Grid */}
      <div className="grid grid-cols-2 gap-3">
        {metricCards.map((card, idx) => {
          const Icon = card.icon;
          return (
            <div
              key={idx}
              className={`${card.bgColor} rounded-lg p-3 border border-slate-200 dark:border-slate-700`}
            >
              <div className="flex items-start justify-between mb-2">
                <span className={`text-xs font-bold uppercase tracking-wide ${card.textColor}`}>
                  {card.label}
                </span>
                <Icon size={14} className={card.textColor} />
              </div>
              <div className={`text-lg font-bold ${card.textColor}`}>
                {card.value}
              </div>
            </div>
          );
        })}
      </div>

      <div className="h-px bg-slate-200 dark:bg-slate-700" />

      {/* Memory Usage */}
      <div className="bg-slate-50 dark:bg-slate-800/50 rounded-lg p-4 border border-slate-200 dark:border-slate-700">
        <h4 className="text-xs font-bold uppercase tracking-wide text-slate-700 dark:text-slate-300 mb-3">
          Memory Usage
        </h4>
        <div className="space-y-3">
          <div className="flex justify-between items-center">
            <span className="text-xs text-slate-600 dark:text-slate-400">Peak Memory</span>
            <span className="font-mono text-sm font-bold text-slate-900 dark:text-white">
              {formatBytes(metrics.peakMemoryEstimate)}
            </span>
          </div>
          {/* Simple memory bar */}
          <div className="w-full h-2 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-cyan-500 to-blue-500 rounded-full"
              style={{
                width: `${Math.min((metrics.peakMemoryEstimate / (1024 * 1024)) * 100, 100)}%`,
              }}
            />
          </div>
          <div className="flex justify-between items-center text-xs text-slate-500 dark:text-slate-400">
            <span>0 B</span>
            <span>1 MB (cap)</span>
          </div>
        </div>
      </div>

      {/* Average per Step */}
      <div className="bg-slate-50 dark:bg-slate-800/50 rounded-lg p-4 border border-slate-200 dark:border-slate-700">
        <h4 className="text-xs font-bold uppercase tracking-wide text-slate-700 dark:text-slate-300 mb-3">
          Per-Step Averages
        </h4>
        <div className="grid grid-cols-2 gap-2 text-xs">
          <div className="flex justify-between">
            <span className="text-slate-600 dark:text-slate-400">Comparisons/step</span>
            <span className="font-mono font-bold text-slate-900 dark:text-white">
              {perStepAverages.avgComparisons}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-600 dark:text-slate-400">Swaps/step</span>
            <span className="font-mono font-bold text-slate-900 dark:text-white">
              {perStepAverages.avgSwaps}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-600 dark:text-slate-400">Assignments/step</span>
            <span className="font-mono font-bold text-slate-900 dark:text-white">
              {perStepAverages.avgAssignments}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-600 dark:text-slate-400">Calls/step</span>
            <span className="font-mono font-bold text-slate-900 dark:text-white">
              {perStepAverages.avgFunctionCalls}
            </span>
          </div>
        </div>
      </div>

      {/* Average Memory Per Step */}
      <div className="bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-800/50 dark:to-slate-900/50 rounded-lg p-4 border border-slate-200 dark:border-slate-700">
        <div className="flex justify-between items-center">
          <span className="text-xs font-bold uppercase tracking-wide text-slate-700 dark:text-slate-300">
            Avg Memory/Step
          </span>
          <span className="font-mono text-sm font-bold bg-gradient-to-r from-cyan-500 to-blue-500 bg-clip-text text-transparent">
            {formatBytes(metrics.averageMemoryPerStep)}
          </span>
        </div>
      </div>
    </div>
  );
};

export default PerformanceMetricsPanel;
