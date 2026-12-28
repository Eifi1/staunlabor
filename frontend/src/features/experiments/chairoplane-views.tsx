/**
 * The drawings of the swing ride's page: `RideView`, `ForceView`, `AngleChart`.
 *
 * Apart from `chairoplane-page.tsx` (the size limits): the page holds the state and the play, `chairoplane-sections.tsx` the text
 * below it. Every number drawn is the port's (`simulate/chairoplane.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { figures, type Setup, type SwingFigures } from "./simulate/chairoplane";
import { STAGE, VIEW_FRAME } from "./stage";

/** The ride in its own units: the axis, the crown's height, units a metre, and how flat a level circle looks from a little above. */
const RIDE = { width: 400, height: 288, cx: 200, crown: 118, ground: 250, perM: 11.5, flat: 0.2, top: 8, words: 274 };
const SEATS = 8;
/** The child's seat and the grown-up's, on opposite sides. */
const CHILD_SEAT = 4;
const ADULT_SEAT = 0;
const CHILD_HUE = 1;
const ADULT_HUE = 0;

interface Point {
  x: number;
  y: number;
}

/** A point `out` metres from the axis on the side `side` (radians), `down` metres below the crown, as it is seen. */
const seen = (out: number, side: number, down: number): Point => ({
  x: RIDE.cx + out * Math.cos(side) * RIDE.perM,
  y: RIDE.crown + (down + out * Math.sin(side) * RIDE.flat) * RIDE.perM,
});

/** Somebody on a seat, upright along the chain: `size` 1 for the child. */
function Rider({ hook, seat, size, colour }: { hook: Point; seat: Point; size: number; colour: string }) {
  const long = Math.hypot(hook.x - seat.x, hook.y - seat.y) || 1;
  const [ux, uy] = [(hook.x - seat.x) / long, (hook.y - seat.y) / long];
  const up = (d: number) => ({ x: seat.x + ux * d * size, y: seat.y + uy * d * size });
  const [neck, head] = [up(9), up(13)];
  return (
    <g>
      <line
        x1={seat.x}
        y1={seat.y}
        x2={neck.x}
        y2={neck.y}
        stroke={colour}
        strokeWidth={5 * size}
        strokeLinecap="round"
      />
      <circle cx={head.x} cy={head.y} r={3.6 * size} fill={colour} stroke="var(--bg-surface-2)" />
    </g>
  );
}

/** One seat on its chain, an empty one grey. */
function Swing({ hook, seat, index }: { hook: Point; seat: Point; index: number }) {
  const hue = useChartHue();
  const taken = index === CHILD_SEAT || index === ADULT_SEAT;
  const long = Math.hypot(hook.x - seat.x, hook.y - seat.y) || 1;
  const [nx, ny] = [(-5 * (hook.y - seat.y)) / long, (5 * (hook.x - seat.x)) / long];
  return (
    <g>
      <line
        x1={hook.x}
        y1={hook.y}
        x2={seat.x}
        y2={seat.y}
        stroke="currentColor"
        strokeOpacity={taken ? 1 : 0.4}
        strokeWidth={taken ? 1.5 : 1}
      />
      <line
        x1={seat.x - nx}
        y1={seat.y - ny}
        x2={seat.x + nx}
        y2={seat.y + ny}
        stroke="currentColor"
        strokeOpacity={taken ? 1 : 0.4}
        strokeWidth={3}
      />
      {index === CHILD_SEAT && <Rider hook={hook} seat={seat} size={1} colour={hue(CHILD_HUE)} />}
      {index === ADULT_SEAT && <Rider hook={hook} seat={seat} size={1.45} colour={hue(ADULT_HUE)} />}
    </g>
  );
}

/** The chain's line drawn on beyond its hook, to the axis or to the drawing's upper edge. */
function Beyond({ hook, meet }: { hook: Point; meet: Point }) {
  const share = meet.y < RIDE.top ? (hook.y - RIDE.top) / (hook.y - meet.y) : 1;
  return (
    <line
      x1={hook.x}
      y1={hook.y}
      x2={hook.x + (meet.x - hook.x) * share}
      y2={hook.y + (meet.y - hook.y) * share}
      stroke="currentColor"
      strokeDasharray="4 4"
    />
  );
}

/**
 * The ride from a little above, to scale: the crown on its mast, eight seats on their chains, the child and the grown-up opposite one
 * another, both chains' lines drawn on to where they meet on the axis, and under it both angles.
 */
export function RideView({ setup, shown, turned }: { setup: Setup; shown: SwingFigures; turned: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const angle = (shown.angle_deg * Math.PI) / 180;
  const drop = setup.chain_m * Math.cos(angle);
  const swings = Array.from({ length: SEATS }, (_, index) => {
    const side = turned + (index * 2 * Math.PI) / SEATS;
    return { index, near: Math.sin(side), hook: seen(setup.arm_m, side, 0), seat: seen(shown.circle_m, side, drop) };
  }).sort((a, b) => a.near - b.near);
  const swing = ({ index, hook, seat }: (typeof swings)[number]) => (
    <Swing key={index} index={index} hook={hook} seat={seat} />
  );
  // The meeting point stands `meet_m` above the seats, which hang `drop` below the crown.
  const meet = seen(0, 0, drop - shown.meet_m);
  const lean = `${formatNumber(shown.angle_deg, 1, locale)}°`;
  const name = (key: string) => t(`experiments.chairoplane.scene.${key}`);
  return (
    <svg
      viewBox={`0 0 ${RIDE.width} ${RIDE.height}`}
      role="img"
      aria-label={t("experiments.chairoplane.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={8} y1={RIDE.ground} x2={RIDE.width - 8} y2={RIDE.ground} stroke="currentColor" />
      {shown.meet_m > 0 &&
        swings
          .filter(({ index }) => index === CHILD_SEAT || index === ADULT_SEAT)
          .map(({ index, hook }) => <Beyond key={index} hook={hook} meet={meet} />)}
      {swings.filter(({ near }) => near < 0).map(swing)}
      <rect x={RIDE.cx - 5} y={RIDE.crown} width={10} height={RIDE.ground - RIDE.crown} className="fill-current" />
      <ellipse
        cx={RIDE.cx}
        cy={RIDE.crown}
        rx={Math.max(6, setup.arm_m * RIDE.perM)}
        ry={Math.max(3, setup.arm_m * RIDE.perM * RIDE.flat)}
        fill="var(--bg-surface-2)"
        fillOpacity={0.85}
        stroke="currentColor"
        strokeWidth={2}
      />
      {swings.filter(({ near }) => near >= 0).map(swing)}
      {shown.meet_m > 0 && meet.y >= RIDE.top && <circle cx={meet.x} cy={meet.y} r={4} className="fill-current" />}
      <circle cx={18} cy={RIDE.words - 4} r={5} fill={hue(CHILD_HUE)} />
      <text x={28} y={RIDE.words} fontSize={13} className="fill-current">
        {`${name("child")}: ${lean}`}
      </text>
      <circle cx={178} cy={RIDE.words - 4} r={5} fill={hue(ADULT_HUE)} />
      <text x={188} y={RIDE.words} fontSize={13} className="fill-current">
        {`${name("adult")}: ${lean}`}
      </text>
    </svg>
  );
}

/** The forces' frame: the room for the level part and for the weight, in the same newtons a unit; right of the dots stand their names. */
const FORCES = { width: 400, height: 250, left: 52, right: 384, top: 34, base: 204, span: 216, tall: 160, apart: 48 };
const STEPS_N = [50, 100, 200, 500, 1000, 2000, 5000];

/**
 * Both riders' forces on one sheet: the pull inwards to the right, the weight upwards, both on one scale. A heavier rider's dot lies
 * farther out, on the same ray; the ray's lean from the upright is the chain's.
 */
export function ForceView({ shown }: { shown: SwingFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const f = (key: string) => t(`experiments.chairoplane.forces.${key}`);
  const riders = [
    { key: "adult", hue: ADULT_HUE, inward: shown.adult_inward_n, weight: shown.adult_weight_n },
    { key: "child", hue: CHILD_HUE, inward: shown.child_inward_n, weight: shown.child_weight_n },
  ].sort((a, b) => b.weight - a.weight);
  const most = riders[0];
  const perN = Math.min(FORCES.tall / most.weight, FORCES.span / Math.max(most.inward, 1));
  const x = (n: number) => FORCES.left + n * perN;
  const y = (n: number) => FORCES.base - n * perN;
  const step = STEPS_N.find((n) => n * perN >= FORCES.apart) ?? STEPS_N[STEPS_N.length - 1];
  const ticks = (room: number) =>
    Array.from({ length: Math.floor(room / (step * perN) + 1e-9) }, (_, k) => (k + 1) * step);
  const n = (v: number) => formatNumber(v, 0, locale);
  return (
    <svg
      viewBox={`0 0 ${FORCES.width} ${FORCES.height}`}
      role="img"
      aria-label={t("experiments.chairoplane.view_forces")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={FORCES.left} y1={FORCES.base} x2={FORCES.right} y2={FORCES.base} stroke="currentColor" />
      <line x1={FORCES.left} y1={FORCES.top} x2={FORCES.left} y2={FORCES.base} stroke="currentColor" />
      <text x={FORCES.left - 6} y={FORCES.base + 16} fontSize={12} textAnchor="end" className="fill-current">
        0
      </text>
      {ticks(FORCES.right - FORCES.left).map((v) => (
        <g key={v}>
          <line x1={x(v)} y1={FORCES.base} x2={x(v)} y2={FORCES.base + 4} stroke="currentColor" />
          <text x={x(v)} y={FORCES.base + 17} fontSize={12} textAnchor="middle" className="fill-current">
            {n(v)}
          </text>
        </g>
      ))}
      {ticks(FORCES.base - FORCES.top).map((v) => (
        <g key={v}>
          <line x1={FORCES.left - 4} y1={y(v)} x2={FORCES.left} y2={y(v)} stroke="currentColor" />
          <text x={FORCES.left - 7} y={y(v) + 4} fontSize={12} textAnchor="end" className="fill-current">
            {n(v)}
          </text>
        </g>
      ))}
      <text x={8} y={18} fontSize={12} className="fill-current">
        {f("weight")}
      </text>
      <text x={FORCES.right} y={FORCES.height - 10} fontSize={12} textAnchor="end" className="fill-current">
        {f("inward")}
      </text>
      <line
        x1={FORCES.left}
        y1={FORCES.base}
        x2={x(most.inward)}
        y2={y(most.weight)}
        stroke="currentColor"
        strokeWidth={2}
      />
      {riders.map((rider, k) => (
        <g key={rider.key}>
          <circle cx={x(rider.inward)} cy={y(rider.weight)} r={k === 0 ? 7 : 5} fill={hue(rider.hue)} />
          {/* The heavier one's name above its dot, the lighter one's below, on a ground of their own where the ray passes. */}
          <text
            x={x(rider.inward) + 11}
            y={k === 0 ? y(rider.weight) - 5 : Math.min(y(rider.weight) + 18, FORCES.base - 4)}
            fontSize={12}
            className="fill-current"
            stroke="var(--bg-surface-2)"
            strokeWidth={4}
            paintOrder="stroke"
          >
            {t(`experiments.chairoplane.scene.${rider.key}`)}
          </text>
        </g>
      ))}
    </svg>
  );
}

/** The trick's chart: up to 14 turns a minute, up to 80 degrees. */
const CHART = { width: 400, height: 240, left: 44, right: 384, top: 34, base: 188, turns: 14, lean: 80 };
const MARKED = [8, 11, 14] as const;

/** The chains' lean over the turns a minute, for the page's ride, with three rates marked: one line for every rider. */
export function AngleChart({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.chairoplane.chart.${key}`);
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const lean = (turns: number) => figures({ ...setup, turns_min: turns }).angle_deg;
  const x = (turns: number) => CHART.left + (turns / CHART.turns) * (CHART.right - CHART.left);
  const y = (deg: number) => CHART.base - (deg / CHART.lean) * (CHART.base - CHART.top);
  const line = Array.from({ length: 57 }, (_, k) => (k * CHART.turns) / 56)
    .map((turns) => `${x(turns).toFixed(1)},${y(lean(turns)).toFixed(1)}`)
    .join(" ");
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.chairoplane.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      {[0, 2, 4, 6, 8, 10, 12, 14].map((v) => (
        <text key={v} x={x(v)} y={CHART.base + 16} fontSize={12} textAnchor="middle" className="fill-current">
          {n(v, 0)}
        </text>
      ))}
      {[20, 40, 60, 80].map((v) => (
        <text key={v} x={CHART.left - 6} y={y(v) + 4} fontSize={12} textAnchor="end" className="fill-current">
          {`${n(v, 0)}°`}
        </text>
      ))}
      <text x={8} y={16} fontSize={12} className="fill-current">
        {c("lean")}
      </text>
      <text x={CHART.right} y={CHART.height - 12} fontSize={12} textAnchor="end" className="fill-current">
        {c("turns")}
      </text>
      <polyline points={line} fill="none" stroke={hue(ADULT_HUE)} strokeWidth={2.5} />
      {MARKED.map((v) => (
        <g key={v}>
          <circle cx={x(v)} cy={y(lean(v))} r={5} fill={hue(CHILD_HUE)} />
          <text x={x(v) - 9} y={y(lean(v)) - 6} fontSize={12} textAnchor="end" className="fill-current">
            {`${n(lean(v), 1)}°`}
          </text>
        </g>
      ))}
    </svg>
  );
}
