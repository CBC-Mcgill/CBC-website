/* eslint-disable @next/next/no-img-element -- layered SVG art positioned by CSS, not photos for next/image */
import Image from "next/image";

// Sponsors: a graphics card lying on the board. The logos sit on a plain white panel set into the shroud where a
// middle fan would be, so they read in their own colours; round it are the card's parts, all in
// public/hackathon-3d/assets/gpu: a fan either side (fan.svg), the I/O bracket at its left end (bracket.svg), two
// power sockets on its top edge (power.svg), heatsink fins showing under the shroud (fins.svg) and the PCIe edge
// plugged into its slot underneath (pcie.svg). The shroud is weathered with gpu/grime.svg (hackathon.css, "Sponsors").
const ART = "/hackathon-3d/assets/gpu";
const LOGOS = "/hackathon-3d/assets/sponsors";

// `wordmark`: a small wordmark on a square of white, scaled up so it fills the logo window
type Sponsor = { name: string; role: string; href: string; logo?: string; w?: number; h?: number; wordmark?: boolean };
const GROUPS: { title: string; sponsors: Sponsor[] }[] = [
  {
    title: "Track prizes",
    sponsors: [
      { name: "Rootly", role: "Neuroscience and mental health", href: "https://rootly.com", logo: "rootlyhq_logo.jpg" },
      { name: "PCare+", role: "Biology and physical health", href: "https://pcare.ca", logo: "pcare+_logo.jpg" },
      { name: "Brim Financial", role: "Economic empowerment and education", href: "https://brimfinancial.com", logo: "brimfinancial_logo.jpg" },
    ],
  },
  {
    title: "Food and drink",
    sponsors: [
      { name: "Domino’s", role: "Pizza", href: "https://dominos.com", logo: "dominos_pizza_logo.jpg" },
      { name: "poppi", role: "Drinks", href: "https://drinkpoppi.com", logo: "poppi_logo.jpg" },
      { name: "Red Bull", role: "Energy", href: "https://redbull.com", logo: "red_bull_logo.jpg" },
    ],
  },
  {
    title: "Partners",
    sponsors: [
      { name: "Anthropic", role: "Partner", href: "https://anthropic.com", logo: "anthropic_mark.png", w: 172, h: 122 },
      { name: "McGill Ventures", role: "Partner", href: "https://mcgillvc.ca", logo: "mcgill_ventures_logo.jpg", wordmark: true },
      { name: "Your company", role: "Sponsor the 2027 hackathon", href: "mailto:mcgillclaudebuilders@gmail.com?subject=Hackathon%202027%20sponsorship" },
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
        </div>
        <div className="gpu">
          <div className="gpu-board">
            <img className="gpu-power" src={`${ART}/power.svg`} alt="" aria-hidden="true" />
            <img className="gpu-bracket" src={`${ART}/bracket.svg`} alt="" aria-hidden="true" />
            <div className="gpu-card">
              <img className="gpu-fan left" src={`${ART}/fan.svg`} alt="" aria-hidden="true" />
              <div className="gpu-panel">
                {GROUPS.map((g) => (
                  <div className="sponsor-group" key={g.title}>
                    <h3>{g.title}</h3>
                    <ul>
                      {g.sponsors.map((s) => (
                        <li key={s.name}>
                          <a className={s.logo ? "sponsor" : "sponsor empty"} href={s.href}>
                            <span className="logo">
                              {s.logo ? <Image className={s.wordmark ? "wordmark" : undefined} src={`${LOGOS}/${s.logo}`} alt="" width={s.w ?? 200} height={s.h ?? 200} /> : <span className="plus" aria-hidden="true"></span>}
                            </span>
                            <span className="sponsor-text"><strong>{s.name}</strong><span>{s.role}</span></span>
                          </a>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
              <img className="gpu-fan right" src={`${ART}/fan.svg`} alt="" aria-hidden="true" />
            </div>
            <div className="gpu-fins" aria-hidden="true"></div>
          </div>
          <img className="gpu-pcie" src={`${ART}/pcie.svg`} alt="" aria-hidden="true" />
        </div>
      </div>
    </section>
  );
}
