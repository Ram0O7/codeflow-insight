import React, { useState, useRef, useEffect } from 'react';
import { AppMode } from '../types';
import { Play, Eraser, Code2, Sparkles } from 'lucide-react';
import Editor from 'react-simple-code-editor';
import Prism from 'prismjs';

interface InputPanelProps {
  mode: AppMode;
  inputValue: string;
  setInputValue: (val: string) => void;
  onAnalyze: () => void;
  isLoading: boolean;
  isDarkMode: boolean;
  highlightedLines?: number[]; // New prop for lines to highlight
  onLineSelect?: (lineNumber: number) => void; // New prop to notify parent of cursor change
}

const InputPanel: React.FC<InputPanelProps> = ({ 
  mode, 
  inputValue, 
  setInputValue, 
  onAnalyze, 
  isLoading, 
  isDarkMode,
  highlightedLines = [],
  onLineSelect
}) => {
  
  const LINE_HEIGHT = 24; // Fixed line height for calculations
  const [currentLine, setCurrentLine] = useState<number | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (inputValue.trim()) {
      onAnalyze();
    }
  };

  const highlightCode = (code: string) => {
    const grammar = Prism.languages.javascript || Prism.languages.clike;
    if (grammar) {
      return Prism.highlight(code, grammar, 'javascript');
    }
    return code.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;");
  };

  // Handle cursor movement / clicks to determine current line
  const handleCursorActivity = (e: React.MouseEvent | React.KeyboardEvent | any) => {
    if (mode !== AppMode.EXPLAINER && !onLineSelect) return;
    
    // We can find the active line by checking selectionStart on the textarea
    // The Editor component renders a textarea with class 'npm__react-simple-code-editor__textarea'
    const textarea = e.target as HTMLTextAreaElement;
    if (textarea.tagName === 'TEXTAREA') {
        const cursorPosition = textarea.selectionStart;
        const textUpToCursor = textarea.value.substring(0, cursorPosition);
        const lineNumber = textUpToCursor.split('\n').length;
        
        if (lineNumber !== currentLine) {
            setCurrentLine(lineNumber);
            if (onLineSelect) {
                onLineSelect(lineNumber);
            }
        }
    }
  };

  return (
    <div className="flex flex-col h-full bg-white dark:bg-slate-900 border-r-0 md:border-r border-slate-200 dark:border-slate-800">
      <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex justify-between items-center bg-white/50 dark:bg-slate-900/50 backdrop-blur">
        <h2 className="text-sm font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-2">
          {mode === AppMode.EXPLAINER ? <Code2 size={16} /> : <Sparkles size={16} />}
          {mode === AppMode.EXPLAINER ? 'Input Code' : 'Enter Prompt'}
        </h2>
        <div className="flex gap-2">
            <button 
            onClick={() => setInputValue('')}
            className="text-slate-400 hover:text-slate-600 dark:text-slate-500 dark:hover:text-slate-300 transition-colors"
            title="Clear Input"
            >
            <Eraser size={16} />
            </button>
        </div>
      </div>
      
      <form onSubmit={handleSubmit} className="flex-1 flex flex-col p-4 gap-4 overflow-hidden">
        {mode === AppMode.EXPLAINER ? (
          <div className="flex-1 border border-slate-200 dark:border-slate-700 rounded-lg bg-slate-50 dark:bg-slate-800/50 focus-within:ring-2 focus-within:ring-brand-500 relative overflow-hidden flex flex-col transition-colors group">
             
             <div className="flex-1 overflow-auto custom-scrollbar relative">
                
                {/* Highlight Layer */}
                <div className="absolute top-0 left-0 w-full pointer-events-none z-0" style={{ padding: '16px' }}>
                    {highlightedLines.map((line) => (
                        <div 
                            key={line}
                            className="w-full bg-brand-100/50 dark:bg-brand-900/30 border-l-2 border-brand-500 absolute left-0 transition-all duration-300"
                            style={{
                                top: (line - 1) * LINE_HEIGHT + 16, // +16 for padding
                                height: LINE_HEIGHT,
                                width: '100%'
                            }}
                        />
                    ))}
                </div>

                <div 
                    className="relative z-10 min-h-full"
                    onClick={handleCursorActivity}
                    onKeyUp={handleCursorActivity}
                >
                    <Editor
                    value={inputValue}
                    onValueChange={setInputValue}
                    highlight={highlightCode}
                    padding={16}
                    className={`code-editor font-mono text-sm ${!isDarkMode ? 'text-slate-800' : 'text-slate-200'}`}
                    style={{
                        fontFamily: '"JetBrains Mono", monospace',
                        fontSize: 14,
                        lineHeight: `${LINE_HEIGHT}px`,
                        backgroundColor: 'transparent',
                        minHeight: '100%',
                    }}
                    textareaClassName="focus:outline-none"
                    placeholder="// Paste your function or class here..."
                    />
                </div>
                <style>{`
                  .code-editor {
                    min-width: 100%;
                    display: inline-block !important; 
                  }
                  .code-editor textarea, .code-editor pre {
                    white-space: pre !important;
                    overflow: hidden !important; 
                  }
                `}</style>
             </div>
          </div>
        ) : (
          <textarea
            className="flex-1 bg-slate-50 dark:bg-slate-800/50 text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-lg p-4 font-mono text-sm resize-none focus:outline-none focus:ring-2 focus:ring-brand-500 placeholder-slate-400 dark:placeholder-slate-500 transition-colors"
            placeholder="Write a prompt (e.g., 'Create a React component that fetches users from an API')..."
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            spellCheck={false}
          />
        )}
        
        <button
          type="submit"
          disabled={isLoading || !inputValue.trim()}
          className={`
            flex items-center justify-center gap-2 py-3 px-4 rounded-lg font-semibold transition-all shrink-0
            ${isLoading || !inputValue.trim() 
              ? 'bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 cursor-not-allowed' 
              : 'bg-brand-600 hover:bg-brand-500 text-white shadow-lg shadow-brand-900/20 active:translate-y-0.5'}
          `}
        >
          {isLoading ? (
            <>
              <div className="w-4 h-4 border-2 border-slate-400 dark:border-white/30 border-t-slate-600 dark:border-t-white rounded-full animate-spin" />
              <span>Analyzing...</span>
            </>
          ) : (
            <>
              <Play size={18} fill="currentColor" />
              <span>{mode === AppMode.EXPLAINER ? 'Explain Code' : 'Generate'}</span>
            </>
          )}
        </button>
      </form>
    </div>
  );
};

export default InputPanel;