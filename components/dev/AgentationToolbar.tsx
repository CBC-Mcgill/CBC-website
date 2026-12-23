"use client";

import dynamic from "next/dynamic";

// Agentation is a dev-only annotation toolbar for giving visual feedback to coding agents.
// Loaded lazily and client-side only; the root layout renders this in development only.
const Agentation =
  process.env.NODE_ENV === "development"
    ? dynamic(() => import("agentation").then((m) => m.Agentation), { ssr: false })
    : null;

export function AgentationToolbar() {
  return Agentation && <Agentation appName="CBC website" />;
}
