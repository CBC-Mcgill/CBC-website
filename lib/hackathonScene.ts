import { readFileSync } from "node:fs";
import { join } from "node:path";

const BASE = "/hackathon-3d";

function script(name: string) {
  return readFileSync(join(process.cwd(), "public", "hackathon-3d", "js", name), "utf8");
}

function version(source: string, name: string) {
  const value = source.match(new RegExp(`const ${name} = "(\\w+)"`))?.[1];
  if (!value) throw new Error(`${name} not found in the hackathon scene scripts`);
  return value;
}

/**
 * What the 3D hero downloads first. The version numbers and script URLs are read out of the scene scripts themselves
 * (server side, at build time), so a preload can never ask for a different file than the scene does.
 */
export function sceneFiles() {
  const scene = script("site-3d.js");
  const terminal = version(scene, "ASSET_V");
  const room = version(script("hero-room.js"), "ROOM_V");
  const imports = [scene, script("inside.js")]
    .flatMap((source) => [...source.matchAll(/^import .* from "(.+)";$/gm)])
    .map((m) => new URL(m[1], `http://x${BASE}/js/`));
  return {
    version: `${terminal}.${room}`,
    models: [`${BASE}/assets/cbc-terminal.glb?v=${terminal}`, `${BASE}/assets/hero-room/room.glb?v=${room}`],
    city: `${BASE}/assets/hero-room/buildings.webp`,
    scripts: [
      `${BASE}/js/inside.js`,
      `${BASE}/js/site-3d.js`,
      ...imports.map((url) => url.pathname + url.search),
      // what three.js and its loader import in turn
      `${BASE}/vendor/three/three.core.min.js`,
      `${BASE}/vendor/three/addons/utils/BufferGeometryUtils.js`,
    ],
  };
}
