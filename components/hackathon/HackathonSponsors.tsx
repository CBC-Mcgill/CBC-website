/* eslint-disable @next/next/no-img-element -- layered SVG art positioned by CSS, not photos for next/image */
import Image from "next/image";

// Sponsors: three expansion cards, one per kind of sponsor, each plugged into the board like a RAM stick but a
// different part: an I/O bracket down its left end in the CPU cover's charcoal finish (gpu/bracket-cover.svg, cropped
// to the card), a painted board weathered like the sticks (ram/grime.svg, a corroded screw in each corner) and a row of gold contact pins along its
// bottom edge split by the key notch. On each board the sponsors' logos sit in large white windows across the full
// column, so they read big and in their own colours (hackathon.css, "Sponsors").
const ART = "/hackathon-3d/assets/gpu";
const LOGOS = "/hackathon-3d/assets/sponsors";

// `fill`: a logo on its own coloured square, cropped to fill the whole window instead of sitting in white bars;
// `wordmark`: a small wordmark on a square of white, cropped to its middle so it fills the window
type Sponsor = { name: string; href: string; logo?: string; w?: number; h?: number; wordmark?: boolean; fill?: boolean };
const GROUPS: { title: string; sponsors: Sponsor[] }[] = [
  {
    title: "Track prizes",
    sponsors: [
      { name: "Rootly", href: "https://rootly.com", logo: "rootlyhq_logo.jpg", fill: true },
      { name: "PCare+", href: "https://pcare.ca", logo: "pcare+_logo.jpg", fill: true },
      { name: "Brim Financial", href: "https://brimfinancial.com", logo: "brimfinancial_logo.jpg", fill: true },
    ],
  },
  {
    title: "Food and drink",
    sponsors: [
      { name: "Domino’s", href: "https://dominos.com", logo: "dominos_pizza_logo.jpg" },
      { name: "poppi", href: "https://drinkpoppi.com", logo: "poppi_logo.jpg", fill: true },
      { name: "Red Bull", href: "https://redbull.com", logo: "red_bull_logo.jpg" },
    ],
  },
  {
    title: "Partners",
    sponsors: [
      { name: "Anthropic", href: "https://anthropic.com", logo: "anthropic_mark.png", w: 172, h: 122 },
      { name: "McGill Ventures", href: "https://mcgillvc.ca", logo: "mcgill_ventures_logo.jpg", wordmark: true },
      { name: "Your company", href: "mailto:mcgillclaudebuilders@gmail.com?subject=Hackathon%202027%20sponsorship" },
    ],
  },
];

export function HackathonSponsors() {
  return (
    <section className="inside sponsors" id="sponsors" aria-labelledby="sponsors-title">
      <div className="wide">
        <div className="section-head">
          <h2 id="sponsors-title">Sponsors</h2>
          <p>These organizations backed the 2026 hackathon. Sponsors for 2027 haven’t been announced.</p>
          {/* the sponsorship package is public/sponsors.html, served at /sponsors (next.config.ts) */}
          <a className="port-link" href="/sponsors">Sponsorship package</a>
        </div>
        <div className="xcards">
          {GROUPS.map((g, i) => (
            <div className={`xcard xcard-${i + 1}`} key={g.title}>
              <img className="xcard-bracket" src={`${ART}/bracket-cover.svg`} alt="" aria-hidden="true" />
              <div className="xcard-board">
                <div className="xcard-wear" aria-hidden="true">
                  {["tl", "tr", "bl", "br"].map((c) => (
                    <img key={c} className={`screw ${c}`} src="/hackathon-3d/assets/ram/screw.svg" alt="" />
                  ))}
                </div>
                <h3 className="xcard-label">{g.title}</h3>
                <ul>
                  {g.sponsors.map((s) => (
                    <li key={s.name}>
                      <a className={s.logo ? "sponsor" : "sponsor empty"} href={s.href}>
                        <span className="logo">
                          {s.logo ? <Image className={s.fill ? "fill" : s.wordmark ? "wordmark" : undefined} src={`${LOGOS}/${s.logo}`} alt="" width={s.w ?? 200} height={s.h ?? 200} sizes="(max-width: 760px) 90vw, 340px" /> : <span className="plus" aria-hidden="true"></span>}
                        </span>
                        <span className="sponsor-text"><strong>{s.name}</strong></span>
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="contacts" aria-hidden="true"><i></i><i></i></div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
