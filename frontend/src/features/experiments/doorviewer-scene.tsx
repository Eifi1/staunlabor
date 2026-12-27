/**
 * What the spy hole looks at: `HallwayScene` before the door, `RoomScene` behind it.
 *
 * Both are drawn into a disc of radius `DISC` round naught, the edge of the picture the eye gets. The hallway
 * and its visitor are placed point by point where the port's lines of sight put them (`place`); the room's patch
 * is drawn straight, as wide as the port says, and as blurred as an eye at rest would have it. Hallway, visitor
 * and the person in the room are made up.
 */

import { useId } from "react";
import { sight, PUPIL_MM, type DoorviewerFigures, type Look } from "./simulate/doorviewer";

export const DISC = 90;

/** Their colours, the same by day and by night: walls, floor, ceiling, lamps, wood, coat, skin, hair, room. */
const PAINT = {
  wall: "#cdd5dc",
  floor: "#8b7f73",
  tile: "#75695e",
  ceiling: "#eef1f4",
  lamp: "#fff3b8",
  wood: "#7d5d43",
  panel: "#6a4d36",
  brass: "#d9b45b",
  coat: "#c4601d",
  skin: "#e6b899",
  hair: "#4a3326",
  eye: "#22201e",
  room: "#e9dfca",
  shelf: "#a98258",
  jumper: "#3f6f8f",
} as const;

/** The hallway, m from the spy hole: the floor, the ceiling, the wall opposite, and how far it goes on both ways. */
const HALL = { floor: -1.5, ceiling: 1.0, opposite: 2.2, long: 9, near: 0.02 } as const;

type Spot = readonly [number, number, number];

/** Where a direction outside lies in the picture, as a share of its radius: read off the lines of sight, carried on past the edge. */
function placing(look: Look, shown: DoorviewerFigures): (deg: number) => number {
  const steps = 60;
  const edge = shown.picture_deg / 2;
  const outside = Array.from({ length: steps + 1 }, (_, i) => sight(look, (edge * i) / steps).leaving_deg);
  const slope = Math.max(1 / steps / Math.max(1e-6, outside[steps] - outside[steps - 1]), 0.001);
  return (deg) => {
    const next = outside.findIndex((o) => o >= deg);
    if (next === 0) return 0;
    if (next < 0) return 1 + (deg - outside[steps]) * slope;
    const [a, b] = [outside[next - 1], outside[next]];
    return (next - 1 + (deg - a) / (b - a)) / steps;
  };
}

/** A closed line through spots in the hallway, each side in many small steps, for straight lines come out bent. */
function outline(spots: readonly Spot[], place: (deg: number) => number, steps: number): string {
  const points: string[] = [];
  spots.forEach((from, i) => {
    const to = spots[(i + 1) % spots.length];
    for (let k = 0; k < steps; k++) {
      const [x, y, z] = from.map((v, axis) => v + ((to[axis] - v) * k) / steps);
      const aside = Math.hypot(x, y);
      const r = DISC * place((Math.atan2(aside, Math.max(z, 1e-3)) * 180) / Math.PI);
      points.push(aside === 0 ? "0,0" : `${((r * x) / aside).toFixed(2)},${((-r * y) / aside).toFixed(2)}`);
    }
  });
  return `M${points.join(" L")} Z`;
}

const flat = (x0: number, x1: number, y: number, z0: number, z1: number): Spot[] => [
  [x0, y, z0],
  [x1, y, z0],
  [x1, y, z1],
  [x0, y, z1],
];
const upright = (x0: number, x1: number, y0: number, y1: number): Spot[] => [
  [x0, y0, HALL.opposite],
  [x1, y0, HALL.opposite],
  [x1, y1, HALL.opposite],
  [x0, y1, HALL.opposite],
];
const ring = (x: number, y: number, rx: number, ry: number): [number, number][] =>
  Array.from({ length: 24 }, (_, i) => {
    const a = (2 * Math.PI * i) / 24;
    return [x + rx * Math.cos(a), y + ry * Math.sin(a)];
  });

/** The visitor from the front, m across and up from the spy hole's height. */
const VISITOR: readonly { fill: string; steps: number; shape: readonly (readonly [number, number])[] }[] = [
  {
    fill: PAINT.coat,
    steps: 8,
    shape: [
      [-0.2, -1.5],
      [0.2, -1.5],
      [0.24, -0.25],
      [0.12, -0.12],
      [-0.12, -0.12],
      [-0.24, -0.25],
    ],
  },
  { fill: PAINT.hair, steps: 1, shape: ring(0, 0.055, 0.11, 0.13) },
  { fill: PAINT.skin, steps: 1, shape: ring(0, 0.02, 0.09, 0.12) },
  { fill: PAINT.eye, steps: 1, shape: ring(-0.035, 0.03, 0.012, 0.014) },
  { fill: PAINT.eye, steps: 1, shape: ring(0.035, 0.03, 0.012, 0.014) },
  { fill: PAINT.coat, steps: 1, shape: ring(0, -0.045, 0.03, 0.008) },
];

/** The hallway through the viewer or the hole, with the visitor where the reader put him, turned to the door. */
export function HallwayScene({ look, shown }: { look: Look; shown: DoorviewerFigures }) {
  const place = placing(look, shown);
  const { floor, ceiling, opposite, long, near } = HALL;
  const [aside, away] = [look.aside_m, look.away_m];
  const far = Math.hypot(aside, away);
  const at = ([across, up]: readonly [number, number]): Spot => [
    aside + (across * away) / far,
    up,
    away - (across * aside) / far,
  ];
  const hall: [string, string][] = [
    [PAINT.wall, outline(upright(-long, long, floor, ceiling), place, 60)],
    [PAINT.floor, outline(flat(-long, long, floor, near, opposite), place, 60)],
    [PAINT.ceiling, outline(flat(-long, long, ceiling, near, opposite), place, 60)],
    [PAINT.wood, outline(upright(-0.45, 0.45, floor, 0.55), place, 12)],
    [PAINT.panel, outline(upright(-0.3, 0.3, -0.45, 0.4), place, 12)],
    [PAINT.panel, outline(upright(-0.3, 0.3, -1.3, -0.65), place, 12)],
    [PAINT.brass, outline(upright(0.33, 0.41, -0.52, -0.46), place, 3)],
    ...[-3, 0, 3].map((x): [string, string] => [
      PAINT.lamp,
      outline(flat(x - 0.4, x + 0.4, ceiling, 0.9, 1.3), place, 12),
    ]),
    ...[-6, -4, -2, -1, 1, 2, 4, 6].map((x): [string, string] => [
      PAINT.tile,
      outline(flat(x - 0.02, x + 0.02, floor, near, opposite), place, 14),
    ]),
  ];
  return (
    <g>
      <circle r={DISC} fill={PAINT.wall} />
      {hall.map(([fill, d], i) => (
        <path key={i} d={d} fill={fill} />
      ))}
      {VISITOR.map(({ fill, steps, shape }, i) => (
        <path key={i} d={outline(shape.map(at), place, steps)} fill={fill} data-visitor={i === 0 ? "" : undefined} />
      ))}
    </g>
  );
}

/** The patch of the room, a person 3 m behind the door in it, m to scale; blurred for an eye that does not strain. */
export function RoomScene({ shown }: { shown: DoorviewerFigures }) {
  const id = useId();
  const perM = (2 * DISC) / (shown.patch_m ?? 1);
  // A point nearer than the eye is set for spreads into a disc: the pupil's width over its distance.
  const spreadDeg = ((PUPIL_MM / 1000 / shown.focus_m) * 180) / Math.PI;
  const blur = Math.min(60, (spreadDeg / shown.picture_deg) * 2 * DISC) / 4;
  return (
    <g>
      <defs>
        <filter id={id} filterUnits="userSpaceOnUse" x={-250} y={-250} width={500} height={500}>
          <feGaussianBlur stdDeviation={blur.toFixed(2)} />
        </filter>
      </defs>
      <g filter={`url(#${id})`}>
        <rect x={-250} y={-250} width={500} height={500} fill={PAINT.room} />
        <g transform={`scale(${perM.toFixed(3)})`}>
          <rect x={-2} y={-0.32} width={4} height={0.04} fill={PAINT.shelf} />
          <rect x={0.22} y={-0.5} width={0.05} height={0.18} fill={PAINT.coat} />
          <rect x={0.28} y={-0.47} width={0.04} height={0.15} fill={PAINT.jumper} />
          <path d="M-0.24,1.2 L-0.24,0.27 L-0.1,0.16 H0.1 L0.24,0.27 V1.2 Z" fill={PAINT.jumper} />
          <ellipse cx={0} cy={-0.025} rx={0.11} ry={0.135} fill={PAINT.hair} />
          <ellipse cx={0} cy={0.02} rx={0.09} ry={0.125} fill={PAINT.skin} />
          <circle cx={-0.035} cy={-0.005} r={0.012} fill={PAINT.eye} />
          <circle cx={0.035} cy={-0.005} r={0.012} fill={PAINT.eye} />
          <path d="M0,0.0 L0.012,0.04 H-0.006" fill="none" stroke={PAINT.hair} strokeWidth={0.004} />
          <path d="M-0.03,0.08 Q0,0.095 0.03,0.08" fill="none" stroke={PAINT.coat} strokeWidth={0.008} />
        </g>
      </g>
    </g>
  );
}
