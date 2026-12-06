// About: the Claude processor. With the dive transition the section starts with a short stretch of empty space, and the socket
// cover's two doors slide away as the processor scrolls up (public/hackathon-3d/js/inside-cpu.js). Otherwise it is a plain block.
export function HackathonAbout() {
  return (
    <section className="about inside logic" id="about" aria-labelledby="about-title">
      <div className="about-body">
        <div className="section-inner logic-core">
          <div className="cpu">
            <canvas className="cpu-chip" role="img" aria-label="A processor with the pixel Claude mascot engraved in its steel lid"></canvas>
            <canvas className="cpu-door" aria-hidden="true"></canvas>
            <canvas className="cpu-door" aria-hidden="true"></canvas>
          </div>
          <div className="about-text">
            <h2 id="about-title">One day to build with Claude</h2>
            <div className="logic-copy">
              <p>A one-day hackathon at McGill on Wednesday, April 7. Pick one of four tracks, build a prototype with Claude, and present it at the end of the day.</p>
            </div>
            <p className="prize"><strong>$3k</strong> <span>worth of prizes</span></p>
          </div>
        </div>
      </div>
    </section>
  );
}
