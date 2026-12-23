"use client";

import { useEffect, useRef } from "react";

/** Shows a CSS custom property's live value from :root, so the page never drifts from globals.css. */
export function TokenValue({ name }: { name: string }) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    if (ref.current) ref.current.textContent = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  }, [name]);

  return <code ref={ref}>…</code>;
}
