import { AnalysisResult, AppMode, HistoryItem } from "../types";

const HISTORY_KEY = 'codeflow_history_v1';
const MAX_HISTORY = 10;

export const getHistory = (): HistoryItem[] => {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    console.error("Failed to read history", e);
    return [];
  }
};

export const addToHistory = (input: string, mode: AppMode, result: AnalysisResult) => {
  try {
    const history = getHistory();
    
    // Create new item
    const newItem: HistoryItem = {
      id: Date.now().toString(),
      timestamp: Date.now(),
      mode,
      input,
      result
    };
    
    // Remove duplicates (by input content) to bring latest to top
    // We use a simple check on the input string length or content
    const filtered = history.filter(h => h.input.trim() !== input.trim());
    
    // Prepend new item and slice to max
    const newHistory = [newItem, ...filtered].slice(0, MAX_HISTORY);
    
    localStorage.setItem(HISTORY_KEY, JSON.stringify(newHistory));
    return newHistory;
  } catch (e) {
    console.error("Failed to save history", e);
    return getHistory();
  }
};

export const clearHistory = () => {
    try {
        localStorage.removeItem(HISTORY_KEY);
    } catch (e) {
        console.error("Failed to clear history", e);
    }
};

export const deleteHistoryItem = (id: string) => {
    try {
        const history = getHistory();
        const newHistory = history.filter(item => item.id !== id);
        localStorage.setItem(HISTORY_KEY, JSON.stringify(newHistory));
        return newHistory;
    } catch (e) {
        console.error("Failed to delete history item", e);
        return getHistory();
    }
}