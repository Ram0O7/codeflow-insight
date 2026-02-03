import React from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { useSimulationStore } from '../store/simulationStore';

interface StateInspectorProps {
  isDarkMode?: boolean;
}

const StateInspector: React.FC<StateInspectorProps> = ({ isDarkMode = true }) => {
  const { trace, currentStep } = useSimulationStore();
  const [expandedVars, setExpandedVars] = React.useState<Set<string>>(
    new Set()
  );

  if (!trace || currentStep >= trace.steps.length) {
    return (
      <div className="p-4 text-slate-400 text-center">
        <p className="text-sm">No step data available</p>
      </div>
    );
  }

  const step = trace.steps[currentStep];
  const variables = step.variables || {};

  const toggleVariable = (name: string) => {
    const newExpanded = new Set(expandedVars);
    if (newExpanded.has(name)) {
      newExpanded.delete(name);
    } else {
      newExpanded.add(name);
    }
    setExpandedVars(newExpanded);
  };

  const formatValue = (value: any): string => {
    if (value === null) return 'null';
    if (value === undefined) return 'undefined';
    if (typeof value === 'string') return `"${value}"`;
    if (typeof value === 'object') {
      return Array.isArray(value)
        ? `[${value.length} items]`
        : `{${Object.keys(value).length} keys}`;
    }
    return String(value);
  };

  const renderValue = (value: any, depth: number = 0): React.ReactNode => {
    if (depth > 3) return '...';

    if (value === null) return <span className="text-slate-400">null</span>;
    if (value === undefined) return <span className="text-slate-400">undefined</span>;
    if (typeof value === 'string')
      return <span className="text-green-600 dark:text-green-400">"{value}"</span>;
    if (typeof value === 'number')
      return <span className="text-blue-600 dark:text-blue-400">{value}</span>;
    if (typeof value === 'boolean')
      return <span className="text-purple-600 dark:text-purple-400">{String(value)}</span>;

    if (Array.isArray(value)) {
      return (
        <div className="ml-4 border-l border-slate-300 dark:border-slate-600 pl-2">
          <span className="text-slate-500 dark:text-slate-400">Array[{value.length}]</span>
          <div className="mt-1 space-y-1">
            {value.slice(0, 5).map((item, idx) => (
              <div key={idx} className="text-xs">
                <span className="text-slate-500 dark:text-slate-400">[{idx}]: </span>
                {renderValue(item, depth + 1)}
              </div>
            ))}
            {value.length > 5 && (
              <span className="text-slate-400 italic">... +{value.length - 5} more</span>
            )}
          </div>
        </div>
      );
    }

    if (typeof value === 'object') {
      const keys = Object.keys(value).slice(0, 5);
      return (
        <div className="ml-4 border-l border-slate-300 dark:border-slate-600 pl-2">
          <span className="text-slate-500 dark:text-slate-400">Object</span>
          <div className="mt-1 space-y-1">
            {keys.map((key) => (
              <div key={key} className="text-xs">
                <span className="text-slate-500 dark:text-slate-400">{key}: </span>
                {renderValue(value[key], depth + 1)}
              </div>
            ))}
            {Object.keys(value).length > 5 && (
              <span className="text-slate-400 italic">
                ... +{Object.keys(value).length - 5} more
              </span>
            )}
          </div>
        </div>
      );
    }

    return <span>{String(value)}</span>;
  };

  return (
    <div className="h-full flex flex-col overflow-hidden bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800">
      <div className="p-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50">
        <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300">
          State Inspector
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Step {currentStep + 1} / {trace.totalSteps}
        </p>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-2">
        {/* Step info */}
        <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded p-2">
          <p className="text-xs font-mono text-blue-700 dark:text-blue-300">
            {step.operation}
          </p>
          {step.nodeId && (
            <p className="text-xs text-blue-600 dark:text-blue-400 mt-1">
              Node: <span className="font-semibold">{step.nodeId}</span>
            </p>
          )}
        </div>

        {/* Variables */}
        <div className="space-y-1">
          {Object.entries(variables)
            .filter(([name]) => !name.startsWith('_'))
            .map(([name, value]) => (
              <div
                key={name}
                className="bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded p-2"
              >
                <button
                  onClick={() => toggleVariable(name)}
                  className="w-full flex items-center justify-between text-left"
                >
                  <span className="flex items-center gap-2 text-xs">
                    <span className="font-mono font-semibold text-slate-700 dark:text-slate-300">
                      {name}
                    </span>
                    <span className="text-slate-500 dark:text-slate-400">
                      {formatValue(value)}
                    </span>
                  </span>
                  {typeof value === 'object' && (
                    <span className="text-slate-400">
                      {expandedVars.has(name) ? (
                        <ChevronUp size={16} />
                      ) : (
                        <ChevronDown size={16} />
                      )}
                    </span>
                  )}
                </button>

                {expandedVars.has(name) && typeof value === 'object' && (
                  <div className="mt-2 text-xs">{renderValue(value)}</div>
                )}
              </div>
            ))}
        </div>

        {Object.keys(variables).length === 0 && (
          <p className="text-xs text-slate-400 italic">No variables captured</p>
        )}
      </div>

      {/* Return value */}
      {variables.__result !== undefined && (
        <div className="p-3 border-t border-slate-200 dark:border-slate-800 bg-green-50 dark:bg-green-900/20">
          <p className="text-xs font-semibold text-green-700 dark:text-green-300 mb-1">
            Return Value:
          </p>
          <div className="text-xs font-mono bg-white dark:bg-slate-900 p-2 rounded border border-green-200 dark:border-green-800 text-green-600 dark:text-green-400 overflow-x-auto max-h-16">
            {formatValue(variables.__result)}
          </div>
        </div>
      )}
    </div>
  );
};

export default StateInspector;
