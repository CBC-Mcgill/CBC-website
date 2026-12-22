import { getImageProps } from "next/image";
import { preload } from "react-dom";
import { Button } from "@/components/ui/Button";
import { clubLinks } from "@/data/links";

// A still of the scene's opening frame (one for wide screens, one for tall ones), shown from the first paint until the
// live scene is ready, and kept if it never loads. Re-capture it when the hero scene changes.
function HeroStill() {
  // getImageProps does not preload, so ask for the still eagerly and ahead of everything else
  const common = { alt: "", sizes: "100vw", loading: "eager", fetchPriority: "high" } as const;
  const wide = getImageProps({ ...common, src: "/hackathon-3d/assets/hero-room-still-landscape-6.jpg", width: 2506, height: 1486 }).props;
  const tall = getImageProps({ ...common, src: "/hackathon-3d/assets/hero-room-still-portrait-6.jpg", width: 1354, height: 2728 }).props;
  return (
    <picture className="hero-still">
      <source media="(max-aspect-ratio: 1/1)" srcSet={tall.srcSet} sizes={tall.sizes} />
      <img {...wide} alt="" />
    </picture>
  );
}

// The pinned 3D desk scene at the top of /hackathon. site-3d.js paints into the canvas and drives the camera from
// the scroll position; the copy is centred at the top of the scene and fades out as the camera moves in.
// Start downloading the scene while the page hydrates instead of after: the terminal and room models and the city
// picture. (three.js is not module-preloaded: its bare "three" imports need the import map, which is added later.) The ?v= values must match ASSET_V in site-3d.js and ROOM_V in hero-room.js (a mismatch only
// wastes the preload).
function preloadScene() {
  const base = "/hackathon-3d";
  preload(`${base}/assets/cbc-terminal.glb?v=26`, { as: "fetch", crossOrigin: "anonymous" });
  preload(`${base}/assets/hero-room/room.glb?v=24`, { as: "fetch", crossOrigin: "anonymous" });
  preload(`${base}/assets/hero-room/buildings.webp`, { as: "image", crossOrigin: "anonymous" });   // three loads it with CORS
}

export function HackathonStage() {
  preloadScene();
  return (
    <div className="journey">
      <div className="stage">
        <HeroStill />
        <canvas className="terminal-3d" aria-hidden="true"></canvas>
        <div className="screen-fill" aria-hidden="true"></div>
        <div className="hero-copy">
          <h1 id="event-name">
            Claude Builders
            <br />
            AI Hackathon
          </h1>
          <p className="event-date">
            <time dateTime="2027-04-07">April 7, 2027</time> at McGill University
          </p>
          <details className="apply">
            <Button variant="yellow" as="summary">Apply</Button>
            <div className="apply-status">
              <p className="apply-status-title">Applications coming soon.</p>
              <p>Join the <a href={clubLinks.discord}>club’s Discord</a> to hear when they open.</p>
            </div>
          </details>
        </div>
      </div>
    </div>
  );
}
