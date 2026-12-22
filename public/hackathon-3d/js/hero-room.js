// Hero room: the room round the terminal, after a reference painting (kept out of the site).
//
// The desk and the wall with the round window are modelled in Blender (archive-explorations/model/cbc-hero-room.blend,
// Vassili's hand edits) and exported to assets/hero-room/room.glb by export_hero_room.py. The export also carries
// "Terminal_Anchor", where the terminal stands in that file: site-3d.js moves its own painted terminal there.
// The distant buildings (one image plane), the sky and the modelling light stay here in code.
// Materials (concrete, worn wood) and the lights are set in site-3d.js, which owns the shared paint and weathering.
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

const RAD = Math.PI / 180;
const ROOM_V = "24";             // bump after re-exporting room.glb (busts the browser cache)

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
export function makeRoom(loadTexture) {
	const group = new THREE.Group();
	group.name = "HeroRoom";
	if (new URLSearchParams(location.search).has("debug")) window.__heroRoom = group;   // ?debug: inspect it from the console

	const ready = new GLTFLoader().loadAsync(`/hackathon-3d/assets/hero-room/room.glb?v=${ROOM_V}`).then((gltf) => {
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
			group.add(windowGlow(box), windowRecess(box));
		}
		return pose;
	});

	makeOutside(group, loadTexture);

	return { group, water: null, ready };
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
	loadTexture("/hackathon-3d/assets/hero-room/buildings.webp").then((t) => {
		t.colorSpace = THREE.SRGBColorSpace;
		plane.material.map = t;
		plane.material.opacity = 1;
		plane.material.needsUpdate = true;
	}).catch((err) => console.warn("Could not load the city outside the window.", err));
}
