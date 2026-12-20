const arrow = "M0 0V24.5L6.6 18.6L11 27.6L15.6 25.6L11.4 16.8H20Z";

/**
 * The friendly pointer used in the home drawings: a rounded arrow with a short tail, dark with a thick white rim.
 * Both layers are stroked with round joins, so every corner is soft. Tip at 0 0.
 */
export function Cursor({ className, x = 0, y = 0, scale = 1 }: { className?: string; x?: number; y?: number; scale?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <g className={className} strokeLinejoin="round" strokeLinecap="round">
        <path d={arrow} fill="#fff" stroke="#fff" strokeWidth="8" />
        <path d={arrow} fill="#0b0c14" stroke="#0b0c14" strokeWidth="3" />
      </g>
    </g>
  );
}
