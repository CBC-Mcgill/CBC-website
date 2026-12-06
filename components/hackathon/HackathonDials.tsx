"use client";

import { DialRoot, useDialKit } from "dialkit";
import "dialkit/styles.css";
import { useEffect } from "react";

declare global {
  interface Window {
    __pondDials?: unknown;
  }
}

// Development-only tuning panel for the pond hero (public/hackathon-3d/js/site-3d.js reads window.__pondDials every
// frame). Not mounted right now: add <HackathonDials /> to app/hackathon/page.tsx to use it. Defaults match POND_DIALS
// in site-3d.js: use the panel's Copy button, then bake the values in there.
function PondDials() {
  const values = useDialKit(
    "Pond hero",
    {
      scene: {
        water: "#e8330c",
        light: [7.5, 0, 20, 0.1],
        warmth: [0.45, 0, 1, 0.01],
      },
    },
    { persist: true },
  );

  useEffect(() => {
    window.__pondDials = values;
  }, [values]);
  useEffect(() => () => {
    delete window.__pondDials;
  }, []);

  return <DialRoot position="bottom-right" theme="dark" />;
}

export function HackathonDials() {
  if (process.env.NODE_ENV === "production") return null;
  return <PondDials />;
}
