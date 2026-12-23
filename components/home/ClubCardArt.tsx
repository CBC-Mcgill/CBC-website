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
    { x: 122, w: 60, fill: "#ffc928" },
    { x: 138, w: 96, fill: "#fff" },
    { x: 138, w: 70, fill: "#8f9bff" },
    { x: 122, w: 40, fill: "#fff" },
  ];
  return (
    <svg viewBox="0 0 400 300" role="img" aria-label="A laptop with code being written on it">
      <rect x="92" y="40" width="216" height="150" rx="14" fill="#fff" />
      <rect x="104" y="52" width="192" height="126" rx="6" fill={navy} />
      {lines.map(({ x, w, fill }, i) => (
        <rect key={i} className={`${a(`wL${i}`)} ${s.fromLeft}`} data-clock={i === 0 ? "" : undefined} x={x} y={72 + i * 24} width={w} height="10" rx="5" fill={fill} />
      ))}
      <rect className={a("wCursor")} x="170" y="144" width="8" height="14" rx="2" fill="#ffc928" />
      <path d="M70 194h260l22 34a8 8 0 0 1-7 12H55a8 8 0 0 1-7-12z" fill="#c9cffd" />
      <rect x="170" y="200" width="60" height="8" rx="4" fill="#9aa5f5" />

      <g className={`${a("wCheck")} ${s.fromCentre} ${s.off}`}>
        <circle cx="300" cy="52" r="26" fill="#ffc928" />
        <path d="M288 52l8 8 16-17" fill="none" stroke={navy} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </svg>
  );
}

/* Three puzzle pieces that make one shape: knobs of radius 14 at mid-height, outer corners rounded. */
const pieces = [
  {
    d: "M92 90H160V148A14 14 0 1 1 160 172V230H92A12 12 0 0 1 80 218V102A12 12 0 0 1 92 90Z",
    fill: "#2338e5",
    icon: <path d="M98 136h34M98 152h44M98 168h24" stroke="#fff" strokeWidth="7" strokeLinecap="round" />,
  },
  {
    d: "M160 90H240V148A14 14 0 1 1 240 172V230H160V172A14 14 0 1 0 160 148Z",
    fill: "#fff",
    icon: <path d="M178 178l14-16 12 9 20-24" fill="none" stroke="#2338e5" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />,
  },
  {
    d: "M240 90H308A12 12 0 0 1 320 102V218A12 12 0 0 1 308 230H240V172A14 14 0 1 0 240 148Z",
    fill: "#11121a",
    icon: <path d="M262 180v-20M280 180v-38M298 180v-28" stroke="#ffc928" strokeWidth="10" strokeLinecap="round" />,
  },
];

/** Three people's pieces slide together into one thing, and it sparkles. */
export function BuildTeamArt() {
  return (
    <svg viewBox="0 0 400 300" role="img" aria-label="Three puzzle pieces fitting together into one">
      <ellipse cx="200" cy="262" rx="150" ry="12" fill="#000" opacity=".1" />
      <g className={`${a("tAll")} ${s.fromCentre}`} data-clock="">
        {pieces.map(({ d, fill, icon }, i) => (
          <g key={i} className={`${a(`tP${i}`)} ${s[`tRest${i}`]}`}>
            <path d={d} fill={fill} />
            {icon}
          </g>
        ))}
      </g>
      <path className={`${a("tStar")} ${s.fromCentre} ${s.off}`} d="M326 54l7 16 16 7-16 7-7 16-7-16-16-7 16-7z" fill="#fff" />
      <path className={`${a("tStar2")} ${s.fromCentre} ${s.off}`} d="M84 50l4 9 9 4-9 4-4 9-4-9-9-4 9-4z" fill="#fff" />
    </svg>
  );
}

const reactions = [
  { x: 128, fill: "#fff", icon: <path d="M128 268c-9-7-14-11-14-17a7 7 0 0 1 14-2 7 7 0 0 1 14 2c0 6-5 10-14 17z" fill="#e5484d" /> },
  { x: 200, fill: "#fff", icon: <path d="M200 244l4.5 9 10 1.5-7.2 7 1.7 10-9-4.7-9 4.7 1.7-10-7.2-7 10-1.5z" fill="#ffc928" /> },
  {
    x: 272,
    fill: "#fff",
    icon: (
      <g fill="#2338e5">
        <circle cx="265" cy="251" r="3.2" />
        <circle cx="279" cy="251" r="3.2" />
        <path d="M262 259a10 10 0 0 0 20 0z" />
      </g>
    ),
  },
];

/** A big screen flips through a project's slides, and reactions float up from the room. */
export function DemoDayArt() {
  return (
    <svg viewBox="0 0 400 300" role="img" aria-label="A presentation screen with reactions floating up">
      <rect x="196" y="196" width="8" height="26" fill="#9aa5f5" />
      <rect x="70" y="30" width="260" height="170" rx="14" fill={navy} />

      <g className={a("dSlide0")} data-clock="">
        {[
          [112, 52, "#8f9bff"],
          [148, 90, "#fff"],
          [184, 70, "#8f9bff"],
          [220, 112, "#ffc928"],
          [256, 84, "#fff"],
        ].map(([x, h, fill]) => (
          <rect key={x} x={x as number} y={170 - (h as number)} width="24" height={h} rx="4" fill={fill as string} />
        ))}
      </g>
      <g className={`${a("dSlide1")} ${s.off}`}>
        <path d="M104 160l50-42 40 26 46-52 56 30" fill="none" stroke="#ffc928" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="240" cy="92" r="10" fill="#fff" />
      </g>

      {reactions.map(({ x, fill, icon }, i) => (
        <g key={x}>
          <g className={`${a(`dR${i}`)} ${s.off}`}>
            <circle cx={x} cy="256" r="22" fill={fill} />
            {icon}
          </g>
          <circle cx={x} cy="256" r="22" fill={fill} />
          {icon}
        </g>
      ))}
    </svg>
  );
}
