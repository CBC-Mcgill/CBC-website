import type { CSSProperties } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/Button";

// Team, the last section: on the plain charcoal, a centred heading, the four crew sprites stuck on below it like
// die-cut stickers (a white edge, a small tilt each, lifting a little on hover), and the link to the team page under
// them (hackathon.css, "Team").
const CREW = ["organizer", "builder", "wizard", "hacker"];

export function HackathonTeam() {
  return (
    <section className="inside team" id="team" aria-labelledby="team-title">
      <div className="wide">
        <div className="team-head">
          <h2 id="team-title">Crafted by builders</h2>
          <p>Claude Builder Club at McGill is run by students. See who’s behind the hackathon.</p>
        </div>
        <ul className="crew" aria-hidden="true">
          {CREW.map((c, i) => (
            <li key={c} style={{ "--i": i } as CSSProperties}><canvas className="sprite" data-sprite={c} data-flat=""></canvas></li>
          ))}
        </ul>
        <Button variant="yellow" as={Link} href="/people">Meet the team</Button>
      </div>
    </section>
  );
}
