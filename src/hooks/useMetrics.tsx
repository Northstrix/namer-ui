"use client";

import { useApp } from "@/context/app-context";
import { db, isMockFirebaseMode } from "@/lib/firebase";
import { cleanMockMetricKey, incrementMockMetric } from "@/lib/mockFirebaseStore";
import { doc, updateDoc, setDoc, increment } from "firebase/firestore";
import { useState } from "react";

const ANALYTICS_ENABLED = true;
const LOGGING_ENABLED = false;

export function useMetrics() {
  const { lang } = useApp(); // detect current language inside hook
  const [logs, setLogs] = useState<string[]>([]);

  const addLog = (msg: string) => {
    if (!LOGGING_ENABLED) return;
    setLogs((prev) => [...prev, msg]);
    console.log(msg);
  };

  // baseMetricKey is without language suffix
  async function sendAnalyticsIncrement(baseMetricKey: string): Promise<void> {
    if (!ANALYTICS_ENABLED) {
      addLog(`[Analytics disabled] Skipping metric: ${baseMetricKey}`);
      return;
    }

    const fullMetricKey = `${baseMetricKey}:${lang}`;
    const safeKey = cleanMockMetricKey(fullMetricKey);

    // LocalStorage / memory-backed mock Firebase store when Firebase env vars are absent
    if (isMockFirebaseMode || !db) {
      const result = incrementMockMetric(safeKey, 1);
      addLog(`[Mock Firebase] Incremented metric '${result.key}' -> ${result.value}`);
      return;
    }

    const metricsDocRef = doc(db, "data", "nextjsAppMetrics");

    try {
      await updateDoc(metricsDocRef, {
        [safeKey]: increment(1),
      });
      addLog(`[Analytics] Incremented metric '${safeKey}'`);
    } catch (error: any) {
      if (
        error.code === "not-found" ||
        error.message?.includes("No document to update")
      ) {
        try {
          await setDoc(metricsDocRef, { [safeKey]: 1 }, { merge: true });
          addLog(`[Analytics] Created metric '${safeKey}' with initial count`);
        } catch (setError: any) {
          addLog(`[Analytics] Failed to create metric '${safeKey}': ${setError.message || setError}`);
        }
      } else {
        addLog(`[Analytics] Failed to increment metric '${safeKey}': ${error.message || error}`);
      }
    }
  }

  return {
    logs,
    sendAnalyticsIncrement,
  };
}
