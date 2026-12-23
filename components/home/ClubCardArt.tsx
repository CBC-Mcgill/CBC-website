import s from "./ClubCards.module.css";

/*
  The three drawings on the "What the club does" cards: flat shapes in the site palette, no texture.
  Each rests in its first frame and loops while its card plays (PlayOnHover). Parts that move carry s.a plus a class
  naming their keyframes in ClubCards.module.css. The part marked data-clock tells PlayOnHover when a loop ends.
*/

/** The moving-part class: shares the card's one loop. */
const a = (name: string) => `${s.a} ${s[name]}`;

const navy = "#0e1866";

/** A laptop: code types in line by line, then a check pops up. */
export function WorkshopArt() {
  const lines = [
    { x: 126, w: 56, fill: "#ffc928" },
    { x: 142, w: 92, fill: "#fff" },
    { x: 142, w: 66, fill: "#8f9bff" },
    { x: 126, w: 38, fill: "#fff" },
  ];
  return (
    <svg viewBox="0 0 400 300" role="img" aria-label="A laptop with code being written on it">
      <rect x="96" y="40" width="208" height="150" rx="12" fill="#fff" />
      <rect x="106" y="50" width="188" height="130" rx="4" fill={navy} />
      <circle cx="200" cy="45" r="2" fill="#9aa5f5" />
      {lines.map(({ x, w, fill }, i) => (
        <rect key={i} className={`${a(`wL${i}`)} ${s.fromLeft}`} data-clock={i === 0 ? "" : undefined} x={x} y={70 + i * 24} width={w} height="10" rx="5" fill={fill} />
      ))}
      <rect className={a("wCursor")} x="172" y="142" width="8" height="14" rx="2" fill="#ffc928" />
      <path d="M64 190h272a6 6 0 0 1 6 6v4a12 12 0 0 1-12 12H70a12 12 0 0 1-12-12v-4a6 6 0 0 1 6-6z" fill="#c9cffd" />
      <path d="M176 190h48v3a5 5 0 0 1-5 5h-38a5 5 0 0 1-5-5z" fill="#9aa5f5" />
      <path d="M70 212h260" stroke="#8f9bff" strokeWidth="3" strokeLinecap="round" opacity=".6" />

      <g className={`${a("wCheck")} ${s.fromCentre} ${s.off}`}>
        <circle cx="300" cy="50" r="26" fill="#ffc928" />
        <path d="M288 50l8 8 16-17" fill="none" stroke={navy} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </svg>
  );
}

/** An open-end wrench grips a bolt from below and turns it twice, then a star shines. Both turn about (200, 130). */
export function BuildTeamArt() {
  const hex = "M200 108L219 119V141L200 152L181 141V119Z";
  return (
    <svg viewBox="0 0 400 300" role="img" aria-label="A wrench tightening a bolt, then a star shining">
      <defs>
        <mask id="club-wrench-jaw" maskUnits="userSpaceOnUse" x="0" y="0" width="400" height="300">
          <circle cx="200" cy="140" r="36" fill="#fff" />
          <rect x="180" y="96" width="40" height="36" fill="#000" />
          <circle cx="200" cy="132" r="20" fill="#000" />
        </mask>
      </defs>
      <ellipse cx="200" cy="284" rx="70" ry="7" fill="#000" opacity=".1" />
      <g className={`${a("tBolt")} ${s.tPivot}`}>
        <path d={hex} fill="#fff" />
        <circle cx="200" cy="130" r="8" fill="#e8b100" />
      </g>
      <g className={`${a("tWrench")} ${s.tPivot}`} data-clock="">
        <circle cx="200" cy="140" r="36" fill="#11121a" mask="url(#club-wrench-jaw)" />
        <rect x="186" y="160" width="28" height="112" rx="14" fill="#11121a" />
      </g>
      <path className={`${a("tStar")} ${s.fromCentre} ${s.off}`} d="M286 50l9 22 22 9-22 9-9 22-9-22-22-9 22-9z" fill="#fff" />
      <path className={`${a("tStar2")} ${s.fromCentre} ${s.off}`} d="M112 64l4 10 10 4-10 4-4 10-4-10-10-4 10-4z" fill="#fff" />
    </svg>
  );
}

/** A presentation screen on a stand flips through a project's slides. */
export function DemoDayArt() {
  return (
    <svg viewBox="0 0 400 300" role="img" aria-label="A presentation screen on a stand showing a project's slides">
      <path d="M196 206h8l34 62M204 206h-8l-34 62" stroke="#9aa5f5" strokeWidth="8" strokeLinecap="round" fill="none" />
      <path d="M200 206v62" stroke="#9aa5f5" strokeWidth="8" strokeLinecap="round" />
      <rect x="56" y="30" width="288" height="176" rx="10" fill="#fff" />
      <rect x="66" y="40" width="268" height="156" rx="4" fill={navy} />

      <g className={a("dSlide0")} data-clock="">
        {[
          [110, 52, "#8f9bff"],
          [148, 88, "#fff"],
          [186, 68, "#8f9bff"],
          [224, 112, "#ffc928"],
          [262, 84, "#fff"],
        ].map(([x, h, fill]) => (
          <rect key={x} x={x as number} y={174 - (h as number)} width="26" height={h} rx="4" fill={fill as string} />
        ))}
      </g>
      <g className={`${a("dSlide1")} ${s.off}`}>
        <path d="M98 166l50-42 40 26 48-54 66 32" fill="none" stroke="#ffc928" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="236" cy="96" r="10" fill="#fff" />
      </g>
      <g className={`${a("dSlide2")} ${s.off}`}>
        <rect x="98" y="66" width="120" height="14" rx="7" fill="#fff" />
        <rect x="98" y="94" width="180" height="10" rx="5" fill="#8f9bff" />
        <rect x="98" y="116" width="150" height="10" rx="5" fill="#8f9bff" />
        <rect x="98" y="146" width="72" height="26" rx="6" fill="#ffc928" />
      </g>
    </svg>
  );
}
