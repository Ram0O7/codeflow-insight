import React, { useState, useMemo } from 'react';
import { Play, ChevronDown, Plus, X } from 'lucide-react';
import { useSimulationStore } from '../store/simulationStore';
import { generateInputSuggestions } from '../services/executionEngine';
import { EdgeCase } from '../types';

interface InputSelectorProps {
  code: string;
  codeVariations: any[];
  edgeCases?: EdgeCase[];
  nodeMapping?: any[];
  isDarkMode?: boolean;
  onSimulationStart?: () => void;
}

const InputSelector: React.FC<InputSelectorProps> = ({
  code,
  codeVariations,
  edgeCases = [],
  nodeMapping = [],
  isDarkMode = true,
  onSimulationStart,
}) => {
  const [selectedInput, setSelectedInput] = useState<any>(null);
  const [customInput, setCustomInput] = useState('');
  const [isExpanded, setIsExpanded] = useState(false);
  const [inputError, setInputError] = useState<string | null>(null);

  const { generateTrace } = useSimulationStore();

  const suggestions = useMemo(
    () => generateInputSuggestions(edgeCases),
    [edgeCases]
  );

  const handleSelectSuggestion = (input: any) => {
    setSelectedInput(input);
    setCustomInput('');
    setInputError(null);
  };

  const handleCustomInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setCustomInput(e.target.value);
    setSelectedInput(null);
    setInputError(null);
  };

  const parseCustomInput = (): any => {
    const trimmed = customInput.trim();
    if (!trimmed) return null;

    try {
      // Try JSON parse first
      return JSON.parse(trimmed);
    } catch {
      // Try evaluating as JavaScript (number, boolean, etc.)
      if (/^\d+$/.test(trimmed)) return parseInt(trimmed, 10);
      if (/^\d+\.\d+$/.test(trimmed)) return parseFloat(trimmed);
      if (trimmed === 'true') return true;
      if (trimmed === 'false') return false;
      if (trimmed === 'null') return null;
      if (trimmed === 'undefined') return undefined;
      
      // Return as string if all else fails
      return trimmed;
    }
  };

  const handleRunSimulation = async () => {
    try {
      setInputError(null);
      const input = customInput.trim() ? parseCustomInput() : selectedInput;

      // Allow falsy values like 0, false, "", but not undefined/null when nothing selected
      if (input === undefined && selectedInput === null && !customInput.trim()) {
        setInputError('Please select or enter a valid input');
        return;
      }

      console.log('Running simulation with input:', input, 'code:', code.substring(0, 50));
      onSimulationStart?.();
      await generateTrace(code, input, nodeMapping);
    } catch (error) {
      console.error('Simulation error:', error);
      setInputError(
        error instanceof Error ? error.message : 'Failed to run simulation'
      );
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800">
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full px-4 py-3 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
      >
        <div className="flex items-center gap-2">
          <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300">
            Test Execution
          </h3>
          {selectedInput !== null || customInput ? (
            <span className="px-2 py-0.5 bg-brand-100 dark:bg-brand-900/30 text-brand-700 dark:text-brand-400 text-xs rounded font-mono">
              Ready
            </span>
          ) : (
            <span className="px-2 py-0.5 bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 text-xs rounded">
              No input
            </span>
          )}
        </div>
        <ChevronDown
          size={18}
          className={`text-slate-500 transition-transform ${
            isExpanded ? 'rotate-180' : ''
          }`}
        />
      </button>

      {isExpanded && (
        <div className="p-4 border-t border-slate-200 dark:border-slate-800 space-y-4">
          {/* Suggested inputs */}
          {suggestions.length > 0 && (
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wide">
                Suggested Inputs
              </label>
              <div className="grid grid-cols-2 gap-2">
                {suggestions.map((suggestion, idx) => (
                  <button
                    key={idx}
                    onClick={() => handleSelectSuggestion(suggestion.value)}
                    className={`p-2 rounded-lg border-2 text-left text-xs transition-colors ${
                      selectedInput === suggestion.value
                        ? 'border-brand-500 bg-brand-50 dark:bg-brand-900/20 text-brand-700 dark:text-brand-400'
                        : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <div className="font-semibold">{suggestion.label}</div>
                    <div className="text-slate-500 dark:text-slate-400 text-[11px]">
                      {suggestion.description}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Custom input */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wide">
              Custom Input (JSON or value)
            </label>
            <textarea
              value={customInput}
              onChange={handleCustomInputChange}
              placeholder="Enter JSON array, object, or value&#10;Examples:&#10;[1, 2, 3]&#10;{&quot;key&quot;: &quot;value&quot;}&#10;42&#10;&quot;hello&quot;"
              className="w-full h-24 p-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded text-xs font-mono text-slate-700 dark:text-slate-200 resize-none focus:outline-none focus:ring-2 focus:ring-brand-500 placeholder-slate-400 dark:placeholder-slate-500"
            />
          </div>

          {/* Error message */}
          {inputError && (
            <div className="p-2 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded">
              <p className="text-xs text-red-700 dark:text-red-400">{inputError}</p>
            </div>
          )}

          {/* Input preview */}
          {(selectedInput !== null || customInput) && (
            <div className="p-2 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded">
              <p className="text-xs text-slate-600 dark:text-slate-400 mb-1">
                Input Preview:
              </p>
              <div className="text-xs font-mono text-slate-700 dark:text-slate-300 overflow-auto max-h-12">
                {JSON.stringify(customInput ? parseCustomInput() : selectedInput)}
              </div>
            </div>
          )}

          {/* Run button */}
          <button
            onClick={handleRunSimulation}
            disabled={selectedInput === null && !customInput}
            className="w-full py-2 px-4 bg-brand-600 hover:bg-brand-500 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg font-medium text-sm flex items-center justify-center gap-2 transition-colors"
          >
            <Play size={16} fill="currentColor" />
            Run Simulation
          </button>
        </div>
      )}
    </div>
  );
};

export default InputSelector;
