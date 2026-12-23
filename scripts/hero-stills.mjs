// Captures the pictures /hackathon shows while its 3D hero loads (public/hackathon-3d/assets/hero-stills and
// data/heroStills.json). Run it after any change to the hero scene, with the site running:
//
//   npm install --no-save playwright-core
//   node scripts/hero-stills.mjs http://localhost:3100
//
// It uses Playwright's headless shell, so no browser window opens. Set CHROME to use another headless Chrome.
//
// The live camera keeps a fixed core of the scene in view and steps back on narrow screens, so one picture cannot match
// every window: the wall and the desk shift against each other as the camera moves. Each picture below is composed for
// one stretch of window shapes, and is shown at the size and place the live scene has there (HackathonStage.tsx).
import { mkdir, readdir, rm, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";
import { chromium } from "playwright-core";
import sharp from "sharp";

const base = process.argv[2] ?? "http://localhost:3100";
const OUT = "public/hackathon-3d/assets/hero-stills";
const HEADER = 72;                       // --header-h
const WIDE = 16 / 9;                     // shape of the core on desktop, and on phones (site-3d.js, POSE)
const PHONE = 0.5 / (2 * 1.44 * Math.tan((12 * Math.PI) / 180));

// upTo: the widest window shape (width / height) the picture is for. stage: the hero's own shape it is composed for.
// cover: how wide the picture is, in cores. px: its width in pixels, small and large.
const narrow = (upTo, stage, px) => ({ upTo, stage, cover: 1.04, px });
const SETS = [
  { phone: true, core: PHONE, stills: [
    narrow(0.43, 0.43, [640, 1200]), narrow(0.49, 0.5, [640, 1200]), narrow(0.56, 0.57, [640, 1200]),
    narrow(0.64, 0.65, [640, 1280]), narrow(0.74, 0.76, [640, 1360]),
    { upTo: null, stage: 1, cover: 2.2, px: [1000, 2000] },
  ] },
  { phone: false, core: WIDE, stills: [
    narrow(0.62, 0.62, [900, 1600]), narrow(0.71, 0.72, [900, 1600]), narrow(0.81, 0.82, [900, 1600]),
    narrow(0.92, 0.94, [1000, 1800]), narrow(1.05, 1.08, [1000, 2000]), narrow(1.2, 1.24, [1200, 2200]),
    narrow(1.36, 1.42, [1280, 2400]), narrow(1.54, 1.61, [1440, 2720]),
    { upTo: 2.05, stage: 1.85, cover: 1.32, px: [1700, 3200] },
    { upTo: null, stage: 2.5, cover: 2.4, px: [2400, 3840] },
  ] },
];

const shell = join(homedir(), "Library/Caches/ms-playwright");
async function findChrome() {
  if (process.env.CHROME) return process.env.CHROME;
  const dir = (await readdir(shell).catch(() => [])).filter((d) => d.startsWith("chromium_headless_shell-")).sort().pop();
  return dir && join(shell, dir, "chrome-headless-shell-mac-arm64/chrome-headless-shell");
}

const browser = await chromium.launch({ executablePath: await findChrome(), args: ["--use-angle=metal"] });
await rm(OUT, { recursive: true, force: true });
await mkdir(OUT, { recursive: true });

async function capture(phone, core, { stage, cover, px }) {
  // the core fills the stage's width, or its height once the stage is wider than the core; the picture is `cover` cores
  // wide, and taller than the stage it is composed for, so it still covers the narrowest stage it is used on
  const fit = Math.min(stage, core);
  const overscan = stage >= core ? (phone ? 1.25 : 1.06) : phone ? 1.3 : 1.14;
  const shape = (cover * fit) / overscan;
  const scale = 2;
  // phones are told apart by the window's width (site-3d.js), so keep the capture on the right side of it
  const width = phone ? 660 : Math.max(720, Math.ceil(px[1] / scale));
  const height = Math.round(width / shape);
  const page = await browser.newPage({ viewport: { width, height: height + HEADER }, deviceScaleFactor: scale });
  await page.goto(`${base}/hackathon?still=${stage}&overscan=${overscan}`);
  await page.addStyleTag({ content: `html { overflow: hidden !important; scrollbar-gutter: auto !important; } .hk .stage { height: ${height}px !important; } .hk .hero-copy, .hk .hero-still, agentation-toolbar, nextjs-portal { display: none !important; } .hk .terminal-3d { transition: none !important; }` });
  await page.waitForSelector(".stage.has-3d", { timeout: 60000 });
  await page.waitForTimeout(700);
  const shot = await page.locator(".terminal-3d").screenshot({ type: "png" });
  await page.close();
  const name = `${phone ? "phone" : "wide"}-${String(stage).replace(".", "")}`;
  const files = await Promise.all(px.map(async (w) => {
    const src = `${name}-${w}.webp`;
    const { height: h } = await sharp(shot).resize({ width: w }).webp({ quality: 74, effort: 6 }).toFile(join(OUT, src));
    return { src, width: w, height: h };
  }));
  return { cover, files };
}

const sets = [];
for (const { phone, core, stills } of SETS) {
  const done = [];
  // three at a time: each is a full WebGL scene
  for (let i = 0; i < stills.length; i += 3) {
    done.push(...await Promise.all(stills.slice(i, i + 3).map(async (s) => ({ upTo: s.upTo, ...(await capture(phone, core, s)) }))));
  }
  sets.push({ phone, core: Number(core.toFixed(4)), stills: done });
}
const page = await browser.newPage();
await page.goto(`${base}/hackathon`);
const scene = await page.locator(".stage").getAttribute("data-scene");
await browser.close();
await writeFile("data/heroStills.json", `${JSON.stringify({ scene, sets }, null, 2)}\n`);
console.log(`Captured ${sets.flatMap((s) => s.stills).length} pictures of scene ${scene}.`);
