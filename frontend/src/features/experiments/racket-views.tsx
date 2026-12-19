/**
 * The drawings of the racket that turns over: `BodyView`, the body turning in
 * space; `OmegaChart`, its three angular velocities against time; `TrickView`,
 * the angular momentum's paths on its sphere, seen from the body.
 *
 * Apart from `racket-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `racket-sections.tsx` the
 * text below it, and this file the drawings. The body's turning, the angular
 * velocities and the paths are the port's (`simulate/racket.ts`); the shapes
 * drawn are the drawing's own: a racket's outline (its moments are the
 * Wilson's, its drawn size about a tennis racket's), the boxes' sides.
 */

import { useTranslation } from "react-i18next";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  BOOK_M,
  PHONE_M,
  moments,
  polhode,
  rotate,
  start,
  type Axis,
  type State,
  type Throw,
  type Vector,
} from "./simulate/racket";
import { STAGE, VIEW_FRAME } from "./stage";

type Matrix = readonly [Vector, Vector, Vector];

/** The view in its own units: its size and middle, and how far the body reaches from it. */
const VIEW = { width: 360, height: 280, cx: 180, cy: 140, reach: 118 };
const FRONT_HUE = 0;
const BACK_HUE = 3;
const OMEGA_HUE = 2;
const AXIS_HUES = [0, 2, 4] as const;
/** The drawn racket, metres from its centre of mass along the handle: the butt,
 *  where the throat opens, the head's middle and its half length and width. */
const RACKET = { butt: -0.36, throat: -0.06, head: 0.19, along: 0.165, across: 0.125 };
const RIM_POINTS = 40;
const STRINGS = [-0.6, -0.3, 0, 0.3, 0.6];

const dot = (a: readonly number[], b: readonly number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const vector = (a: readonly number[]): Vector => [a[0], a[1], a[2]];
const times = (m: Matrix, v: readonly number[]): Vector => [dot(m[0], v), dot(m[1], v), dot(m[2], v)];

/** The camera: rows are the screen's right, up and towards the reader, in the
 *  throw's first axes, turned a little so the body is seen in the round. Spun
 *  end over end (axis 2) the face looks at the reader, the handle up; spun
 *  about its length it lies across; spun flat it lies on its face, seen from above. */
function camera(axis: Axis): Matrix {
  const base: Matrix =
    axis === 2
      ? [
          [0, -1, 0],
          [1, 0, 0],
          [0, 0, 1],
        ]
      : axis === 1
        ? [
            [1, 0, 0],
            [0, 1, 0],
            [0, 0, 1],
          ]
        : [
            [1, 0, 0],
            [0, 0, 1],
            [0, -1, 0],
          ];
  const [yaw, pitch] = [(-28 * Math.PI) / 180, ((axis === 3 ? 38 : 18) * Math.PI) / 180];
  const turn: Matrix = [
    [Math.cos(yaw), 0, Math.sin(yaw)],
    [0, 1, 0],
    [-Math.sin(yaw), 0, Math.cos(yaw)],
  ];
  const tilt: Matrix = [
    [1, 0, 0],
    [0, Math.cos(pitch), -Math.sin(pitch)],
    [0, Math.sin(pitch), Math.cos(pitch)],
  ];
  const column = (m: Matrix, c: number) => [m[0][c], m[1][c], m[2][c]];
  const both = [0, 1, 2].map((r) => vector([0, 1, 2].map((c) => dot(tilt[r], column(turn, c)))));
  const rows = [0, 1, 2].map((r) => vector([0, 1, 2].map((c) => dot(both[r], column(base, c)))));
  return [rows[0], rows[1], rows[2]];
}

/** A body's sides, longest first: the phone's and the book's, a box's own. */
function sidesOf(t: Throw): Vector {
  if (t.shape === "phone") return [...PHONE_M];
  if (t.shape === "book") return [...BOOK_M];
  return [t.length_m, t.width_m, t.thickness_m];
}

/** How far a body's outline reaches from its centre of mass, metres. */
function reachOf(t: Throw): number {
  if (t.shape === "racket") return Math.hypot(RACKET.head + RACKET.along, RACKET.across * 0.3);
  const [l, w, d] = sidesOf(t);
  return Math.hypot(l, w, d) / 2;
}

interface Placed {
  /** Screen points: x right, y down, z towards the reader. */
  at: (p: readonly number[]) => Vector;
  /** A body direction's depth towards the reader. */
  facing: (n: readonly number[]) => number;
}

function placing(t: Throw, q: readonly number[]): Placed {
  const view = camera(t.axis);
  const scale = VIEW.reach / reachOf(t);
  return {
    at: (p) => {
      const [x, y, z] = times(view, rotate(q, p));
      return [VIEW.cx + scale * x, VIEW.cy - scale * y, z];
    },
    facing: (n) => times(view, rotate(q, n))[2],
  };
}

const path = (points: readonly Vector[], close = false) =>
  points.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join("") + (close ? "Z" : "");

/** The box's six faces, the two big ones in the front's and the back's colour, shaded by how they face the reader. */
function BoxBody({ t, placed }: { t: Throw; placed: Placed }) {
  const hue = useChartHue();
  const [a, b, c] = sidesOf(t).map((s) => s / 2);
  const faces = [0, 1, 2].flatMap((k) =>
    [1, -1].map((sign) => {
      const n: Vector = [0, 0, 0];
      n[k] = sign;
      const [u, v] = [(k + 1) % 3, (k + 2) % 3];
      const corners = [
        [1, 1],
        [-1, 1],
        [-1, -1],
        [1, -1],
      ].map(([p, r]) => {
        const at: Vector = [0, 0, 0];
        at[k] = sign * [a, b, c][k];
        at[u] = p * [a, b, c][u];
        at[v] = r * [a, b, c][v];
        return placed.at(at);
      });
      return { k, sign, depth: placed.facing(n), corners };
    }),
  );
  return (
    <g>
      {faces
        .filter((f) => f.depth > 0)
        .map((f) => {
          const big = f.k === 2;
          const fill = big ? hue(f.sign > 0 ? FRONT_HUE : BACK_HUE) : "currentColor";
          return (
            <path
              key={`${f.k}${f.sign}`}
              d={path(f.corners, true)}
              fill={fill}
              fillOpacity={big ? 0.35 + 0.5 * f.depth : 0.15 + 0.3 * f.depth}
              stroke="currentColor"
              strokeWidth={1}
              strokeLinejoin="round"
            />
          );
        })}
    </g>
  );
}

/** The racket: the head's rim and strings in the front's or the back's colour, the throat and the handle. */
function RacketBody({ placed }: { placed: Placed }) {
  const hue = useChartHue();
  const depth = placed.facing([0, 0, 1]);
  const rim = Array.from({ length: RIM_POINTS }, (_, k) => {
    const a = (2 * Math.PI * k) / RIM_POINTS;
    return placed.at([RACKET.head + RACKET.along * Math.cos(a), RACKET.across * Math.sin(a), 0]);
  });
  const strings = STRINGS.flatMap((s) => {
    const across = RACKET.across * Math.sqrt(1 - s * s);
    const along = RACKET.along * Math.sqrt(1 - s * s);
    return [
      [placed.at([RACKET.head + RACKET.along * s, -across, 0]), placed.at([RACKET.head + RACKET.along * s, across, 0])],
      [placed.at([RACKET.head - along, RACKET.across * s, 0]), placed.at([RACKET.head + along, RACKET.across * s, 0])],
    ];
  });
  const bottom = RACKET.head - RACKET.along;
  const throat = [
    [placed.at([RACKET.throat, 0, 0]), placed.at([bottom + 0.02, RACKET.across * 0.55, 0])],
    [placed.at([RACKET.throat, 0, 0]), placed.at([bottom + 0.02, -RACKET.across * 0.55, 0])],
  ];
  const handle = [placed.at([RACKET.butt, 0, 0]), placed.at([RACKET.throat, 0, 0])];
  const colour = hue(depth >= 0 ? FRONT_HUE : BACK_HUE);
  // The handle behind the head is drawn first, in front of it last.
  const handleBehind = handle[0][2] < placed.at([RACKET.head, 0, 0])[2];
  const shaft = (
    <g stroke="currentColor" strokeLinecap="round">
      <path d={path(handle)} strokeWidth={6} />
      {throat.map((line, k) => (
        <path key={k} d={path(line)} strokeWidth={3} />
      ))}
    </g>
  );
  return (
    <g>
      {handleBehind && shaft}
      <path d={path(rim, true)} fill={colour} fillOpacity={0.25 + 0.35 * Math.abs(depth)} />
      <g stroke={colour} strokeWidth={0.8} strokeOpacity={0.8}>
        {strings.map((line, k) => (
          <path key={k} d={path(line)} />
        ))}
      </g>
      <path d={path(rim, true)} fill="none" stroke="currentColor" strokeWidth={4} strokeLinejoin="round" />
      {!handleBehind && shaft}
    </g>
  );
}

/** An arrow from the centre of mass, `length` metres along the body direction `v` (unit). */
function Arrow({
  placed,
  v,
  length,
  colour,
  dashed,
}: {
  placed: Placed;
  v: readonly number[];
  length: number;
  colour: string;
  dashed?: boolean;
}) {
  const [x, y] = [VIEW.cx, VIEW.cy];
  const tip = placed.at(v.map((c) => c * length));
  const [dx, dy] = [tip[0] - x, tip[1] - y];
  const size = Math.hypot(dx, dy) || 1;
  const [ux, uy] = [dx / size, dy / size];
  const head = `M${tip[0].toFixed(1)},${tip[1].toFixed(1)} l${(-8 * ux + 4 * uy).toFixed(1)},${(-8 * uy - 4 * ux).toFixed(1)} M${tip[0].toFixed(1)},${tip[1].toFixed(1)} l${(-8 * ux - 4 * uy).toFixed(1)},${(-8 * uy + 4 * ux).toFixed(1)}`;
  return (
    <g stroke={colour} strokeWidth={2} strokeLinecap="round" fill="none" strokeDasharray={dashed ? "5 4" : undefined}>
      <path d={`M${x},${y} L${tip[0].toFixed(1)},${tip[1].toFixed(1)}`} />
      <path d={head} strokeDasharray="none" />
    </g>
  );
}

/** Where the throw's axis leaves the body at its plus end, and whether a stalk
 *  carries the mark off a racket's flat face. */
function axisEnd(t: Throw): { end: Vector; from: Vector | null } {
  const k = t.axis - 1;
  if (t.shape === "racket") {
    const ends: Vector[] = [
      [RACKET.head + RACKET.along, 0, 0],
      [RACKET.head, RACKET.across, 0],
      [RACKET.head, 0, 0.06],
    ];
    return { end: ends[k], from: k === 2 ? [RACKET.head, 0, 0] : null };
  }
  const end: Vector = [0, 0, 0];
  end[k] = sidesOf(t)[k] / 2;
  return { end, from: null };
}

/** A dot, in the colour of the spin's own line in the chart, at the plus end
 *  of the axis the body was thrown about: while the body spins calmly it stays
 *  on the side the angular momentum points to; when it has turned over it is
 *  on the other side. Hollow where the body hides it. */
function AxisMark({ t, placed }: { t: Throw; placed: Placed }) {
  const hue = useChartHue();
  const { end, from } = axisEnd(t);
  const normal: Vector = [0, 0, 0];
  normal[t.axis - 1] = 1;
  const at = placed.at(end);
  const colour = hue(AXIS_HUES[t.axis - 1]);
  const seen = placed.facing(normal) >= 0;
  return (
    <g stroke={colour} strokeWidth={2}>
      {from && <path d={path([placed.at(from), at])} />}
      <circle cx={at[0]} cy={at[1]} r={5} fill={seen ? colour : "none"} />
    </g>
  );
}

/**
 * The body as it turns, seen from a fixed point: its front face in one colour
 * and its back face in another, to show how it lies; a dot at one end of the
 * axis it was thrown about, which changes sides when it turns over; the
 * angular momentum, fixed in space, dashed, and the angular velocity, which
 * wanders, solid. The arrows are drawn in the body's own frame and turned with
 * it into space, as the port turns every point.
 */
export function BodyView({ t, state }: { t: Throw; state: State }) {
  const { t: tr } = useTranslation();
  const hue = useChartHue();
  const m = moments(t);
  const first = start(t);
  const placed = placing(t, state.q);
  // In the body's axes: L now (its length kept), and ω now.
  const big = [0, 1, 2].map((i) => m[i] * state.w[i]);
  const sizeL = Math.hypot(...big) || 1;
  const spin = Math.hypot(...first.w) || 1;
  const omega = state.w.map((w) => w / spin);
  const length = 1.2 * reachOf(t);
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      role="img"
      aria-label={tr("experiments.racket.view_body")}
    >
      {t.shape === "racket" ? <RacketBody placed={placed} /> : <BoxBody t={t} placed={placed} />}
      <AxisMark t={t} placed={placed} />
      <Arrow placed={placed} v={big.map((c) => c / sizeL)} length={length} colour="currentColor" dashed />
      <Arrow placed={placed} v={omega} length={0.8 * length} colour={hue(OMEGA_HUE)} />
      <g className="fill-current text-caption" fontSize={12}>
        <text x={8} y={18}>
          {tr("experiments.racket.drawing.momentum")}
        </text>
        <text x={8} y={34} fill={hue(OMEGA_HUE)}>
          {tr("experiments.racket.drawing.omega")}
        </text>
      </g>
    </svg>
  );
}

/** One sample of the twin: the time, and ω₁, ω₂, ω₃ in rad/s. */
export interface Row {
  t: number;
  w1: number;
  w2: number;
  w3: number;
}

/** The three angular velocities against time, the last seconds of the throw. */
export function OmegaChart({ rows, spinRadS }: { rows: readonly Row[]; spinRadS: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.racket.chart.${key}`);
  const top = Math.ceil(spinRadS * 1.05);
  // Ticks a tenth of a second apart while the window is short would repeat a one-digit label.
  const span = rows.length > 1 ? rows[rows.length - 1].t - rows[0].t : 0;
  const digits = span < 2 ? 2 : 1;
  return (
    <div className="mt-4 space-y-2">
      <p className="text-sm text-secondary">{c("hint")}</p>
      <SeriesChart
        rows={rows}
        series={[
          { key: "w1", label: c("w1"), color: hue(AXIS_HUES[0]), curve: "linear" },
          { key: "w2", label: c("w2"), color: hue(AXIS_HUES[1]), curve: "linear" },
          { key: "w3", label: c("w3"), color: hue(AXIS_HUES[2]), curve: "linear" },
        ]}
        axes={[
          { id: "y", title: `${c("omega")} (rad/s)`, domain: [-top, top], format: (v) => formatNumber(v, 0, locale) },
        ]}
        x={{ key: "t", title: `${c("time")} (s)`, format: (v) => formatNumber(v, digits, locale) }}
        valueFormat={(v) => formatNumber(v, 2, locale)}
        animationMs={0}
        aria-label={t("experiments.racket.view_chart")}
      />
    </div>
  );
}

/** The trick's sphere in its own units, and the directions its paths go through. */
const SPHERE = { width: 360, height: 300, cx: 180, cy: 150, r: 118 };
const FAMILY_DEG = [18, 36, 54, 70, 82];
const PATH_POINTS = 120;

/**
 * The angular momentum seen from the body: on a sphere, since its length is
 * kept, along the paths where the energy is kept too. Round axis 1 and round
 * axis 3 the paths close in small rings; through axis 2 runs the separatrix,
 * and every path that starts near axis 2 goes round to the other side of the
 * body, where axis 2 points the other way: the flip. The page's throw is drawn
 * bold, from its start. The near side solid, the far side dashed.
 */
export function TrickView({ t }: { t: Throw }) {
  const { t: tr } = useTranslation();
  const hue = useChartHue();
  const m = moments(t);
  const view = camera(3);
  const at = (p: readonly number[]): Vector => {
    const [x, y, z] = times(view, p);
    return [SPHERE.cx + SPHERE.r * x, SPHERE.cy - SPHERE.r * y, z];
  };
  const families: Vector[] = FAMILY_DEG.flatMap((deg) => {
    const [c, s] = [Math.cos((deg * Math.PI) / 180), Math.sin((deg * Math.PI) / 180)];
    return [
      [c, s, 0],
      [-c, s, 0],
      [0, s, c],
      [0, s, -c],
    ] as Vector[];
  });
  const first = start(t);
  const own = vector([0, 1, 2].map((i) => m[i] * first.w[i]));
  const split = (points: Vector[]) => {
    const placed = [...points, points[0]].map(at);
    return { near: placed.map((p) => (p[2] >= 0 ? p : null)), far: placed.map((p) => (p[2] < 0 ? p : null)) };
  };
  const strokes = (points: (Vector | null)[]) => {
    let d = "";
    points.forEach((p, i) => {
      if (!p) return;
      d += `${i && points[i - 1] ? "L" : "M"}${p[0].toFixed(1)},${p[1].toFixed(1)}`;
    });
    return d;
  };
  const curve = (towards: Vector, key: string, colour: string, width: number) => {
    const { near, far } = split(polhode(m, towards, PATH_POINTS));
    return (
      <g key={key} stroke={colour} fill="none" strokeWidth={width}>
        <path d={strokes(far)} strokeOpacity={0.35} strokeDasharray="3 3" />
        <path d={strokes(near)} />
      </g>
    );
  };
  const start0 = at(own.map((c) => c / Math.hypot(...own)));
  const axes = [0, 1, 2].map((k) => {
    const v: Vector = [0, 0, 0];
    v[k] = 1.12;
    return at(v);
  });
  return (
    <svg
      viewBox={`0 0 ${SPHERE.width} ${SPHERE.height}`}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      role="img"
      aria-label={tr("experiments.racket.view_trick")}
    >
      <circle cx={SPHERE.cx} cy={SPHERE.cy} r={SPHERE.r} fill="none" stroke="currentColor" strokeOpacity={0.4} />
      {families.map((towards, k) => curve(towards, `f${k}`, "currentColor", 1))}
      {curve([0, 1, 0], "sep+", hue(BACK_HUE), 2)}
      {curve([-0, 1, 0], "sep-", hue(BACK_HUE), 2)}
      {curve(own, "own", hue(FRONT_HUE), 3)}
      <circle cx={start0[0]} cy={start0[1]} r={4} fill={hue(FRONT_HUE)} />
      <g className="fill-current" fontSize={13} fontWeight={600}>
        {axes.map((p, k) => (
          <text key={k} x={p[0]} y={p[1]} textAnchor="middle" dominantBaseline="middle" fill={hue(AXIS_HUES[k])}>
            {k + 1}
          </text>
        ))}
      </g>
    </svg>
  );
}
