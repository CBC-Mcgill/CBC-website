import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Clawd } from "@/components/Clawd";
import { PixelClawd } from "@/components/PixelClawd";
import { CountUp } from "@/components/motion/CountUp";
import { Button } from "@/components/ui/Button";
import { TokenValue } from "./TokenValue";
import s from "./design-system.module.css";

/*
  The living reference for the site's tokens and components.
  Development only: production builds render the 404 page here.
*/

export const metadata: Metadata = {
  title: "Design system",
  robots: { index: false, follow: false },
};

const sections = [
  ["principles", "Principles"],
  ["colour", "Colour"],
  ["type", "Typography"],
  ["space", "Spacing"],
  ["shape", "Radius"],
  ["motion", "Motion"],
  ["buttons", "Buttons"],
  ["chips", "Chips"],
  ["panels", "Panels and bands"],
  ["media", "Media"],
  ["mascot", "Clawd"],
  ["numbers", "Count up"],
  ["a11y", "Accessibility"],
] as const;

const colours = [
  { token: "--white", use: "Page background. Never cream or off-white." },
  { token: "--black", use: "Headings, primary buttons, the black panel." },
  { token: "--blue", use: "Brand colour: blue panel, hover states, focus ring." },
  { token: "--blue-deep", use: "Text on ice." },
  { token: "--marigold", use: "Energy: yellow buttons, tape, Live chip, selection." },
  { token: "--marigold-light", use: "Yellow button hover." },
  { token: "--claude", use: "Clawd, and the one free-credits panel on the home page." },
  { token: "--ice", use: "Tinted surface behind screenshots, In progress chip." },
  { token: "--ink-2", use: "Body copy." },
  { token: "--ink-3", use: "Secondary copy." },
  { token: "--line", use: "Hairlines and frame borders." },
];

const typeScale = [
  { token: "--text-display", sample: "Build things", note: "Hero only" },
  { token: "--text-h1", sample: "Page title", note: "Every h1, weight 400" },
  { token: "--text-h2", sample: "Section title", note: "Weight 700 (500 on home)" },
  { token: "--text-h3", sample: "Card title", note: "Weight 600" },
  { token: "--text-lead", sample: "A lead paragraph under a title.", note: "Intros" },
  { token: "--text-body", sample: "Body copy for everything else.", note: "17px" },
  { token: "--text-small", sample: "Small print and captions.", note: "Metadata" },
  { token: "--text-tiny", sample: "Chip label", note: "Mono labels" },
];

const space = ["--s-1", "--s-2", "--s-3", "--s-4", "--s-5", "--s-6", "--s-7", "--s-8", "--s-9"];
const radii = [
  { token: "--r-sm", use: "Chips, focus ring" },
  { token: "--r-md", use: "Buttons" },
  { token: "--r-lg", use: "Frames, portraits" },
];

function Section({ id, title, intro, children }: { id: string; title: string; intro: string; children: React.ReactNode }) {
  return (
    <section id={id} className={s.section} aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`}>{title}</h2>
      <p className={s.intro}>{intro}</p>
      {children}
    </section>
  );
}

function Rules({ dos, donts }: { dos: string[]; donts: string[] }) {
  return (
    <div className={s.rules}>
      <div className={s.do}>
        <h3>Do</h3>
        <ul>{dos.map((d) => <li key={d}>{d}</li>)}</ul>
      </div>
      <div className={s.dont}>
        <h3>Don’t</h3>
        <ul>{donts.map((d) => <li key={d}>{d}</li>)}</ul>
      </div>
    </div>
  );
}

export default function DesignSystemPage() {
  if (process.env.NODE_ENV === "production") notFound();

  return (
    <div className={`container ${s.layout}`}>
      <nav className={s.toc} aria-label="Design system sections">
        <p className={s.tocTitle}>On this page</p>
        <ul>
          {sections.map(([id, label]) => (
            <li key={id}>
              <a href={`#${id}`}>{label}</a>
            </li>
          ))}
        </ul>
      </nav>

      <div className={s.body}>
        <header className={s.head}>
          <span className="chip chip-building">Dev only</span>
          <h1>Design system</h1>
          <p className="lead">
            The tokens and components every page is built from. Values are read live from{" "}
            <code>app/globals.css</code>, so this page is always current. It 404s in production.
          </p>
        </header>

        <Section id="principles" title="Principles" intro="A workbench: white paper, black type, one brand blue, flat colour with hard edges, and real artefacts doing the visual work.">
          <ul className={s.principles}>
            <li><strong>Real over decorative.</strong> Product screenshots and club photos, never stock or generated imagery.</li>
            <li><strong>One of each.</strong> One brand blue, one marigold section per page, one orchestrated motion moment per page.</li>
            <li><strong>Plain words.</strong> No eyebrows, all-caps labels, numbered markers, arrows on buttons, or middle dots.</li>
            <li><strong>Shared first.</strong> Reuse the classes and components here before writing page CSS.</li>
          </ul>
        </Section>

        <Section id="colour" title="Colour" intro="Five working colours plus inks. Every text pairing meets 4.5:1.">
          <ul className={s.swatches}>
            {colours.map((c) => (
              <li key={c.token}>
                <span className={s.swatch} style={{ background: `var(${c.token})` }} />
                <strong>{c.token}</strong>
                <TokenValue name={c.token} />
                <p>{c.use}</p>
              </li>
            ))}
          </ul>
        </Section>

        <Section id="type" title="Typography" intro="Switzer for all text. Departure Mono only for small labels: chips, stickers, footer headings, hackathon headings.">
          <table className={s.table}>
            <thead>
              <tr><th>Token</th><th>Sample</th><th>Value</th><th>Use</th></tr>
            </thead>
            <tbody>
              {typeScale.map((t) => (
                <tr key={t.token}>
                  <td><code>{t.token}</code></td>
                  <td>
                    <span className={s.typeSample} style={{ fontSize: `var(${t.token})`, fontFamily: t.token === "--text-tiny" ? "var(--font-mono)" : undefined }}>
                      {t.sample}
                    </span>
                  </td>
                  <td><TokenValue name={t.token} /></td>
                  <td>{t.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <Rules
            dos={["Titles use --title-weight, --title-leading and --title-tracking.", "Use .lead, .muted and .small for copy roles."]}
            donts={["Italicise or recolour one word in a heading.", "Use font-stretch: Switzer has no width axis."]}
          />
        </Section>

        <Section id="space" title="Spacing" intro="A 4px base scale. Sections use --section-y; the page gutter is --gutter.">
          <ul className={s.spaceList}>
            {space.map((t) => (
              <li key={t}>
                <code>{t}</code>
                <TokenValue name={t} />
                <span className={s.spaceBar} style={{ width: `var(${t})` }} />
              </li>
            ))}
            <li><code>--section-y</code><TokenValue name="--section-y" /><span className={s.muted}>Section padding</span></li>
            <li><code>--gutter</code><TokenValue name="--gutter" /><span className={s.muted}>Page side margin</span></li>
          </ul>
        </Section>

        <Section id="shape" title="Radius" intro="Small and square-ish. Nothing is pill-shaped. Home panels use 14px.">
          <ul className={s.radii}>
            {radii.map((r) => (
              <li key={r.token}>
                <span style={{ borderRadius: `var(${r.token})` }} />
                <code>{r.token}</code> <TokenValue name={r.token} />
                <p>{r.use}</p>
              </li>
            ))}
          </ul>
        </Section>

        <Section id="motion" title="Motion" intro="Motion answers the visitor. One orchestrated moment per page at most, and everything collapses under prefers-reduced-motion.">
          <div className={s.motionRow}>
            <div className={s.motionDemo} tabIndex={0}>
              <span />
              <p>Hover or focus</p>
            </div>
            <dl className={s.motionTokens}>
              <div><dt><code>--dur</code></dt><dd><TokenValue name="--dur" /> for colour and state changes</dd></div>
              <div><dt><code>--ease-out</code></dt><dd><TokenValue name="--ease-out" /> for everything that moves</dd></div>
              <div><dt>Button press</dt><dd>Lifts 2px on hover in 120ms</dd></div>
              <div><dt>Count up</dt><dd>1400ms ease-out cubic, once, on scroll into view</dd></div>
            </dl>
          </div>
          <Rules
            dos={["Hover feedback, drag, and a single load moment.", "Animate transform and opacity only."]}
            donts={["Scroll reveals, pointer tilt, marquees or ambient loops.", "Animate layout properties like width or top."]}
          />
        </Section>

        <Section id="buttons" title="Buttons" intro="Every button on every page is <Button>. Sans text, no icons, one set width: 240px, or 150px small. Group them in .actions.">
          <div className={s.demoGrid}>
            <div className={s.demo}>
              <div className="actions">
                <Button as="button" type="button">Primary</Button>
                <Button as="button" type="button" variant="muted">Muted</Button>
              </div>
              <p className={s.caption}>On white: primary (black) with muted beside it.</p>
            </div>
            <div className={`${s.demo} band-blue`}>
              <div className="actions">
                <Button as="button" type="button" variant="yellow">Yellow</Button>
                <Button as="button" type="button" variant="muted">Muted</Button>
              </div>
              <p className={s.caption}>On blue and black: yellow, with muted adapting.</p>
            </div>
            <div className={`${s.demo} band-marigold`}>
              <div className="actions">
                <Button as="button" type="button">Primary</Button>
                <Button as="button" type="button" variant="muted">Muted</Button>
              </div>
              <p className={s.caption}>On marigold.</p>
            </div>
            <div className={s.demo}>
              <div className="actions">
                <Button as="button" type="button" size="small">Small</Button>
                <Button as="button" type="button" size="small" variant="muted">Small muted</Button>
              </div>
              <p className={s.caption}>size=&quot;small&quot; for the header and cards.</p>
            </div>
          </div>
          <pre className={s.code}>{`<Button href="/join">Join the club</Button>
<Button as={Link} variant="yellow" href="/hackathon">See the recap</Button>
<Button variant="muted" size="small" href={url}>Open it</Button>`}</pre>
          <table className={s.table}>
            <thead><tr><th>Property</th><th>Value</th></tr></thead>
            <tbody>
              <tr><td>Height</td><td>48px (40px small)</td></tr>
              <tr><td>Width</td><td>240px (150px small), max 100%</td></tr>
              <tr><td>Padding</td><td>0 12px, text centred</td></tr>
              <tr><td>Type</td><td>Switzer 600, 16px (15px small)</td></tr>
              <tr><td>Radius</td><td><code>--r-md</code></td></tr>
              <tr><td>Hover</td><td>Primary turns blue and lifts 2px</td></tr>
            </tbody>
          </table>
          <Rules
            dos={["Keep labels short enough for the set width.", "Pair one strong button with one muted."]}
            donts={["Restyle a button per page.", "Use underlined text links as calls to action.", "Add icons or arrows."]}
          />
        </Section>

        <Section id="chips" title="Chips" intro="Small mono status labels. Use statusChipClass and statusLabel from data/projects.ts.">
          <div className={s.demo}>
            <div className="actions">
              <span className="chip chip-live">Live</span>
              <span className="chip chip-building">In progress</span>
              <span className="chip chip-muted">Archived</span>
            </div>
          </div>
        </Section>

        <Section id="panels" title="Panels and bands" intro="Flat colour, hard edges. Bands run full width; home page panels sit in the container with a 14px radius.">
          <ul className={s.panels}>
            <li className="band-blue"><strong>.band-blue</strong><span>Join and call-to-action panels</span></li>
            <li className="band-black"><strong>.band-black</strong><span>Hackathon panel</span></li>
            <li className="band-ice"><strong>.band-ice</strong><span>Behind screenshots</span></li>
            <li className="band-marigold"><strong>.band-marigold</strong><span>At most one per page</span></li>
            <li style={{ background: "var(--claude)", color: "var(--black)" }}><strong>Claude orange</strong><span>Free credits panel, black text only</span></li>
          </ul>
        </Section>

        <Section id="media" title="Media" intro="Every product screenshot is a taped-down print in a .frame. Portraits stay untaped.">
          <div className={s.mediaRow}>
            <div className={`frame ${s.print}`}>
              <span className="tape" />
              <span className="chip chip-live sticker">Live</span>
            </div>
            <ul className={s.principles}>
              <li><code>.frame</code> radius, border and ice background</li>
              <li><code>.tape</code>, <code>.tape-left</code>, <code>.tape-right</code> on a relative parent</li>
              <li><code>.sticker</code> a chip stuck on a frame corner</li>
              <li>Always <code>next/image</code>, always alt text</li>
            </ul>
          </div>
        </Section>

        <Section id="mascot" title="Clawd" intro="The Claude mascot. A sticker, not a logo: small, orange by default, never in the header.">
          <div className={`${s.demo} ${s.clawds}`}>
            <Clawd size={32} />
            <Clawd size={64} />
            <PixelClawd className={s.pixelClawd} />
          </div>
          <p className={s.caption}>Flat Clawd for small stickers; PixelClawd (the hackathon sprite grid) on the free credits plate, with a dark pixel outline.</p>
        </Section>

        <Section id="numbers" title="Count up" intro="Stat numbers count from zero once, the first time they scroll into view. Static under reduced motion and without JavaScript.">
          <div className={`${s.demo} ${s.stats}`}>
            <span><CountUp value={250} suffix="+" /></span>
            <span><CountUp value={5000} prefix="$" suffix="+" /></span>
          </div>
          <pre className={s.code}>{`<CountUp value={5000} prefix="$" suffix="+" />`}</pre>
        </Section>

        <Section id="a11y" title="Accessibility" intro="The floor every page meets.">
          <ul className={s.principles}>
            <li>Visible focus: a 3px blue ring, white on dark panels.</li>
            <li>Skip link, and a mobile menu that works without JavaScript.</li>
            <li>Alt text on every image; decorative art is aria-hidden.</li>
            <li>4.5:1 contrast for text. Check every route at 360, 768 and 1440px.</li>
          </ul>
        </Section>
      </div>
    </div>
  );
}
