export function HackathonAbout() {
  return (
    <section className="about inside logic" id="about" aria-labelledby="about-title">
      <canvas className="board" aria-hidden="true"></canvas>
      <div className="section-inner logic-core">
        <div className="mascot">
          <canvas className="sprite" data-sprite="toque" role="img" aria-label="Pixel art Claude mascot wearing a red toque and scarf"></canvas>
        </div>
        <h2 id="about-title">One day to build with Claude</h2>
        <div className="logic-copy">
          <p>Claude Builder Club is a student-led community at McGill. We learn to build with AI through hands-on workshops, small project teams, and demo days. On April 7, we’ll bring that community together for a one-day hackathon. Take an idea, build a prototype with Claude, and share what you made.</p>
        </div>
        <div className="prize">
          <canvas className="trophy" aria-hidden="true"></canvas>
          <p><strong>$3k</strong> <span>worth of prizes</span></p>
        </div>
      </div>
    </section>
  );
}
