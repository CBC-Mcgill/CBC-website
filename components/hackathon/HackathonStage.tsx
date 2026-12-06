// The pinned 3D desk scene at the top of /hackathon. site-3d.js paints into the canvas and drives the camera from
// the scroll position; the copy sits over the scene and fades out as the camera moves in.
export function HackathonStage() {
  return (
    <div className="journey">
      <div className="stage">
        <canvas className="terminal-3d" aria-hidden="true"></canvas>
        <div className="screen-fill" aria-hidden="true"></div>
        <div className="stage-copy band-black">
          <h1 id="event-name">Claude Builders AI Hackathon</h1>
          <p>
            <time dateTime="2027-04-07">April 7, 2027</time> at McGill University. One day to build with Claude.
          </p>
          <details className="apply">
            <summary className="btn">Apply now</summary>
            <p className="apply-status">Applications coming soon.</p>
          </details>
        </div>
        <a className="scroll-link" href="#about">Scroll to enter <span aria-hidden="true">↓</span></a>
      </div>
    </div>
  );
}
