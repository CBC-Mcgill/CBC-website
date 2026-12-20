import { getImageProps } from "next/image";
import { ScrollCue } from "./ScrollCue";
import { Button } from "@/components/ui/Button";
import { clubLinks } from "@/data/links";

// A still of the scene's opening frame (one for wide screens, one for tall ones), shown from the first paint until the
// live scene is ready, and kept if it never loads. Re-capture it when the hero scene changes.
function HeroStill() {
  // getImageProps does not preload, so ask for the still eagerly and ahead of everything else
  const common = { alt: "", sizes: "100vw", loading: "eager", fetchPriority: "high" } as const;
  const wide = getImageProps({ ...common, src: "/hackathon-3d/assets/hero-room-still-landscape.jpg", width: 1268, height: 742 }).props;
  const tall = getImageProps({ ...common, src: "/hackathon-3d/assets/hero-room-still-portrait.jpg", width: 692, height: 1363 }).props;
  return (
    <picture className="hero-still" aria-hidden="true">
      <source media="(max-aspect-ratio: 1/1)" srcSet={tall.srcSet} sizes={tall.sizes} />
      {/* eslint-disable-next-line @next/next/no-img-element -- art-directed <picture>; the props come from next/image */}
      <img {...wide} alt="" />
    </picture>
  );
}

// The pinned 3D desk scene at the top of /hackathon. site-3d.js paints into the canvas and drives the camera from
// the scroll position; the copy is centred at the top of the scene and fades out as the camera moves in.
export function HackathonStage() {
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
            <time dateTime="2027-04-07">April 7, 2027</time> at McGill University. <span>One day to build with Claude.</span>
          </p>
          <details className="apply">
            <Button variant="yellow" as="summary">Apply</Button>
            <div className="apply-status">
              <p className="apply-status-title">Applications coming soon.</p>
              <p>Join the <a href={clubLinks.discord}>club’s Discord</a> to hear when they open.</p>
            </div>
          </details>
        </div>
        <ScrollCue />
      </div>
    </div>
  );
}
