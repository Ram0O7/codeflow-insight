import { AnalysisResult } from "../types";

// In-memory cache for the session
const cache = new Map<string, AnalysisResult>();

/**
 * Generates a simple hash for the input string to use as a cache key.
 */
const generateHash = (str: string): string => {
  let hash = 0;
  if (str.length === 0) return hash.toString();
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash = hash & hash; // Convert to 32bit integer
  }
  return hash.toString();
};

export const getCachedResult = (input: string, mode: string): AnalysisResult | undefined => {
  const key = `${mode}_${generateHash(input)}`;
  return cache.get(key);
};

export const setCachedResult = (input: string, mode: string, result: AnalysisResult): void => {
  const key = `${mode}_${generateHash(input)}`;
  cache.set(key, result);
};
