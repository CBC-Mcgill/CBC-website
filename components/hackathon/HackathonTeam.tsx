import Link from "next/link";

// Team, the last section: on the way out of the case. The charcoal lightens down to pale aluminium, and the crew sits
// on a board built like the About processor board (a plate lit from the top with a faint edge, a recessed bay with soft
// inner shadows, a screw in each corner) in a light palette. Each of the four crew sprites stands in its own socket
// with its designator and gold pads, wired by traces to the yellow link below (hackathon.css, "Team").
const CREW = ["organizer", "builder", "wizard", "hacker"];

export function HackathonTeam() {
  return (
    <section className="inside team" id="team" aria-labelledby="team-title">
      <div className="wide">
        <div className="section-head">
          <h2 id="team-title">Meet the team</h2>
          <p>Claude Builder Club at McGill is run by students. See who’s behind the hackathon.</p>
        </div>
        <div className="crew-board">
          <div className="crew-bay">
            <span className="crew-silk" aria-hidden="true">CBC CREW-01 2027</span>
            <ul className="crew" aria-hidden="true">
              {CREW.map((c, i) => (
                <li className="crew-slot" key={c}>
                  <canvas className="sprite" data-sprite={c}></canvas>
                  <span className="crew-ref">U{i + 1}</span>
                </li>
              ))}
            </ul>
            <div className="crew-bus" aria-hidden="true"></div>
            <Link className="port-link" href="/people">Meet the team</Link>
          </div>
        </div>
      </div>
    </section>
  );
}
