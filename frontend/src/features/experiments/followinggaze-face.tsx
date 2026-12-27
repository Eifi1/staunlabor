/**
 * The face of the page "The picture that keeps looking", as lines in space: `Shapes` draws it from the visitor's place, once
 * as a head of clay and once as the painter's view of it from straight ahead, laid flat. Both go through the port's own
 * `project`, so the drawing squeezes and turns as the model does.
 *
 * The eyes and the nose's tip are the model's places; the head round them, hair, brows, mouth and shoulders are a mannequin
 * drawn here, which no figure uses.
 */

import { useId } from "react";
import {
  BALL_DEPTH_MM,
  BALL_MM,
  EYE_X_MM,
  flat,
  HALF_OPENING_MM,
  NOSE_BELOW_MM,
  NOSE_MM,
  project,
  type Place,
  type Visit,
} from "./simulate/followinggaze";

type Paint = Readonly<
  Record<"skin" | "shade" | "light" | "hair" | "dress" | "mouth" | "white" | "iris" | "pupil", string>
>;

const PAINTED: Paint = {
  skin: "#e2b48c",
  shade: "#c08a62",
  light: "#efcba8",
  hair: "#5a3420",
  dress: "#2f5d62",
  mouth: "#a8453f",
  white: "#fbf7ee",
  iris: "#3b6f8f",
  pupil: "#141414",
};
const CLAY: Paint = {
  skin: "#b98a6d",
  shade: "#946850",
  light: "#cda184",
  hair: "#7d5540",
  dress: "#8f6550",
  mouth: "#7a4a3a",
  white: "#efe4d8",
  iris: "#5b4336",
  pupil: "#241a15",
};

/** The head: an egg `a` wide, `b` high and `c` deep (halves, mm), its middle below and behind the middle between the eyes. */
const HEAD = { a: 78, b: 112, c: 95, y: -12, z: -78 } as const;
/** Half the height of an eye's opening, and the iris and the pupil as seen from the ball's middle, degrees. */
const LID_MM = 6;
const IRIS = { rim: 30, pupil: 12 } as const;

const radians = (deg: number) => (deg * Math.PI) / 180;
const range = (n: number, from: number, to: number) =>
  Array.from({ length: n + 1 }, (_, k) => from + ((to - from) * k) / n);

/** A place on the head's skin at a height, so many degrees round from the front. */
function onHead(height: number, roundDeg: number): Place {
  const up = (height - HEAD.y) / HEAD.b;
  const ring = Math.sqrt(1 - up * up);
  return [HEAD.a * ring * Math.sin(radians(roundDeg)), height, HEAD.z + HEAD.c * ring * Math.cos(radians(roundDeg))];
}

/** The head's rim as seen from the angle, `t` counted from the right over the top, and whether a place on it is in sight. */
function rimFrom(angleDeg: number) {
  const [mx, mz] = [Math.sin(radians(angleDeg)) / HEAD.a, Math.cos(radians(angleDeg)) / HEAD.c];
  const size = Math.hypot(mx, mz);
  const [right, back] = [mz / size, -mx / size];
  const unit = ([x, y, z]: Place): Place => [x / HEAD.a, (y - HEAD.y) / HEAD.b, (z - HEAD.z) / HEAD.c];
  return {
    at: (t: number): Place => [
      HEAD.a * right * Math.cos(t),
      HEAD.y + HEAD.b * Math.sin(t),
      HEAD.z + HEAD.c * back * Math.cos(t),
    ],
    inSight: (place: Place) => unit(place)[0] * mx + unit(place)[2] * mz > 0,
    turn: (place: Place) => Math.atan2(unit(place)[1], unit(place)[0] * right + unit(place)[2] * back),
    across: [Math.cos(radians(angleDeg)), -Math.sin(radians(angleDeg))] as const,
  };
}

/** The hair: from the hairline, high at the front and low at the back, over the top. */
function hair(rim: ReturnType<typeof rimFrom>, angleDeg: number): Place[] {
  const line = range(60, angleDeg - 120, angleDeg + 120)
    .map((round) => onHead(12 + 50 * Math.cos(radians(round)), round))
    .filter(rim.inSight);
  const [first, last] = [rim.turn(line[0]), rim.turn(line[line.length - 1])];
  // From the hairline's right end over the top to its left one.
  const left = first < last ? first + 2 * Math.PI : first;
  return [...line, ...range(40, last, left).map(rim.at)];
}

/** Neck and shoulders, their cut an ellipse, so that they are narrower from the side. */
function bust(rim: ReturnType<typeof rimFrom>): Place[] {
  const [ax, az] = rim.across;
  const half = (a: number, c: number) => Math.hypot(a * ax, c * az);
  const steps: [number, number][] = [
    [-90, 40],
    [-116, 42],
    [-126, half(66, 48)],
    [-134, half(96, 58)],
    [-152, half(104, 62)],
  ];
  const side = (way: number) => steps.map(([y, w]): Place => [way * w * ax, y, HEAD.z - 8 + way * w * az]);
  return [...side(1), ...side(-1).reverse()];
}

/** An eye's opening: its lids lie on the ball where it stands out of the skin. */
function opening(x: number): Place[] {
  return range(36, 0, 360).map((deg) => {
    const [dx, dy] = [HALF_OPENING_MM * Math.cos(radians(deg)), LID_MM * Math.sin(radians(deg))];
    const out = BALL_MM ** 2 - dx ** 2 - dy ** 2;
    return [x + dx, dy, Math.max(0, Math.sqrt(Math.max(0, out)) - BALL_DEPTH_MM)];
  });
}

/** A ring on the eyeball round its gaze. */
function ring(x: number, gazeDeg: number, wideDeg: number): Place[] {
  const [g, w] = [radians(gazeDeg), radians(wideDeg)];
  return range(24, 0, 2 * Math.PI).map((t) => {
    const [side, up, out] = [Math.sin(w) * Math.cos(t), Math.sin(w) * Math.sin(t), Math.cos(w)];
    return [
      x + BALL_MM * (side * Math.cos(g) + out * Math.sin(g)),
      BALL_MM * up,
      BALL_MM * (out * Math.cos(g) - side * Math.sin(g)) - BALL_DEPTH_MM,
    ];
  });
}

/** A stripe on the skin between two heights, pointed at its ends. */
function stripe(low: number, high: number, from: number, to: number): Place[] {
  const at = (height: number) => (round: number, k: number, all: number[]) =>
    onHead((low + high) / 2 + (height - (low + high) / 2) * Math.sin((Math.PI * k) / (all.length - 1)), round);
  return [...range(12, from, to).map(at(high)), ...range(12, to, from).map(at(low))];
}

const EYES = [
  { side: "left", x: -EYE_X_MM },
  { side: "right", x: EYE_X_MM },
] as const;
const TIP: Place = [0, -NOSE_BELOW_MM, NOSE_MM];
const BRIDGE: Place = [0, 4, 17];
const wing = (way: number): Place => [17 * way, -52, 8];

/** Twice a drawn polygon's area: positive where the visitor sees its front. */
const turned = (points: (readonly [number, number])[]) =>
  points.reduce((sum, [x, y], k) => {
    const [nx, ny] = points[(k + 1) % points.length];
    return sum + x * ny - nx * y;
  }, 0);

/** The face from the visitor's place, the middle between its eyes at (`x`, `y`), `scale` units of the drawing a millimetre. */
export function Shapes(props: { visit: Visit; solid: boolean; x: number; y: number; scale: number }) {
  const { visit, solid, x, y, scale } = props;
  const id = useId();
  const paint = solid ? CLAY : PAINTED;
  // The painter stood straight in front; the canvas keeps what he saw.
  const from = solid ? visit.angle_deg : 0;
  const rim = rimFrom(from);
  const seen = (place: Place) => project(solid ? place : flat(place), visit);
  const path = (places: Place[]) => {
    const points = places.map(seen).map(([u, v]) => `${(x + scale * u).toFixed(2)},${(y - scale * v).toFixed(2)}`);
    return `M${points.join("L")}Z`;
  };
  const visible = (places: Place[]) => places.filter(rim.inSight);
  const facets = [
    { key: "left", fill: paint.light, places: [BRIDGE, wing(-1), TIP] },
    { key: "right", fill: paint.shade, places: [BRIDGE, TIP, wing(1)] },
  ].filter(({ places }) => turned(places.map(seen)) > 0);
  return (
    <g>
      <path d={path(bust(rim))} fill={paint.dress} />
      <path d={path(range(72, 0, 2 * Math.PI).map(rim.at))} fill={paint.skin} />
      <path d={path(hair(rim, from))} fill={paint.hair} />
      {EYES.map(({ side, x: at }) => (
        <g key={side} data-testid={`${solid ? "head" : "picture"}-${side}`}>
          <clipPath id={`${id}${side}`}>
            <path d={path(opening(at))} />
          </clipPath>
          <path d={path(opening(at))} fill={paint.white} stroke={paint.shade} strokeWidth={1.2} />
          <g clipPath={`url(#${id}${side})`}>
            <path d={path(ring(at, visit.gaze_deg, IRIS.rim))} fill={paint.iris} />
            <path d={path(ring(at, visit.gaze_deg, IRIS.pupil))} fill={paint.pupil} />
          </g>
          <path d={path(visible(stripe(19, 26, at < 0 ? -40 : 10, at < 0 ? -10 : 40)))} fill={paint.hair} />
        </g>
      ))}
      {facets.map(({ key, fill, places }) => (
        <path key={key} d={path(places)} fill={fill} />
      ))}
      <path d={path(visible(stripe(-82, -70, -24, 24)))} fill={paint.mouth} />
    </g>
  );
}
