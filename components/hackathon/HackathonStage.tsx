import { preload, preloadModule } from "react-dom";
import { Button } from "@/components/ui/Button";
import heroStills from "@/data/heroStills.json";
import { clubLinks } from "@/data/links";
import { sceneFiles } from "@/lib/hackathonScene";

const STILLS = "/hackathon-3d/assets/hero-stills";

type Still = { upTo: number | null; cover: number; files: { src: string; width: number; height: number }[] };
type StillSet = { phone: boolean; core: number; stills: Still[] };

// The scene's opening frame, shown from the first paint until the live scene is ready, and kept if it never loads. There
// is one picture for each stretch of window shapes, captured by scripts/hero-stills.mjs, and it is laid out by the
// camera's own rule: a core of the scene fits inside the stage (site-3d.js, POSE), and the picture is `cover` cores wide.
// The files are served as they are, already sized, rather than through next/image, whose first visitor would wait for
// the resize on the page's most important picture.
function HeroStill() {
  const sets = heroStills.sets as StillSet[];
  const all = sets.flatMap(({ phone, core, stills }) =>
    stills.map((still, i) => {
      const from = stills[i - 1]?.upTo;
      const media = [
        phone ? "(max-width: 699.98px)" : "(min-width: 700px)",
        from && `(min-aspect-ratio: ${from})`,
        still.upTo && `(max-aspect-ratio: ${still.upTo})`,
      ].filter(Boolean).join(" and ");
      const width = (w: string, h: string) => `calc(${still.cover} * min(${w}, ${h} * ${core}))`;
      return { ...still, phone, media, width };
    }),
  );
  if (!all.length) return null;
  const fallback = all[all.length - 2].files[0];
  return (
    <picture className="hero-still">
      <style>{all.map((s) => `@media ${s.media}{.hk .hero-still img{width:${s.width("100cqw", "100cqh")};top:${s.phone ? 58 : 50}%}}`).join("")}</style>
      {all.map((s) => (
        <source
          key={s.media}
          media={s.media}
          srcSet={s.files.map((f) => `${STILLS}/${f.src}?v=${heroStills.scene} ${f.width}w`).join(", ")}
          sizes={s.width("100vw", "(100svh - 72px)")}
          width={s.files[0].width}
          height={s.files[0].height}
        />
      ))}
      <img src={`${STILLS}/${fallback.src}`} alt="" loading="eager" fetchPriority="high" />
    </picture>
  );
}

// Start downloading the scene while the page hydrates instead of after: its scripts, the two models and the city.
function preloadScene() {
  const { version, scripts, models, city } = sceneFiles();
  for (const src of scripts) preloadModule(src, { as: "script" });
  for (const src of models) preload(src, { as: "fetch", crossOrigin: "anonymous", fetchPriority: "low" });
  preload(city, { as: "image", crossOrigin: "anonymous", fetchPriority: "low" });   // three loads it with CORS
  return version;
}

export function HackathonStage() {
  const scene = preloadScene();
  if (process.env.NODE_ENV === "development" && scene !== heroStills.scene) {
    console.warn("The hackathon hero scene has changed since its loading pictures were captured: run scripts/hero-stills.mjs.");
  }
  return (
    <div className="journey">
      <div className="stage" data-scene={scene}>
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
