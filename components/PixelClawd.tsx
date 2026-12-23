/**
 * Clawd as pixel art, drawn on the same grid as the hackathon page's sprites (public/hackathon-3d/js/inside-sprites.js).
 * Each row lists [x, width] runs of body pixels; the eyes sit on top. Decorative unless a label is passed.
 */
const body: [number, number, number][] = [
  // [y, x, width]
  [0, 4, 16],
  [1, 4, 16],
  [2, 4, 16],
  [3, 0, 24],
  [4, 0, 24],
  [5, 0, 24],
  [6, 4, 16],
  [7, 4, 16],
  [8, 4, 16],
  [9, 4, 16],
  ...[10, 11, 12, 13].flatMap((y) => [4, 8, 14, 18].map((x) => [y, x, 2] as [number, number, number])),
];

export function PixelClawd({ className = "", label }: { className?: string; label?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 14"
      shapeRendering="crispEdges"
      role={label ? "img" : undefined}
      aria-hidden={label ? undefined : true}
    >
      {label && <title>{label}</title>}
      <g fill="currentColor">
        {body.map(([y, x, w]) => (
          <rect key={`${x}-${y}`} x={x} y={y} width={w} height={1} />
        ))}
      </g>
      <g fill="#0d0b0a">
        <rect x={6} y={1} width={2} height={2} />
        <rect x={16} y={1} width={2} height={2} />
      </g>
    </svg>
  );
}
