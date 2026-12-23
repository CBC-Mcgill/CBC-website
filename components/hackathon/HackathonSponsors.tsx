/* eslint-disable @next/next/no-img-element -- layered SVG art positioned by CSS, not photos for next/image */
import Image from "next/image";
import { Button } from "@/components/ui/Button";
import { clubLinks } from "@/data/links";
import type { CSSProperties, ReactNode } from "react";

// Sponsors: a graphics card's sleeve: the heading is its shroud, sitting on top of a dark recess wider than the column
// (gpu-sleeve) with brass power pipes out of each side (gpu/pipe-*.svg) bending out to the page edge, and a
// bracket edge (.seam) where Last year's cage ends above it.
// In the recess, three expansion cards, one per kind of sponsor, each plugged into the board like a RAM stick but a
// different part: an I/O bracket down its left end in the CPU cover's charcoal finish (gpu/bracket-cover.svg, cropped
// to the card) and a painted board weathered like the sticks (ram/grime.svg, a corroded screw in each corner). The
// cards are chained together by grey ribbon cables, card to card, instead of plugging into slots. On each board the sponsors' logos sit in large white windows across the full
// column, so they read big and in their own colours (hackathon.css, "Sponsors").
const ART = "/hackathon-3d/assets/gpu";
const LOGOS = "/hackathon-3d/assets/sponsors";

// Every logo sits whole inside its window (object-fit: contain, padded), never cropped. Vector logos where the sponsor
// publishes one; `w`/`h` are the file's own proportions. `bg` paints the window for a logo drawn in white on its brand
// colour; `size` (default 1) evens out how big each one reads, since a long wordmark and a compact mark fill the box differently.
type Sponsor = { name: string; href?: string; logo?: string; w?: number; h?: number; bg?: string; size?: number };
const GROUPS: { title: string; sponsors: Sponsor[] }[] = [
  {
    title: "Track prizes",
    sponsors: [
      { name: "Rootly", href: "https://rootly.com", logo: "rootly.svg", w: 998, h: 198 },
      // pcare.ca is offline, so no better file than the 200px original: its wordmark, cropped, on its own navy
      { name: "PCare+", logo: "pcare-wordmark.png", w: 159, h: 45, bg: "#081e81", size: 0.8 },
      { name: "Brim Financial", href: "https://brimfinancial.com", logo: "brim.png", w: 957, h: 322, size: 0.8 },
    ],
  },
  {
    title: "Food and drink",
    sponsors: [
      { name: "Domino’s", href: "https://dominos.com", logo: "dominos.svg", w: 1000, h: 209 },
      { name: "poppi", href: "https://drinkpoppi.com", logo: "poppi.svg", w: 91, h: 33, size: 0.85 },
      { name: "Red Bull", href: "https://redbull.com", logo: "redbull.svg", w: 380, h: 172 },
    ],
  },
  {
    title: "Partners",
    sponsors: [
      { name: "Anthropic", href: "https://anthropic.com", logo: "anthropic.svg", w: 35, h: 24, size: 0.75 },
      { name: "McGill Ventures", href: "https://mcgillvc.ca", logo: "mcgill-ventures.png", w: 2576, h: 302 },
      { name: "Your company", href: `mailto:${clubLinks.email}?subject=Hackathon%202027%20sponsorship` },
    ],
  },
];

function SponsorTile({ sponsor, children }: { sponsor: Sponsor; children: ReactNode }) {
  const className = sponsor.logo ? "sponsor" : "sponsor empty";
  if (!sponsor.href) return <div className={className}>{children}</div>;

  const isExternal = sponsor.href.startsWith("http");
  const newTab = isExternal ? { target: "_blank", rel: "noopener noreferrer" } : {};
  return <a className={className} href={sponsor.href} {...newTab}>{children}</a>;
}

export function HackathonSponsors() {
  return (
    <section className="inside sponsors" id="sponsors" aria-labelledby="sponsors-title">
      <span className="seam" aria-hidden="true"></span>
      {/* the machine around the card, the same parts art as behind the About processor (about/parts.webp), flipped
          so its fans sit on the other side, with a mirrored copy below so a tall section never runs past it */}
      <div className="sponsors-scenery" aria-hidden="true">
        <div className="sponsors-art">
          <img fetchPriority="low" src="/hackathon-3d/assets/about/parts.webp" alt="" />
          <img fetchPriority="low" className="mirror" src="/hackathon-3d/assets/about/parts.webp" alt="" />
        </div>
      </div>
      <div className="wide">
        {/* the heading is the card's shroud, sitting on top of the dark sleeve the cards are in; brass pipes run
            out of each side of the sleeve */}
        <div className="section-head gpu-shroud">
          <h2 id="sponsors-title">Sponsors</h2>
          <p>These organizations backed the 2026 hackathon. Sponsors for 2027 haven’t been announced.</p>
          {/* the sponsorship package is public/sponsors.html, served at /sponsors (next.config.ts) */}
          <Button variant="yellow" href="/sponsors">Sponsorship package</Button>
        </div>
        <div className="gpu-sleeve">
          <span className="gpu-pipes left" aria-hidden="true"></span>
          <span className="gpu-pipes right" aria-hidden="true"></span>
          <div className="xcards">
            {GROUPS.map((g, i) => (
              <div className={`xcard xcard-${i + 1}`} key={g.title}>
                <img fetchPriority="low" className="xcard-bracket" src={`${ART}/bracket-cover.svg`} alt="" aria-hidden="true" />
                <div className="xcard-board">
                  <div className="xcard-wear" aria-hidden="true">
                    {["tl", "tr", "bl", "br"].map((c) => (
                      <img key={c} fetchPriority="low" className={`screw ${c}`} src="/hackathon-3d/assets/ram/screw.svg" alt="" />
                    ))}
                  </div>
                  <h3 className="xcard-label">{g.title}</h3>
                  <ul>
                    {g.sponsors.map((s) => (
                      <li key={s.name}>
                        <SponsorTile sponsor={s}>
                          <span className="logo" style={{ backgroundColor: s.bg, "--logo-size": s.size } as CSSProperties}>
                            {s.logo ? <Image src={`${LOGOS}/${s.logo}`} alt="" width={s.w ?? 200} height={s.h ?? 200} sizes="(max-width: 560px) 90vw, 400px" unoptimized={s.logo.endsWith(".svg")} /> : <span className="plus" aria-hidden="true"></span>}
                          </span>
                          <span className="sponsor-text"><strong>{s.name}</strong></span>
                        </SponsorTile>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
