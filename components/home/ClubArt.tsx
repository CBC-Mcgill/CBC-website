import s from "./ClubArt.module.css";

/** The drawing on the home page's "Bring an idea" panel. */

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
