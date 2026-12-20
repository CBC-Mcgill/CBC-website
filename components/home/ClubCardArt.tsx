import { Cursor } from "./Cursor";
import s from "./ClubCards.module.css";

/*
  The three drawings on the "What the club does" cards: worn hardware in the style of the hackathon page, in the site
  palette. Each rests in its first frame and loops while its card plays (PlayOnHover). Parts that move carry s.a plus a
  class naming their keyframes in ClubCards.module.css. The first moving part of each drawing is its clock.
*/

/** The moving-part class: shares the card's one loop. */
const a = (name: string) => `${s.a} ${s[name]}`;

type Box = { x: number; y: number; width: number; height: number };

/** Ragged dark wear along the edges of a part, clipped to its shape. */
function Wear({ clip, opacity, ...box }: Box & { clip: string; opacity: number }) {
  return <image href="/assets/home/part-wear.webp" {...box} preserveAspectRatio="none" opacity={opacity} clipPath={`url(#${clip})`} />;
}

/** The thin lit edge round a part. */
function Rim({ x, y, width, height, rx, opacity, stroke = "#fff" }: Box & { rx: number; opacity: number; stroke?: string }) {
  return (
    <rect x={x + 0.75} y={y + 0.75} width={width - 1.5} height={height - 1.5} rx={rx - 0.5} fill="none" stroke={stroke} strokeOpacity={opacity} strokeWidth="1.5" />
  );
}

function Screw({ x, y, r, turn }: { x: number; y: number; r: number; turn: number }) {
  const arm = r * 0.6;
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle r={r + 1.6} cy=".8" opacity=".45" />
      <circle r={r} fill="url(#club-steel)" />
      <path d={`M${-arm} 0H${arm}M0 ${-arm}V${arm}`} transform={`rotate(${turn})`} stroke="#0b0c14" strokeOpacity=".75" strokeWidth={r * 0.3} strokeLinecap="round" />
    </g>
  );
}

/** The pixel creature from the hackathon chip, 12 by 8 pixels, 4 units each. */
function Creature({ fill, eye }: { fill: string; eye: string }) {
  return (
    <g fill={fill}>
      <path d="M8 0h32v24H8zM0 8h8v8H0zM40 8h8v8h-8z" />
      <path d="M12 4h4v4h-4zM32 4h4v4h-4z" fill={eye} />
      <path className={s.legs} d="M8 24h4v8H8zM28 24h4v8h-4z" />
      <path className={`${s.legs} ${s.legsLate}`} d="M16 24h4v8h-4zM36 24h4v8h-4z" />
    </g>
  );
}

const gradients: Record<string, [offset: number, color: string][]> = {
  pale: [[0, "#f5f6ff"], [0.5, "#cfd5fb"], [1, "#9ea9ea"]],
  dark: [[0, "#34364a"], [0.12, "#23242f"], [1, "#111218"]],
  deep: [[0, "#08090f"], [1, "#15161f"]],
  blue: [[0, "#5568ff"], [0.15, "#2f45f0"], [1, "#1a2bbd"]],
  yellow: [[0, "#ffe48a"], [0.15, "#ffc928"], [1, "#dc9f07"]],
  key: [[0, "#fff"], [0.72, "#dfe3fb"], [0.74, "#8d97cf"], [1, "#6a74b4"]],
  "key-yellow": [[0, "#ffd54f"], [0.72, "#ffc928"], [0.74, "#b98300"], [1, "#8f6500"]],
  "key-blue": [[0, "#4c60ff"], [0.72, "#2338e5"], [0.74, "#101f96"], [1, "#0b1670"]],
  crowd: [[0, "#2c3040"], [0.2, "#15161f"], [1, "#08090e"]],
  "crowd-back": [[0, "#1c2cb8"], [1, "#0e1870"]],
};

/** Paints shared by the three drawings. Render once, before them. */
export function ClubCardPaints() {
  return (
    <svg className={s.paints} width="0" height="0" aria-hidden="true">
      <defs>
        {Object.entries(gradients).map(([name, stops]) => (
          <linearGradient key={name} id={`club-${name}`} x2="0" y2="1">
            {stops.map(([offset, color]) => (
              <stop key={offset} offset={offset} stopColor={color} />
            ))}
          </linearGradient>
        ))}
        <radialGradient id="club-steel" cx=".35" cy=".3" r=".9">
          <stop stopColor="#8d90a6" />
          <stop offset=".6" stopColor="#50536a" />
          <stop offset="1" stopColor="#2a2c3a" />
        </radialGradient>
        <radialGradient id="club-glow-blue">
          <stop stopColor="#4c60ff" stopOpacity=".55" />
          <stop offset="1" stopColor="#2338e5" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="club-glow-yellow">
          <stop stopColor="#ffc928" stopOpacity=".9" />
          <stop offset=".45" stopColor="#ffc928" stopOpacity=".4" />
          <stop offset="1" stopColor="#ffc928" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="club-shadow">
          <stop stopColor="#05061a" stopOpacity=".55" />
          <stop offset="1" stopColor="#05061a" stopOpacity="0" />
        </radialGradient>
        <pattern id="club-scanlines" width="4" height="3" patternUnits="userSpaceOnUse">
          <rect width="4" height="1" fill="#fff" opacity=".045" />
        </pattern>
        <pattern id="club-vent" width="7" height="7" patternUnits="userSpaceOnUse">
          <circle cx="3.5" cy="3.5" r="1.7" fill="#05060c" opacity=".7" />
        </pattern>
      </defs>
    </svg>
  );
}

const codeLines = [
  [114, 56, 50, "#ffc928"],
  [170, 56, 84, "#fff"],
  [130, 76, 104, "#8f9bff"],
  [130, 96, 66, "#fff"],
  [202, 96, 44, "#ffc928"],
  [114, 116, 88, "#8f9bff"],
] as const;

/** The keyboard: three rows of twelve keys that widen towards the viewer, then the space bar row. */
const keys = [0, 1, 2, 3].flatMap((row) => {
  const left = 80 - row * 5.2;
  const right = 320 + row * 5.2;
  const y = 219 + row * 16;
  if (row === 3) {
    return [
      { x: left + 60, width: right - left - 120 },
      ...[left, left + 30, right - 56, right - 26].map((x) => ({ x, width: 26 })),
    ].map((key, i) => ({ ...key, y, height: 12, paint: "key", press: (i + 1) % 6 }));
  }
  const width = (right - left - 33) / 12;
  return Array.from({ length: 12 }, (_, i) => ({
    x: left + i * (width + 3),
    y,
    width,
    height: 13,
    paint: row === 1 && i === 11 ? "key-yellow" : (row === 0 && i === 0) || (row === 2 && i === 11) ? "key-blue" : "key",
    press: (row * 5 + i * 7 + ((i * i) % 5)) % 6,
  }));
});

/** Code types itself, then something runs. */
export function WorkshopArt() {
  return (
    <svg viewBox="0 0 400 320" role="img" aria-label="An old terminal with code running on it">
      <defs>
        <clipPath id="club-terminal"><rect x="72" y="14" width="256" height="200" rx="18" /></clipPath>
        <clipPath id="club-terminal-screen"><rect x="98" y="38" width="204" height="130" rx="7" /></clipPath>
        <clipPath id="club-terminal-base"><path d="M62 206h276l30 82a12 12 0 0 1-11 16H43a12 12 0 0 1-11-16z" /></clipPath>
      </defs>
      <ellipse cx="200" cy="300" rx="196" ry="20" fill="url(#club-shadow)" />

      <rect x="72" y="14" width="256" height="200" rx="18" fill="url(#club-pale)" />
      <Wear clip="club-terminal" x={72} y={14} width={256} height={200} opacity={0.34} />
      <Rim x={72} y={14} width={256} height={200} rx={18} opacity={0.7} />
      <rect x="86" y="26" width="228" height="154" rx="13" fill="url(#club-dark)" />
      <Rim x={86} y={26} width={228} height={154} rx={13} opacity={0.5} stroke="#000" />

      <rect x="98" y="38" width="204" height="130" rx="7" fill="#090a14" />
      <g clipPath="url(#club-terminal-screen)">
        <ellipse cx="200" cy="106" rx="150" ry="95" fill="url(#club-glow-blue)" />
        <g className={a("wCode")} data-clock="">
          {codeLines.map(([x, y, width, fill], i) => (
            <rect key={i} className={`${a(`wL${i}`)} ${s.fromLeft}`} x={x} y={y} width={width} height="8" fill={fill} />
          ))}
          <rect className={s.cursor} x="114" y="136" width="10" height="15" fill="#ffc928" />
        </g>
        <g className={`${a("wRun")} ${s.off}`}>
          <path className={a("wGround")} d="M98 146H302" stroke="#8f9bff" strokeWidth="3" strokeDasharray="9 6" />
          <g className={a("wWalk")}>
            <g transform="translate(176 110)"><Creature fill="#fff" eye="#0b0c14" /></g>
          </g>
        </g>
        <rect x="98" y="38" width="204" height="130" fill="url(#club-scanlines)" />
        <path d="M98 38h92L120 168H98z" fill="#fff" opacity=".035" />
      </g>

      <rect x="92" y="187" width="84" height="14" rx="4" fill="url(#club-vent)" />
      <circle cx="300" cy="195" r="6" fill="#0b0c14" opacity=".75" />
      <circle cx="300" cy="195" r="3.6" fill="#8a6a10" />
      <g className={`${a("wLed")} ${s.off}`}>
        <circle cx="300" cy="195" r="17" fill="url(#club-glow-yellow)" />
        <circle cx="300" cy="195" r="3.8" fill="#ffd95c" />
      </g>

      <path d="M62 206h276l30 82a12 12 0 0 1-11 16H43a12 12 0 0 1-11-16z" fill="url(#club-pale)" />
      <Wear clip="club-terminal-base" x={30} y={204} width={340} height={102} opacity={0.4} />
      <path d="M62 207h276" stroke="#fff" strokeOpacity=".8" strokeWidth="1.5" />
      <path d="M36 290q2 8 8 8h312q6 0 8-8" fill="none" stroke="#4a55a6" strokeOpacity=".6" strokeWidth="2" />
      <path d="M76 214h248l21 64a5 5 0 0 1-5 6H60a5 5 0 0 1-5-6z" fill="url(#club-deep)" />
      {keys.map(({ x, y, width, height, paint, press }) => (
        <rect key={`${x}-${y}`} className={a(`wK${press}`)} x={x.toFixed(1)} y={y} width={width.toFixed(1)} height={height} rx="2.5" fill={`url(#club-${paint})`} />
      ))}
    </svg>
  );
}

const parts = [
  { x: 54, paint: "blue", icon: <path d="M18 26h26M18 37h40M18 48h18M42 48h14" stroke="#fff" strokeWidth="5" /> },
  { x: 161, paint: "pale", icon: <path d="M16 50l13-15 12 8 20-22" fill="none" stroke="#2338e5" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" /> },
  { x: 268, paint: "yellow", icon: <path d="M18 54V38h10v16zM34 54V24h10v30zM50 54V32h10v22z" fill="#11121a" /> },
];

/** Three people each bring a piece, the pieces drop into one tray, and the project comes alive. */
export function BuildTeamArt() {
  return (
    <svg viewBox="0 0 400 320" role="img" aria-label="Three teammates drop their pieces into one project">
      <ellipse cx="200" cy="290" rx="186" ry="18" fill="url(#club-shadow)" />

      <ellipse className={`${a("tGlow")} ${s.off}`} data-clock="" cx="200" cy="74" rx="96" ry="66" fill="url(#club-glow-yellow)" />
      <g transform="translate(176 50)">
        <g className={`${a("tHop")} ${s.standing}`}>
          <Creature fill="#5c5f78" eye="#2a2c3a" />
          <g className={`${a("tFace")} ${s.off}`}><Creature fill="#fff" eye="#15161f" /></g>
        </g>
      </g>

      <rect x="34" y="110" width="332" height="168" rx="18" fill="url(#club-dark)" />
      <Rim x={34} y={110} width={332} height={168} rx={18} opacity={0.18} />
      <rect x="46" y="122" width="308" height="144" rx="11" fill="#171821" />
      {parts.map(({ x }) => (
        <rect key={x} x={x + 1.5} y="151.5" width="75" height="75" rx="9" fill="#0d0e14" stroke="#5c5f78" strokeWidth="3" strokeDasharray="8 7" />
      ))}

      {parts.map(({ x, paint, icon }, i) => (
        <g key={x} transform={`translate(${x} 150)`}>
          <g className={a(`tM${i}`)}>
            <rect x="2" y="6" width="78" height="78" rx="11" fill="#05061a" opacity=".3" />
            <rect width="78" height="78" rx="10" fill={`url(#club-${paint})`} />
            <Rim x={0} y={0} width={78} height={78} rx={10} opacity={0.5} />
            {icon}
            <Cursor className={a(`tC${i}`)} x={56} y={50} />
          </g>
        </g>
      ))}
    </svg>
  );
}

const bars = [
  [104, 40, "#8f9bff"],
  [140, 66, "#fff"],
  [176, 52, "#8f9bff"],
  [212, 84, "#ffc928"],
  [248, 62, "#fff"],
] as const;

/** One of the crowd. Every other person raises their arms at each cheer; `beat` staggers them. */
function Person({ x, y, front, arms, beat }: { x: number; y: number; front?: boolean; arms: boolean; beat: number }) {
  const paint = front ? "url(#club-crowd)" : "url(#club-crowd-back)";
  const body = 315 - y;
  return (
    <g className={a(`dC${beat}`)}>
      {arms && (
        <path className={`${a(`dH${beat}`)} ${s.lowered}`} d={`M${x - 21} ${y + 44}L${x - 27} ${y - 14}M${x + 21} ${y + 44}L${x + 27} ${y - 14}`} stroke={front ? "#15161f" : "#1c2cb8"} strokeWidth="9" strokeLinecap="round" />
      )}
      <path d={`M${x - 31} 340v${-body}a31 31 0 0 1 62 0v${body}z`} fill={paint} />
      <circle cx={x} cy={y} r="19" fill={paint} />
      <path d={`M${x - 16} ${y - 8}a18 18 0 0 1 28-5`} fill="none" stroke={front ? "#fff" : "#9aa6ff"} strokeOpacity=".3" strokeWidth="2" strokeLinecap="round" />
    </g>
  );
}

/** Three projects take the big screen in turn, and the crowd cheers each change. */
export function DemoDayArt() {
  return (
    <svg viewBox="0 0 400 320" role="img" aria-label="Someone demoing projects on a big screen to a crowd">
      <defs>
        <clipPath id="club-monitor"><rect x="58" y="14" width="254" height="164" rx="14" /></clipPath>
        <clipPath id="club-monitor-screen"><rect x="74" y="30" width="222" height="132" rx="6" /></clipPath>
        <clipPath id="club-stage"><rect y="206" width="400" height="114" /></clipPath>
      </defs>
      <path d="M110-6V22M260-6V22" stroke="#3a3c50" strokeWidth="10" />
      <path d="M107-6V22M257-6V22" stroke="#8086a8" strokeWidth="2" />
      <ellipse cx="190" cy="186" rx="150" ry="14" fill="url(#club-shadow)" opacity=".6" />
      <rect x="58" y="14" width="254" height="164" rx="14" fill="#3b3d50" />
      <rect x="58" y="14" width="254" height="164" rx="14" fill="url(#club-dark)" opacity=".6" />
      <Wear clip="club-monitor" x={58} y={14} width={254} height={164} opacity={0.8} />
      <Rim x={58} y={14} width={254} height={164} rx={14} opacity={0.22} />

      <rect x="74" y="30" width="222" height="132" rx="6" fill="#090a14" />
      <g clipPath="url(#club-monitor-screen)">
        <ellipse cx="185" cy="96" rx="160" ry="95" fill="url(#club-glow-blue)" />
        <g className={a("dS0")} data-clock="">
          {bars.map(([x, height, fill], i) => (
            <rect key={x} className={`${a(`dB${i}`)} ${s.fromBottom}`} x={x} y={144 - height} width="22" height={height} fill={fill} />
          ))}
          <path d="M96 146H278" stroke="#5a66c9" strokeWidth="3" />
        </g>
        <g className={`${a("dS1")} ${s.off}`} fill="none" stroke="#ffc928" strokeWidth="3">
          <ellipse cx="185" cy="96" rx="74" ry="50" />
          <path d="M118 74q67 18 134 0M111 96h148M118 118q67-18 134 0" />
          {[0, 1, 2].map((i) => (
            <ellipse key={i} className={`${a(`dG${i}`)} ${s.meridian}`} cx="185" cy="96" rx="74" ry="50" vectorEffect="non-scaling-stroke" />
          ))}
        </g>
        <g className={`${a("dS2")} ${s.off}`}>
          <path d="M96 60H276M96 88H276M96 116H276" stroke="#2c3575" strokeWidth="2" />
          <path className={a("dLine")} d="M98 132L128 110L150 120L184 82L210 94L270 48" pathLength="100" fill="none" stroke="#fff" strokeWidth="7" strokeLinejoin="round" strokeDasharray="100" />
          <g className={`${a("dDot")} ${s.fromCentre}`}>
            <circle cx="270" cy="48" r="20" fill="url(#club-glow-yellow)" />
            <rect x="262" y="40" width="16" height="16" fill="#ffc928" />
          </g>
        </g>
        <rect x="74" y="30" width="222" height="132" fill="url(#club-scanlines)" />
        <path d="M74 30h100L96 162H74z" fill="#fff" opacity=".035" />
      </g>
      <Screw x={66} y={22} r={3} turn={30} />
      <Screw x={304} y={22} r={3} turn={70} />
      <Screw x={66} y={170} r={3} turn={10} />
      <Screw x={304} y={170} r={3} turn={50} />

      <rect y="206" width="400" height="114" fill="url(#club-blue)" />
      <image href="/assets/home/stage-stain.webp" y="206" width="400" height="300" opacity=".3" clipPath="url(#club-stage)" />
      <rect y="206" width="400" height="2" fill="#fff" opacity=".5" />

      <ellipse cx="346" cy="208" rx="34" ry="6" fill="#05061a" opacity=".35" />
      <g className={a("dMan")}>
        <path className={`${a("dArm")} ${s.fromShoulder}`} d="M336 160L306 134" stroke="#15161f" strokeWidth="10" strokeLinecap="round" />
        <path d="M322 208v-38a24 24 0 0 1 48 0v38z" fill="url(#club-crowd)" />
        <circle cx="346" cy="126" r="16" fill="url(#club-crowd)" />
        <path d="M333 118a16 16 0 0 1 24-3" fill="none" stroke="#fff" strokeOpacity=".28" strokeWidth="2" strokeLinecap="round" />
      </g>

      {[36, 118, 200, 282, 364].map((x, i) => (
        <Person key={x} x={x} y={236} arms={i % 2 === 0} beat={i % 3} />
      ))}
      {[-4, 78, 160, 242, 324, 406].map((x, i) => (
        <Person key={x} x={x} y={266} front arms={i % 2 === 1} beat={(i + 1) % 3} />
      ))}
    </svg>
  );
}
