"use client";

import { useEffect } from "react";

type SceneModule = { mount: () => () => void };

const SCRIPTS = "/hackathon-3d/js";

// Starts the plain-JS sections and 3D scene (public/hackathon-3d/js) once the server-rendered markup is on the page,
// each on its own so the sections never wait for the scene, and tears them down on unmount.
export function HackathonRuntime() {
  useEffect(() => {
    let isMounted = true;
    const unmounts: Array<() => void> = [];

    async function start(file: string) {
      try {
        const { mount }: SceneModule = await import(/* webpackIgnore: true */ `${SCRIPTS}/${file}`);
        if (isMounted) unmounts.push(mount());
      } catch (error) {
        console.warn(`The hackathon script ${file} failed to start.`, error);
      }
    }

    start("inside.js");
    start("site-3d.js");

    return () => {
      isMounted = false;
      unmounts.forEach((unmount) => unmount());
    };
  }, []);
  return null;
}
