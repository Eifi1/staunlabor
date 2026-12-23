/**
 * The three cells of the egg that grows in water, each drawn to its volume: the egg
 * without its shell, the red blood cell from the side, the leaf cell in its wall, and
 * the leaf that stands or hangs.
 *
 * Apart from `osmosis-views.tsx` (the size limits, Marcel, 2026-12-11). A length goes as
 * the cube root of the volume; the shapes are this file's own, the volumes the page's.
 */

/** Where a cell is drawn, its volume now and at the start, as shares of its own. */
interface Drawn {
  x: number;
  y: number;
  now: number;
  start: number;
}

const EGG = { rx: 50, ry: 42, yolk: 19 };
const RED = { half: 52, points: 48 };
const LEAF = { w: 88, h: 70, x: 26 };
const YOLK = "#f2b134";
const WHITE = "#f7ecd0";
const BLOOD = "#c8392f";
const GREEN = "#5f9e45";

/** The egg without its shell: its white see-through, the yolk in it; dashed, its size at the start. */
export function EggDrawing({ x, y, now, start }: Drawn) {
  const k = Math.cbrt(now);
  const k0 = Math.cbrt(start);
  // The yolk gives way only where the egg gets too small for it.
  const yolk = Math.min(EGG.yolk, EGG.ry * k - 6);
  return (
    <g>
      <ellipse
        cx={x}
        cy={y}
        rx={EGG.rx * k}
        ry={EGG.ry * k}
        fill={WHITE}
        fillOpacity={0.85}
        stroke="currentColor"
        strokeWidth={1.6}
        data-testid="cell"
      />
      <circle cx={x + 4} cy={y + 2} r={yolk} fill={YOLK} />
      <ellipse cx={x} cy={y} rx={EGG.rx * k0} ry={EGG.ry * k0} fill="none" stroke="#7a6a45" strokeDasharray="4 3" />
    </g>
  );
}

/**
 * The red cell cut through from the side: a disc with a dent on both faces that fills
 * out to a ball as it swells, its edge drawing in, since its skin does not grow.
 */
function redPath(x: number, y: number, now: number, full: number): string {
  const { half, points } = RED;
  const ball = Math.max(0, Math.min(1, (now - 1) / (full - 1)));
  const thin = Math.max(0, Math.min(1, (1 - now) / 0.5));
  const radius = half * (1 - 0.22 * ball);
  const upper = Array.from({ length: points + 1 }, (_, i) => {
    const s = -Math.cos((Math.PI * i) / points);
    const round = Math.sqrt(Math.max(0, 1 - s * s));
    const disc = round * (0.17 + 0.72 * s * s - 0.35 * s ** 4) * (1 - 0.35 * thin);
    // Shrunk, its edge turns wavy.
    const wave = 0.05 * thin * Math.sin(16 * s) * round;
    return [x + radius * s, radius * ((1 - ball) * disc + ball * round + wave)] as const;
  });
  const top = upper.map(([px, h]) => `${px.toFixed(1)},${(y - h).toFixed(1)}`);
  const foot = [...upper].reverse().map(([px, h]) => `${px.toFixed(1)},${(y + h).toFixed(1)}`);
  return `M${top.join(" L")} L${foot.join(" L")} Z`;
}

/** The red blood cell; burst, its skin stands open and its red is in the water. */
export function RedCell({ x, y, now, start, burst, full }: Drawn & { burst: boolean; full: number }) {
  return (
    <g>
      {burst && <circle cx={x} cy={y} r={76} fill={BLOOD} fillOpacity={0.18} />}
      <path
        d={redPath(x, y, now, full)}
        fill={BLOOD}
        fillOpacity={burst ? 0.12 : 0.8}
        stroke={BLOOD}
        strokeWidth={2}
        strokeDasharray={burst ? "16 9" : undefined}
        data-testid="cell"
      />
      <path d={redPath(x, y, start, full)} fill="none" stroke="currentColor" strokeDasharray="4 3" />
    </g>
  );
}

/** The leaf cell: a stiff wall, and in it the living bag, which presses against it or draws back from it. */
export function LeafCell({ x, y, now }: Drawn) {
  const wall = Math.cbrt(Math.max(1, now));
  const bag = Math.cbrt(now);
  const rect = (k: number, inset: number) => ({
    x: x + LEAF.x - (LEAF.w * k) / 2 + inset,
    y: y - (LEAF.h * k) / 2 + inset,
    width: LEAF.w * k - 2 * inset,
    height: LEAF.h * k - 2 * inset,
  });
  const grain = (LEAF.w * bag) / 2 - 11;
  return (
    <g>
      <rect {...rect(wall, 0)} rx={9} fill="none" stroke={GREEN} strokeWidth={6} />
      <rect {...rect(bag, 3)} rx={now < 1 ? 18 * bag : 7} fill={GREEN} fillOpacity={0.28} data-testid="cell" />
      <rect {...rect(bag, 3)} rx={now < 1 ? 18 * bag : 7} fill="none" stroke="currentColor" strokeWidth={1.2} />
      {[-1, -0.4, 0.3, 0.9].map((k, i) => (
        <ellipse
          key={k}
          cx={x + LEAF.x + k * grain}
          cy={y + (i % 2 ? 1 : -1) * ((LEAF.h * bag) / 2 - 10)}
          rx={6 * Math.min(1, bag)}
          ry={3.6 * Math.min(1, bag)}
          fill={GREEN}
        />
      ))}
    </g>
  );
}

/** A leaf on its stalk: upright while its cells press against their walls, hanging as they stop. */
export function Sprig({ x, y, firm }: { x: number; y: number; firm: number }) {
  const bend = 1 - Math.max(0, Math.min(1, firm));
  const angle = 8 + 112 * bend;
  return (
    <g data-testid="sprig" data-bend={bend.toFixed(2)}>
      <path
        d={`M${x - 10},${y} Q${x - 12},${y - 52} ${x},${y - 78}`}
        fill="none"
        stroke={GREEN}
        strokeWidth={4}
        strokeLinecap="round"
      />
      <g transform={`translate(${x},${y - 78}) rotate(${angle.toFixed(1)})`}>
        <path
          d="M0,2 C-17,-8 -15,-34 0,-48 C15,-34 17,-8 0,2 Z"
          fill={GREEN}
          fillOpacity={0.85}
          stroke="#3f7a2b"
          strokeWidth={0.8}
        />
        <line x1={0} y1={0} x2={0} y2={-42} stroke="#dcebcf" strokeWidth={1.4} />
      </g>
    </g>
  );
}
