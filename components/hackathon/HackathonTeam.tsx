import Link from "next/link";

export function HackathonTeam() {
  return (
    <section className="inside team" id="team" aria-labelledby="team-title">
      <canvas className="chassis" aria-hidden="true"></canvas>
      <div className="wide">
        <div className="section-head">
          <h2 id="team-title">Meet the team</h2>
          <p>Claude Builder Club at McGill is run by students. See who’s behind the hackathon.</p>
        </div>
        <div className="crew">
          <canvas className="sprite" data-sprite="organizer" aria-hidden="true"></canvas>
          <canvas className="sprite" data-sprite="builder" aria-hidden="true"></canvas>
          <canvas className="sprite" data-sprite="wizard" aria-hidden="true"></canvas>
          <canvas className="sprite" data-sprite="hacker" aria-hidden="true"></canvas>
        </div>
        <Link className="port-link" href="/people">Meet the team</Link>
      </div>
    </section>
  );
}
