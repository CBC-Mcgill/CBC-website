// The pinned 3D desk scene at the top of /hackathon. site-3d.js paints into the canvas and drives the camera from
// the scroll position; the copy is centred at the top of the scene and fades out as the camera moves in.
export function HackathonStage() {
  return (
    <div className="journey">
      <div className="stage">
        <canvas className="terminal-3d" aria-hidden="true"></canvas>
        <div className="screen-fill" aria-hidden="true"></div>
        <div className="hero-copy">
          <p className="event-date">
            <time dateTime="2027-04-07">April 7, 2027</time>
            <span aria-hidden="true"></span>McGill University
          </p>
          <h1 id="event-name">
            Claude Builders
            <br />
            AI Hackathon
          </h1>
          <details className="apply">
            <summary className="command" aria-label="Apply now">
              <span className="command-line" aria-hidden="true">
                <span className="prompt">&gt;</span> apply
              </span>
              <kbd aria-hidden="true">↵</kbd>
            </summary>
            <p className="apply-status">Applications coming soon.</p>
          </details>
        </div>
        <a className="scroll-link" href="#about">Scroll to enter <span aria-hidden="true">↓</span></a>
      </div>
    </div>
  );
}
