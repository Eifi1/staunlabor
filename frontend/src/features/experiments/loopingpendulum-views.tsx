/**
 * The drawings of the mug that catches itself: `PencilView`, `HeightChart`, `PullChart`.
 *
 * The page (`loopingpendulum-page.tsx`) holds the state and the play, `loopingpendulum-sections.tsx` the text below it, and this file
 * the drawings. Each view's own comment says what it shows. Every number drawn is the port's (`simulate/loopingpendulum.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { at, figures, FLOOR_SHARE, run, type Moment, type Run, type Setup } from "./simulate/loopingpendulum";
import { STAGE, VIEW_FRAME } from "./stage";

const NUT_HUE = 1;
const MUG_HUE = 0;
const HOLD_HUE = 2;

/** The scene in its own units: the pencil's place, how long the string from pencil to nut is drawn at the start, the floor. */
const SCENE = { width: 560, height: 476, x: 300, y: 140, string: 240, floor: 460, gap: 366 };
/** The nut's trail takes a point each time it has gone round by this much, rad: a smooth curve, and few enough points. */
const TRAIL_RAD = 0.12;

/** Where the nut is, m, from the pencil's middle to the right and up; with `free` nought, where the string leaves the pencil. */
function nutAt(setup: Setup, angle: number, free: number) {
  const r = setup.rod_mm / 2000;
  return {
    x: r * Math.cos(angle) - free * Math.sin(angle),
    y: r * Math.sin(angle) + free * Math.cos(angle),
  };
}

/** How big the mug is drawn: a heavier one is bigger, its volume as its mass. */
const mugSize = (grams: number) => Math.cbrt(grams / 300);

/** The mug on its string, its foot at `foot`, the string coming down from `from`: two short cords to its rim, the cup, the handle. */
function Mug({ x, from, foot, size, colour }: { x: number; from: number; foot: number; size: number; colour: string }) {
  const [half, tall] = [20 * size, 44 * size];
  const rim = foot - tall;
  const ear = `M${x + half},${rim + 0.2 * tall} h${0.35 * half} a${0.28 * tall},${0.28 * tall} 0 0 1 0,${0.56 * tall} h${-0.35 * half}`;
  return (
    <g>
      <line x1={x} y1={from} x2={x} y2={rim - 10} stroke="currentColor" strokeWidth={1.5} />
      <path d={`M${x - half},${rim} L${x},${rim - 10} L${x + half},${rim}`} fill="none" stroke="currentColor" />
      <path d={ear} fill="none" stroke={colour} strokeWidth={5 * size} />
      <path
        d={`M${x - half},${rim} H${x + half} V${foot - 6} a6,6 0 0 1 -6,6 H${x - half + 6} a6,6 0 0 1 -6,-6 Z`}
        fill={colour}
      />
    </g>
  );
}

/** The nut: a hexagon with its hole, drawn larger than it is. */
function Nut({ x, y, colour }: { x: number; y: number; colour: string }) {
  const corners = Array.from({ length: 6 }, (_, k) => {
    const a = (k * Math.PI) / 3;
    return `${(x + 11 * Math.cos(a)).toFixed(1)},${(y + 11 * Math.sin(a)).toFixed(1)}`;
  });
  return (
    <g>
      <polygon points={corners.join(" ")} fill={colour} />
      <circle cx={x} cy={y} r={4.5} fill="var(--bg-surface-2)" />
    </g>
  );
}

/** How far the mug is from the floor: a line with a mark at each end, and the centimetres. */
function Gap({ foot, cm }: { foot: number; cm: number }) {
  const locale = useLocale();
  const { gap: x, floor } = SCENE;
  return (
    <g>
      <path
        d={`M${x - 5},${foot} h10 M${x},${foot} V${floor} M${x - 5},${floor} h10`}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.7}
      />
      <text
        x={x + 10}
        y={Math.min((foot + floor) / 2 + 5, floor - 6)}
        fontSize={16}
        className="fill-current tabular-nums"
      >
        {`${formatNumber(cm, cm < 10 ? 1 : 0, locale)}\u00a0cm`}
      </text>
    </g>
  );
}

/** The pencil's height in the picture and its scale: smaller where the nut would fly out at the top, so that its whole way is seen. */
function layoutOf(setup: Setup, shown: Run): { y: number; scale: number } {
  const full = SCENE.string / setup.string_m;
  const highest = Math.max(0, ...shown.moments.map((m) => nutAt(setup, m.angle_rad, m.free_m).y));
  const shrink = Math.min(1, (SCENE.floor - 16) / (SCENE.floor - SCENE.y + full * highest));
  return { y: SCENE.floor - shrink * (SCENE.floor - SCENE.y), scale: shrink * full };
}

/** The nut's way up to `now`, as the points of a line. */
function trailOf(setup: Setup, r: Run, now: Moment, place: (p: { x: number; y: number }) => string): string {
  let last = Number.NEGATIVE_INFINITY;
  const points: string[] = [];
  for (const m of r.moments) {
    if (m.t_s > now.t_s) break;
    if (Math.abs(m.angle_rad - last) < TRAIL_RAD) continue;
    last = m.angle_rad;
    points.push(place(nutAt(setup, m.angle_rad, m.free_m)));
  }
  return [...points, place(nutAt(setup, now.angle_rad, now.free_m))].join(" ");
}

/**
 * The pencil from its end, the mug on the string's one side, the nut on the other with the way it has come, and the floor: lengths of
 * string and heights to scale, the pencil, the nut and the mug drawn larger.
 */
export function PencilView({ setup, shown, clock }: { setup: Setup; shown: Run; clock: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const now = at(shown, clock);
  const { y, scale } = useMemo(() => layoutOf(setup, shown), [setup, shown]);
  const place = (p: { x: number; y: number }) =>
    `${(SCENE.x + scale * p.x).toFixed(1)},${(y - scale * p.y).toFixed(1)}`;
  const nut = nutAt(setup, now.angle_rad, now.free_m);
  const leaves = nutAt(setup, now.angle_rad, 0);
  const above = Math.max(0, FLOOR_SHARE * setup.string_m - now.drop_m);
  const foot = SCENE.floor - scale * above;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.loopingpendulum.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect x={0} y={SCENE.floor} width={SCENE.width} height={16} fill="currentColor" fillOpacity={0.25} />
      <line x1={0} y1={SCENE.floor} x2={SCENE.width} y2={SCENE.floor} stroke="currentColor" />
      <Mug
        x={SCENE.x + (scale * setup.rod_mm) / 2000}
        from={y}
        foot={foot}
        size={mugSize(setup.mug_g)}
        colour={hue(MUG_HUE)}
      />
      <Gap foot={foot} cm={100 * above} />
      <polyline
        points={trailOf(setup, shown, now, place)}
        fill="none"
        stroke={hue(NUT_HUE)}
        strokeWidth={1.8}
        strokeOpacity={0.6}
      />
      <polyline points={`${place(leaves)} ${place(nut)}`} fill="none" stroke="currentColor" strokeWidth={1.5} />
      <circle
        cx={SCENE.x}
        cy={y}
        r={Math.max(7, (scale * setup.rod_mm) / 2000)}
        fill={hue(HOLD_HUE)}
        stroke="currentColor"
      />
      <Nut x={SCENE.x + scale * nut.x} y={y - scale * nut.y} colour={hue(NUT_HUE)} />
      <text x={SCENE.width - 12} y={26} fontSize={16} textAnchor="end" className="fill-current tabular-nums">
        {t("experiments.loopingpendulum.scene.turns", { n: formatNumber(now.angle_rad / (2 * Math.PI), 1, locale) })}
      </text>
    </svg>
  );
}

/** The charts' frame, in their own units; the words of the lines stand above it. */
const CHART = { width: 320, height: 216, left: 38, right: 310, top: 52, base: 184 };

/** The lines' names above a chart, one under the other, each with a piece of its line. */
function Names({ lines }: { lines: readonly { name: string; colour: string; dashed?: boolean }[] }) {
  return (
    <g>
      {lines.map(({ name, colour, dashed }, i) => (
        <g key={name}>
          <line
            x1={6}
            y1={9 + 13 * i}
            x2={26}
            y2={9 + 13 * i}
            stroke={colour}
            strokeWidth={2.5}
            strokeDasharray={dashed ? "5 3" : undefined}
          />
          <text x={32} y={12.5 + 13 * i} fontSize={10.5} className="fill-current">
            {name}
          </text>
        </g>
      ))}
    </g>
  );
}

/** A chart's two axes: the marks at the left, the seconds below. */
function Axes({
  marks,
  seconds,
}: {
  marks: readonly { at: number; text: string }[];
  seconds: readonly { at: number; text: string }[];
}) {
  return (
    <g>
      <path d={`M${CHART.left},${CHART.top} V${CHART.base} H${CHART.right}`} fill="none" stroke="currentColor" />
      {marks.map(({ at: y, text }) => (
        <g key={text}>
          <line x1={CHART.left - 3} y1={y} x2={CHART.left} y2={y} stroke="currentColor" />
          <text x={CHART.left - 5} y={y + 3.5} fontSize={10.5} textAnchor="end" className="fill-current">
            {text}
          </text>
        </g>
      ))}
      {seconds.map(({ at: x, text }) => (
        <g key={text}>
          <line x1={x} y1={CHART.base} x2={x} y2={CHART.base + 3} stroke="currentColor" />
          <text x={x} y={CHART.base + 15} fontSize={10.5} textAnchor="middle" className="fill-current">
            {text}
          </text>
        </g>
      ))}
    </g>
  );
}

/** Marks for a span of seconds: up to seven of them, at round numbers, with the decimals these need. */
function secondsOf(span: number, x: (s: number) => number, locale: string) {
  const step = [0.05, 0.1, 0.2, 0.5, 1].find((s) => span / s <= 6) ?? 1;
  const digits = step < 0.1 ? 2 : step < 1 ? 1 : 0;
  return Array.from({ length: Math.floor(span / step + 1e-9) + 1 }, (_, k) => ({
    at: x(k * step),
    text: formatNumber(k * step, digits, locale),
  }));
}

/**
 * The mug's height over the floor in time, and dashed the same mug with the nut only hanging straight down, without air. A line marks
 * the moment in the picture.
 */
export function HeightChart({ setup, shown, clock }: { setup: Setup; shown: Run; clock: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { end_s: end, plain_s: plain } = useMemo(() => figures(setup, shown), [setup, shown]);
  const floor = 100 * FLOOR_SHARE * setup.string_m;
  const span = Math.max(end, plain) * 1.04;
  const x = (s: number) => CHART.left + (s / span) * (CHART.right - CHART.left);
  const y = (cm: number) => CHART.base - (cm / floor) * (CHART.base - CHART.top - 6);
  const steps = Array.from({ length: 121 }, (_, k) => k / 120);
  const mug = steps.map((k) => `${x(k * end).toFixed(1)},${y(floor - 100 * at(shown, k * end).drop_m).toFixed(1)}`);
  const falls = steps.map((k) => `${x(k * plain).toFixed(1)},${y(floor * (1 - k * k)).toFixed(1)}`);
  const words = "experiments.loopingpendulum.chart";
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.loopingpendulum.view_height")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Names
        lines={[
          { name: t(`${words}.mug`), colour: hue(MUG_HUE) },
          { name: t(`${words}.plain`), colour: hue(NUT_HUE), dashed: true },
        ]}
      />
      <text x={4} y={CHART.top - 8} fontSize={10.5} className="fill-current">
        {t(`${words}.height`)}
      </text>
      <Axes
        marks={[0, floor].map((cm) => ({ at: y(cm), text: formatNumber(cm, 0, locale) }))}
        seconds={secondsOf(span, x, locale)}
      />
      <text x={CHART.right} y={CHART.base + 28} fontSize={10.5} textAnchor="end" className="fill-current">
        {t(`${words}.time`)}
      </text>
      <polyline points={falls.join(" ")} fill="none" stroke={hue(NUT_HUE)} strokeWidth={1.8} strokeDasharray="5 3" />
      <polyline points={mug.join(" ")} fill="none" stroke={hue(MUG_HUE)} strokeWidth={2.5} />
      <line
        x1={x(Math.min(Math.max(clock, 0), end))}
        y1={CHART.top}
        x2={x(Math.min(Math.max(clock, 0), end))}
        y2={CHART.base}
        stroke="currentColor"
        strokeWidth={1.5}
      />
    </svg>
  );
}

/** The trick's chart: from a twentieth of a newton to a hundred, each mark ten times the one below. */
const PULLS = { lowest: 0.05, highest: 100, marks: [0.1, 1, 10, 100] };
/** How long after the stop the trick's chart goes on, s. */
const AFTER_S = 0.03;

/**
 * Three pulls in time: the nut's on its string, what the string holds with it, and the mug's weight. Where the second passes the third
 * the mug begins to slow; the dotted lines are that moment and the standstill.
 */
export function PullChart({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { shown, brake, stop, weight } = useMemo(() => {
    const r = run(setup);
    const f = figures(setup, r);
    return { shown: r, brake: f.brake_s, stop: f.stop_s, weight: f.weight_n };
  }, [setup]);
  const span = Math.min((stop ?? shown.moments[shown.moments.length - 1].t_s) + AFTER_S, 4);
  const x = (s: number) => CHART.left + (s / span) * (CHART.right - CHART.left);
  const y = (n: number) => {
    const inside = Math.min(Math.max(n, PULLS.lowest), PULLS.highest);
    const share = Math.log(inside / PULLS.lowest) / Math.log(PULLS.highest / PULLS.lowest);
    return CHART.base - share * (CHART.base - CHART.top);
  };
  const steps = Array.from({ length: 141 }, (_, k) => at(shown, (k / 140) * span));
  const line = (of: (m: Moment) => number) =>
    steps.map((m) => `${x(m.t_s).toFixed(1)},${y(of(m)).toFixed(1)}`).join(" ");
  const words = "experiments.loopingpendulum.chart";
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.loopingpendulum.view_pull")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Names
        lines={[
          { name: t(`${words}.holds`), colour: hue(HOLD_HUE) },
          { name: t(`${words}.weight`), colour: hue(MUG_HUE), dashed: true },
          { name: t(`${words}.nut`), colour: hue(NUT_HUE) },
        ]}
      />
      <Axes
        marks={PULLS.marks.map((n) => ({ at: y(n), text: formatNumber(n, n < 1 ? 1 : 0, locale) }))}
        seconds={secondsOf(span, x, locale)}
      />
      <text x={CHART.right} y={CHART.base + 28} fontSize={10.5} textAnchor="end" className="fill-current">
        {t(`${words}.axes`)}
      </text>
      {[brake, stop].map(
        (s) =>
          s !== null && (
            <line
              key={s}
              x1={x(s)}
              y1={CHART.top}
              x2={x(s)}
              y2={CHART.base}
              stroke="currentColor"
              strokeDasharray="2 3"
            />
          ),
      )}
      <line
        x1={CHART.left}
        y1={y(weight)}
        x2={CHART.right}
        y2={y(weight)}
        stroke={hue(MUG_HUE)}
        strokeWidth={2}
        strokeDasharray="5 3"
      />
      <polyline points={line((m) => m.holds_n)} fill="none" stroke={hue(HOLD_HUE)} strokeWidth={2.5} />
      <polyline points={line((m) => m.nut_pull_n)} fill="none" stroke={hue(NUT_HUE)} strokeWidth={2.5} />
    </svg>
  );
}
