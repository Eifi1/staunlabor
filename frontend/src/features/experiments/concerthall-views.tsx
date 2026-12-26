/**
 * The drawings of the page `concerthall`: `HallView` (the hall from above with the ellipse of the first 80 ms, and below it what
 * arrives when) and `WidthChart` (how late the side walls answer in a wider hall). The page (`concerthall-page.tsx`) holds the
 * state and the play, `concerthall-sections.tsx` the text below it. Every number drawn is the port's (`simulate/concerthall.ts`).
 */

import { useTranslation } from "react-i18next";
import { useChartHue } from "@/shared/state/palette-store";
import {
  ASIDE,
  EARLY_MS,
  figures,
  restDb,
  SOUND_M_S,
  STAGE_M,
  WIDTH_M,
  type Hall,
  type HallFigures,
  type Reflection,
  type Wall,
} from "./simulate/concerthall";
import { STAGE, VIEW_FRAME } from "./stage";

/** The hall the page starts in, as large as the great hall of Vienna's Musikverein; the trick's chart widens it. */
const NARROW: Hall = { length_m: 48.8, width_m: 19.1, height_m: 17.75, reverb_s: 2, seat_m: 20, focus_db: 0 };

/** The page's five buttons. */
export const PICTURES: readonly { key: string; hall: Hall }[] = [
  { key: "narrow", hall: NARROW },
  { key: "chamber", hall: { length_m: 24, width_m: 11, height_m: 11, reverb_s: 1.6, seat_m: 10, focus_db: 0 } },
  { key: "wide", hall: { length_m: 38, width_m: 46, height_m: 17, reverb_s: 2, seat_m: 20, focus_db: 0 } },
  { key: "curved", hall: { ...NARROW, seat_m: 5, focus_db: 18 } },
  { key: "damped", hall: { ...NARROW, seat_m: 5, reverb_s: 0.6 } },
];

/** Each kind's colour, in the drawing and in the table beside it. */
export const KIND_HUE: Record<Reflection["kind"], number> = { early: 2, late: 0, echo: 1 };

const VIEW = { width: 360, height: 306 };
/** The plan's frame, and the room round the hall in it for the walls' numbers. */
const PLAN = { x: 8, y: 6, width: 344, height: 144, side: 16, end: 16 };
/** What arrives when: 0 to 350 ms, −40 to 30 dB. */
const BARS = { left: 34, right: 350, top: 184, base: 272, ms: 350, low: -40, high: 30 };
const TICKS = [0, 80, 200, 300];
const LEVELS = [-40, -20, 0, 20];

const barX = (ms: number) => BARS.left + (ms / BARS.ms) * (BARS.right - BARS.left);
const barY = (db: number) => {
  const held = Math.min(BARS.high, Math.max(BARS.low, db));
  return BARS.base - ((held - BARS.low) / (BARS.high - BARS.low)) * (BARS.base - BARS.top);
};
const signed = (db: number) => String(db).replace("-", "−");

/** The drawing's units a metre of the plan: the hall as large as its frame lets it be. */
const scaleOf = (h: Hall) =>
  Math.min((PLAN.width - 2 * PLAN.end) / h.length_m, (PLAN.height - 2 * PLAN.side) / h.width_m);

type Point = readonly [number, number];

/** Where the sound leaves, where the seat is and where each wall throws the sound back, m from the front wall and the wall
 *  nearer the seat. The ceiling's is not in the plan. */
function placesOf(h: Hall) {
  const [middle, aside] = [h.width_m / 2, ASIDE * h.width_m];
  const front = STAGE_M / (h.seat_m + 2 * STAGE_M);
  const back = (h.length_m - STAGE_M) / (2 * (h.length_m - STAGE_M) - h.seat_m);
  const near = middle / (h.width_m - aside);
  const far = middle / (h.width_m + aside);
  const walls: Partial<Record<Wall, Point>> = {
    front: [0, middle - aside * front],
    near: [STAGE_M + h.seat_m * near, 0],
    far: [STAGE_M + h.seat_m * far, h.width_m],
    back: [h.length_m, middle - aside * back],
  };
  return { source: [STAGE_M, middle] as Point, seat: [STAGE_M + h.seat_m, middle - aside] as Point, walls };
}

/** The place `gone` metres along the way through `points`; none once it has arrived. */
function along(points: readonly Point[], gone: number): Point | null {
  let left = gone;
  for (let i = 1; i < points.length; i += 1) {
    const [[x0, y0], [x1, y1]] = [points[i - 1], points[i]];
    const long = Math.hypot(x1 - x0, y1 - y0);
    if (left <= long) return [x0 + ((x1 - x0) * left) / long, y0 + ((y1 - y0) * left) / long];
    left -= long;
  }
  return null;
}

/** Where each wall's number stands beside its point, in the drawing's units. */
const TAGS: Partial<Record<Wall, Point>> = { front: [-9, 4], near: [0, -4], far: [0, 12], back: [9, 4] };

/** The hall from above, the walls' throws in their colours, and the sound on its way `at` ms after the clap. */
function Plan({ hall, shown, at }: { hall: Hall; shown: HallFigures; at: number | null }) {
  const hue = useChartHue();
  const { source, seat, walls } = placesOf(hall);
  const scale = scaleOf(hall);
  const left = (PLAN.width - scale * hall.length_m) / 2;
  const top = (PLAN.height - scale * hall.width_m) / 2;
  const to = ([x, y]: Point): Point => [left + scale * x, top + scale * y];
  const [[sx, sy], [ex, ey]] = [to(source), to(seat)];
  const tilt = (Math.atan2(ey - sy, ex - sx) * 180) / Math.PI;
  const ways = shown.reflections.flatMap((one, i) => {
    const bounce = walls[one.wall];
    return bounce ? [{ one, i, bounce, points: [source, bounce, seat] }] : [];
  });
  const gone = at === null ? null : (SOUND_M_S * at) / 1000;
  const dots = gone === null ? [] : [[source, seat], ...ways.map((way) => way.points)].map((way) => along(way, gone));
  return (
    // A drawing within the drawing cuts the ellipse off at its frame.
    <svg x={PLAN.x} y={PLAN.y} width={PLAN.width} height={PLAN.height}>
      <ellipse
        cx={(sx + ex) / 2}
        cy={(sy + ey) / 2}
        rx={scale * shown.half_long_m}
        ry={scale * shown.half_wide_m}
        transform={`rotate(${tilt.toFixed(3)} ${(sx + ex) / 2} ${(sy + ey) / 2})`}
        fill={hue(KIND_HUE.early)}
        fillOpacity={0.14}
        stroke={hue(KIND_HUE.early)}
        strokeDasharray="4 4"
      />
      <rect
        x={left}
        y={top}
        width={scale * hall.length_m}
        height={scale * hall.width_m}
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
      />
      <line x1={sx} y1={sy} x2={ex} y2={ey} stroke="currentColor" strokeWidth={1.6} />
      {ways.map(({ one, i, bounce, points }) => {
        const [x, y] = to(bounce);
        const [dx, dy] = TAGS[one.wall] ?? [0, 0];
        return (
          <g key={one.wall}>
            <polyline
              points={points
                .map((p) =>
                  to(p)
                    .map((v) => v.toFixed(1))
                    .join(","),
                )
                .join(" ")}
              fill="none"
              stroke={hue(KIND_HUE[one.kind])}
              strokeWidth={1.8}
            />
            <text x={x + dx} y={y + dy} textAnchor="middle" fontSize={11.5} fontWeight={600} className="fill-current">
              {i + 1}
            </text>
          </g>
        );
      })}
      <circle cx={sx} cy={sy} r={4.5} fill="currentColor" />
      <circle cx={ex} cy={ey} r={5} fill="var(--bg-surface-2)" stroke="currentColor" strokeWidth={2} />
      {dots.map((dot, i) => {
        if (!dot) return null;
        const [x, y] = to(dot);
        const fill = i === 0 ? "currentColor" : hue(KIND_HUE[ways[i - 1].one.kind]);
        return <circle key={i} cx={x} cy={y} r={4} fill={fill} stroke="var(--bg-surface-2)" />;
      })}
    </svg>
  );
}

/** Ten metres in the plan's scale. */
function Ruler({ hall }: { hall: Hall }) {
  const scale = scaleOf(hall);
  const [x, y] = [PLAN.x + 6, PLAN.y + PLAN.height + 8];
  return (
    <g>
      <path d={`M${x},${y - 3} v6 M${x},${y} h${10 * scale} m0,-3 v6`} stroke="currentColor" fill="none" />
      <text x={x + 10 * scale + 6} y={y + 4} fontSize={11.5} className="fill-current">
        10&nbsp;m
      </text>
    </g>
  );
}

/** Where the bars' numbers stand: over their bar, higher where another one is already there, and beside it before they reach the
 *  words over the bars. */
function numbersOf(reflections: readonly Reflection[]): Map<Wall, Point> {
  const placed = new Map<Wall, Point>();
  for (const one of [...reflections].sort((a, b) => a.delay_ms - b.delay_ms)) {
    const over = barY(one.level_db) - 4;
    let [x, y] = [barX(one.delay_ms), over];
    while ([...placed.values()].some(([px, py]) => Math.abs(px - x) < 9 && Math.abs(py - y) < 11)) {
      y -= 11;
      if (y < BARS.top + 9) [x, y] = [x + 9, over];
    }
    placed.set(one.wall, [x, y]);
  }
  return placed;
}

/** What arrives at the seat after the direct sound: a bar for each wall, and behind them the reverberation still to come. */
function Arrivals({ hall, shown, at }: { hall: Hall; shown: HallFigures; at: number | null }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const now = at === null ? null : at - (1000 * shown.distance_m) / SOUND_M_S;
  const lit = (ms: number) => (now === null || now >= ms ? 1 : 0.25);
  const numbers = numbersOf(shown.reflections);
  const rest = Array.from({ length: 71 }, (_, k) => (k * BARS.ms) / 70);
  const outline = rest.map((ms) => `${barX(ms).toFixed(1)},${barY(restDb(hall, ms)).toFixed(1)}`).join(" ");
  return (
    <g fontSize={11.5} className="fill-current">
      <polygon
        points={`${BARS.left},${BARS.base} ${outline} ${BARS.right},${BARS.base}`}
        fill="currentColor"
        fillOpacity={0.14}
      />
      <line
        x1={barX(EARLY_MS)}
        y1={BARS.top - 14}
        x2={barX(EARLY_MS)}
        y2={BARS.base}
        stroke="currentColor"
        strokeDasharray="4 4"
      />
      <text x={barX(EARLY_MS / 2)} y={BARS.top - 5} textAnchor="middle" fontWeight={600}>
        {t("experiments.concerthall.scene.early")}
      </text>
      <text x={barX(EARLY_MS) + 8} y={BARS.top - 5} fontWeight={600}>
        {t("experiments.concerthall.scene.late")}
      </text>
      <line x1={barX(0)} y1={barY(0)} x2={barX(0)} y2={BARS.base} stroke="currentColor" strokeWidth={4} />
      {shown.reflections.map((one) => (
        <line
          key={one.wall}
          x1={barX(one.delay_ms)}
          y1={barY(one.level_db)}
          x2={barX(one.delay_ms)}
          y2={BARS.base}
          stroke={hue(KIND_HUE[one.kind])}
          strokeWidth={4}
          opacity={lit(one.delay_ms)}
        />
      ))}
      {/* The numbers after all bars, on a ground of their own: a neighbour's bar may stand behind one. */}
      {shown.reflections.map((one, i) => {
        const [x, y] = numbers.get(one.wall) ?? [0, 0];
        return (
          <text
            key={one.wall}
            x={x}
            y={y}
            textAnchor="middle"
            fontWeight={600}
            stroke="var(--bg-surface-2)"
            strokeWidth={3}
            paintOrder="stroke"
            opacity={lit(one.delay_ms)}
          >
            {i + 1}
          </text>
        );
      })}
      <line x1={BARS.left} y1={BARS.base} x2={BARS.right} y2={BARS.base} stroke="currentColor" />
      {TICKS.map((ms) => (
        <g key={ms}>
          <line x1={barX(ms)} y1={BARS.base} x2={barX(ms)} y2={BARS.base + 4} stroke="currentColor" />
          <text x={barX(ms)} y={BARS.base + 15} textAnchor="middle">
            {ms}
          </text>
        </g>
      ))}
      {LEVELS.map((db) => (
        <text key={db} x={BARS.left - 6} y={barY(db) + 4} textAnchor="end">
          {signed(db)}
        </text>
      ))}
      <text x={4} y={BARS.top - 5}>
        dB
      </text>
      <text x={BARS.right} y={BARS.base + 29} textAnchor="end">
        {t("experiments.concerthall.scene.axis")}
      </text>
    </g>
  );
}

/** The hall and what arrives, `at` ms after the clap; without a time, everything that arrives. */
export function HallView({ hall, at }: { hall: Hall; at: number | null }) {
  const { t } = useTranslation();
  const shown = figures(hall);
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={t("experiments.concerthall.view_hall")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Plan hall={hall} shown={shown} at={at} />
      <Ruler hall={hall} />
      <Arrivals hall={hall} shown={shown} at={at} />
    </svg>
  );
}

/** The trick's chart: the hall's width across, the side walls' delay upwards, 0 to 160 ms. */
const CHART = { width: 360, height: 244, left: 36, right: 350, top: 26, base: 200, ms: 160 };
const WIDTHS = [10, 20, 30, 40, 50, 60];
const DELAYS = [0, 40, 80, 120, 160];
const wideX = (m: number) => CHART.left + ((m - WIDTH_M[0]) / (WIDTH_M[1] - WIDTH_M[0])) * (CHART.right - CHART.left);
const lateY = (ms: number) => CHART.base - (ms / CHART.ms) * (CHART.base - CHART.top);
/** The side walls' delays in the page's first hall, were it `width` metres wide. */
function sidesOf(width: number): { near: number; far: number } {
  const [, near, far] = figures({ ...NARROW, width_m: width }).reflections;
  return { near: near.delay_ms, far: far.delay_ms };
}
const SIDES = Array.from({ length: 51 }, (_, k) => WIDTH_M[0] + k).map((width) => ({ width, ...sidesOf(width) }));
const NARROW_SIDES = sidesOf(NARROW.width_m);

/** How long after the direct sound the two side walls answer, by the hall's width; the dots are the first hall. */
export function WidthChart() {
  const { t } = useTranslation();
  const hue = useChartHue();
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.concerthall.view_width")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect
        x={CHART.left}
        y={lateY(EARLY_MS)}
        width={CHART.right - CHART.left}
        height={CHART.base - lateY(EARLY_MS)}
        fill={hue(KIND_HUE.early)}
        fillOpacity={0.14}
      />
      {(["near", "far"] as const).map((side) => (
        <g key={side}>
          <polyline
            points={SIDES.map((one) => `${wideX(one.width).toFixed(1)},${lateY(one[side]).toFixed(1)}`).join(" ")}
            fill="none"
            stroke={hue(side === "near" ? 3 : 4)}
            strokeWidth={2.4}
          />
          <circle cx={wideX(NARROW.width_m)} cy={lateY(NARROW_SIDES[side])} r={4} fill="currentColor" />
        </g>
      ))}
      <g fontSize={11.5} className="fill-current">
        <path
          d={`M${CHART.left},${CHART.top} V${CHART.base} H${CHART.right}`}
          fill="none"
          stroke="currentColor"
          strokeWidth={1.2}
        />
        {DELAYS.map((ms) => (
          <text key={ms} x={CHART.left - 6} y={lateY(ms) + 4} textAnchor="end">
            {ms}
          </text>
        ))}
        {WIDTHS.map((m) => (
          <text key={m} x={wideX(m)} y={CHART.base + 16} textAnchor={m === WIDTH_M[1] ? "end" : "middle"}>
            {m}
          </text>
        ))}
        <text x={wideX(41)} y={lateY(SIDES[32].far) - 4} textAnchor="end" fontWeight={600}>
          {t("experiments.concerthall.chart.far")}
        </text>
        <text x={wideX(38)} y={lateY(SIDES[28].near) + 16} fontWeight={600}>
          {t("experiments.concerthall.chart.near")}
        </text>
        <text x={6} y={16}>
          {t("experiments.concerthall.chart.delay")}
        </text>
        <text x={CHART.right} y={CHART.height - 10} textAnchor="end">
          {t("experiments.concerthall.chart.width")}
        </text>
      </g>
    </svg>
  );
}
