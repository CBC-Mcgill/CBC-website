import Image, { getImageProps } from "next/image";
import { ScrollCue } from "./ScrollCue";

// A still of the scene's opening frame (one for wide screens, one for tall ones), shown from the first paint until the
// live scene is ready, and kept if it never loads. Re-capture it when the hero scene changes.
function HeroStill() {
  // getImageProps does not preload, so ask for the still eagerly and ahead of everything else
  const common = { alt: "", sizes: "100vw", loading: "eager", fetchPriority: "high" } as const;
  const wide = getImageProps({ ...common, src: "/hackathon-3d/assets/hero-still-landscape.jpg", width: 2377, height: 1392 }).props;
  const tall = getImageProps({ ...common, src: "/hackathon-3d/assets/hero-still-portrait.jpg", width: 645, height: 1290 }).props;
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
        {/* last year's audience as a warm duotone with grain (baked into the jpg), screen-blended over the top of the scene and gone before the headline ends */}
        <div className="hero-photo" aria-hidden="true">
          <Image src="/assets/hackathon_26_photos/2U3A6008-duotone.jpg" alt="" fill sizes="100vw" loading="eager" unoptimized />
        </div>
        <div className="screen-fill" aria-hidden="true"></div>
        <div className="hero-copy">
          <p className="event-date">
            <time dateTime="2027-04-07">April 7, 2027</time>
            <span aria-hidden="true"></span>McGill University
          </p>
          <h1 id="event-name">
            Claude Builders
            <br />
            AI Hackathon
          </h1>
          <details className="apply">
            <summary className="command" aria-label="Apply now">
              <span className="command-line" aria-hidden="true">
                <span className="prompt">&gt;</span> apply
              </span>
              <kbd aria-hidden="true">↵</kbd>
            </summary>
            <p className="apply-status">Applications coming soon.</p>
          </details>
        </div>
        <ScrollCue />
      </div>
    </div>
  );
}
