// Hero room: the room round the terminal, after a reference painting (kept out of the site).
//
// The desk and the wall with the round window are modelled in Blender (archive-explorations/model/cbc-hero-room.blend,
// Vassili's hand edits) and exported to assets/hero-room/room.glb by export_hero_room.py. The export also carries
// "Terminal_Anchor", where the terminal stands in that file: site-3d.js moves its own painted terminal there.
// The distant buildings (one image plane), the sky and the modelling light stay here in code.
// Materials (concrete, worn wood) and the lights are set in site-3d.js, which owns the shared paint and weathering.
import * as THREE from "../vendor/three/three.module.min.js";

const RAD = Math.PI / 180;
const ROOM_V = "41";             // bump after re-exporting room.glb (busts the browser cache)

// REF is the opening camera: it sees the terminal where the painting has it (24° fov, 16:9, 5.5° down, 1.44 m back).
// site-3d.js starts the camera here; the buildings plane is set square to it.
export const REF = (() => {
	const c = new THREE.PerspectiveCamera(24, 16 / 9, 0.01, 50);
	const e = 5.5 * RAD, d = 1.44, t = new THREE.Vector3(0.01, 0.2, -0.03);
	c.position.set(t.x, t.y + Math.sin(e) * d, t.z + Math.cos(e) * d);
	c.lookAt(t);
	c.updateMatrixWorld(true);
	c.updateProjectionMatrix();
	return c;
})();

const BUILDINGS_LIFT = 0.125;   // share of the buildings picture's height it is raised by (see makeOutside)

/* ------------------------------------------------------------------ the room */
// Returns at once; `ready` resolves with the terminal's pose (a Matrix4, or null) once room.glb is in, and rejects if it
// fails to load, so site-3d.js keeps the still picture instead of showing the terminal without its room.
// loadModel and loadTexture come from site-3d.js. `outside` settles once the city picture is in (or has failed).
export function makeRoom(loadModel, loadTexture) {
	const group = new THREE.Group();
	group.name = "HeroRoom";
	if (new URLSearchParams(location.search).has("debug")) window.__heroRoom = group;   // ?debug: inspect it from the console

	const ready = loadModel(`/hackathon-3d/assets/hero-room/room.glb?v=${ROOM_V}`).then((gltf) => {
		const room = gltf.scene;
		room.updateMatrixWorld(true);
		const anchor = room.getObjectByName("Terminal_Anchor");
		const pose = anchor ? anchor.matrixWorld.clone() : null;
		anchor?.removeFromParent();
		room.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
		group.add(room);
		const ring = room.getObjectByName("Window_Surround");
		if (ring) {
			const box = new THREE.Box3().setFromObject(ring);
			group.add(windowGlow(box), windowRecess(box), wallWear(box));
		}
		return pose;
	});

	const outside = makeOutside(group, loadTexture);

	return { group, ready, outside };
}

// the haze of the painting: light from the window blooms over its rim onto the wall. One additive plane just in front
// of the wall (behind the terminal, so the terminal hides it), bright across the opening, fading out past the rim.
function windowGlow(box) {
	const c = document.createElement("canvas"); c.width = c.height = 256;
	const g = c.getContext("2d"), grd = g.createRadialGradient(128, 128, 0, 128, 128, 128);
	// clear across the opening (the sky stays white), a ring of warm light on the rim, fading out onto the wall
	grd.addColorStop(0, "rgba(255,238,206,0)");
	grd.addColorStop(0.42, "rgba(255,238,206,0)");
	grd.addColorStop(0.53, "rgba(255,226,186,0.18)");    // kept light: a hint of spill on the rim, not a milky haze
	grd.addColorStop(0.64, "rgba(255,220,170,0.08)");
	grd.addColorStop(0.8, "rgba(255,210,160,0.02)");
	grd.addColorStop(1, "rgba(255,210,160,0)");
	g.fillStyle = grd; g.fillRect(0, 0, 256, 256);
	const map = new THREE.CanvasTexture(c);
	map.colorSpace = THREE.SRGBColorSpace;
	const size = box.getSize(new THREE.Vector3()), centre = box.getCenter(new THREE.Vector3());
	const glow = new THREE.Mesh(
		new THREE.PlaneGeometry(size.x * 1.6, size.y * 1.6),
		new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false }),
	);
	glow.position.set(centre.x, centre.y, box.max.z + 0.002);      // hugs the wall: the book leans right against it
	glow.name = "Window_Glow";
	glow.renderOrder = 2;
	return glow;
}

// worn, darker patches on the wall so it isn't one even colour: low on the left past the book, and a band following
// the ring's right edge from the desk up towards the top. A darkening decal laid just on the ring's face (the wall
// sits 18 mm behind it, too little to see from here), drawn under the sticky notes.
function wallWear(box) {
	const W = 2.4, H = 1.4, cx = 0, cy = 0.7, PX = 2048 / W;
	const c = document.createElement("canvas"); c.width = 2048; c.height = Math.round(H * PX);
	const g = c.getContext("2d");
	let seed = 19;
	const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
	const px = (x, y) => [(x - cx + W / 2) * PX, (cy + H / 2 - y) * PX];
	const blob = (x, y, r, a) => {
		const [u, v] = px(x, y), s = r * PX;
		const grd = g.createRadialGradient(u, v, 0, u, v, s);
		grd.addColorStop(0, `rgba(58,38,26,${a})`); grd.addColorStop(0.6, `rgba(58,38,26,${a * 0.5})`); grd.addColorStop(1, "rgba(58,38,26,0)");
		g.fillStyle = grd; g.fillRect(u - s, v - s, s * 2, s * 2);
	};
	// a stain: one flat, hard-edged painted shape with a ragged outline, like a brush mark of darker paint, often
	// running down into a drip (the painting's worn patches are flat shapes, not soft airbrushed spots)
	const stain = (x, y, rx, ry, a) => {
		const [u, v] = px(x, y), n = 64, ph = [rnd() * 6, rnd() * 6, rnd() * 6, rnd() * 6];
		const tone = 46 + rnd() * 20;
		g.fillStyle = `rgba(${tone + 14},${tone},${tone - 12},${a})`;
		g.beginPath();
		for (let k = 0; k <= n; k++) {
			const t = (k / n) * Math.PI * 2;
			let f = 1 + 0.22 * Math.sin(t * 2 + ph[0]) + 0.14 * Math.sin(t * 3 + ph[1]) + 0.08 * Math.sin(t * 7 + ph[2]) + 0.05 * Math.sin(t * 13 + ph[3]);
			f += 0.04 * (rnd() - 0.5);                          // a ragged brush edge
			const down = Math.max(0, Math.sin(t));             // canvas y runs down: let the bottom sag into a run
			g.lineTo(u + Math.cos(t) * rx * PX * f, v + Math.sin(t) * ry * PX * f * (1 + down * down * rnd() * 0.6));
		}
		g.closePath(); g.fill();
		for (let k = 0, runs = Math.floor(rnd() * 3); k < runs; k++) {    // a drip or two hanging from it
			const du = u + (rnd() - 0.5) * rx * PX * 1.2, dv = v + ry * PX * 0.7, len = (0.04 + rnd() * 0.12) * PX, w = (0.004 + rnd() * 0.01) * PX;
			g.beginPath(); g.moveTo(du - w, dv); g.lineTo(du + w, dv); g.lineTo(du + w * 0.3, dv + len); g.lineTo(du - w * 0.2, dv + len * 0.94); g.closePath(); g.fill();
		}
	};
	// a patch: a few overlapping stains along a path, larger ones faint, smaller ones a touch darker on top
	const patch = (path, spread, n, alpha) => {
		for (let k = 0; k < n; k++) {
			const t = rnd() * (path.length - 1), i = Math.floor(t), f = t - i;
			const [x0, y0] = path[i], [x1, y1] = path[Math.min(i + 1, path.length - 1)];
			const x = x0 + (x1 - x0) * f + (rnd() - 0.5) * spread * 2, y = y0 + (y1 - y0) * f + (rnd() - 0.5) * spread * 2;
			const big = rnd(), rx = 0.015 + big * 0.045;
			stain(x, y, rx, rx * (0.7 + rnd() * 0.8), alpha * (1.3 - big * 0.7));
		}
	};
	const ring = box.getCenter(new THREE.Vector3()), rr = box.getSize(new THREE.Vector3()).x / 2;
	const arc = (a0, a1, rad, steps = 12) => Array.from({ length: steps }, (_, k) => {
		const a = (a0 + (a1 - a0) * k / (steps - 1)) * Math.PI / 180;
		return [ring.x + Math.cos(a) * rad, ring.y + Math.sin(a) * rad];
	});
	patch([[-0.7, 0.04], [-0.66, 0.14], [-0.62, 0.22]], 0.05, 14, 0.3);    // left, past the book
	patch(arc(-62, 38, rr * 0.93), 0.05, 22, 0.24);                                                     // the ring's right edge
	patch([[0.78, 0.1], [0.86, 0.32]], 0.05, 7, 0.2);                                                   // low right, behind the plant
	// keep the glass clear: cut the window's opening out of the stain layer
	{
		const [u, v] = px(ring.x, ring.y), rad = rr * 0.93 * PX;      // off the glass and the ring's bevel
		g.globalCompositeOperation = "destination-out";
		const cut = g.createRadialGradient(u, v, rad * 0.96, u, v, rad * 1.04);
		cut.addColorStop(0, "rgba(0,0,0,1)"); cut.addColorStop(1, "rgba(0,0,0,0)");
		g.fillStyle = cut; g.fillRect(0, 0, c.width, c.height);
		g.globalCompositeOperation = "source-over";
	}
	const map = new THREE.CanvasTexture(c);
	map.colorSpace = THREE.SRGBColorSpace;
	const m = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, fog: false }));
	m.position.set(cx, cy, box.max.z + 0.0002);
	m.name = "Wall_Wear";
	m.renderOrder = 1;
	return m;
}

// depth in the window's recess: a soft shadow just inside the rim, deepest on the upper left, away from the sun
// (low on the right), so the opening reads as cut into a thick wall rather than painted on it
function windowRecess(box) {
	const c = document.createElement("canvas"); c.width = c.height = 512;
	const g = c.getContext("2d");
	const ring = (cx, cy, alpha) => {
		const grd = g.createRadialGradient(cx, cy, 0, cx, cy, 256);
		grd.addColorStop(0, "rgba(30,18,10,0)");
		grd.addColorStop(0.5, "rgba(30,18,10,0)");
		grd.addColorStop(0.555, `rgba(30,18,10,${alpha})`);
		grd.addColorStop(0.62, "rgba(30,18,10,0)");
		g.fillStyle = grd; g.fillRect(0, 0, 512, 512);
	};
	ring(256, 256, 0.16);                 // all round the rim
	ring(244, 268, 0.14);                 // shifted down-right, so the band thickens on the upper left
	const map = new THREE.CanvasTexture(c);
	map.colorSpace = THREE.SRGBColorSpace;
	const size = box.getSize(new THREE.Vector3()), centre = box.getCenter(new THREE.Vector3());
	const m = new THREE.Mesh(
		new THREE.PlaneGeometry(size.x * 1.6, size.y * 1.6),
		new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false, fog: false }),
	);
	m.position.set(centre.x, centre.y, box.max.z + 0.019);
	m.name = "Window_Recess";
	m.renderOrder = 2;
	return m;
}

// the city's flat ground strip dissolves downward into the sky, so when the camera looks down through the window
// (as it does moving in) there is no hard bottom edge, only haze
function cityFade() {
	const c = document.createElement("canvas"); c.width = 4; c.height = 512;
	const g = c.getContext("2d"), grd = g.createLinearGradient(0, 0, 0, 512);
	grd.addColorStop(0, "#fff"); grd.addColorStop(0.7, "#fff"); grd.addColorStop(0.84, "#000");
	g.fillStyle = grd; g.fillRect(0, 0, 4, 512);
	return new THREE.CanvasTexture(c);
}

// outside: the sky is the scene background (site-3d.js, skyGradient for the room); the distant city is the supplied
// image on one plane, square to REF and sized so it lands on the painting's own pixels
function makeOutside(group, loadTexture) {
	// far out (the room camera's far plane is 60 m), so the camera's own move barely shifts it: through the window it
	// behaves like a distant view, not a backdrop a few metres away
	const D = 18, h = 2 * D * Math.tan(12 * RAD), w = h * 16 / 9;
	const fwd = new THREE.Vector3();
	REF.getWorldDirection(fwd);
	const plane = new THREE.Mesh(
		new THREE.PlaneGeometry(w, h),
		new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false, fog: false, opacity: 0, alphaMap: cityFade() }),
	);
	const up = new THREE.Vector3(0, 1, 0).applyQuaternion(REF.quaternion);
	// raised by an eighth of the picture to follow the window, which sits higher than in the painting so it clears the
	// desk: the towers' feet stay just above the sill instead of sinking behind the wall
	plane.position.copy(REF.position).addScaledVector(fwd, D).addScaledVector(up, h * BUILDINGS_LIFT);
	plane.quaternion.copy(REF.quaternion);
	plane.renderOrder = -1;
	plane.name = "Buildings";
	group.add(plane);
	// the city stays high-key and a little hazy: light contrast, soft silhouettes, slightly see-through to the bright sky
	plane.material.onBeforeCompile = (sh) => {
		sh.fragmentShader = sh.fragmentShader.replace("#include <map_fragment>", `#include <map_fragment>
	diffuseColor.rgb = clamp((diffuseColor.rgb - 0.88) * 1.2 + 0.9, 0.0, 1.0);
	diffuseColor.a = mix(diffuseColor.a, smoothstep(0.2, 0.8, diffuseColor.a), 0.35) * 0.85;`);
	};
	plane.material.customProgramCacheKey = () => "buildings-crisp";
	return loadTexture("/hackathon-3d/assets/hero-room/buildings.webp").then((t) => {
		t.colorSpace = THREE.SRGBColorSpace;
		plane.material.map = t;
		plane.material.opacity = 1;
		plane.material.needsUpdate = true;
	}).catch((err) => console.warn("Could not load the city outside the window.", err));
}
