/**
 * The drawings of the crater's page: `CraterView`, `WidthChart`, `TntChart`.
 *
 * Apart from `crater-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the
 * page holds the state and the play, `crater-sections.tsx` the text below it, and this file the
 * drawings. Every length drawn is the port's (`simulate/crater.ts`); the shapes between them, a
 * parabola for a bowl and a sloping wall round a level floor for a caved-in crater, are the
 * picture's.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber, formatSig } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { figures, tntTimes, type CraterFigures, type Impact } from "./simulate/crater";
import { STAGE, VIEW_FRAME } from "./stage";

const STONE_HUE = 1;
const RUBBLE_HUE = 3;
const RULE_HUE = 0;

/** The film's three parts, s: the stone comes in, the first hole opens, its walls slide back. */
const FILM = { flies: 1, opens: 0.9, slides: 1.1 } as const;
/** The film's length: from here on the crater stands as it stays. */
export const FILM_S = FILM.flies + FILM.opens + FILM.slides;

/** A length as a reader would write it, in metres or kilometres. */
export function lengthText(m: number, locale: string, significant = m >= 1e5 ? 3 : 2): string {
  return m < 1000 ? `${formatSig(m, locale, significant)} m` : `${formatSig(m / 1000, locale, significant)} km`;
}

/** The scene in its own units: on the left the cut through the ground, on the right the view from above. */
const SCENE = { width: 560, height: 266, cx: 196, ground: 150, left: 16, right: 376, foot: 228, half: 120, away: 118 };
const PLAN = { cx: 468, cy: 122, radius: 66, away: 80, room: 88 };
/** A caved-in crater's wall takes this part of the way from the rim to the middle. */
const WALL = 0.15;

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/** Where the film stands `at` seconds in: how much of the way is flown, the hole open and slid back. */
function moment(at: number) {
  return {
    flown: clamp01(at / FILM.flies),
    // Quick at first, then ever slower, as the ground's weight tells.
    open: clamp01((at - FILM.flies) / FILM.opens) ** 0.5,
    slid: clamp01((at - FILM.flies - FILM.opens) / FILM.slides),
  };
}

/** The first hole's floor `x` beside the middle, down is positive; `open` of its full size. */
function holeAt(x: number, shown: CraterFigures, scale: number, open: number): number {
  const half = (shown.first_m / 2) * scale * open;
  return half > 0 && Math.abs(x) < half ? shown.hole_m * scale * open * (1 - (x / half) ** 2) : 0;
}

/** The crater's floor and rim as they stay, `x` beside the middle, down is positive. */
function staysAt(x: number, shown: CraterFigures, scale: number): number {
  const u = Math.abs(x) / SCENE.half;
  const rim = (shown.rim_m ?? 0) * scale;
  const deep = shown.depth_m * scale;
  if (u >= 1) return -rim / u ** 3;
  return shown.caved_in ? deep * Math.min(1, (1 - u) / WALL) : deep - rim - deep * u * u;
}

const STEPS = 180;
const XS = Array.from(
  { length: STEPS + 1 },
  (_, k) => SCENE.left - SCENE.cx + (k * (SCENE.right - SCENE.left)) / STEPS,
);
const line = (ys: readonly number[]) =>
  XS.map((x, k) => `${(SCENE.cx + x).toFixed(1)},${(SCENE.ground + ys[k]).toFixed(1)}`);

/** The ground cut open: rock, the hole, what slid back into it, and the first hole's outline. */
function Cut({ shown, at }: { shown: CraterFigures; at: number }) {
  const hue = useChartHue();
  const scale = (2 * SCENE.half) / shown.crater_m;
  const { open, slid } = moment(at);
  const hole = XS.map((x) => holeAt(x, shown, scale, open));
  const top = XS.map((x, k) => hole[k] + slid * (staysAt(x, shown, scale) - hole[k]));
  const under = top.map((y, k) => Math.max(y, hole[k]));
  return (
    <g data-part="cut">
      <polygon
        points={[...line(under), `${SCENE.right},${SCENE.foot}`, `${SCENE.left},${SCENE.foot}`].join(" ")}
        className="fill-current"
        fillOpacity={0.22}
      />
      <polygon points={[...line(top), ...line(under).reverse()].join(" ")} fill={hue(RUBBLE_HUE)} fillOpacity={0.5} />
      {slid > 0 && <polyline points={line(hole).join(" ")} fill="none" stroke="currentColor" strokeDasharray="4 3" />}
      <polyline points={line(top).join(" ")} fill="none" stroke="currentColor" strokeWidth={2} />
    </g>
  );
}

/** The crater from above, round whatever the stone's slant, the stone where it struck. */
function FromAbove({ impact, shown, at }: { impact: Impact; shown: CraterFigures; at: number }) {
  const hue = useChartHue();
  const scale = (2 * PLAN.radius) / shown.crater_m;
  const { flown, open, slid } = moment(at);
  const first = (shown.first_m / 2) * scale * open;
  const radius = first + slid * (PLAN.radius - first);
  const stone = Math.max(1.2, (impact.diameter_m / 2) * scale);
  const away = Math.min(PLAN.away, PLAN.room - stone);
  const start = PLAN.cx - away * Math.cos((impact.angle_deg * Math.PI) / 180);
  return (
    <g data-part="above">
      {radius > 0 && (
        <circle
          cx={PLAN.cx}
          cy={PLAN.cy}
          r={radius}
          className="fill-current"
          fillOpacity={0.22}
          stroke="currentColor"
          strokeWidth={2}
        />
      )}
      <line
        x1={start}
        y1={PLAN.cy}
        x2={PLAN.cx}
        y2={PLAN.cy}
        stroke={hue(STONE_HUE)}
        strokeWidth={1.5}
        strokeDasharray="3 3"
      />
      <circle cx={start + flown * (PLAN.cx - start)} cy={PLAN.cy} r={stone} fill={hue(STONE_HUE)} />
    </g>
  );
}

/**
 * The impact, the crater always as wide in the drawing: the stone to the same scale, coming in at
 * its slant, the hole it opens and the crater that stays; beside it the same from above.
 */
export function CraterView({ impact, shown, at }: { impact: Impact; shown: CraterFigures; at: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const v = (key: string) => t(`experiments.crater.view.${key}`);
  const scale = (2 * SCENE.half) / shown.crater_m;
  const slant = (impact.angle_deg * Math.PI) / 180;
  const radius = Math.max(1.2, (impact.diameter_m / 2) * scale);
  // The stone ends where it touches the ground, and a big one starts nearer, or it would leave the picture's top.
  const touch = SCENE.ground - radius;
  const away = Math.min(SCENE.away, touch - radius - 4);
  const start = { x: SCENE.cx - away * Math.cos(slant), y: touch - away * Math.sin(slant) };
  const { flown } = moment(at);
  const measured = SCENE.foot + 11;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.crater.view_crater")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Cut shown={shown} at={at} />
      <line
        x1={start.x}
        y1={start.y}
        x2={SCENE.cx}
        y2={touch}
        stroke={hue(STONE_HUE)}
        strokeWidth={1.5}
        strokeDasharray="3 3"
      />
      <circle cx={start.x} cy={start.y} r={radius} fill={hue(STONE_HUE)} fillOpacity={flown < 1 ? 0.35 : 1} />
      {flown < 1 && (
        <circle
          cx={start.x + flown * (SCENE.cx - start.x)}
          cy={start.y + flown * (touch - start.y)}
          r={radius}
          fill={hue(STONE_HUE)}
        />
      )}
      <FromAbove impact={impact} shown={shown} at={at} />
      {at >= FILM_S && (
        <path
          d={`M${SCENE.cx - SCENE.half},${measured - 4}v8m0,-4h${2 * SCENE.half}m0,-4v8`}
          fill="none"
          stroke="currentColor"
        />
      )}
      <g fontSize={14} className="fill-current">
        <text x={start.x + radius + 6} y={start.y - 5}>
          {lengthText(impact.diameter_m, locale, 3)}
        </text>
        {at >= FILM_S && (
          <text x={SCENE.cx} y={SCENE.height - 9} textAnchor="middle" fontWeight={600}>
            {lengthText(shown.crater_m, locale)}
          </text>
        )}
        <text x={SCENE.left} y={SCENE.height - 9}>
          {v("side")}
        </text>
        <text x={PLAN.cx} y={SCENE.height - 9} textAnchor="middle">
          {v("above")}
        </text>
      </g>
    </svg>
  );
}

/** The charts' frame, in its own units. */
const CHART = { width: 320, height: 190, left: 48, right: 308, base: 158, top: 24 };
const points = (at: readonly (readonly [number, number])[]) =>
  at.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

/** A chart's two lines and their names, in the text's ink. */
function ChartFrame({ up, along }: { up: string; along: string }) {
  return (
    <g fontSize={9} className="fill-current">
      <path d={`M${CHART.left},${CHART.top}V${CHART.base}H${CHART.right}`} fill="none" stroke="currentColor" />
      <text x={4} y={11}>
        {up}
      </text>
      <text x={CHART.right} y={CHART.height - 7} textAnchor="end">
        {along}
      </text>
    </g>
  );
}

/** The chart's ends: bodies as the slider has them, craters from the smallest body to past the largest crater, m. */
const BODY = { least: 30, most: 20_000 } as const;
const WIDE = { least: 30, most: 1e6 } as const;
const share = (v: number, from: number, to: number) => Math.log(v / from) / Math.log(to / from);
const bodyX = (m: number) => CHART.left + share(m, BODY.least, BODY.most) * (CHART.right - CHART.left);
const wideY = (m: number) => CHART.base - share(m, WIDE.least, WIDE.most) * (CHART.base - CHART.top);
const BODIES = Array.from({ length: 121 }, (_, k) =>
  Math.min(BODY.most, BODY.least * (BODY.most / BODY.least) ** (k / 120)),
);
/** Meteor Crater, the Ries and Chicxulub as Wikipedia has them: the body, an estimate, and the crater, m. */
const REAL = [
  [50, 1200],
  [1500, 24_000],
  [10_000, 200_000],
] as const;

/**
 * The crater over the body, both in powers of ten: the rule as a line for the reader's speed,
 * slant, body and ground, the range the rule claims round it, three real craters as rings, the
 * reader's impact a full dot, and dashed what a hole no wider than the stone would be.
 */
export function WidthChart({ impact, shown }: { impact: Impact; shown: CraterFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.crater.chart.${key}`);
  const rule = BODIES.map((diameter_m) => ({ m: diameter_m, ...figures({ ...impact, diameter_m }) }));
  const least = rule.map((r) => [bodyX(r.m), wideY(r.least_m)] as const);
  const most = rule.map((r) => [bodyX(r.m), wideY(r.most_m)] as const);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.crater.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <polygon points={points([...least, ...most.reverse()])} fill={hue(RULE_HUE)} fillOpacity={0.18} />
      <polyline
        points={points(rule.map((r) => [bodyX(r.m), wideY(r.crater_m)]))}
        fill="none"
        stroke={hue(RULE_HUE)}
        strokeWidth={2}
      />
      <line
        x1={bodyX(BODY.least)}
        y1={wideY(BODY.least)}
        x2={bodyX(BODY.most)}
        y2={wideY(BODY.most)}
        stroke="currentColor"
        strokeDasharray="4 3"
      />
      {REAL.map(([body, crater]) => (
        <circle key={body} cx={bodyX(body)} cy={wideY(crater)} r={3} fill="none" stroke="currentColor" />
      ))}
      <circle cx={bodyX(impact.diameter_m)} cy={wideY(shown.crater_m)} r={4.5} fill={hue(RULE_HUE)} />
      <ChartFrame up={c("up")} along={c("along")} />
      <g fontSize={9} className="fill-current">
        {[100, 1000, 10_000].map((m) => (
          <text key={m} x={bodyX(m)} y={CHART.base + 11} textAnchor="middle">
            {lengthText(m, locale)}
          </text>
        ))}
        {[100, 1000, 10_000, 100_000].map((m) => (
          <text key={m} x={CHART.left - 4} y={wideY(m) + 3} textAnchor="end">
            {lengthText(m, locale)}
          </text>
        ))}
        {/* The dashed line rises to the right: its words stand under it, where it is highest. */}
        <text x={CHART.right} y={CHART.base - 26} textAnchor="end">
          {c("same")}
        </text>
      </g>
    </svg>
  );
}

const SPEED = { most: 30, top: 120 } as const;
/** Where a body carries its own mass in TNT, and the two speeds the text names, km/s. */
const NAMED = [2.9, 10, 20] as const;
const speedX = (v: number) => CHART.left + (v / SPEED.most) * (CHART.right - CHART.left);
const tntY = (times: number) => CHART.base - (times / SPEED.top) * (CHART.base - CHART.top);

/** Why the hole is so much wider: how many times its own mass in TNT a body carries, over its speed. */
export function TntChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.crater.tnt.${key}`);
  const curve = Array.from({ length: 61 }, (_, k) => (k * SPEED.most) / 60);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.crater.view_tnt")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <polyline
        points={points(curve.map((v) => [speedX(v), tntY(tntTimes(v))]))}
        fill="none"
        stroke={hue(RULE_HUE)}
        strokeWidth={2}
      />
      <ChartFrame up={c("up")} along={c("along")} />
      <g fontSize={9} className="fill-current">
        {NAMED.map((v) => (
          <g key={v}>
            <circle cx={speedX(v)} cy={tntY(tntTimes(v))} r={4} fill={hue(RULE_HUE)} />
            <text x={speedX(v) - 5} y={tntY(tntTimes(v)) - 7} textAnchor="end">
              {`${formatNumber(tntTimes(v), 0, locale)}×`}
            </text>
          </g>
        ))}
        {[0, 10, 20, 30].map((v) => (
          <text key={v} x={speedX(v)} y={CHART.base + 11} textAnchor="middle">
            {formatNumber(v, 0, locale)}
          </text>
        ))}
        {[50, 100].map((times) => (
          <text key={times} x={CHART.left - 4} y={tntY(times) + 3} textAnchor="end">
            {formatNumber(times, 0, locale)}
          </text>
        ))}
      </g>
    </svg>
  );
}
