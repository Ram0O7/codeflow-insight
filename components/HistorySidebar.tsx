import React from 'react';
import { X, Clock, ChevronRight, Trash2, Code2, Sparkles, History } from 'lucide-react';
import { HistoryItem, AppMode } from '../types';

interface HistorySidebarProps {
  isOpen: boolean;
  onClose: () => void;
  historyItems: HistoryItem[];
  onSelect: (item: HistoryItem) => void;
    onClear: () => void | Promise<void>;
    onDelete: (id: string) => void | Promise<void>;
}

const HistorySidebar: React.FC<HistorySidebarProps> = ({ 
    isOpen, onClose, historyItems, onSelect, onClear, onDelete
}) => {
    const formatDate = (timestamp: number) => {
        return new Intl.DateTimeFormat('en-US', {
            month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
        }).format(new Date(timestamp));
    };

    return (
        <>
            {/* Backdrop */}
            <div 
                className={`fixed inset-0 bg-black/20 dark:bg-black/50 backdrop-blur-sm z-[60] transition-opacity duration-300 ${
                    isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'
                }`}
                onClick={onClose}
            />

            {/* Sidebar Panel */}
            <div 
                className={`fixed top-0 left-0 h-full w-80 md:w-96 bg-white dark:bg-slate-900 shadow-2xl z-[70] transform transition-transform duration-300 ease-in-out flex flex-col border-r border-slate-200 dark:border-slate-800 ${
                    isOpen ? 'translate-x-0' : '-translate-x-full'
                }`}
            >
                <div className="flex items-center justify-between p-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50">
                    <div className="flex items-center gap-2 text-slate-800 dark:text-slate-100 font-semibold">
                        <History size={20} className="text-brand-500" />
                        <h2>Recent Analyses</h2>
                    </div>
                    <button 
                        onClick={onClose}
                        className="p-1.5 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-md text-slate-500 dark:text-slate-400 transition-colors"
                    >
                        <X size={20} />
                    </button>
                </div>

                <div className="flex-1 overflow-y-auto p-4 space-y-3">
                    {historyItems.length === 0 ? (
                        <div className="flex flex-col items-center justify-center h-48 text-slate-400 dark:text-slate-500 text-center">
                            <Clock size={48} className="mb-3 opacity-20" />
                            <p className="text-sm">No recent history.</p>
                        </div>
                    ) : (
                        historyItems.map((item) => (
                            <div 
                                key={item.id}
                                className="group relative bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/50 rounded-xl p-3 hover:border-brand-400 dark:hover:border-brand-500 hover:shadow-md transition-all cursor-pointer"
                                onClick={() => onSelect(item)}
                            >
                                <div className="flex justify-between items-start mb-2">
                                    <div className={`flex items-center gap-1.5 text-xs font-medium px-2 py-0.5 rounded-full ${
                                        item.mode === AppMode.EXPLAINER 
                                            ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300' 
                                            : 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300'
                                    }`}>
                                        {item.mode === AppMode.EXPLAINER ? <Code2 size={12} /> : <Sparkles size={12} />}
                                        {item.mode === AppMode.EXPLAINER ? 'Explainer' : 'Freestyle'}
                                    </div>
                                    <span className="text-[10px] text-slate-400 dark:text-slate-500 font-mono">
                                        {formatDate(item.timestamp)}
                                    </span>
                                </div>
                                
                                <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2 font-mono mb-2">
                                    {item.input}
                                </p>
                                
                                <div className="flex items-center justify-between mt-2 pt-2 border-t border-slate-100 dark:border-slate-700/50">
                                    <button
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            onDelete(item.id);
                                        }}
                                        className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded transition-colors"
                                        title="Delete"
                                    >
                                        <Trash2 size={14} />
                                    </button>
                                    <span className="flex items-center gap-1 text-xs text-brand-600 dark:text-brand-400 font-medium group-hover:translate-x-1 transition-transform">
                                        Open <ChevronRight size={14} />
                                    </span>
                                </div>
                            </div>
                        ))
                    )}
                </div>

                {historyItems.length > 0 && (
                    <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50">
                        <button 
                            onClick={onClear}
                            className="w-full py-2 px-4 flex items-center justify-center gap-2 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors border border-transparent hover:border-red-200 dark:hover:border-red-800"
                        >
                            <Trash2 size={16} />
                            Clear History
                        </button>
                    </div>
                )}
            </div>
        </>
    );
};

export default HistorySidebar;