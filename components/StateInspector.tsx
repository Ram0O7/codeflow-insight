import React, { useState } from 'react';
import { ChevronDown, ChevronUp, BarChart3, AlertCircle, ArrowRight } from 'lucide-react';
import { useSimulationStore } from '../store/simulationStore';
import PerformanceMetricsPanel from './PerformanceMetricsPanel';
import BreakpointManager from './BreakpointManager';
import ComparisonView from './ComparisonView';

interface StateInspectorProps {
  isDarkMode?: boolean;
}

type InspectorTab = 'variables' | 'metrics' | 'breakpoints' | 'comparison';

const StateInspector: React.FC<StateInspectorProps> = ({ isDarkMode = true }) => {
  const { 
    trace, 
    currentStep, 
    breakpoints,
    addBreakpoint,
    removeBreakpoint,
    toggleBreakpoint,
    comparisonTraces,
    selectedComparisonIndex,
    selectComparisonTrace,
    removeComparisonTrace,
  } = useSimulationStore();

  const [activeTab, setActiveTab] = useState<InspectorTab>('variables');
  const [expandedVars, setExpandedVars] = React.useState<Set<string>>(new Set());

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

  const renderVariablesTab = () => {
    return (
      <>
        <div className="flex-1 overflow-y-auto custom-scrollbar p-3 space-y-2">
          {/* Step info */}
          <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded p-2 text-xs">
            <p className="font-mono text-blue-700 dark:text-blue-300">{step.operation}</p>
            {step.nodeId && (
              <p className="text-blue-600 dark:text-blue-400 mt-1">
                Node: <span className="font-semibold">{step.nodeId}</span>
              </p>
            )}
          </div>

          {/* Variables */}
          {Object.entries(variables)
            .filter(([name]) => !name.startsWith('__'))
            .map(([name, value]) => (
              <div key={name} className="text-xs">
                <button
                  onClick={() => toggleVariable(name)}
                  className={`w-full text-left px-2 py-1 rounded transition-colors flex justify-between items-center ${
                    isDarkMode
                      ? 'hover:bg-slate-800'
                      : 'hover:bg-slate-100'
                  }`}
                >
                  <span className="font-mono">
                    <span className={isDarkMode ? 'text-slate-400' : 'text-slate-500'}>
                      {name}
                    </span>
                    {' = '}
                    <span className={isDarkMode ? 'text-blue-400' : 'text-blue-600'}>
                      {formatValue(value)}
                    </span>
                  </span>
                  {typeof value === 'object' && value !== null && (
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
                  <div className="mt-2 text-xs ml-2">{renderValue(value)}</div>
                )}
              </div>
            ))}

          {Object.entries(variables).filter(([name]) => !name.startsWith('__')).length === 0 && (
            <p className="text-xs text-slate-400 italic text-center py-4">No variables captured</p>
          )}
        </div>

        {/* Return value */}
        {variables.__result !== undefined && (
          <div className={`p-3 border-t ${isDarkMode ? 'border-slate-700 bg-green-900/20' : 'border-slate-200 bg-green-50'}`}>
            <p className={`text-xs font-semibold ${isDarkMode ? 'text-green-300' : 'text-green-700'} mb-1`}>
              Return Value:
            </p>
            <div className={`text-xs font-mono p-2 rounded border overflow-x-auto max-h-16 ${
              isDarkMode 
                ? 'bg-slate-900 border-green-800 text-green-400' 
                : 'bg-white border-green-200 text-green-600'
            }`}>
              {formatValue(variables.__result)}
            </div>
          </div>
        )}
      </>
    );
  };

  const renderTabContent = () => {
    switch (activeTab) {
      case 'metrics':
        return (
          <PerformanceMetricsPanel
            metrics={trace.metrics}
            steps={trace.steps}
            isDarkMode={isDarkMode || false}
          />
        );
      case 'breakpoints':
        return (
          <BreakpointManager
            breakpoints={breakpoints}
            onAddBreakpoint={addBreakpoint}
            onRemoveBreakpoint={removeBreakpoint}
            onToggleBreakpoint={toggleBreakpoint}
            isDarkMode={isDarkMode || false}
            codeLines={trace.code.split('\n').length}
          />
        );
      case 'comparison':
        return (
          <ComparisonView
            traces={comparisonTraces}
            selectedIndex={selectedComparisonIndex}
            onSelectTrace={selectComparisonTrace}
            onRemoveTrace={removeComparisonTrace}
            isDarkMode={isDarkMode || false}
          />
        );
      case 'variables':
      default:
        return renderVariablesTab();
    }
  };

  return (
    <div className={`h-full flex flex-col overflow-hidden ${isDarkMode ? 'bg-slate-900 text-slate-100' : 'bg-white text-slate-900'} border-l border-slate-200 dark:border-slate-800`}>
      {/* Tabs */}
      <div className={`flex border-b ${isDarkMode ? 'border-slate-800 bg-slate-800/50' : 'border-slate-200 bg-slate-50/50'} overflow-x-auto shrink-0`}>
        <button
          onClick={() => setActiveTab('variables')}
          className={`flex items-center gap-1.5 px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
            activeTab === 'variables'
              ? `${isDarkMode ? 'text-brand-400 border-b-2 border-brand-500' : 'text-brand-600 border-b-2 border-brand-500'}`
              : `${isDarkMode ? 'text-slate-400 hover:text-slate-300' : 'text-slate-600 hover:text-slate-900'}`
          }`}
        >
          <span>Variables</span>
          <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${
            activeTab === 'variables'
              ? `${isDarkMode ? 'bg-brand-900/30' : 'bg-brand-100'}`
              : `${isDarkMode ? 'bg-slate-700' : 'bg-slate-200'}`
          }`}>
            {Object.entries(step.variables || {}).filter(([name]) => !name.startsWith('__')).length}
          </span>
        </button>

        {trace.metrics && (
          <button
            onClick={() => setActiveTab('metrics')}
            className={`flex items-center gap-1.5 px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
              activeTab === 'metrics'
                ? `${isDarkMode ? 'text-brand-400 border-b-2 border-brand-500' : 'text-brand-600 border-b-2 border-brand-500'}`
                : `${isDarkMode ? 'text-slate-400 hover:text-slate-300' : 'text-slate-600 hover:text-slate-900'}`
            }`}
          >
            <BarChart3 size={14} />
            <span>Metrics</span>
          </button>
        )}

        <button
          onClick={() => setActiveTab('breakpoints')}
          className={`flex items-center gap-1.5 px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
            activeTab === 'breakpoints'
              ? `${isDarkMode ? 'text-brand-400 border-b-2 border-brand-500' : 'text-brand-600 border-b-2 border-brand-500'}`
              : `${isDarkMode ? 'text-slate-400 hover:text-slate-300' : 'text-slate-600 hover:text-slate-900'}`
          }`}
        >
          <AlertCircle size={14} />
          <span>Breakpoints</span>
          {breakpoints.length > 0 && (
            <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${
              activeTab === 'breakpoints'
                ? `${isDarkMode ? 'bg-brand-900/30' : 'bg-brand-100'}`
                : `${isDarkMode ? 'bg-red-900/30' : 'bg-red-100'}`
            }`}>
              {breakpoints.length}
            </span>
          )}
        </button>

        {comparisonTraces.length > 0 && (
          <button
            onClick={() => setActiveTab('comparison')}
            className={`flex items-center gap-1.5 px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
              activeTab === 'comparison'
                ? `${isDarkMode ? 'text-brand-400 border-b-2 border-brand-500' : 'text-brand-600 border-b-2 border-brand-500'}`
                : `${isDarkMode ? 'text-slate-400 hover:text-slate-300' : 'text-slate-600 hover:text-slate-900'}`
            }`}
          >
            <ArrowRight size={14} />
            <span>Compare</span>
            <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${
              activeTab === 'comparison'
                ? `${isDarkMode ? 'bg-brand-900/30' : 'bg-brand-100'}`
                : `${isDarkMode ? 'bg-slate-700' : 'bg-slate-200'}`
            }`}>
              {comparisonTraces.length}
            </span>
          </button>
        )}
      </div>

      {/* Tab Content */}
      <div className={`flex-1 overflow-hidden flex flex-col ${activeTab === 'variables' ? '' : 'overflow-y-auto'}`}>
        {renderTabContent()}
      </div>
    </div>
  );
};

export default StateInspector;
