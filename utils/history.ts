import { AnalysisResult, AppMode, HistoryItem } from "../types";

const DB_NAME = 'codeflow_insight_v1';
const STORE_NAME = 'history';
const DB_VERSION = 1;
const MAX_HISTORY = 10;

const supportsIndexedDB = typeof indexedDB !== 'undefined';

const openDB = (): Promise<IDBDatabase> => {
  return new Promise((resolve, reject) => {
    if (!supportsIndexedDB) return reject(new Error('IndexedDB not supported'));
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
};

const idbFallbackGet = (): HistoryItem[] => {
  try {
    const raw = localStorage.getItem('codeflow_history_v1');
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    console.error('Failed to read fallback history', e);
    return [];
  }
};

export const getHistory = async (): Promise<HistoryItem[]> => {
  if (!supportsIndexedDB) return idbFallbackGet();
  try {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => {
        const items: HistoryItem[] = req.result || [];
        items.sort((a, b) => b.timestamp - a.timestamp);
        resolve(items.slice(0, MAX_HISTORY));
      };
      req.onerror = () => reject(req.error);
    });
  } catch (e) {
    console.error('getHistory failed', e);
    return idbFallbackGet();
  }
};

export const addToHistory = async (input: string, mode: AppMode, result: AnalysisResult): Promise<HistoryItem[]> => {
  const newItem: HistoryItem = {
    id: Date.now().toString(),
    timestamp: Date.now(),
    mode,
    input,
    result
  };

  if (!supportsIndexedDB) {
    try {
      const history = idbFallbackGet();
      const filtered = history.filter(h => h.input.trim() !== input.trim());
      const newHistory = [newItem, ...filtered].slice(0, MAX_HISTORY);
      localStorage.setItem('codeflow_history_v1', JSON.stringify(newHistory));
      return newHistory;
    } catch (e) {
      console.error('fallback addToHistory failed', e);
      return idbFallbackGet();
    }
  }

  try {
    const db = await openDB();
    // Read all, remove duplicates, add new, and trim
    const items: HistoryItem[] = await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });

    const filtered = items.filter(h => h.input.trim() !== input.trim());
    const newHistory = [newItem, ...filtered].slice(0, MAX_HISTORY);

    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      // Put new set: clear and add to keep deterministic order
      const clearReq = store.clear();
      clearReq.onsuccess = () => {
        for (const it of newHistory) store.put(it);
      };
      tx.oncomplete = () => resolve(undefined);
      tx.onerror = () => reject(tx.error || new Error('transaction failed'));
    });

    return newHistory;
  } catch (e) {
    console.error('addToHistory failed', e);
    return idbFallbackGet();
  }
};

export const clearHistory = async (): Promise<void> => {
  if (!supportsIndexedDB) {
    try { localStorage.removeItem('codeflow_history_v1'); } catch (e) { console.error(e); }
    return;
  }

  try {
    const db = await openDB();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.clear();
      req.onsuccess = () => resolve(undefined);
      req.onerror = () => reject(req.error);
    });
  } catch (e) {
    console.error('clearHistory failed', e);
  }
};

export const deleteHistoryItem = async (id: string): Promise<HistoryItem[]> => {
  if (!supportsIndexedDB) {
    try {
      const history = idbFallbackGet();
      const newHistory = history.filter(item => item.id !== id);
      localStorage.setItem('codeflow_history_v1', JSON.stringify(newHistory));
      return newHistory;
    } catch (e) {
      console.error('fallback deleteHistoryItem failed', e);
      return idbFallbackGet();
    }
  }

  try {
    const db = await openDB();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.delete(id);
      req.onsuccess = () => resolve(undefined);
      req.onerror = () => reject(req.error);
    });

    return await getHistory();
  } catch (e) {
    console.error('deleteHistoryItem failed', e);
    return idbFallbackGet();
  }
};