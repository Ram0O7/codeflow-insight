import React, { useState } from 'react';
import { X, Plus, Power, AlertCircle, Trash2 } from 'lucide-react';
import { Breakpoint } from '../types';

interface BreakpointManagerProps {
  breakpoints: Breakpoint[];
  onAddBreakpoint: (breakpoint: Breakpoint) => void;
  onRemoveBreakpoint: (id: string) => void;
  onToggleBreakpoint: (id: string) => void;
  isDarkMode: boolean;
  codeLines?: number;
}

const BreakpointManager: React.FC<BreakpointManagerProps> = ({
  breakpoints,
  onAddBreakpoint,
  onRemoveBreakpoint,
  onToggleBreakpoint,
  isDarkMode,
  codeLines = 100,
}) => {
  const [isExpanded, setIsExpanded] = useState(true);
  const [breakpointType, setBreakpointType] = useState<'line' | 'variable' | 'operation'>('line');
  const [breakpointTarget, setBreakpointTarget] = useState<string>('');

  const handleAddBreakpoint = () => {
    if (!breakpointTarget.trim()) return;

    let target: string | number = breakpointTarget;
    if (breakpointType === 'line') {
      target = parseInt(breakpointTarget, 10);
      if (isNaN(target) || target < 1 || target > codeLines) {
        alert(`Line number must be between 1 and ${codeLines}`);
        return;
      }
    }

    const newBreakpoint: Breakpoint = {
      id: `bp_${Date.now()}`,
      type: breakpointType,
      target,
      enabled: true,
    };

    onAddBreakpoint(newBreakpoint);
    setBreakpointTarget('');
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleAddBreakpoint();
    }
  };

  const getBreakpointIcon = (type: 'line' | 'variable' | 'operation') => {
    switch (type) {
      case 'line':
        return '●';
      case 'variable':
        return '○';
      case 'operation':
        return '◇';
      default:
        return '●';
    }
  };

  const getBreakpointColor = (type: 'line' | 'variable' | 'operation') => {
    switch (type) {
      case 'line':
        return 'text-red-500';
      case 'variable':
        return 'text-blue-500';
      case 'operation':
        return 'text-purple-500';
      default:
        return 'text-slate-500';
    }
  };

  return (
    <div className={`${isDarkMode ? 'bg-slate-800/50 text-slate-100' : 'bg-slate-50 text-slate-900'} border border-slate-200 dark:border-slate-700 rounded-lg`}>
      <div
        className="flex items-center justify-between p-3 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-700/50 transition-colors"
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <h3 className="text-xs font-bold uppercase tracking-wide text-slate-700 dark:text-slate-300 flex items-center gap-2">
          <AlertCircle size={14} className="text-brand-500" />
          Breakpoints {breakpoints.length > 0 && `(${breakpoints.length})`}
        </h3>
        <span className={`transform transition-transform ${isExpanded ? 'rotate-180' : ''}`}>
          ▼
        </span>
      </div>

      {isExpanded && (
        <>
          <div className="border-t border-slate-200 dark:border-slate-700 p-3 space-y-3">
            {/* Add Breakpoint Form */}
            <div className="space-y-2">
              <div className="flex gap-2">
                <select
                  value={breakpointType}
                  onChange={(e) => setBreakpointType(e.target.value as any)}
                  className={`flex-1 px-2 py-1 text-xs rounded border ${
                    isDarkMode
                      ? 'bg-slate-700 border-slate-600 text-slate-100'
                      : 'bg-white border-slate-300 text-slate-900'
                  } focus:outline-none focus:ring-2 focus:ring-brand-500`}
                >
                  <option value="line">Line</option>
                  <option value="variable">Variable</option>
                  <option value="operation">Operation</option>
                </select>
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder={
                    breakpointType === 'line' ? 'e.g., 5' : 'e.g., count, x > 10'
                  }
                  value={breakpointTarget}
                  onChange={(e) => setBreakpointTarget(e.target.value)}
                  onKeyPress={handleKeyPress}
                  className={`flex-1 px-2 py-1 text-xs rounded border ${
                    isDarkMode
                      ? 'bg-slate-700 border-slate-600 text-slate-100 placeholder-slate-500'
                      : 'bg-white border-slate-300 text-slate-900 placeholder-slate-400'
                  } focus:outline-none focus:ring-2 focus:ring-brand-500`}
                />
                <button
                  onClick={handleAddBreakpoint}
                  className="px-2 py-1 bg-brand-600 hover:bg-brand-500 text-white rounded text-xs font-medium transition-colors flex items-center gap-1"
                >
                  <Plus size={12} />
                  Add
                </button>
              </div>
            </div>

            {/* Breakpoints List */}
            {breakpoints.length > 0 ? (
              <div className="space-y-1 max-h-48 overflow-y-auto">
                {breakpoints.map((bp) => (
                  <div
                    key={bp.id}
                    className={`flex items-center gap-2 p-2 rounded text-xs ${
                      bp.enabled
                        ? isDarkMode
                          ? 'bg-slate-700/50 hover:bg-slate-700'
                          : 'bg-slate-100 hover:bg-slate-200'
                        : isDarkMode
                        ? 'bg-slate-900/30 opacity-50'
                        : 'bg-slate-200/50 opacity-50'
                    } transition-colors group`}
                  >
                    <button
                      onClick={() => onToggleBreakpoint(bp.id)}
                      className={`flex items-center gap-1 flex-1 text-left`}
                    >
                      <span className={`${getBreakpointColor(bp.type)} text-lg leading-none`}>
                        {getBreakpointIcon(bp.type)}
                      </span>
                      <span className="font-mono text-slate-600 dark:text-slate-400">
                        {bp.type === 'line' ? `Line ${bp.target}` : String(bp.target)}
                      </span>
                      <span className={`text-[10px] px-1.5 py-0.5 rounded uppercase tracking-wider font-bold ${
                        bp.type === 'line' ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400' :
                        bp.type === 'variable' ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400' :
                        'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400'
                      }`}>
                        {bp.type}
                      </span>
                    </button>
                    <button
                      onClick={() => onRemoveBreakpoint(bp.id)}
                      className="p-1 opacity-0 group-hover:opacity-100 text-slate-500 hover:text-red-500 transition-all"
                      title="Remove breakpoint"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-4 text-slate-400 dark:text-slate-500 text-xs">
                <AlertCircle size={16} className="mx-auto mb-1 opacity-50" />
                <p>No breakpoints set</p>
              </div>
            )}
          </div>

          {/* Clear All Button */}
          {breakpoints.length > 0 && (
            <div className="border-t border-slate-200 dark:border-slate-700 p-2">
              <button
                onClick={() => {
                  breakpoints.forEach((bp) => onRemoveBreakpoint(bp.id));
                }}
                className="w-full px-2 py-1 text-xs text-slate-500 dark:text-slate-400 hover:text-red-500 dark:hover:text-red-400 border border-slate-300 dark:border-slate-600 rounded transition-colors text-center"
              >
                Clear All
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default BreakpointManager;
