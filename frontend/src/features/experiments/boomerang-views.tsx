/**
 * The drawings of the page of the boomerang that comes back: `FlightView`, `LeanChart`, `TrickView`.
 *
 * Apart from `boomerang-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `boomerang-sections.tsx` the text below it, and this file the drawings.
 * Every place, lean and force is the port's (`simulate/boomerang.ts`). The ways are to scale; the
 * boomerang is drawn larger and turning far slower than it does, and the caption says so.
 */

import { useId } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { REACH_M, type BoomerangFigures, type Flight, type Moment } from "./simulate/boomerang";
import { STAGE, VIEW_FRAME } from "./stage";

/** The colours of the boomerang and its way, and of its lift. */
const PATH_HUE = 2;
const LIFT_HUE = 4;

/** The three parts of the scene: from above, from the side, from behind. */
const SCENE = { width: 560, height: 314 };
const ABOVE = { x: 8, y: 26, width: 292, height: 262 };
const SIDEWAYS = { x: 312, y: 26, width: 240, height: 118 };
const BEHIND = { x: 312, y: 170, width: 240, height: 118 };
/** Turns a second the boomerang is drawn with, and half its drawn span. */
const DRAWN_REV_S = 1.1;
const DRAWN = 15;

type Box = typeof ABOVE;
type Place = readonly [number, number];
type Space = readonly [number, number, number];

const wayOf = (places: readonly Place[]) => places.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

/** The moment `t` seconds after the throw, the nearest kept one before it. */
function momentAt(flown: Flight, t: number): number {
  const { moments } = flown;
  let i = Math.min(moments.length - 1, Math.floor(t / (moments[1].t_s - moments[0].t_s)));
  while (i > 0 && moments[i].t_s > t) i -= 1;
  while (i < moments.length - 1 && moments[i + 1].t_s <= t) i += 1;
  return i;
}

/** The smallest and the largest of `values`, never closer together than `low` and `high`, with a margin. */
function reach(values: readonly number[], low: number, high: number): [number, number] {
  return [Math.min(low, ...values) - 1, Math.max(high, ...values) + 1];
}

/** The four tips of the cross round the middle, in space, for its axis and how far it has turned. */
function tipsOf(m: Moment): Space[] {
  const flat = Math.hypot(m.axis_x, m.axis_y);
  const up = Math.sin((m.lean_deg * Math.PI) / 180);
  const p: Space = flat > 1e-6 ? [m.axis_y / flat, -m.axis_x / flat, 0] : [1, 0, 0];
  const q: Space = [-up * p[1], up * p[0], m.axis_x * p[1] - m.axis_y * p[0]];
  const turned = 2 * Math.PI * DRAWN_REV_S * m.t_s;
  return [0, 1, 2, 3].map((k) => {
    const [c, s] = [Math.cos(turned + (k * Math.PI) / 2), Math.sin(turned + (k * Math.PI) / 2)];
    return [c * p[0] + s * q[0], c * p[1] + s * q[1], c * p[2] + s * q[2]] as const;
  });
}

function Frame({ box, title }: { box: Box; title: string }) {
  return (
    <>
      <rect {...box} fill="var(--bg-surface)" stroke="currentColor" strokeOpacity={0.5} />
      <text x={box.x + 2} y={box.y - 8} fontSize={14} className="fill-current">
        {title}
      </text>
    </>
  );
}

/** Lines `every` metres, upright and level, from a place's middle outwards, over the whole box. */
function Grid({ box, at, k, every }: { box: Box; at: Place; k: number; every: number }) {
  const lines = (middle: number, from: number, to: number) => {
    const first = Math.ceil((from - middle) / (k * every));
    const last = Math.floor((to - middle) / (k * every));
    return Array.from({ length: Math.max(0, last - first + 1) }, (_, i) => middle + (first + i) * k * every);
  };
  return (
    <g stroke="currentColor" strokeOpacity={0.18}>
      {lines(at[0], box.x, box.x + box.width).map((x) => (
        <line key={`x${x}`} x1={x} y1={box.y} x2={x} y2={box.y + box.height} />
      ))}
      {lines(at[1], box.y, box.y + box.height).map((y) => (
        <line key={`y${y}`} x1={box.x} y1={y} x2={box.x + box.width} y2={y} />
      ))}
    </g>
  );
}

/** The way whole and faint, what is flown strong, the boomerang at its end. */
function Way({ places, i, tips, hue }: { places: readonly Place[]; i: number; tips: readonly Place[]; hue: string }) {
  const [x, y] = places[i];
  return (
    <>
      <polyline points={wayOf(places)} fill="none" stroke={hue} strokeOpacity={0.4} strokeWidth={1.5} />
      <polyline points={wayOf(places.slice(0, i + 1))} fill="none" stroke={hue} strokeWidth={2.5} />
      {[0, 1].map((k) => (
        <line
          key={k}
          x1={x + DRAWN * tips[k][0]}
          y1={y + DRAWN * tips[k][1]}
          x2={x + DRAWN * tips[k + 2][0]}
          y2={y + DRAWN * tips[k + 2][1]}
          stroke="currentColor"
          strokeWidth={4}
          strokeLinecap="round"
        />
      ))}
    </>
  );
}

function Arrow({ from, to, hue }: { from: Place; to: Place; hue: string }) {
  const long = Math.hypot(to[0] - from[0], to[1] - from[1]);
  if (long < 1) return null;
  const head = Math.min(9, long);
  const [ux, uy] = [(to[0] - from[0]) / long, (to[1] - from[1]) / long];
  const [bx, by] = [to[0] - head * ux, to[1] - head * uy];
  const tip = [to, [bx + 4 * uy, by - 4 * ux], [bx - 4 * uy, by + 4 * ux]] as const;
  return (
    <g stroke={hue} fill={hue}>
      <line x1={from[0]} y1={from[1]} x2={bx} y2={by} strokeWidth={2.5} />
      <polygon points={wayOf(tip)} stroke="none" />
    </g>
  );
}

/** The boomerang edge on, as one flying behind it sees it: its lean, its lift and its weight. It is
 *  drawn pale, or the short arrow of the weight would vanish on the upright wood. */
function FromBehind({ flown, now, weight }: { flown: Flight; now: Moment; weight: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const lean = (now.lean_deg * Math.PI) / 180;
  const middle: Place = [BEHIND.x + 0.6 * BEHIND.width, BEHIND.y + 54];
  // As long as the box allows over the whole flight, sideways and up, so that the weight's arrow is seen too.
  const most = (part: (radians: number) => number) =>
    Math.max(1e-6, ...flown.moments.map((m) => Math.abs(m.lift_n * part((m.lean_deg * Math.PI) / 180))));
  const k = Math.min(110 / most(Math.cos), 48 / most(Math.sin), 34 / weight);
  const [dx, dy] = [34 * Math.sin(lean), -34 * Math.cos(lean)];
  const force = k * now.lift_n;
  const f = (key: string, n: number) => `${t(`experiments.boomerang.scene.${key}`)} ${formatNumber(n, 1, locale)} N`;
  return (
    <>
      <line
        x1={middle[0] - dx}
        y1={middle[1] - dy}
        x2={middle[0] + dx}
        y2={middle[1] + dy}
        stroke="currentColor"
        strokeOpacity={0.4}
        strokeWidth={5}
        strokeLinecap="round"
      />
      <Arrow from={middle} to={[middle[0], middle[1] + k * weight]} hue="currentColor" />
      <Arrow
        from={middle}
        to={[middle[0] - force * Math.cos(lean), middle[1] - force * Math.sin(lean)]}
        hue={hue(LIFT_HUE)}
      />
      <text x={BEHIND.x + 6} y={BEHIND.y + BEHIND.height - 7} fontSize={13} fill={hue(LIFT_HUE)}>
        {f("lift", now.lift_n)}
      </text>
      <text
        x={BEHIND.x + BEHIND.width - 6}
        y={BEHIND.y + BEHIND.height - 7}
        fontSize={13}
        textAnchor="end"
        className="fill-current"
      >
        {f("weight", weight)}
      </text>
    </>
  );
}

/**
 * One throw three times: from above, thrown upwards in the drawing, with the thrower's reach dashed
 * round him; from the side, thrown to the right; and the boomerang edge on, seen from behind, with
 * its lift and its weight. `now` is the time since the throw, in seconds.
 */
export function FlightView({ flown, weight, now }: { flown: Flight; weight: number; now: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const clip = useId().replace(/:/g, "");
  const { moments } = flown;
  const i = momentAt(flown, now);
  const m = moments[i];
  const ahead = reach(
    moments.map((o) => o.x_m),
    -REACH_M,
    REACH_M,
  );
  const left = reach(
    moments.map((o) => o.y_m),
    -REACH_M,
    REACH_M,
  );
  const span = Math.max(ahead[1] - ahead[0], left[1] - left[0]);
  const every = span > 40 ? 10 : 5;
  const k = Math.min(ABOVE.width / (left[1] - left[0]), ABOVE.height / (ahead[1] - ahead[0]));
  const thrower: Place = [
    ABOVE.x + ABOVE.width / 2 + (k * (left[0] + left[1])) / 2,
    ABOVE.y + ABOVE.height / 2 + (k * (ahead[0] + ahead[1])) / 2,
  ];
  const side = Math.min(SIDEWAYS.width / (ahead[1] - ahead[0]), (SIDEWAYS.height - 14) / (flown.highest_m + 0.8));
  const foot: Place = [
    SIDEWAYS.x + SIDEWAYS.width / 2 - (side * (ahead[0] + ahead[1])) / 2,
    SIDEWAYS.y + SIDEWAYS.height - 8,
  ];
  const tips = tipsOf(m);
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const f = (key: string, o?: Record<string, string>) => t(`experiments.boomerang.scene.${key}`, o);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.boomerang.view_flight")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[ABOVE, SIDEWAYS, BEHIND].map((box, j) => (
        <clipPath key={`${box.x}-${box.y}`} id={`${clip}-${j}`}>
          <rect {...box} />
        </clipPath>
      ))}
      <Frame box={ABOVE} title={f("above")} />
      <Frame box={SIDEWAYS} title={f("side")} />
      <Frame box={BEHIND} title={f("behind", { lean: n(m.lean_deg, 0) })} />
      <g clipPath={`url(#${clip}-0)`}>
        <Grid box={ABOVE} at={thrower} k={k} every={every} />
        <circle
          cx={thrower[0]}
          cy={thrower[1]}
          r={REACH_M * k}
          fill="none"
          stroke="currentColor"
          strokeDasharray="4 4"
          strokeOpacity={0.7}
        />
        <ellipse cx={thrower[0]} cy={thrower[1]} rx={9} ry={4.5} className="fill-current" fillOpacity={0.45} />
        <circle cx={thrower[0]} cy={thrower[1]} r={4} className="fill-current" />
        <Way
          places={moments.map((o) => [thrower[0] - k * o.y_m, thrower[1] - k * o.x_m] as const)}
          i={i}
          tips={tips.map(([x, y]) => [-y, -x] as const)}
          hue={hue(PATH_HUE)}
        />
      </g>
      <g clipPath={`url(#${clip}-1)`}>
        <Grid box={SIDEWAYS} at={foot} k={side} every={every} />
        <line
          x1={SIDEWAYS.x}
          y1={foot[1]}
          x2={SIDEWAYS.x + SIDEWAYS.width}
          y2={foot[1]}
          stroke="currentColor"
          strokeWidth={2}
        />
        <g stroke="currentColor" strokeWidth={2.5} strokeLinecap="round">
          <line x1={foot[0]} y1={foot[1] - 1} x2={foot[0]} y2={foot[1] - 1.45 * side} />
          <circle cx={foot[0]} cy={foot[1] - 1.6 * side} r={Math.max(1.5, 0.15 * side)} className="fill-current" />
        </g>
        <Way
          places={moments.map((o) => [foot[0] + side * o.x_m, foot[1] - side * o.z_m] as const)}
          i={i}
          tips={tips.map(([x, , z]) => [x, -z] as const)}
          hue={hue(PATH_HUE)}
        />
      </g>
      <g clipPath={`url(#${clip}-2)`}>
        <FromBehind flown={flown} now={m} weight={weight} />
      </g>
      <g fontSize={13} className="fill-current">
        <text x={ABOVE.x + 2} y={SCENE.height - 9}>
          {f("grid", { every: n(every, 0) })}
        </text>
        <text x={ABOVE.x + ABOVE.width - 2} y={SCENE.height - 9} textAnchor="end">
          {`${n(m.t_s, 1)} s`}
        </text>
        <text x={BEHIND.x + BEHIND.width - 2} y={SCENE.height - 9} textAnchor="end">
          {`${n(m.speed_ms, 1)} m/s`}
        </text>
      </g>
    </svg>
  );
}

/** The lean over the time: the plot's edges in the drawing's units. */
const CHART = { width: 560, height: 236, left: 52, right: 546, top: 14, bottom: 190 };

/** How far the boomerang leans from the throw to the end, 90 flat; the dot is the moment shown above. */
export function LeanChart({ flown, now }: { flown: Flight; now: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { moments } = flown;
  const m = moments[momentAt(flown, now)];
  const lasts = moments[moments.length - 1].t_s;
  const lowest = Math.min(0, 30 * Math.floor(Math.min(...moments.map((o) => o.lean_deg)) / 30));
  const x = (s: number) => CHART.left + (s / lasts) * (CHART.right - CHART.left);
  const y = (deg: number) => CHART.bottom - ((deg - lowest) / (90 - lowest)) * (CHART.bottom - CHART.top);
  const every = [0.2, 0.5, 1, 2, 5].find((step) => lasts / step <= 8) ?? 5;
  const n = (v: number, digits = 0) => formatNumber(v, digits, locale);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.boomerang.view_lean")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {Array.from({ length: (90 - lowest) / 30 + 1 }, (_, i) => lowest + 30 * i).map((deg) => (
        <g key={deg}>
          <line x1={CHART.left} y1={y(deg)} x2={CHART.right} y2={y(deg)} stroke="currentColor" strokeOpacity={0.25} />
          <text x={CHART.left - 8} y={y(deg) + 5} fontSize={14} textAnchor="end" className="fill-current">
            {`${n(deg)}°`}
          </text>
        </g>
      ))}
      {Array.from({ length: Math.floor(lasts / every + 1e-9) + 1 }, (_, i) => i * every).map((s) => (
        <text key={s} x={x(s)} y={CHART.bottom + 18} fontSize={14} textAnchor="middle" className="fill-current">
          {n(s, s > 0 && every < 1 ? 1 : 0)}
        </text>
      ))}
      <text
        x={(CHART.left + CHART.right) / 2}
        y={CHART.height - 7}
        fontSize={14}
        textAnchor="middle"
        className="fill-current"
      >
        {t("experiments.boomerang.chart.axis")}
      </text>
      <polyline
        points={wayOf(moments.map((o) => [x(o.t_s), y(o.lean_deg)] as const))}
        fill="none"
        stroke={hue(PATH_HUE)}
        strokeWidth={2.5}
      />
      <circle
        cx={x(m.t_s)}
        cy={y(m.lean_deg)}
        r={5}
        fill={hue(PATH_HUE)}
        stroke="var(--bg-surface-2)"
        strokeWidth={1.5}
      />
    </svg>
  );
}

/** The trick's two halves: the turning cross from the side, the circle it flies from above. */
const TRICK = { width: 420, height: 226, y: 122, r: 66, disc: 106, circle: 314 };

/**
 * Left, the boomerang from the side, flying to the right: the air's speed at the upper and at the
 * lower tip, and each half's share of the lift. Right, the circle from above, thrown upwards: the
 * boomerang edge on at eight places, its lift always towards the middle. The numbers are the port's.
 */
export function TrickView({ shown }: { shown: BoomerangFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { y, r, disc, circle } = TRICK;
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const f = (key: string) => t(`experiments.boomerang.scene.${key}`);
  const k = 96 / shown.top_ms;
  const places = Array.from({ length: 8 }, (_, i) => (i * Math.PI) / 4);
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.boomerang.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <g fontSize={14} className="fill-current">
        <text x={disc} y={18} textAnchor="middle">
          {f("side")}
        </text>
        <text x={circle} y={18} textAnchor="middle">
          {f("above")}
        </text>
      </g>
      <circle cx={disc} cy={y} r={r} fill="var(--bg-surface)" stroke="currentColor" strokeOpacity={0.6} />
      <g stroke="currentColor" strokeWidth={9} strokeOpacity={0.45} strokeLinecap="round">
        <line x1={disc} y1={y - r + 5} x2={disc} y2={y + r - 5} />
        <line x1={disc - r + 5} y1={y} x2={disc + r - 5} y2={y} />
      </g>
      <Arrow from={[disc, y - r]} to={[disc + k * shown.top_ms, y - r]} hue={hue(PATH_HUE)} />
      <Arrow from={[disc, y + r]} to={[disc + k * shown.bottom_ms, y + r]} hue={hue(PATH_HUE)} />
      <g fontSize={13} fill={hue(PATH_HUE)}>
        <text x={disc + 8} y={y - r - 9}>{`${n(shown.top_ms, 1)} m/s`}</text>
        <text x={disc + 8} y={y + r + 17}>{`${n(shown.bottom_ms, 1)} m/s`}</text>
      </g>
      <g fontSize={15} fontWeight={600} textAnchor="middle" fill={hue(LIFT_HUE)}>
        <text x={disc + 30} y={y - 20}>{`${n(100 * shown.top_share, 0)} %`}</text>
        <text x={disc + 30} y={y + 32}>{`${n(100 * (1 - shown.top_share), 0)} %`}</text>
      </g>
      <circle cx={circle} cy={y} r={r + 8} fill="none" stroke={hue(PATH_HUE)} strokeWidth={1.5} />
      {places.map((a) => {
        const at = (far: number, along: number): Place => [
          circle + far * Math.cos(a) - along * Math.sin(a),
          y - far * Math.sin(a) - along * Math.cos(a),
        ];
        const [one, two] = [at(r + 8, -11), at(r + 8, 11)];
        return (
          <g key={a}>
            <line
              x1={one[0]}
              y1={one[1]}
              x2={two[0]}
              y2={two[1]}
              stroke="currentColor"
              strokeWidth={4}
              strokeLinecap="round"
            />
            <Arrow from={at(r + 4, 0)} to={at(r - 18, 0)} hue={hue(LIFT_HUE)} />
          </g>
        );
      })}
      {shown.radius_m !== null && (
        <text x={circle} y={y + 5} fontSize={14} textAnchor="middle" className="fill-current">
          {`R = ${n(shown.radius_m, 1)} m`}
        </text>
      )}
    </svg>
  );
}
