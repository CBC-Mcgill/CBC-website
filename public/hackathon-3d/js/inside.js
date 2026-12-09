// Inside the computer: About holds the Claude processor; from Tracks down to the footer the parts are mounted on the same plain ground.
// About is plain: just the Claude processor (inside-cpu.js), which the dive transition (dive.js) can snapshot.
import SPRITES from "./inside-sprites.js?v=4";
import { paintLaptop } from "./inside-laptop.js?v=3";
import { createCpu } from "./inside-cpu.js?v=15";

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

/* ------------------------------------------------------------------ sprites */
// Square pixels with a lit top-left edge, a shaded bottom-right edge and a hard drop shadow.
const K = 12;                                    // canvas pixels per sprite pixel
const BODY = "#cd7b5f", LIT = "#e39a7c", SHADE = "#a65c47";

function paintSprite(canvas, runs) {
	const px = new Map();
	for (const [x, y, w, c] of runs) for (let i = 0; i < w; i++) px.set(`${x + i},${y}`, c);
	const g = canvas.getContext("2d");
	g.clearRect(0, 0, canvas.width, canvas.height);
	g.fillStyle = "#0a050470";
	for (const key of px.keys()) {
		const [x, y] = key.split(",").map(Number);
		if (!px.has(`${x + 1},${y + 1}`)) g.fillRect((x + 1) * K, (y + 1) * K, K, K);
	}
	for (const [key, colour] of px) {
		const [x, y] = key.split(",").map(Number);
		let fill = colour;
		if (colour === BODY) {
			if (!px.has(`${x + 1},${y}`) || !px.has(`${x},${y + 1}`)) fill = SHADE;
			else if (!px.has(`${x - 1},${y}`) || !px.has(`${x},${y - 1}`)) fill = LIT;
		}
		g.fillStyle = fill;
		g.fillRect(x * K, y * K, K, K);
	}
}

for (const canvas of document.querySelectorAll("canvas[data-sprite]")) {
	const art = SPRITES[canvas.dataset.sprite];
	canvas.width = art.w * K;
	canvas.height = (art.h + 1) * K;             // one spare row for the drop shadow
	canvas.style.setProperty("--cols", art.w);
	canvas.style.setProperty("--rows", art.h + 1);
	paintSprite(canvas, art.frames[0]);
}
/* ------------------------------------------------------------------ FAQ switches */
for (const face of document.querySelectorAll(".bay-face")) {
	face.addEventListener("click", () => face.setAttribute("aria-expanded", String(face.getAttribute("aria-expanded") !== "true")));
}

/* ------------------------------------------------------------------ About: the Claude processor (inside-cpu.js) */
const about = document.getElementById("about");
createCpu(about);

/* ------------------------------------------------------------------ Tracks: the sticks stack as you scroll */
// Each stick is position: sticky (hackathon.css), so the next one slides over it and leaves its light bar showing.
// This only lights a stick's bar once it is well on screen.
const tracks = document.getElementById("tracks");
const sticks = [...tracks.querySelectorAll(".ram")];

function stackSticks() {
	const view = window.innerHeight;
	for (const stick of sticks) stick.classList.toggle("is-seated", stick.getBoundingClientRect().top < view * 0.8);
}
// A sticky stick lets go once the bank's end reaches the bottom of its margin box. Each stick but the last gets a
// bottom margin (--release, cancelled by the next stick's negative top margin, so the spacing is unchanged) that makes
// it let go at the moment the last stick settles into its slot. The whole stack then scrolls away together instead of
// the last stick riding up over the others.
function releaseTogether() {
	if (!sticks.length) return;
	for (const stick of sticks) stick.style.removeProperty("--release");
	const last = sticks[sticks.length - 1];
	const endOf = (stick) => parseFloat(getComputedStyle(stick).top) + stick.offsetHeight;
	const end = endOf(last);
	sticks.slice(0, -1).forEach((stick, i) => {
		const release = Math.max(0, end - endOf(stick));
		stick.style.setProperty("--release", `${release}px`);
		sticks[i + 1].style.setProperty("--release-prev", `${release}px`);
	});
}
const layoutTracks = () => { releaseTogether(); stackSticks(); };
const stickWatcher = new ResizeObserver(releaseTogether);
for (const stick of sticks) stickWatcher.observe(stick);


let queued = 0;
const onScroll = () => {
	queued ||= requestAnimationFrame(() => { queued = 0; stackSticks(); });
};
window.addEventListener("scroll", onScroll, { passive: true });
window.addEventListener("resize", layoutTracks);

/* ------------------------------------------------------------------ the laptop interior behind the team */
const team = document.getElementById("team");
function paintTeam() { paintLaptop(team.querySelector(".chassis"), team); }

/* ------------------------------------------------------------------ run */
function layoutAll() { layoutTracks(); paintTeam(); }
const teamWatcher = new ResizeObserver(paintTeam);
teamWatcher.observe(team);
layoutAll();
document.fonts.load('11px "Departure Mono"').then(layoutAll);
document.fonts.ready.then(layoutAll);
reducedMotion.addEventListener("change", layoutTracks);
(window.__hackathonCleanups ??= []).push(() => {
	cancelAnimationFrame(queued);
	teamWatcher.disconnect();
	stickWatcher.disconnect();
	window.removeEventListener("scroll", onScroll);
	window.removeEventListener("resize", layoutTracks);
	reducedMotion.removeEventListener("change", layoutTracks);
});
