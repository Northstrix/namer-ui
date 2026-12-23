const MOCK_STORAGE_KEY = "namer_ui_mock_metrics";

const memoryFallback: Record<string, number> = {};

function hasLocalStorage(): boolean {
  try {
    return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
  } catch {
    return false;
  }
}

export function cleanMockMetricKey(str: string): string {
  return str.replace(/[.#$\[\]/ ]+/g, "_").toLowerCase();
}

export function readMockMetrics(storage: Pick<Storage, "getItem"> | null = null): Record<string, number> {
  const store = storage ?? (hasLocalStorage() ? window.localStorage : null);
  if (!store) {
    return { ...memoryFallback };
  }
  try {
    const raw = store.getItem(MOCK_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      return { ...parsed };
    }
    return {};
  } catch {
    return {};
  }
}

export function writeMockMetrics(
  metrics: Record<string, number>,
  storage: Pick<Storage, "setItem"> | null = null
): void {
  Object.keys(memoryFallback).forEach((k) => delete memoryFallback[k]);
  Object.assign(memoryFallback, metrics);

  const store = storage ?? (hasLocalStorage() ? window.localStorage : null);
  if (!store) return;
  try {
    store.setItem(MOCK_STORAGE_KEY, JSON.stringify(metrics));
  } catch {
    // Ignore storage quota errors in restricted environments
  }
}

export function incrementMockMetric(
  key: string,
  delta = 1,
  storage: Pick<Storage, "getItem" | "setItem"> | null = null
): { key: string; value: number; existed: boolean } {
  const safeKey = cleanMockMetricKey(key);
  const current = readMockMetrics(storage);
  const existed = safeKey in current;
  const nextVal = (Number(current[safeKey]) || 0) + delta;
  current[safeKey] = nextVal;
  writeMockMetrics(current, storage);
  return { key: safeKey, value: nextVal, existed };
}

export function initializeMockMetrics(
  keys: string[],
  storage: Pick<Storage, "getItem" | "setItem"> | null = null
): { createdCount: number; totalCount: number } {
  const current = readMockMetrics(storage);
  let createdCount = 0;
  for (const key of keys) {
    const safeKey = cleanMockMetricKey(key);
    if (!(safeKey in current)) {
      current[safeKey] = 0;
      createdCount += 1;
    }
  }
  if (createdCount > 0) {
    writeMockMetrics(current, storage);
  }
  return {
    createdCount,
    totalCount: Object.keys(current).length,
  };
}
