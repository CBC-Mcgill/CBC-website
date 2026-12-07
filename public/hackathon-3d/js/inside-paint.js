// Brush helpers for the hand-painted look (used by inside-laptop.js): gradients, loose brush strokes,
// warm rim light from the top left (the desk lamp's direction) and a little grain.

const DPR = () => Math.min(2, window.devicePixelRatio || 1);

function rng(seed) {
	return () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
}

/** Mix a #rrggbb colour towards cream (amount > 0) or deep plum (amount < 0). */
function tone(hex, amount, alpha = 1) {
	const from = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
	const to = amount > 0 ? [255, 226, 180] : [24, 8, 14];
	const t = Math.min(1, Math.abs(amount));
	const [r, g, b] = from.map((v, i) => Math.round(v + (to[i] - v) * t));
	return `rgba(${r},${g},${b},${alpha})`;
}

/** Size a canvas to its CSS box and return a context in CSS pixels. */
function prepare(canvas) {
	const w = canvas.clientWidth, h = canvas.clientHeight, dpr = DPR();
	if (!w || !h) return null;
	canvas.width = Math.round(w * dpr);
	canvas.height = Math.round(h * dpr);
	const g = canvas.getContext("2d");
	g.setTransform(dpr, 0, 0, dpr, 0, 0);
	return { g, w, h };
}

function brush(g, random, colour, { x, y, w, h }, count, strength = 1) {
	g.lineCap = "round";
	for (let i = 0; i < count; i++) {
		const sx = x + random() * w, sy = y + random() * h;
		const length = 14 + random() * 46, angle = -0.95 + random() * 0.5;
		g.strokeStyle = tone(colour, (random() - 0.5) * 0.7, (0.05 + random() * 0.11) * strength);
		g.lineWidth = 3 + random() * 13;
		g.beginPath();
		g.moveTo(sx, sy);
		g.quadraticCurveTo(sx + Math.cos(angle) * length * 0.5 + (random() - 0.5) * 8, sy + Math.sin(angle) * length * 0.5, sx + Math.cos(angle) * length, sy + Math.sin(angle) * length);
		g.stroke();
	}
}

function grain(g, random, w, h) {
	for (let i = 0; i < (w * h) / 90; i++) {
		g.fillStyle = random() > 0.55 ? "#ffe8c41f" : "#1a07082b";
		const s = 0.6 + random() * 1.4;
		g.fillRect(random() * w, random() * h, s, s);
	}
}

function gradient(g, x0, y0, x1, y1, stops) {
	const fill = g.createLinearGradient(x0, y0, x1, y1);
	stops.forEach((c, i) => fill.addColorStop(i / (stops.length - 1), c));
	return fill;
}

export { rng, tone, prepare, brush, grain, gradient };
