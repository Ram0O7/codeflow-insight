import React, { useState, useEffect, useRef } from 'react';
import { Copy, Check, FileText, List, Terminal, Cpu, ArrowRightCircle, MessageCircle, Send, Bot, User, Shield, AlertTriangle, Activity, CheckCircle, AlertOctagon } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { AnalysisResult, CodeVariation, ChatMessage } from '../types';
import { createChatSession, sendChatMessage } from '../services/geminiService';
import { Chat } from '@google/genai';

interface ResultPanelProps {
  result: AnalysisResult | null;
  loading: boolean;
  onAnalyzeVariation: (code: string) => void;
}

const ResultPanel: React.FC<ResultPanelProps> = ({ result, loading, onAnalyzeVariation }) => {
  const [activeTab, setActiveTab] = useState<'explanation' | 'pseudocode' | 'code' | 'chat' | 'health'>('explanation');
  const [copied, setCopied] = useState(false);
  
  // State for code variations tab
  const [activeVariationIndex, setActiveVariationIndex] = useState<number>(0);

  // Chat State
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [isChatLoading, setIsChatLoading] = useState(false);
  const chatSessionRef = useRef<Chat | null>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Reset tab selection and init chat when result changes
  useEffect(() => {
    if (result) {
      setActiveTab('explanation');
      setActiveVariationIndex(0);
      
      // Initialize Chat Session
      try {
        chatSessionRef.current = createChatSession({
            codeVariations: result.codeVariations,
            explanation: result.explanation
        });
        setChatMessages([
            { role: 'model', text: 'I\'m here to help! Ask me anything about the code logic, complexity, or potential improvements.' }
        ]);
      } catch (e) {
        console.error("Failed to init chat", e);
      }
    }
  }, [result]);

  // Scroll to bottom of chat
  useEffect(() => {
    if (activeTab === 'chat' && chatEndRef.current) {
        chatEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [chatMessages, activeTab]);

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSendMessage = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!chatInput.trim() || !chatSessionRef.current || isChatLoading) return;

    const userMsg = chatInput;
    setChatInput('');
    setChatMessages(prev => [...prev, { role: 'user', text: userMsg }]);
    setIsChatLoading(true);

    try {
        const responseText = await sendChatMessage(chatSessionRef.current, userMsg);
        setChatMessages(prev => [...prev, { role: 'model', text: responseText }]);
    } catch (err) {
        setChatMessages(prev => [...prev, { role: 'model', text: 'Sorry, I encountered an error. Please try again.' }]);
    } finally {
        setIsChatLoading(false);
    }
  };

  // Helper to determine active complexity for graph
  const getComplexityClass = (str: string = ''): string => {
      const lower = str.toLowerCase();
      if (lower.includes('o(1)')) return 'o1';
      if (lower.includes('log')) return 'ologn';
      if (lower.includes('o(n^2)')) return 'on2';
      if (lower.includes('2^n')) return 'o2n';
      if (lower.includes('o(n)')) return 'on';
      return 'on'; // default
  };

  if (loading) {
    return (
      <div className="flex flex-col h-full bg-white dark:bg-slate-900 border-r-0 md:border-r border-slate-200 dark:border-slate-800 p-8 space-y-6">
        <div className="h-6 w-32 bg-slate-200 dark:bg-slate-800 rounded animate-pulse" />
        <div className="space-y-3">
          <div className="h-4 w-full bg-slate-100 dark:bg-slate-800 rounded animate-pulse" />
          <div className="h-4 w-5/6 bg-slate-100 dark:bg-slate-800 rounded animate-pulse" />
          <div className="h-4 w-4/6 bg-slate-100 dark:bg-slate-800 rounded animate-pulse" />
        </div>
        <div className="mt-8 h-32 w-full bg-slate-100 dark:bg-slate-800 rounded animate-pulse" />
      </div>
    );
  }

  if (!result) {
    return (
      <div className="flex flex-col items-center justify-center h-full bg-white dark:bg-slate-900 border-r-0 md:border-r border-slate-200 dark:border-slate-800 text-slate-400 dark:text-slate-500">
        <Terminal size={48} className="mb-4 opacity-50" />
        <p className="text-center px-8">Ready to analyze. Submit code or a prompt to see the breakdown.</p>
      </div>
    );
  }

  // Determine content to display
  let content: React.ReactNode;
  let rawTextForCopy = "";

  if (activeTab === 'chat') {
      content = (
        <div className="flex flex-col h-full overflow-hidden">
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {chatMessages.map((msg, idx) => (
                    <div key={idx} className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                        {msg.role === 'model' && (
                            <div className="w-8 h-8 rounded-full bg-brand-100 dark:bg-brand-900/50 flex items-center justify-center shrink-0">
                                <Bot size={16} className="text-brand-600 dark:text-brand-400" />
                            </div>
                        )}
                        <div className={`max-w-[80%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                            msg.role === 'user' 
                                ? 'bg-brand-600 text-white rounded-br-none' 
                                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-tl-none border border-slate-200 dark:border-slate-700/50'
                        }`}>
                             <ReactMarkdown 
                                components={{
                                    code({node, className, children, ...props}: any) {
                                        return <code className={`${className} bg-black/10 dark:bg-white/10 rounded px-1`} {...props}>{children}</code>
                                    },
                                    pre({node, children, ...props}: any) {
                                        return <pre className="bg-slate-900 dark:bg-black/30 p-2 rounded-lg overflow-x-auto my-2 text-xs text-slate-200" {...props}>{children}</pre>
                                    }
                                }}
                             >
                                {msg.text}
                             </ReactMarkdown>
                        </div>
                        {msg.role === 'user' && (
                            <div className="w-8 h-8 rounded-full bg-slate-200 dark:bg-slate-700 flex items-center justify-center shrink-0">
                                <User size={16} className="text-slate-500 dark:text-slate-300" />
                            </div>
                        )}
                    </div>
                ))}
                {isChatLoading && (
                    <div className="flex gap-3 justify-start">
                        <div className="w-8 h-8 rounded-full bg-brand-100 dark:bg-brand-900/50 flex items-center justify-center shrink-0">
                            <Bot size={16} className="text-brand-600 dark:text-brand-400" />
                        </div>
                        <div className="bg-slate-100 dark:bg-slate-800 rounded-2xl rounded-tl-none px-4 py-3 flex items-center gap-1.5">
                            <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" />
                            <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce delay-100" />
                            <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce delay-200" />
                        </div>
                    </div>
                )}
                <div ref={chatEndRef} />
            </div>
            
            <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                <form onSubmit={handleSendMessage} className="flex gap-2">
                    <input 
                        type="text" 
                        value={chatInput}
                        onChange={(e) => setChatInput(e.target.value)}
                        placeholder="Ask a follow-up question..."
                        className="flex-1 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 transition-all dark:text-slate-100"
                    />
                    <button 
                        type="submit"
                        disabled={!chatInput.trim() || isChatLoading}
                        className="p-2.5 bg-brand-600 hover:bg-brand-500 text-white rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                    >
                        <Send size={18} />
                    </button>
                </form>
            </div>
        </div>
      );
  } else if (activeTab === 'explanation') {
    content = (
        <div className="p-6">
            <ReactMarkdown>{result.explanation}</ReactMarkdown>
        </div>
    );
    rawTextForCopy = result.explanation;
  } else if (activeTab === 'pseudocode') {
    content = (
      <div className="p-6">
        <pre className="bg-slate-100 dark:bg-slate-800/50 p-4 rounded-lg overflow-x-auto text-slate-700 dark:text-slate-300 font-mono text-xs border border-slate-200 dark:border-slate-700/50">
            <code>{result.pseudocode}</code>
        </pre>
      </div>
    );
    rawTextForCopy = result.pseudocode;
  } else if (activeTab === 'health') {
      const health = result.healthCheck;
      if (!health) {
          content = <div className="p-6 text-slate-500 text-center">Health analysis not available for this session.</div>;
      } else {
        const detectedComplexity = getComplexityClass(health.complexity.timeComplexity);

        content = (
            <div className="p-6 space-y-8">
                {/* 1. Complexity Visualizer */}
                <div>
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
                        <Activity className="text-brand-500" size={18} /> Performance Analysis
                    </h3>
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        <div className="bg-slate-50 dark:bg-slate-800/50 rounded-xl p-4 border border-slate-200 dark:border-slate-700 relative overflow-hidden">
                             <div className="absolute top-2 right-2 flex gap-2">
                                <span className="px-2 py-0.5 bg-white dark:bg-slate-900 rounded border border-slate-200 dark:border-slate-700 text-[10px] text-slate-500 font-mono">
                                    Time: {health.complexity.timeComplexity}
                                </span>
                             </div>
                             {/* SVG Graph */}
                             <div className="h-40 w-full flex items-end justify-center relative mt-4">
                                <svg viewBox="0 0 100 100" className="w-full h-full overflow-visible" preserveAspectRatio="none">
                                    {/* Grid Lines */}
                                    <line x1="0" y1="100" x2="100" y2="100" stroke="currentColor" className="text-slate-300 dark:text-slate-600" strokeWidth="1" />
                                    <line x1="0" y1="0" x2="0" y2="100" stroke="currentColor" className="text-slate-300 dark:text-slate-600" strokeWidth="1" />
                                    
                                    {/* O(1) */}
                                    <path d="M 0 90 L 100 90" fill="none" stroke="currentColor" strokeWidth="2" className={`${detectedComplexity === 'o1' ? 'text-green-500 opacity-100 stroke-[3px]' : 'text-slate-300 dark:text-slate-700 opacity-30 dashed'}`} />
                                    <text x="102" y="90" fontSize="4" fill="currentColor" className="text-slate-400">O(1)</text>

                                    {/* O(log n) */}
                                    <path d="M 0 90 Q 20 80 100 60" fill="none" stroke="currentColor" strokeWidth="2" className={`${detectedComplexity === 'ologn' ? 'text-teal-500 opacity-100 stroke-[3px]' : 'text-slate-300 dark:text-slate-700 opacity-30'}`} />
                                    <text x="102" y="60" fontSize="4" fill="currentColor" className="text-slate-400">O(log n)</text>
                                    
                                    {/* O(n) */}
                                    <path d="M 0 90 L 100 10" fill="none" stroke="currentColor" strokeWidth="2" className={`${detectedComplexity === 'on' ? 'text-blue-500 opacity-100 stroke-[3px]' : 'text-slate-300 dark:text-slate-700 opacity-30'}`} />
                                    <text x="102" y="10" fontSize="4" fill="currentColor" className="text-slate-400">O(n)</text>

                                    {/* O(n^2) */}
                                    <path d="M 0 90 Q 60 85 100 0" fill="none" stroke="currentColor" strokeWidth="2" className={`${detectedComplexity === 'on2' ? 'text-orange-500 opacity-100 stroke-[3px]' : 'text-slate-300 dark:text-slate-700 opacity-30'}`} />
                                    
                                    {/* O(2^n) */}
                                    <path d="M 0 90 Q 30 80 40 0" fill="none" stroke="currentColor" strokeWidth="2" className={`${detectedComplexity === 'o2n' ? 'text-red-500 opacity-100 stroke-[3px]' : 'text-slate-300 dark:text-slate-700 opacity-30'}`} />
                                </svg>
                             </div>
                             <p className="text-center text-xs mt-2 text-slate-500">Input Size (n)</p>
                        </div>
                        <div className="flex flex-col gap-4 justify-center">
                             <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg border border-slate-200 dark:border-slate-700">
                                 <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wide mb-1">Time Complexity</h4>
                                 <p className="text-sm text-slate-600 dark:text-slate-400">{health.complexity.timeExplanation}</p>
                             </div>
                             <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg border border-slate-200 dark:border-slate-700">
                                 <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wide mb-1">Space Complexity</h4>
                                 <p className="text-sm text-slate-600 dark:text-slate-400">{health.complexity.spaceExplanation} <span className="font-mono text-xs bg-slate-200 dark:bg-slate-700 px-1 rounded ml-1">{health.complexity.spaceComplexity}</span></p>
                             </div>
                        </div>
                    </div>
                </div>

                <div className="h-px bg-slate-100 dark:bg-slate-800" />

                {/* 2. Security Audit */}
                <div>
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
                        <Shield className="text-brand-500" size={18} /> Security Audit
                    </h3>
                    <div className="space-y-3">
                        {health.security.length === 0 ? (
                            <div className="flex items-center gap-2 p-4 bg-green-50 dark:bg-green-900/10 text-green-700 dark:text-green-400 rounded-lg border border-green-200 dark:border-green-800/50">
                                <CheckCircle size={20} />
                                <span className="text-sm font-medium">No obvious vulnerabilities detected.</span>
                            </div>
                        ) : (
                            health.security.map((vuln, i) => (
                                <div key={i} className="bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-lg p-4 flex gap-4 shadow-sm">
                                    <div className="shrink-0 mt-0.5">
                                        {vuln.severity === 'Critical' || vuln.severity === 'High' ? (
                                            <AlertOctagon className="text-red-500" size={20} />
                                        ) : (
                                            <AlertTriangle className="text-amber-500" size={20} />
                                        )}
                                    </div>
                                    <div>
                                        <div className="flex items-center gap-2 mb-1">
                                            <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                                                vuln.severity === 'Critical' ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400' :
                                                vuln.severity === 'High' ? 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400' :
                                                'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400'
                                            }`}>
                                                {vuln.severity}
                                            </span>
                                            <h4 className="text-sm font-medium text-slate-800 dark:text-slate-200">{vuln.description}</h4>
                                        </div>
                                        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">Suggestion: {vuln.suggestion}</p>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>

                <div className="h-px bg-slate-100 dark:bg-slate-800" />

                {/* 3. Edge Cases */}
                <div>
                     <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
                        <AlertTriangle className="text-brand-500" size={18} /> Edge Case Detection
                    </h3>
                    <div className="overflow-hidden border border-slate-200 dark:border-slate-700 rounded-lg">
                        <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-700">
                            <thead className="bg-slate-50 dark:bg-slate-800/50">
                                <tr>
                                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Input Scenario</th>
                                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Expected Behavior</th>
                                </tr>
                            </thead>
                            <tbody className="bg-white dark:bg-slate-900 divide-y divide-slate-200 dark:divide-slate-800">
                                {health.edgeCases.map((ec, i) => (
                                    <tr key={i} className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors">
                                        <td className="px-4 py-3 text-sm text-slate-700 dark:text-slate-300">
                                            <div className="font-mono text-xs bg-slate-100 dark:bg-slate-800 inline-block px-1.5 py-0.5 rounded border border-slate-200 dark:border-slate-700 mb-1">
                                                {ec.input}
                                            </div>
                                            <div className="text-slate-500 dark:text-slate-400 text-xs mt-1">{ec.description}</div>
                                        </td>
                                        <td className="px-4 py-3 text-sm text-slate-600 dark:text-slate-400">
                                            {ec.expectedBehavior}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>

            </div>
        );
      }
  } else {
    // CODE VARIATIONS TAB
    const variations = result.codeVariations || [];
    if (variations.length === 0) {
      content = <p className="text-slate-500 p-6">No code generated.</p>;
    } else {
      // Safe access: If activeVariationIndex is out of bounds (stale state), fallback to 0.
      const currentVar = variations[activeVariationIndex] || variations[0];
      
      if (!currentVar) {
        content = <p className="text-slate-500 p-6">Variation data unavailable.</p>;
      } else {
        rawTextForCopy = currentVar.code;
        content = (
          <div className="flex flex-col gap-4 p-6">
            {/* Variation Selector Pills */}
            <div className="flex flex-wrap gap-2">
              {variations.map((v, idx) => (
                <button
                  key={idx}
                  onClick={() => setActiveVariationIndex(idx)}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all ${
                    activeVariationIndex === idx
                      ? 'bg-brand-100 text-brand-700 dark:bg-brand-900/40 dark:text-brand-300 ring-1 ring-brand-500/50'
                      : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  {v.title}
                </button>
              ))}
            </div>

            {/* Code Header Info */}
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-800/30 p-2 rounded border border-slate-200 dark:border-slate-700/50">
              <span className="flex items-center gap-1.5">
                <Cpu size={14} />
                {currentVar.complexity || "Complexity: N/A"}
              </span>
              <button
                 onClick={() => onAnalyzeVariation(currentVar.code)}
                 className="flex items-center gap-1 text-brand-600 dark:text-brand-400 hover:underline"
                 title="Load this code into input and analyze it"
              >
                 Explain this approach <ArrowRightCircle size={14} />
              </button>
            </div>

            {/* Code Block */}
            <pre className="bg-slate-100 dark:bg-slate-800/50 p-4 rounded-lg overflow-x-auto text-slate-700 dark:text-slate-300 font-mono text-xs border border-slate-200 dark:border-slate-700/50">
              <code>{currentVar.code}</code>
            </pre>
          </div>
        );
      }
    }
  }

  return (
    <div className="flex flex-col h-full bg-white dark:bg-slate-900 border-r-0 md:border-r border-slate-200 dark:border-slate-800 transition-colors">
      {/* Main Tabs */}
      <div className="flex border-b border-slate-200 dark:border-slate-800 bg-white/50 dark:bg-slate-900/50 backdrop-blur shrink-0 overflow-x-auto">
        <button
          onClick={() => setActiveTab('explanation')}
          className={`flex items-center gap-2 px-4 py-3 text-sm font-medium transition-colors whitespace-nowrap ${
            activeTab === 'explanation' 
              ? 'text-brand-600 dark:text-brand-400 border-b-2 border-brand-500' 
              : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
          }`}
        >
          <FileText size={16} /> Explanation
        </button>
        <button
          onClick={() => setActiveTab('pseudocode')}
          className={`flex items-center gap-2 px-4 py-3 text-sm font-medium transition-colors whitespace-nowrap ${
            activeTab === 'pseudocode' 
              ? 'text-brand-600 dark:text-brand-400 border-b-2 border-brand-500' 
              : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
          }`}
        >
          <List size={16} /> Pseudocode
        </button>
        {(result.codeVariations && result.codeVariations.length > 0) && (
          <button
            onClick={() => setActiveTab('code')}
            className={`flex items-center gap-2 px-4 py-3 text-sm font-medium transition-colors whitespace-nowrap ${
              activeTab === 'code' 
                ? 'text-brand-600 dark:text-brand-400 border-b-2 border-brand-500' 
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <Terminal size={16} /> Code
          </button>
        )}
        <button
            onClick={() => setActiveTab('health')}
            className={`flex items-center gap-2 px-4 py-3 text-sm font-medium transition-colors whitespace-nowrap ${
              activeTab === 'health' 
                ? 'text-brand-600 dark:text-brand-400 border-b-2 border-brand-500' 
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <Shield size={16} /> Health
        </button>
        <button
            onClick={() => setActiveTab('chat')}
            className={`flex items-center gap-2 px-4 py-3 text-sm font-medium transition-colors whitespace-nowrap ${
              activeTab === 'chat' 
                ? 'text-brand-600 dark:text-brand-400 border-b-2 border-brand-500' 
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <MessageCircle size={16} /> Chat
        </button>
      </div>

      {/* Content Area */}
      <div className={`flex-1 overflow-y-auto scroll-smooth ${activeTab === 'chat' ? 'p-0' : 'relative'}`}>
        {activeTab !== 'chat' && activeTab !== 'health' && (
            <div className="flex justify-between items-start mb-4 absolute top-6 right-6 z-10">
            <button
                onClick={() => handleCopy(rawTextForCopy)}
                className="text-slate-400 hover:text-brand-500 dark:text-slate-500 dark:hover:text-brand-400 transition-colors p-1 bg-white/50 dark:bg-slate-900/50 rounded-md backdrop-blur-sm"
                title="Copy content"
            >
                {copied ? <Check size={18} /> : <Copy size={18} />}
            </button>
            </div>
        )}
        
        {activeTab === 'health' || activeTab === 'chat' ? (
            content
        ) : (
             <div className="prose prose-slate dark:prose-invert max-w-none text-sm leading-relaxed">
                {content}
             </div>
        )}
       
      </div>
    </div>
  );
};

export default ResultPanel;