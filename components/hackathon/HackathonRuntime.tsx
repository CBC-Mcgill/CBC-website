"use client";

import { useEffect } from "react";

declare global {
  interface Window {
    __hackathonCleanups?: Array<() => void>;
  }
}

const BASE = "/hackathon-3d";

// three.js has to resolve as a bare import inside the scene scripts, so an import map points it at the vendored copy.
function ensureImportMap() {
  if (document.getElementById("hackathon-importmap")) return;
  const map = document.createElement("script");
  map.id = "hackathon-importmap";
  map.type = "importmap";
  map.textContent = JSON.stringify({
    imports: { three: `${BASE}/vendor/three/three.module.min.js`, "three/addons/": `${BASE}/vendor/three/addons/` },
  });
  document.head.append(map);
}

// Mounts and unmounts are queued one after another, so a quick unmount (React strict mode in development, or a fast
// navigation) can never tear down a scene that a newer mount has just started.
let queue: Promise<void> = Promise.resolve();
const teardown = () => window.__hackathonCleanups?.splice(0).forEach((cleanup) => cleanup());

// Starts the plain-JS scene (public/hackathon-3d/js) once the server-rendered markup is on the page, and tears it
// down on unmount so coming back to /hackathon starts from a clean page.
export function HackathonRuntime() {
  useEffect(() => {
    let cancelled = false;
    queue = queue.then(async () => {
      if (cancelled) return;
      ensureImportMap();
      const run = Date.now();
      // one at a time and each on its own: the sections (FAQ, photo previews, sprites) still work if the 3D scene fails
      try {
        await import(/* webpackIgnore: true */ `${BASE}/js/site-3d.js?run=${run}`);
      } catch (error) {
        console.warn("The hackathon scene failed to start.", error);
      }
      try {
        await import(/* webpackIgnore: true */ `${BASE}/js/inside.js?run=${run}`);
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
