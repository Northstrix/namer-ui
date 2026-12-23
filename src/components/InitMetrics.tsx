"use client";

import React, { useState } from "react";
import { componentNavItems } from "@/lib/component-nav";
import { showcaseItems } from "@/app/(showcase)/showcase/page";
import { db, isMockFirebaseMode } from "@/lib/firebase";
import { cleanMockMetricKey, initializeMockMetrics } from "@/lib/mockFirebaseStore";
import {
  doc,
  getDoc,
  setDoc,
} from "firebase/firestore";

const LANGUAGES = ["en", "he", "es"] as const;
type Language = (typeof LANGUAGES)[number];

const EVENT_SUFFIXES = ["image-card:hovered", "button:clicked"];

const CUSTOM_EVENTS = LANGUAGES.map(
  (lang) => `hero-section-github-button:clicked:${lang}`
);

const get21stDevLinkEvents = (
  components: { id: string }[],
  langs: Language[]
) =>
  components.flatMap(({ id }) =>
    langs.map((lang) => `${id}:21st-dev-link:clicked:${lang}`)
  );

const getShowcaseCardClickEvent = (
  components: { id: string }[], // use id from showcaseItems
  langs: Language[]
) =>
  components.flatMap(({ id }) =>
    langs.map((lang) => `showcase-card:${id}:clicked:${lang}`)
  );

function Console({ logs }: { logs: string[] }) {
  return (
    <div
      role="log"
      aria-live="polite"
      tabIndex={0}
      className="flex-1 overflow-y-auto rounded-lg border border-border bg-surface-recessed p-3.5 font-mono text-sm text-foreground/90 whitespace-pre-wrap break-words"
      style={{ maxHeight: "95vh" }}
    >
      {logs.length > 0 ? (
        logs.map((logMsg, i) => <div key={i}>{logMsg}</div>)
      ) : (
        <p className="text-muted-foreground">No logs yet.</p>
      )}
    </div>
  );
}

export default function NextjsAppMetrics() {
  const [logs, setLogs] = useState<string[]>([]);
  const [initializing, setInitializing] = useState(false);

  const addLog = (msg: string) => {
    setLogs((prev) => [...prev, msg]);
  };

  async function initializeFields(fieldsToCreate: string[]) {
    if (isMockFirebaseMode || !db) {
      const { createdCount, totalCount } = initializeMockMetrics(fieldsToCreate);
      if (createdCount > 0) {
        addLog(`Mock Firebase store: initialized ${createdCount} metric fields (${totalCount} total).`);
      } else {
        addLog(`Mock Firebase store: all ${totalCount} metric fields already exist.`);
      }
      return;
    }

    const metricsDocRef = doc(db, "data", "nextjsAppMetrics");
    try {
      const snap = await getDoc(metricsDocRef);
      const existing = snap.exists() ? snap.data() : {};
      const toCreate: Record<string, number> = {};
      for (const field of fieldsToCreate) {
        if (!(field in existing)) toCreate[field] = 0;
      }
      if (Object.keys(toCreate).length > 0) {
        await setDoc(metricsDocRef, toCreate, { merge: true });
        addLog(`Created ${Object.keys(toCreate).length} metric fields.`);
      } else {
        addLog("All metric fields already exist. No fields created.");
      }
    } catch (err: any) {
      addLog(`Initialization error: ${err.message || err.toString()}`);
    }
  }

  const initializeAllMetrics = async () => {
    setInitializing(true);

    const metrics: string[] = [];

    for (const { id } of componentNavItems) {
      for (const suffix of EVENT_SUFFIXES) {
        for (const lang of LANGUAGES) {
          metrics.push(cleanMockMetricKey(`${id}:${suffix}:${lang}`));
        }
      }
    }

    metrics.push(...get21stDevLinkEvents(componentNavItems, LANGUAGES).map(cleanMockMetricKey));

    metrics.push(...CUSTOM_EVENTS.map(cleanMockMetricKey));

    metrics.push(...getShowcaseCardClickEvent(showcaseItems, LANGUAGES).map(cleanMockMetricKey));

    await initializeFields(metrics);

    setInitializing(false);
  };

  return (
    <section
      className="mx-auto my-8 flex h-[95vh] max-w-[720px] flex-col rounded-xl border border-border bg-surface-base px-8 py-6 text-foreground shadow-lg"
    >
      <h2 className="mb-2 text-xl font-semibold text-foreground">
        Analytics: Initialize Metrics {isMockFirebaseMode ? "(Local Mock Store)" : ""}
      </h2>
      <p className="mb-6 text-sm leading-relaxed text-muted-foreground">
        Creates missing metric fields initialized to 0 for all tracked events and languages.
      </p>
      <div className="mb-8">
        <button
          onClick={initializeAllMetrics}
          disabled={initializing}
          className="rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-accent-foreground transition-colors hover:bg-accent/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
        >
          {initializing ? "Initializing..." : "Initialize All Metrics"}
        </button>
      </div>
      <Console logs={logs} />
    </section>
  );
}
