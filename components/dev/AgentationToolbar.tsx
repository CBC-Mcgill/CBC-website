"use client";

import dynamic from "next/dynamic";

// Agentation is a dev-only annotation toolbar for giving visual feedback to coding agents.
// Loaded lazily and client-side only; the root layout renders this in development only.
const Agentation = dynamic(() => import("agentation").then((m) => m.Agentation), {
  ssr: false,
});

export function AgentationToolbar() {
  return <Agentation appName="CBC website" />;
}
