// Turns the hackathon page's textured SVG art into the .webp files the page shows.
//
//   node scripts/bake-art.mjs            every file
//   node scripts/bake-art.mjs grime cage  only files whose path contains one of these
//
// The .svg next to each .webp stays the source: edit that, then run this. The page does not use these SVGs directly
// because they are built from noise and blur filters, which Safari works out again every time a part of the page is
// repainted (up to a second and a half of frozen scrolling), and gets some of their blend modes wrong. SVGs without
// filters are cheap and are still used as they are.
//
// Needs Playwright's headless shell (no window opens). Set CHROME to use another headless Chrome.
import { execFile } from "node:child_process";
import { mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { homedir, tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { promisify } from "node:util";
import sharp from "sharp";

const ART = resolve("public/hackathon-3d/assets");
// width and height in pixels, about twice the largest size the page shows the art at, and the quality (88 unless given).
// The full-width noise textures are large files, so they are smaller and more compressed: they are soft, faint overlays
const SIZES = {
  "about/texture": [1280, 1600, 55], "about/grain": [480, 480, 60],
  "cpu/bay-texture": [1584, 1376], "cpu/board-art": [3000, 600], "cpu/bottom-edge": [2400, 152], "cpu/clip": [447, 258],
  "cpu/cpu-base": [768, 768], "cpu/cpu-behind-right": [520, 4398], "cpu/cpu-cover-left": [312, 624],
  "cpu/cpu-cover-right": [312, 624], "cpu/die": [768, 768], "cpu/mount": [96, 96], "cpu/rail-left": [83, 2598],
  "cpu/rail-right": [83, 2598], "cpu/top-edge": [2400, 76], "cpu/top-part-left": [498, 264], "cpu/top-part-right": [450, 246],
  "drive/cage": [720, 720], "drive/grime": [1440, 900, 60], "drive/handle": [660, 141],
  "gpu/bracket-cover": [144, 3000], "gpu/pipe-bottom": [200, 172], "gpu/pipe-top": [160, 180],
  "psu/grille": [390, 390], "psu/grime": [1440, 1080, 60], "psu/inlet": [500, 240], "psu/modular": [1520, 140], "psu/spray": [1080, 450, 75],
  "ram/grime": [1800, 480, 60], "ram/moss-bottom-right": [604, 266], "ram/moss-top-left": [564, 302],
  "tracks/grime": [1200, 1200, 55], "tracks/headers": [1320, 144],
};

const shells = join(homedir(), "Library/Caches/ms-playwright");
async function findChrome() {
  if (process.env.CHROME) return process.env.CHROME;
  const dir = (await readdir(shells).catch(() => [])).filter((d) => d.startsWith("chromium_headless_shell-")).sort().pop();
  if (!dir) throw new Error("No headless Chrome found: set CHROME to one.");
  return join(shells, dir, "chrome-headless-shell-mac-arm64/chrome-headless-shell");
}

const only = process.argv.slice(2);
const chrome = await findChrome();
const work = await mkdtemp(join(tmpdir(), "bake-art-"));
const font = pathToFileURL(resolve("public/fonts/switzer-variable.woff2"));

async function bake([name, [width, height, quality = 88]]) {
  const page = join(work, `${name.replace("/", "-")}.html`), shot = `${page}.png`;
  const source = join(ART, `${name}.svg`);
  // the art is shown as a file, as the page would; the spray is set in the site's font, which only inline SVG can use
  const art = name === "psu/spray" ? await readFile(source, "utf8") : `<img src="${pathToFileURL(source)}">`;
  await writeFile(page, `<!doctype html><style>@font-face{font-family:Switzer;src:url("${font}");font-weight:100 900}
    body{margin:0}img,svg{display:block;width:${width}px;height:${height}px}</style>${art}`);
  await promisify(execFile)(chrome, [
    "--allow-file-access-from-files", "--hide-scrollbars", "--force-device-scale-factor=1", "--default-background-color=00000000",
    `--window-size=${width},${height}`, "--virtual-time-budget=3000", `--screenshot=${shot}`, pathToFileURL(page).href,
  ]);
  const { size } = await sharp(shot).webp({ quality, alphaQuality: quality, smartSubsample: true, effort: 6 }).toFile(join(ART, `${name}.webp`));
  console.log(`${name}.webp  ${width}×${height}  ${Math.round(size / 1024)} KB`);
}

const jobs = Object.entries(SIZES).filter(([name]) => !only.length || only.some((part) => name.includes(part)));
const next = async () => { for (let job = jobs.shift(); job; job = jobs.shift()) await bake(job); };
await Promise.all([next(), next(), next()]);
await rm(work, { recursive: true, force: true });
