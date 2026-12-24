/**
 * The drawings of the page "The glacier flows": `SideView`, `TopView`,
 * `ProfileChart`, `ThicknessChart`.
 *
 * `glacier-page.tsx` holds the state and the play, `glacier-sections.tsx` the
 * text below it, and this file the drawings. Each view's own comment says what
 * it shows. Every distance the ice has come is the port's (`simulate/glacier.ts`)
 * and to scale: the ice is always drawn as thick, the scale's bar says how
 * thick that is.
 */

import { useId } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber, formatSig } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { GLEN, HONEY, shape, speedMA, type Glacier } from "./simulate/glacier";
import { STAGE, VIEW_FRAME } from "./stage";

const ICE_HUE = 0;
const HONEY_HUE = 1;
/** The three rows of stakes, the same colours from the side and from above. */
const ROW_HUES = [1, 2, 3] as const;

type Xy = readonly [number, number];
const points = (at: readonly Xy[]) => at.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

/** Both views in their own units, the ice's thickness `ice` in each: what the
 *  stakes have come along is as long in the one as in the other. */
const VIEW = { width: 560, height: 330, middle: 165, ice: 150, edge: 12, foot: 312 } as const;
/** Where the three rows stand at the start, from the drawing's middle. */
const ROWS = [-250, -160, -70] as const;
/** Points along a stake, and the places where the last one shows its way. */
const PARTS = 24;
const WAYS = [0, 6, 12, 18] as const;

/** What the ice so far from the middle of the surface, as a share of the
 *  thickness, has come along after `years`, in the drawing's units. */
function come(g: Glacier, share: number, years: number): number {
  return (speedMA(g, share * g.thickness_m) * years * VIEW.ice) / g.thickness_m;
}

/** The longest length of 1, 2 or 5 times a power of ten that is at most `most`. */
function roundOf(most: number): number {
  const power = 10 ** Math.floor(Math.log10(most));
  return [5, 2, 1].map((k) => k * power).find((v) => v <= most) ?? power;
}

/** The scale: a round length in the ice's own metres. */
function ScaleBar({ g }: { g: Glacier }) {
  const locale = useLocale();
  const metres = roundOf(0.7 * g.thickness_m);
  const end = VIEW.edge + (metres / g.thickness_m) * VIEW.ice;
  return (
    <g>
      <line x1={VIEW.edge} y1={VIEW.foot} x2={end} y2={VIEW.foot} stroke="currentColor" strokeWidth={2.5} />
      <text x={end + 7} y={VIEW.foot + 5} fontSize={15} className="fill-current">
        {`${formatNumber(metres, 0, locale)} m`}
      </text>
    </g>
  );
}

/** One stake from the surface to the bed: dashed as it was set, whole as it stands now. */
function Stake({ g, at, years, hue }: { g: Glacier; at: number; years: number; hue: string }) {
  const top = -VIEW.ice / 2;
  const now = Array.from({ length: PARTS + 1 }, (_, k): Xy => [
    at + come(g, k / PARTS, years),
    top + (k / PARTS) * VIEW.ice,
  ]);
  const head = now[0][0];
  return (
    <g stroke={hue}>
      <line x1={at} y1={top} x2={at} y2={-top} strokeWidth={1.6} strokeDasharray="4 5" strokeOpacity={0.75} />
      <polyline points={points(now)} fill="none" strokeWidth={4} strokeLinejoin="round" strokeLinecap="round" />
      <path d={`M${head} ${top} v-16 l12 5 l-12 5`} fill={hue} strokeWidth={2} strokeLinejoin="round" />
    </g>
  );
}

/**
 * The glacier cut open along its middle, at its true slope: ice on rock, and
 * three stakes that reached straight down to the rock when they were set. The
 * last one shows how far its ice has come at four depths.
 */
export function SideView({ glacier: g, years, clock }: { glacier: Glacier; years: number; clock: string }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const clip = useId();
  const half = VIEW.ice / 2;
  const last = ROWS[ROWS.length - 1];
  const speed = `${formatSig(speedMA(g, 0), locale, 3)} ${t("experiments.glacier.scene.per_year")}`;
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={t("experiments.glacier.view_side")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <clipPath id={clip}>
        <rect width={VIEW.width} height={VIEW.height} />
      </clipPath>
      <g clipPath={`url(#${clip})`}>
        <g transform={`translate(${VIEW.width / 2} ${VIEW.middle}) rotate(${g.slope_deg})`}>
          <rect x={-400} y={half} width={800} height={400} className="fill-current" fillOpacity={0.22} />
          <rect x={-400} y={-half} width={800} height={VIEW.ice} fill={hue(ICE_HUE)} fillOpacity={0.2} />
          <line x1={-400} y1={-half} x2={400} y2={-half} stroke={hue(ICE_HUE)} strokeWidth={2.5} />
          <line x1={-400} y1={half} x2={400} y2={half} stroke="currentColor" strokeWidth={2} />
          {ROWS.map((at, i) => (
            <Stake key={at} g={g} at={at} years={years} hue={hue(ROW_HUES[i])} />
          ))}
          {WAYS.map((k) => {
            const y = -half + (k / PARTS) * VIEW.ice;
            return (
              <line
                key={k}
                x1={last}
                y1={y}
                x2={last + come(g, k / PARTS, years)}
                y2={y}
                stroke={hue(ROW_HUES[2])}
                strokeWidth={1.4}
              />
            );
          })}
        </g>
      </g>
      <text x={VIEW.width - VIEW.edge} y={24} fontSize={16} fontWeight={600} textAnchor="end" className="fill-current">
        {clock}
      </text>
      <text x={VIEW.width - VIEW.edge} y={46} fontSize={16} fontWeight={600} textAnchor="end" fill={hue(ICE_HUE)}>
        {speed}
      </text>
      <ScaleBar g={g} />
    </svg>
  );
}

/** The stones of a row across the glacier, from the middle, as shares of the
 *  half width; on the wide field one more on each side, at the drawing's edges. */
const STONES = [-0.9, -0.72, -0.54, -0.36, -0.18, 0, 0.18, 0.36, 0.54, 0.72, 0.9] as const;
const OUTER = 1.05;

/** One row of painted stones: dashed where it was laid, and where it lies now. */
function StoneRow({ g, at, years, hue }: { g: Glacier; at: number; years: number; hue: string }) {
  const stones = g.valley ? STONES : [-OUTER, ...STONES, OUTER];
  // On the wide field no side holds the ice back: every stone goes as fast as the middle one.
  const now = stones.map((share): Xy => [at + come(g, g.valley ? Math.abs(share) : 0, years), share * VIEW.ice]);
  const end = VIEW.ice * (g.valley ? 1 : 1.2);
  const row = Array.from({ length: 2 * PARTS + 1 }, (_, k): Xy => {
    const share = k / PARTS - 1;
    return [at + come(g, g.valley ? Math.abs(share) : 0, years), share * end];
  });
  return (
    <g>
      <line x1={at} y1={-end} x2={at} y2={end} stroke={hue} strokeWidth={1.6} strokeDasharray="4 5" />
      <polyline points={points(row)} fill="none" stroke={hue} strokeWidth={1.6} strokeOpacity={0.6} />
      {now.map(([x, y]) => (
        <circle key={y} cx={x} cy={y} r={5} fill={hue} />
      ))}
    </g>
  );
}

/**
 * The same stretch from above, to the same scale: three rows of painted stones
 * laid straight across, and where they lie now. In a valley the sides hold the
 * ice back and the rows bow out; on a wide field they stay straight.
 */
export function TopView({ glacier: g, years }: { glacier: Glacier; years: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const band = g.valley ? VIEW.ice : VIEW.middle;
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={t("experiments.glacier.view_top")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[0, VIEW.middle + band].map((y) => (
        <rect
          key={y}
          y={y}
          width={VIEW.width}
          height={VIEW.middle - band}
          className="fill-current"
          fillOpacity={0.22}
        />
      ))}
      <rect y={VIEW.middle - band} width={VIEW.width} height={2 * band} fill={hue(ICE_HUE)} fillOpacity={0.2} />
      <g transform={`translate(${VIEW.width / 2} ${VIEW.middle})`}>
        {ROWS.map((at, i) => (
          <StoneRow key={at} g={g} at={at} years={years} hue={hue(ROW_HUES[i])} />
        ))}
      </g>
      <g className="fill-current">
        <text x={VIEW.width - 34} y={VIEW.middle + 5} fontSize={15} textAnchor="end">
          {t("experiments.glacier.scene.down")}
        </text>
        <path d={`M${VIEW.width - 28} ${VIEW.middle - 7} l16 7 l-16 7 Z`} />
      </g>
    </svg>
  );
}

/** The trick's two charts in their own units. */
const CHART = { width: 340, height: 232, left: 44, right: 324, top: 34, foot: 190 } as const;
const across = (share: number) => CHART.left + share * (CHART.right - CHART.left);
const down = (share: number) => CHART.top + share * (CHART.foot - CHART.top);

/** A name beside a curve, in its colour. */
function Name({ x, y, fill, end, children }: { x: number; y: number; fill: string; end?: boolean; children: string }) {
  return (
    <text x={x} y={y} fontSize={12} fontWeight={600} fill={fill} textAnchor={end ? "end" : "start"}>
      {children}
    </text>
  );
}

/**
 * How fast each layer moves, as a share of the surface's speed: ice keeps
 * nearly all of it far down and gives way just above the bed, honey shears all
 * the way.
 */
export function ProfileChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.glacier.chart.${key}`);
  const curve = (exponent: number) =>
    points(
      Array.from({ length: 41 }, (_, k): Xy => [across(shape(exponent, 1 - k / 40)), down(1 - k / 40)]).concat([
        [across(1), down(0)],
      ]),
    );
  /** The speed halfway down, its share written where no curve runs through it. */
  const dot = (exponent: number, series: number, dx: number, dy: number) => (
    <g>
      <circle cx={across(shape(exponent, 0.5))} cy={down(0.5)} r={4} fill={hue(series)} />
      <text
        x={across(shape(exponent, 0.5)) + dx}
        y={down(0.5) + dy}
        fontSize={12}
        fontWeight={600}
        textAnchor="end"
        fill={hue(series)}
      >
        {`${formatNumber(100 * shape(exponent, 0.5), 0, locale)} %`}
      </text>
    </g>
  );
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.glacier.view_profile")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect
        x={CHART.left}
        y={CHART.foot}
        width={CHART.right - CHART.left}
        height={8}
        className="fill-current"
        fillOpacity={0.35}
      />
      <text x={6} y={16} fontSize={11} className="fill-current">
        {c("axis_depth")}
      </text>
      {[0, 0.5, 1].map((share) => (
        <g key={share}>
          <line
            x1={CHART.left}
            y1={down(share)}
            x2={CHART.right}
            y2={down(share)}
            stroke="currentColor"
            strokeOpacity={0.22}
          />
          <text x={CHART.left - 5} y={down(share) + 4} fontSize={11} textAnchor="end" className="fill-current">
            {`${formatNumber(100 * share, 0, locale)} %`}
          </text>
        </g>
      ))}
      <polyline points={curve(HONEY)} fill="none" stroke={hue(HONEY_HUE)} strokeWidth={2.2} />
      <polyline points={curve(GLEN)} fill="none" stroke={hue(ICE_HUE)} strokeWidth={2.6} />
      {dot(HONEY, HONEY_HUE, -7, -5)}
      {dot(GLEN, ICE_HUE, 27, 18)}
      <Name x={across(0.32)} y={down(0.72)} fill={hue(HONEY_HUE)} end>
        {c("honey")}
      </Name>
      <Name x={across(0.7)} y={down(0.94)} fill={hue(ICE_HUE)}>
        {c("ice")}
      </Name>
      {[0, 0.5, 1].map((share) => (
        <text
          key={share}
          x={across(share)}
          y={CHART.foot + 21}
          fontSize={11}
          textAnchor="middle"
          className="fill-current"
        >
          {`${formatNumber(100 * share, 0, locale)} %`}
        </text>
      ))}
      <text x={CHART.right} y={CHART.height - 6} fontSize={11} textAnchor="end" className="fill-current">
        {c("axis_speed")}
      </text>
    </svg>
  );
}

/** How many times as fast a layer `times` as thick creeps: the stress grows with
 *  the thickness, the rate with its power, and the way it adds up over once more. */
const faster = (exponent: number, times: number) => times ** (exponent + 1);

/**
 * How many times as fast, by how many times as thick: at twice the thickness
 * honey runs four times as fast, ice sixteen times.
 */
export function ThicknessChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.glacier.chart.${key}`);
  const most = 17;
  const y = (times: number) => down(1 - times / most);
  const curve = (exponent: number) =>
    points(Array.from({ length: 41 }, (_, k): Xy => [across(k / 40), y(faster(exponent, 1 + k / 40))]));
  const end = (exponent: number, series: number) => (
    <g>
      <circle cx={across(1)} cy={y(faster(exponent, 2))} r={4} fill={hue(series)} />
      <text
        x={across(1) - 9}
        y={y(faster(exponent, 2)) - 4}
        fontSize={12}
        fontWeight={600}
        textAnchor="end"
        fill={hue(series)}
      >
        {`${faster(exponent, 2)}×`}
      </text>
    </g>
  );
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.glacier.view_thickness")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={6} y={16} fontSize={11} className="fill-current">
        {c("axis_times")}
      </text>
      {[0, 4, 8, 12, 16].map((times) => (
        <g key={times}>
          <line
            x1={CHART.left}
            y1={y(times)}
            x2={CHART.right}
            y2={y(times)}
            stroke="currentColor"
            strokeOpacity={0.22}
          />
          <text x={CHART.left - 5} y={y(times) + 4} fontSize={11} textAnchor="end" className="fill-current">
            {`${times}×`}
          </text>
        </g>
      ))}
      <polyline points={curve(HONEY)} fill="none" stroke={hue(HONEY_HUE)} strokeWidth={2.2} />
      <polyline points={curve(GLEN)} fill="none" stroke={hue(ICE_HUE)} strokeWidth={2.6} />
      {end(HONEY, HONEY_HUE)}
      {end(GLEN, ICE_HUE)}
      <Name x={across(0.62)} y={y(8.6)} fill={hue(ICE_HUE)} end>
        {c("ice")}
      </Name>
      <Name x={across(0.6)} y={y(0.7)} fill={hue(HONEY_HUE)}>
        {c("honey")}
      </Name>
      {[1, 1.25, 1.5, 1.75, 2].map((times) => (
        <text
          key={times}
          x={across(times - 1)}
          y={CHART.foot + 21}
          fontSize={11}
          textAnchor="middle"
          className="fill-current"
        >
          {`${formatSig(times, locale, 3)}×`}
        </text>
      ))}
      <text x={CHART.right} y={CHART.height - 6} fontSize={11} textAnchor="end" className="fill-current">
        {c("axis_thick")}
      </text>
    </svg>
  );
}
