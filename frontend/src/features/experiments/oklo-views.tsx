/**
 * The drawings of the reactor in the ore: `SeamView`, `NeutronBar`, `WaterChart`, `ShareChart`.
 *
 * Apart from `oklo-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `oklo-sections.tsx` the text below it. Every number drawn is the port's (`simulate/oklo.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { AGES_MYR, figures, follow, OFF_MIN, ON_MIN, share, WATER, type OkloFigures, type Seam } from "./simulate/oklo";
import { STAGE, VIEW_FRAME } from "./stage";

const WATER_HUE = 0;
const HEAT_HUE = 1;

/** How many follow on a hundred, never rounded up to a hundred where fewer do. */
export function perHundred(k: number, digits: number, locale: string): string {
  const scale = 10 ** digits;
  return formatNumber(k < 1 ? Math.floor(100 * k * scale) / scale : 100 * k, digits, locale);
}

/** The seam in its own units: the ore between two layers of rock; every word stands above or below the picture. */
const SCENE = { width: 560, height: 300, left: 20, right: 540, rock: 42, top: 78, bottom: 196, foot: 226 };
const GOLDEN = 0.6180339887;
/** The ore's grains, their places by the golden ratio: x, y, half axes and turn. */
const GRAINS = Array.from({ length: 34 }, (_, k) => ({
  x: SCENE.left + 18 + ((k * GOLDEN) % 1) * (SCENE.right - SCENE.left - 36),
  y: SCENE.top + 18 + (k / 33) * (SCENE.bottom - SCENE.top - 36),
  rx: 11 + 6 * ((k * 0.37) % 1),
  ry: 7 + 3 * ((k * 0.71) % 1),
  turn: (k * 47) % 180,
}));
const NEUTRONS = 16;
const BUBBLES = 9;

/** How deep the pores' blue is: none without water, deeper the more there is. */
const blue = (water: number) => (0.8 * water) / (water + 1.5);

/** How warm the rock is drawn: rising through the pulse, cooling through the pause. Not reckoned. */
function warmth(minute: number): number {
  const at = minute % (ON_MIN + OFF_MIN);
  return at <= ON_MIN ? at / ON_MIN : Math.exp(-(at - ON_MIN) / 45);
}

/** Neutrons on their way from grain to grain, each bent once by the water. */
function Neutrons({ minute }: { minute: number }) {
  return (
    <g className="fill-current">
      {Array.from({ length: NEUTRONS }, (_, k) => {
        const from = GRAINS[(k * 2) % GRAINS.length];
        const to = GRAINS[(k * 2 + 5) % GRAINS.length];
        const way = (minute * 0.12 + k * GOLDEN) % 1;
        const bend = 16 * Math.sin(Math.PI * way) * (k % 2 ? 1 : -1);
        const y = from.y + (to.y - from.y) * way + bend;
        return (
          <circle
            key={k}
            cx={from.x + (to.x - from.x) * way}
            cy={Math.min(SCENE.bottom - 4, Math.max(SCENE.top + 4, y))}
            r={3}
          />
        );
      })}
    </g>
  );
}

/** Steam leaving through the rock above, while the pores are emptier than the chain needs. */
function Steam({ minute, amount }: { minute: number; amount: number }) {
  return (
    <g fill="none" stroke="currentColor" strokeWidth={1.5} strokeOpacity={0.6 * amount}>
      {Array.from({ length: BUBBLES }, (_, k) => {
        const way = (minute * 0.03 + k * GOLDEN) % 1;
        const x = SCENE.left + 34 + (k * (SCENE.right - SCENE.left - 68)) / (BUBBLES - 1);
        return <circle key={k} cx={x} cy={SCENE.top - 6 - way * (SCENE.top - SCENE.rock - 12)} r={2 + 2 * way} />;
      })}
    </g>
  );
}

/**
 * The seam cut open: grains of ore, the water between them bluer the more there is, the rock's warmth, neutrons under way
 * while the chain runs and steam while it rests; above it what goes on and the clock, below it how many neutrons
 * follow on a hundred, and the water.
 */
export function SeamView({ shown, minute }: { shown: OkloFigures; minute: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const v = (key: string, o?: Record<string, string>) => t(`experiments.oklo.view.${key}`, o);
  const ticks = shown.stage === "ticks";
  const at = Math.floor(minute % (ON_MIN + OFF_MIN));
  const emptied = shown.least_water ? 1 - shown.water_now / shown.least_water : 0;
  const wide = SCENE.right - SCENE.left;
  const deep = SCENE.bottom - SCENE.top;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={v("seam")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <pattern id="oklo-rock" width={12} height={12} patternUnits="userSpaceOnUse">
          <circle cx={3} cy={4} r={1.1} className="fill-current" fillOpacity={0.45} />
          <circle cx={9} cy={9} r={0.8} className="fill-current" fillOpacity={0.45} />
        </pattern>
      </defs>
      <g fontSize={15} fontWeight={600} className="fill-current">
        <text x={SCENE.left} y={28}>
          {v(shown.runs ? "running" : ticks ? "resting" : "still")}
        </text>
        {ticks && (
          <text x={SCENE.right} y={28} textAnchor="end">
            {v("clock", { h: String(Math.floor(at / 60)), min: String(at % 60).padStart(2, "0") })}
          </text>
        )}
      </g>
      <rect
        x={SCENE.left}
        y={SCENE.rock}
        width={wide}
        height={SCENE.foot - SCENE.rock}
        fill="url(#oklo-rock)"
        stroke="currentColor"
      />
      <rect x={SCENE.left} y={SCENE.top} width={wide} height={deep} fill="var(--bg-surface-2)" stroke="currentColor" />
      <rect
        x={SCENE.left}
        y={SCENE.top}
        width={wide}
        height={deep}
        fill={hue(WATER_HUE)}
        fillOpacity={blue(shown.water_now)}
      />
      {ticks && (
        <rect
          x={SCENE.left}
          y={SCENE.top}
          width={wide}
          height={deep}
          fill={hue(HEAT_HUE)}
          fillOpacity={0.35 * warmth(minute)}
        />
      )}
      {GRAINS.map(({ x, y, rx, ry, turn }, k) => (
        <ellipse
          key={k}
          cx={x}
          cy={y}
          rx={rx}
          ry={ry}
          transform={`rotate(${turn} ${x} ${y})`}
          className="fill-current"
          fillOpacity={0.45}
        />
      ))}
      {shown.runs && <Neutrons minute={minute} />}
      {ticks && emptied > 0.1 && <Steam minute={minute} amount={emptied} />}
      <text x={SCENE.width / 2} y={256} fontSize={19} fontWeight={700} textAnchor="middle" className="fill-current">
        {v("follow", { n: perHundred(shown.k, 0, locale) })}
      </text>
      <text x={SCENE.width / 2} y={284} fontSize={14} textAnchor="middle" className="fill-current">
        {v("water", { n: formatNumber(shown.water_now, 2, locale) })}
      </text>
    </svg>
  );
}

const ENDS = ["splits", "in_235", "in_238", "in_water", "in_poison"] as const;
const BAR = { width: 340, height: 158, left: 10, right: 330, top: 8, deep: 26 };

/** Where a hundred neutrons end, as one bar in five parts, each named with its number below. */
export function NeutronBar({ shown }: { shown: OkloFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const b = (key: string) => t(`experiments.oklo.bar.${key}`);
  const wide = BAR.right - BAR.left;
  const before = (k: number) => ENDS.slice(0, k).reduce((sum, end) => sum + shown[end], 0);
  return (
    <svg
      viewBox={`0 0 ${BAR.width} ${BAR.height}`}
      role="img"
      aria-label={b("view")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {ENDS.map((end, k) => (
        <g key={end}>
          <rect x={BAR.left + wide * before(k)} y={BAR.top} width={wide * shown[end]} height={BAR.deep} fill={hue(k)} />
          <rect x={BAR.left} y={48 + 21 * k} width={11} height={11} fill={hue(k)} />
          <text x={BAR.left + 18} y={58 + 21 * k} fontSize={11} className="fill-current">
            {b(end)}
          </text>
          <text x={BAR.right} y={58 + 21 * k} fontSize={11} textAnchor="end" className="fill-current">
            {formatNumber(100 * shown[end], 1, locale)}
          </text>
        </g>
      ))}
      <rect x={BAR.left} y={BAR.top} width={wide} height={BAR.deep} fill="none" stroke="currentColor" />
    </svg>
  );
}

/** Both charts' frame, in their own units. */
const CHART = { width: 340, height: 210, left: 40, right: 330, top: 42, base: 176 };
/** The water chart's top, neutrons on a hundred: above the most any slider brings. */
const MOST = 160;
const STEPS = 160;

/** One entry of a chart's legend: a piece of its line and its words. */
function Key({ y, color, dashed, words }: { y: number; color: string; dashed?: boolean; words: string }) {
  return (
    <>
      <line x1={8} y1={y - 3} x2={28} y2={y - 3} stroke={color} strokeWidth={3} strokeDasharray={dashed ? "5 3" : ""} />
      <text x={34} y={y} fontSize={10} className="fill-current">
        {words}
      </text>
    </>
  );
}

/** How many neutrons follow on a hundred with more and more water: at the set time and today, with the same foreign
 *  matter; the line at a hundred; and the seam now. */
export function WaterChart({ seam, shown }: { seam: Seam; shown: OkloFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string, o?: Record<string, string>) => t(`experiments.oklo.chart.${key}`, o);
  const { age_myr, poison_b } = seam;
  const x = (water: number) => CHART.left + (water / WATER[1]) * (CHART.right - CHART.left);
  const y = (k: number) => CHART.base - ((100 * k) / MOST) * (CHART.base - CHART.top);
  const curves = useMemo(
    () =>
      [age_myr, 0].map((age) =>
        // Closer together where the curve is steep, near no water.
        Array.from({ length: STEPS + 1 }, (_, i) => WATER[1] * (i / STEPS) ** 2).map(
          (water) => [water, follow(share(age), water, poison_b)] as const,
        ),
      ),
    [age_myr, poison_b],
  );
  const line = (curve: (typeof curves)[number]) =>
    curve.map(([water, k]) => `${x(water).toFixed(1)},${y(k).toFixed(1)}`).join(" ");
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={c("view")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Key y={14} color={hue(WATER_HUE)} words={c("then", { age: formatNumber(age_myr, 0, locale) })} />
      <Key y={28} color="currentColor" dashed words={c("today")} />
      <path d={`M${CHART.left},${CHART.top} V${CHART.base} H${CHART.right}`} fill="none" stroke="currentColor" />
      <line x1={CHART.left} y1={y(1)} x2={CHART.right} y2={y(1)} stroke={hue(HEAT_HUE)} strokeWidth={1.5} />
      <polyline points={line(curves[1])} fill="none" stroke="currentColor" strokeWidth={2} strokeDasharray="5 3" />
      <polyline points={line(curves[0])} fill="none" stroke={hue(WATER_HUE)} strokeWidth={2.5} />
      <circle cx={x(shown.water_now)} cy={y(shown.k)} r={4.5} fill={hue(WATER_HUE)} stroke="currentColor" />
      <g fontSize={10} className="fill-current">
        {[0, 50, 100, 150].map((n) => (
          <text key={n} x={CHART.left - 5} y={y(n / 100) + 4} textAnchor="end">
            {formatNumber(n, 0, locale)}
          </text>
        ))}
        {[0, 2, 4, 6, 8, 10].map((water) => (
          <text key={water} x={x(water)} y={CHART.base + 13} textAnchor="middle">
            {formatNumber(water, 0, locale)}
          </text>
        ))}
        <text x={CHART.right} y={CHART.height - 6} textAnchor="end">
          {c("along")}
        </text>
      </g>
    </svg>
  );
}

/** The share chart's top, per cent. */
const MOST_SHARE = 9;

/** Uranium-235's share from three billion years ago to today, and the least a chain needs with the best water. */
export function ShareChart({ seam }: { seam: Seam }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.oklo.shares.${key}`);
  const { latest_myr } = useMemo(() => figures(seam, 0), [seam]);
  const x = (age: number) => CHART.right - (age / AGES_MYR[1]) * (CHART.right - CHART.left);
  const y = (part: number) => CHART.base - ((100 * part) / MOST_SHARE) * (CHART.base - CHART.top);
  const curve = Array.from({ length: 61 }, (_, i) => (AGES_MYR[1] * i) / 60);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={c("view")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Key y={14} color={hue(WATER_HUE)} words={c("share")} />
      <Key y={28} color={hue(HEAT_HUE)} dashed words={c("needed")} />
      <path d={`M${CHART.left},${CHART.top} V${CHART.base} H${CHART.right}`} fill="none" stroke="currentColor" />
      <line
        x1={CHART.left}
        y1={y(share(latest_myr))}
        x2={CHART.right}
        y2={y(share(latest_myr))}
        stroke={hue(HEAT_HUE)}
        strokeWidth={2}
        strokeDasharray="5 3"
      />
      <polyline
        points={curve.map((age) => `${x(age).toFixed(1)},${y(share(age)).toFixed(1)}`).join(" ")}
        fill="none"
        stroke={hue(WATER_HUE)}
        strokeWidth={2.5}
      />
      <circle cx={x(seam.age_myr)} cy={y(share(seam.age_myr))} r={4.5} fill={hue(WATER_HUE)} stroke="currentColor" />
      <g fontSize={10} className="fill-current">
        <text x={x(seam.age_myr) + 6} y={y(share(seam.age_myr)) - 8}>
          {`${formatNumber(100 * share(seam.age_myr), 1, locale)} %`}
        </text>
        {[0, 2, 4, 6, 8].map((n) => (
          <text key={n} x={CHART.left - 5} y={y(n / 100) + 4} textAnchor="end">
            {formatNumber(n, 0, locale)}
          </text>
        ))}
        {[3000, 2000, 1000, 0].map((age) => (
          <text
            key={age}
            x={x(age)}
            y={CHART.base + 13}
            textAnchor={age === 0 ? "end" : age === AGES_MYR[1] ? "start" : "middle"}
          >
            {formatNumber(age, 0, locale)}
          </text>
        ))}
        <text x={CHART.right} y={CHART.height - 6} textAnchor="end">
          {c("along")}
        </text>
      </g>
    </svg>
  );
}
