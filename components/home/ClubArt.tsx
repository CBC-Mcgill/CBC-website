import s from "./ClubArt.module.css";

/** Flat drawings for the home page panels, in the site palette. The first rect of each is its ground. */

export function WorkshopArt() {
  return (
    <svg viewBox="0 0 400 300" role="img" aria-label="A laptop with code running">
      <rect width="400" height="300" fill="#2338e5"/>
      <rect x="82" y="58" width="236" height="156" rx="12" fill="#000"/>
      <rect x="112" y="92" width="60" height="9" rx="4.5" fill="#ffc928"/>
      <rect x="180" y="92" width="92" height="9" rx="4.5" fill="#fff"/>
      <rect x="128" y="114" width="120" height="9" rx="4.5" fill="#8f9bff"/>
      <rect x="128" y="136" width="74" height="9" rx="4.5" fill="#fff"/>
      <rect x="210" y="136" width="46" height="9" rx="4.5" fill="#ffc928"/>
      <rect x="112" y="158" width="96" height="9" rx="4.5" fill="#8f9bff"/>
      <rect className={s.cursor} x="112" y="180" width="12" height="18" fill="#ffc928"/>
      <path d="M52 214h296l16 26a8 8 0 0 1-7 12H43a8 8 0 0 1-7-12z" fill="#eef0ff"/>
      <rect x="164" y="214" width="72" height="9" rx="4" fill="#aab4ff"/>
      </svg>
  );
}

export function BuildTeamArt() {
  return (
    <svg viewBox="0 0 400 300" role="img" aria-label="An app assembled from pieces by three people">
      <rect width="400" height="300" fill="#ffc928"/>
      <rect x="80" y="54" width="240" height="192" rx="12" fill="#fff"/>
      <circle cx="100" cy="72" r="5" fill="#000"/>
      <circle cx="116" cy="72" r="5" fill="#000"/>
      <rect x="96" y="90" width="64" height="140" rx="6" fill="#000"/>
      <rect x="172" y="90" width="132" height="62" rx="6" fill="#eef0ff"/>
      <g className={s.piece}>
      <rect x="184" y="158" width="60" height="66" rx="6" fill="#000" transform="rotate(-6 214 191)"/>
      <path d="M236 214l6 34 9-10 13-1z" fill="#000"/>
      </g>
      <g className={`${s.piece} ${s.pieceLate}`}>
      <rect x="262" y="150" width="60" height="66" rx="6" fill="#2338e5" transform="rotate(9 292 183)"/>
      <path d="M314 204l6 34 9-10 13-1z" fill="#000"/>
      </g>
      <path d="M120 150l6 34 9-10 13-1z" fill="#fff"/>
      <path d="M188 132l22-18 20 10 26-18 32 14" fill="none" stroke="#2338e5" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round"/>
      </svg>
  );
}

export function DemoDayArt() {
  return (
    <svg viewBox="0 0 400 300" role="img" aria-label="Someone presenting a project on stage to a crowd">
      <rect width="400" height="300" fill="#dde1ff"/>
      <rect x="92" y="34" width="216" height="126" rx="6" fill="#fff"/>
      <path d="M122 130V96h26v34zM162 130V78h26v52zM202 130V88h26v42z" fill="#000"/>
      <circle cx="266" cy="88" r="20" fill="#ffc928"/>
      <rect x="0" y="190" width="400" height="110" fill="#2338e5"/>
      <circle cx="326" cy="126" r="15" fill="#000"/>
      <path d="M304 192v-26a22 22 0 0 1 44 0v26z" fill="#000"/>
      <path d="M308 160l-26-24" stroke="#000" strokeWidth="9" strokeLinecap="round"/>
      <g fill="#1626b4">
      <circle cx="36" cy="214" r="19"/>
      <path d="M5 300v-60a31 31 0 0 1 62 0v60z"/>
      </g>
      <g fill="#1626b4">
      <circle cx="118" cy="214" r="19"/>
      <path d="M87 300v-60a31 31 0 0 1 62 0v60z"/>
      </g>
      <g fill="#1626b4">
      <circle cx="200" cy="214" r="19"/>
      <path d="M169 300v-60a31 31 0 0 1 62 0v60z"/>
      </g>
      <g fill="#1626b4">
      <circle cx="282" cy="214" r="19"/>
      <path d="M251 300v-60a31 31 0 0 1 62 0v60z"/>
      </g>
      <g fill="#1626b4">
      <circle cx="364" cy="214" r="19"/>
      <path d="M333 300v-60a31 31 0 0 1 62 0v60z"/>
      </g>
      <g fill="#000">
      <circle cx="0" cy="246" r="19"/>
      <path d="M-31 300v-28a31 31 0 0 1 62 0v28z"/>
      </g>
      <g fill="#000">
      <circle cx="80" cy="246" r="19"/>
      <path d="M49 300v-28a31 31 0 0 1 62 0v28z"/>
      </g>
      <g fill="#000">
      <circle cx="160" cy="246" r="19"/>
      <path d="M129 300v-28a31 31 0 0 1 62 0v28z"/>
      </g>
      <g fill="#000">
      <circle cx="240" cy="246" r="19"/>
      <path d="M209 300v-28a31 31 0 0 1 62 0v28z"/>
      </g>
      <g fill="#000">
      <circle cx="320" cy="246" r="19"/>
      <path d="M289 300v-28a31 31 0 0 1 62 0v28z"/>
      </g>
      <g fill="#000">
      <circle cx="400" cy="246" r="19"/>
      <path d="M369 300v-28a31 31 0 0 1 62 0v28z"/>
      </g>
      </svg>
  );
}

export function IdeaArt() {
  return (
    <svg viewBox="0 0 460 320" role="img" aria-label="An empty app window waiting for an idea">
      <rect x="40" y="36" width="380" height="248" rx="14" fill="#fff"/>
      <circle cx="66" cy="60" r="6" fill="#000"/>
      <circle cx="86" cy="60" r="6" fill="#000"/>
      <rect x="66" y="88" width="104" height="170" rx="8" fill="none" stroke="#9aa5f5" strokeWidth="3" strokeDasharray="9 9"/>
      <rect x="190" y="88" width="204" height="96" rx="8" fill="none" stroke="#9aa5f5" strokeWidth="3" strokeDasharray="9 9"/>
      <rect x="190" y="202" width="92" height="56" rx="8" fill="none" stroke="#9aa5f5" strokeWidth="3" strokeDasharray="9 9"/>
      <g className={s.piece}>
      <rect x="304" y="196" width="104" height="66" rx="8" fill="#ffc928" transform="rotate(-7 356 229)"/>
      <path d="M392 244l9 50 13-15 19-1z" fill="#000" stroke="#fff" strokeWidth="3" strokeLinejoin="round"/>
      </g>
      </svg>
  );
}
