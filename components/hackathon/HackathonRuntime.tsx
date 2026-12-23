"use client";

import { useEffect } from "react";

declare global {
  interface Window {
    __hackathonCleanups?: Array<() => void>;
  }
}

const BASE = "/hackathon-3d";

// Mounts and unmounts are queued one after another, so a quick unmount (React strict mode in development, or a fast
// navigation) can never tear down a scene that a newer mount has just started.
let queue: Promise<void> = Promise.resolve();
const teardown = () => window.__hackathonCleanups?.splice(0).forEach((cleanup) => cleanup());

// A module runs once per URL, so every mount after the first asks for a new one. The first uses the plain URL, which
// HackathonStage preloads.
let runs = 0;

// Starts the plain-JS scene (public/hackathon-3d/js) once the server-rendered markup is on the page, and tears it
// down on unmount so coming back to /hackathon starts from a clean page.
export function HackathonRuntime() {
  useEffect(() => {
    let cancelled = false;
    queue = queue.then(async () => {
      if (cancelled) return;
      const run = runs++ ? `?run=${runs}` : "";
      // one at a time and each on its own: the sections (FAQ, photo previews, sprites) still work if the 3D scene fails
      try {
        await import(/* webpackIgnore: true */ `${BASE}/js/site-3d.js${run}`);
      } catch (error) {
        console.warn("The hackathon scene failed to start.", error);
      }
      try {
        await import(/* webpackIgnore: true */ `${BASE}/js/inside.js${run}`);
      } catch (error) {
        console.warn("The hackathon sections failed to start.", error);
      }
      if (!cancelled && location.hash.length > 1) document.getElementById(location.hash.slice(1))?.scrollIntoView();
    });
    return () => {
      cancelled = true;
      queue = queue.then(teardown);
    };
  }, []);
  return null;
}
