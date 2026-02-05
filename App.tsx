import React, { useState, useEffect, Suspense, lazy } from 'react';
import { Activity, Play, Layers, Zap, Moon, Sun, History as HistoryIcon, Code2, ChevronDown } from 'lucide-react';
import InputPanel from './components/InputPanel';
import ResultPanel from './components/ResultPanel';
const FlowchartPanel = lazy(() => import('./components/FlowchartPanel'));
import HistorySidebar from './components/HistorySidebar';
import { AppMode, AnalysisResult, HistoryItem } from './types';
import { generateContent } from './services/geminiService';
import { getCachedResult, setCachedResult } from './utils/cache';
import { getHistory, addToHistory, clearHistory, deleteHistoryItem } from './utils/history';
import { useSimulationStore } from './store/simulationStore';

function App() {
  const [mode, setMode] = useState<AppMode>(AppMode.EXPLAINER);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isDarkMode, setIsDarkMode] = useState(true);
  const [inputValue, setInputValue] = useState('');
  const [activeNodeId, setActiveNodeId] = useState<string | null>(null);
  const [highlightedLines, setHighlightedLines] = useState<number[]>([]);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [historyItems, setHistoryItems] = useState<HistoryItem[]>([]);
  const [showSimulation, setShowSimulation] = useState(false);
  const [isInputExpanded, setIsInputExpanded] = useState(true);

  const { trace } = useSimulationStore();

  useEffect(() => {
    if (!process.env.API_KEY) {
      setError("Critical: API_KEY is missing from environment.");
    }
    (async () => {
      try {
        setHistoryItems(await getHistory());
      } catch (e) {
        console.error('Failed to load history', e);
      }
    })();
  }, []);

  const handleAnalyze = async (inputOverride?: string) => {
    const textToAnalyze = inputOverride || inputValue;
    if (!textToAnalyze.trim()) return;

    setError(null);
    setLoading(true);
    setActiveNodeId(null);
    setHighlightedLines([]);

    const cached = getCachedResult(textToAnalyze, mode);
    if (cached) {
      setResult(cached);
      setLoading(false);
      setShowSimulation(false);
      try {
        setHistoryItems(await addToHistory(textToAnalyze, mode, cached));
      } catch (e) {
        console.error('Failed to update history after cached result', e);
      }
      return;
    }

    try {
      const data = await generateContent(textToAnalyze, mode);
      
      if (!data.valid) {
        setError(data.error || "Invalid request");
        setResult(null);
        setShowSimulation(false);
      } else {
        setResult(data);
        setCachedResult(textToAnalyze, mode, data);
        setShowSimulation(false);
        try {
          setHistoryItems(await addToHistory(textToAnalyze, mode, data));
        } catch (e) {
          console.error('Failed to add to history', e);
        }
      }
    } catch (err: any) {
      setError(err.message || "An unexpected error occurred");
      setResult(null);
      setShowSimulation(false);
    } finally {
      setLoading(false);
    }
  };

  const handleAnalyzeVariation = (code: string) => {
    setInputValue(code);
    setMode(AppMode.EXPLAINER);
    handleAnalyze(code);
  };

  const toggleTheme = () => setIsDarkMode(!isDarkMode);

  const switchMode = (newMode: AppMode) => {
    if (newMode !== mode) {
      setMode(newMode);
      setInputValue('');
      setResult(null);
      setActiveNodeId(null);
      setHighlightedLines([]);
      setShowSimulation(false);
    }
  };

  const handleRestoreHistory = (item: HistoryItem) => {
      setInputValue(item.input);
      setMode(item.mode);
      setResult(item.result);
      setIsHistoryOpen(false);
      setError(null);
      setActiveNodeId(null);
      setHighlightedLines([]);
      setShowSimulation(false);
  };

  const handleClearHistory = async () => {
      await clearHistory();
      setHistoryItems([]);
  };

  const handleDeleteHistoryItem = async (id: string) => {
      const updated = await deleteHistoryItem(id);
      setHistoryItems(updated);
  };

  const handleNodeClick = (nodeId: string) => {
    setActiveNodeId(nodeId);
    if (result?.nodeMapping) {
        const mapping = result.nodeMapping.find(m => m.nodeId === nodeId);
        if (mapping && mapping.lines) {
            setHighlightedLines(mapping.lines);
        } else {
            setHighlightedLines([]);
        }
    }
  };

  const handleLineSelect = (lineNumber: number) => {
    if (result?.nodeMapping) {
        const mapping = result.nodeMapping.find(m => m.lines.includes(lineNumber));
        
        if (mapping) {
            setActiveNodeId(mapping.nodeId);
            setHighlightedLines(mapping.lines);
        } else {
            setActiveNodeId(null);
            setHighlightedLines([]);
        }
    }
  };

  return (
    <div className={isDarkMode ? 'dark' : ''}>
      <div className="flex flex-col min-h-screen md:h-screen bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-200 transition-colors duration-300 overflow-auto md:overflow-hidden relative">
        
        <HistorySidebar 
            isOpen={isHistoryOpen} 
            onClose={() => setIsHistoryOpen(false)} 
            historyItems={historyItems}
            onSelect={handleRestoreHistory}
            onClear={handleClearHistory}
            onDelete={handleDeleteHistoryItem}
        />

        {/* Header */}
        <header className="sticky top-0 md:relative h-16 border-b border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 backdrop-blur flex items-center justify-between px-6 shrink-0 z-50">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-brand-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-brand-500/20">
              <Activity className="text-white" size={20} />
            </div>
            <h1 className="font-bold text-lg tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-slate-700 to-slate-500 dark:from-white dark:to-slate-400">
              CodeFlow Insight
            </h1>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex bg-slate-100 dark:bg-slate-800/50 p-1 rounded-lg border border-slate-200 dark:border-slate-700/50">
              <button
                onClick={() => switchMode(AppMode.EXPLAINER)}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-sm font-medium transition-all ${
                  mode === AppMode.EXPLAINER
                    ? 'bg-white dark:bg-brand-600 text-brand-600 dark:text-white shadow-sm'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/50 dark:hover:bg-slate-700/50'
                }`}
              >
                <Layers size={14} /> <span className="hidden sm:inline">Explain</span>
              </button>
              <button
                onClick={() => switchMode(AppMode.FREESTYLE)}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-sm font-medium transition-all ${
                  mode === AppMode.FREESTYLE
                    ? 'bg-white dark:bg-indigo-600 text-indigo-600 dark:text-white shadow-sm'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/50 dark:hover:bg-slate-700/50'
                }`}
              >
                <Zap size={14} /> <span className="hidden sm:inline">Freestyle</span>
              </button>
            </div>

            <div className="h-6 w-px bg-slate-300 dark:bg-slate-700 mx-2" />
            <button
              onClick={() => setIsHistoryOpen(true)}
              className="p-2 text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors relative"
              title="Recent History"
            >
              <HistoryIcon size={20} />
              {historyItems.length > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-brand-500 rounded-full ring-2 ring-white dark:ring-slate-900" />
              )}
            </button>
            <button
              onClick={toggleTheme}
              className="p-2 text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
              title="Toggle Theme"
            >
              {isDarkMode ? <Sun size={20} /> : <Moon size={20} />}
            </button>
          </div>
        </header>

        <main className="flex-1 flex flex-col h-auto md:h-[calc(100vh-64px)] overflow-visible md:overflow-hidden">
          {!showSimulation ? (
            /* Analysis Mode - Static Results */
            <div className="grid grid-cols-1 md:grid-cols-12 h-full gap-0 overflow-visible md:overflow-hidden">
              
              {/* Input Section - Collapsible */}
              <div className={`md:col-span-3 lg:col-span-2 h-auto md:h-full overflow-hidden transition-all border-b md:border-b-0 md:border-r border-slate-200 dark:border-slate-800 ${
                isInputExpanded ? 'md:flex' : 'hidden'
              } flex-col`}>
                <button
                  onClick={() => setIsInputExpanded(!isInputExpanded)}
                  className="md:hidden p-4 flex items-center justify-between bg-slate-100 dark:bg-slate-800/50"
                >
                  <span className="font-semibold text-slate-900 dark:text-white">Code Input</span>
                  <ChevronDown size={18} className={`transition-transform ${isInputExpanded ? 'rotate-180' : ''}`} />
                </button>
                <div className="flex-1 overflow-hidden">
                  <InputPanel 
                    mode={mode} 
                    inputValue={inputValue}
                    setInputValue={setInputValue}
                    onAnalyze={() => handleAnalyze()} 
                    isLoading={loading}
                    isDarkMode={isDarkMode}
                    highlightedLines={highlightedLines}
                    onLineSelect={handleLineSelect}
                  />
                </div>
              </div>

              {/* Results Section */}
              <div className="md:col-span-5 lg:col-span-6 h-auto md:h-full overflow-hidden border-b md:border-b-0 md:border-r border-slate-200 dark:border-slate-800">
                {error && (
                  <div className="h-full flex items-center justify-center p-8 bg-white dark:bg-slate-900">
                    <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-500/50 p-6 rounded-xl max-w-md text-center">
                      <h3 className="text-red-600 dark:text-red-400 font-bold mb-2">Error</h3>
                      <p className="text-red-800 dark:text-red-200 text-sm">{error}</p>
                      <button 
                        onClick={() => setError(null)}
                        className="mt-4 px-4 py-2 bg-red-100 dark:bg-red-500/10 hover:bg-red-200 dark:hover:bg-red-500/20 text-red-700 dark:text-red-300 rounded-lg text-sm transition-colors"
                      >
                        Dismiss
                      </button>
                    </div>
                  </div>
                )}
                {!error && (
                  <ResultPanel 
                    result={result} 
                    loading={loading} 
                    onAnalyzeVariation={handleAnalyzeVariation}
                  />
                )}
              </div>

              {/* Flowchart Section - With Simulation CTA */}
              <div className="md:col-span-4 lg:col-span-4 h-auto md:h-full overflow-hidden bg-slate-100 dark:bg-slate-950 border-l border-slate-200 dark:border-slate-800 flex flex-col">
                {result && (
                  <div className="p-4 border-b border-slate-200 dark:border-slate-800 bg-white/50 dark:bg-slate-900/50 backdrop-blur flex items-center justify-between">
                    <div>
                      <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Flowchart</h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400">Interactive debugging available</p>
                    </div>
                    <button
                      onClick={() => setShowSimulation(true)}
                      className="flex items-center gap-2 px-4 py-2 bg-brand-600 hover:bg-brand-500 text-white rounded-lg text-sm font-semibold transition-colors shadow-lg shadow-brand-900/20"
                    >
                      <Play size={16} fill="currentColor" />
                      Run Simulation
                    </button>
                  </div>
                )}
                <div className="flex-1 overflow-hidden">
                  <Suspense fallback={
                    <div className="flex items-center justify-center h-full">
                      <div className="text-sm text-slate-400">Loading diagram...</div>
                    </div>
                  }>
                    <FlowchartPanel 
                      chartDefinition={result?.mermaid || ''} 
                      loading={loading}
                      isDarkMode={isDarkMode}
                      activeNodeId={activeNodeId}
                      onNodeClick={handleNodeClick}
                      downloadName={`${mode}_analysis`}
                      code={result?.codeVariations[0]?.code || ''}
                      codeVariations={result?.codeVariations || []}
                      edgeCases={result?.healthCheck?.edgeCases || []}
                      nodeMapping={result?.nodeMapping || []}
                      showSimulation={false}
                    />
                  </Suspense>
                </div>
              </div>
            </div>
          ) : (
            /* Simulation Mode - Interactive Debugging */
            <div className="flex-1 overflow-hidden">
              <Suspense fallback={
                <div className="flex items-center justify-center h-full">
                  <div className="text-sm text-slate-400">Loading simulation...</div>
                </div>
              }>
                <FlowchartPanel 
                  chartDefinition={result?.mermaid || ''} 
                  loading={loading}
                  isDarkMode={isDarkMode}
                  activeNodeId={activeNodeId}
                  onNodeClick={handleNodeClick}
                  downloadName={`${mode}_simulation`}
                  code={result?.codeVariations[0]?.code || ''}
                  codeVariations={result?.codeVariations || []}
                  edgeCases={result?.healthCheck?.edgeCases || []}
                  nodeMapping={result?.nodeMapping || []}
                  showSimulation={true}
                />
              </Suspense>
              
              {/* Back to Analysis Button */}
              <button
                onClick={() => setShowSimulation(false)}
                className="fixed bottom-6 left-6 px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-sm font-semibold transition-colors shadow-lg"
              >
                ← Back to Analysis
              </button>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

export default App;
