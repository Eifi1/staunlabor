/**
 * The drawings of the page on the sea's salt: `SeaView`, `SaltChart` and `StayView`.
 *
 * Apart from `seasalt-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `seasalt-sections.tsx` the text below it, and this file the drawings. Every number drawn is the port's (`simulate/seasalt.ts`); the coast and
 * the drifting grains are drawn freely.
 */

import { useId } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  AGE_MYR,
  ION_NAMES,
  residenceYears,
  stockGL,
  waterYears,
  type Ion,
  type Loss,
  type SeaFigures,
  type Setup,
} from "./simulate/seasalt";
import { STAGE, VIEW_FRAME } from "./stage";

const WATER_HUE = 0;
/** The seven ions in four colours: the two of table salt, dissolved lime, and the other three. */
const KINDS: readonly { key: string; hue: number; ions: readonly Ion[] }[] = [
  { key: "chloride", hue: 1, ions: ["chloride"] },
  { key: "sodium", hue: 3, ions: ["sodium"] },
  { key: "lime", hue: 2, ions: ["calcium", "bicarbonate"] },
  { key: "others", hue: 4, ions: ["magnesium", "sulfate", "potassium"] },
];

/** The salt of today's sea, g/L, as the drawings mark it. */
const TODAY: Setup = { start: "today", loss: "share", age_myr: 0, rivers: 1 };
const saltAt = (s: Setup, ageMyr: number) => ION_NAMES.reduce((sum, ion) => sum + stockGL(s, ion, ageMyr), 0);

const VIEW = { width: 360, height: 338 } as const;
const SEA = { left: 78, right: 212, level: 132, floor: 214 } as const;
const JAR = { left: 230, right: 292, top: 24, foot: 224 } as const;
/** How many grams the jar's height stands for. */
const SPANS = [50, 100, 200, 500, 1000, 3000] as const;
/** The grains move on by one gap in so many millions of years. */
const DRIFT_MYR = 25;
/** The arrow of today's yearly load is so many units wide. */
const LOAD = { gt: 3.5, width: 3 } as const;

const widthOf = (gt: number) => 1.5 + (LOAD.width * gt) / LOAD.gt;

/** An arrow from a point down or along, as wide as what it stands for. */
function Arrow({ d, gt, stroke }: { d: string; gt: number; stroke: string }) {
  return <path d={d} fill="none" stroke={stroke} strokeWidth={widthOf(gt)} strokeLinejoin="round" />;
}

/** The land with its river, the sea, the vapour over it, and the grains that come and leave. */
function Coast({ setup, shown }: { setup: Setup; shown: SeaFigures }) {
  const hue = useChartHue();
  const drift = (setup.age_myr / DRIFT_MYR) % 1;
  const water = hue(WATER_HUE);
  return (
    <g>
      <circle cx={190} cy={36} r={14} fill="none" stroke="currentColor" strokeWidth={1.5} />
      <path
        d={`M4,${SEA.floor + 14} V62 L26,40 L46,74 L62,92 L${SEA.left},${SEA.level} L104,${SEA.floor} H${SEA.right} V${SEA.floor + 14} Z`}
        fill="currentColor"
        fillOpacity={0.14}
        stroke="currentColor"
      />
      <path
        d={`M${SEA.left},${SEA.level} H${SEA.right} V${SEA.floor} H104 Z`}
        fill={water}
        fillOpacity={0.3}
        stroke={water}
      />
      <path d={`M28,58 L46,86 L60,104 L${SEA.left},${SEA.level}`} fill="none" stroke={water} strokeWidth={4} />
      {[118, 148, 178].map((x) => (
        <path
          key={x}
          d={`M${x},122 q6,-9 0,-18 q-6,-9 0,-18 M${x - 5},92 L${x},85 L${x + 5},92`}
          fill="none"
          stroke={water}
          strokeWidth={2}
        />
      ))}
      {shown.in_gt > 0 && (
        <>
          <Arrow d="M84,144 H118 M109,136 L118,144 L109,152" gt={shown.in_gt} stroke="currentColor" />
          {[0, 1, 2].map((i) => {
            const at = (i + drift) / 3;
            return <circle key={i} cx={30 + 46 * at} cy={60 + 68 * at} r={2.6} fill="currentColor" />;
          })}
        </>
      )}
      {shown.out_gt >= 0.005 && (
        <>
          <Arrow d="M166,166 V204 M157,195 L166,204 L175,195" gt={shown.out_gt} stroke="currentColor" />
          {[128, 144, 192].map((x, i) => (
            <circle key={x} cx={x} cy={158 + 50 * ((drift + i / 3) % 1)} r={2.6} fill="currentColor" />
          ))}
        </>
      )}
    </g>
  );
}

/** The salt of one litre of the sea at the bottom of a jar, kind by kind; dashed, how high today's would stand. */
function Jar({ shown }: { shown: SeaFigures }) {
  const locale = useLocale();
  const hue = useChartHue();
  const today = saltAt(TODAY, 0);
  const span = SPANS.find((most) => Math.max(shown.salt_g_l, today) <= most) ?? SPANS[SPANS.length - 1];
  const tall = (grams: number) => ((JAR.foot - JAR.top) * grams) / span;
  const amounts = KINDS.map(({ ions }) => ions.reduce((sum, ion) => sum + shown.ions_g_l[ION_NAMES.indexOf(ion)], 0));
  const below = (i: number) => amounts.slice(0, i).reduce((sum, grams) => sum + grams, 0);
  const width = JAR.right - JAR.left;
  return (
    <g>
      <rect
        x={JAR.left}
        y={JAR.top}
        width={width}
        height={JAR.foot - JAR.top}
        fill={hue(WATER_HUE)}
        fillOpacity={0.12}
      />
      {KINDS.map(({ key, hue: at }, i) => (
        <rect
          key={key}
          x={JAR.left}
          y={JAR.foot - tall(below(i) + amounts[i])}
          width={width}
          height={tall(amounts[i])}
          fill={hue(at)}
        />
      ))}
      <path
        d={`M${JAR.left},${JAR.top - 8} V${JAR.foot} H${JAR.right} V${JAR.top - 8}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
      />
      <line
        x1={JAR.left - 8}
        y1={JAR.foot - tall(today)}
        x2={JAR.right + 8}
        y2={JAR.foot - tall(today)}
        stroke="currentColor"
        strokeWidth={2}
        strokeDasharray="6 4"
      />
      {[0, 0.5, 1].map((share) => (
        <text
          key={share}
          x={JAR.right + 10}
          y={JAR.foot - tall(share * span) + (share === 0 ? 0 : 5)}
          fontSize={13}
          className="fill-current"
        >
          {`${formatNumber(share * span, 0, locale)}\u00a0g`}
        </text>
      ))}
    </g>
  );
}

/** The sea between the rivers that bring salt and all that takes it out, and the salt of one litre of it. */
export function SeaView({ setup, shown }: { setup: Setup; shown: SeaFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.seasalt.scene.${key}`, values);
  const flows = [
    { key: "in", d: "M10,0 H30 M23,-6 L30,0 L23,6", gt: shown.in_gt },
    { key: "out", d: "M20,-8 V6 M14,-1 L20,6 L26,-1", gt: shown.out_gt },
  ];
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={t("experiments.seasalt.view_sea")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Coast setup={setup} shown={shown} />
      <Jar shown={shown} />
      {flows.map(({ key, d, gt }, i) => (
        <g key={key}>
          <path d={d} transform={`translate(0 ${252 + 20 * i})`} fill="none" stroke="currentColor" strokeWidth={2.5} />
          <text x={40} y={257 + 20 * i} fontSize={13} className="fill-current">
            {s(key, { gt: formatNumber(gt, 2, locale) })}
          </text>
        </g>
      ))}
      {KINDS.map(({ key, hue: at }, i) => (
        <g key={key}>
          <rect
            x={12 + 172 * (i % 2)}
            y={291 + 20 * Math.floor(i / 2)}
            width={16}
            height={12}
            fill={hue(at)}
            stroke="currentColor"
          />
          <text x={36 + 172 * (i % 2)} y={302 + 20 * Math.floor(i / 2)} fontSize={13} className="fill-current">
            {s(key)}
          </text>
        </g>
      ))}
    </svg>
  );
}

const CHART = { width: 360, height: 268, left: 50, right: 344, top: 62, foot: 218 } as const;
const HEIGHTS = [50, 100, 200, 500, 1000, 1500, 3000] as const;
const CURVE_STEPS = 100;
const chartX = (ageMyr: number) => CHART.left + ((CHART.right - CHART.left) * ageMyr) / AGE_MYR[1];

/** The salt of a litre over five hundred million years, with the loss and without; the one the reader has chosen is the solid line. */
export function SaltChart({ setup, shown }: { setup: Setup; shown: SeaFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const clip = useId();
  const w = (key: string) => t(`experiments.seasalt.chart.${key}`);
  const ages = Array.from({ length: CURVE_STEPS + 1 }, (_, i) => (AGE_MYR[1] * i) / CURVE_STEPS);
  const today = saltAt(TODAY, 0);
  const highest = Math.max(today, ...ages.map((age) => saltAt(setup, age)));
  const most = HEIGHTS.find((height) => highest <= height) ?? HEIGHTS[HEIGHTS.length - 1];
  const y = (grams: number) => CHART.foot - ((CHART.foot - CHART.top) * grams) / most;
  const lines: readonly { loss: Loss; stroke: string; row: number }[] = [
    { loss: "share", stroke: hue(WATER_HUE), row: 18 },
    { loss: "none", stroke: hue(1), row: 38 },
  ];
  const dash = (loss: Loss) => (loss === setup.loss ? undefined : "6 5");
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.seasalt.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <clipPath id={clip}>
        <rect x={CHART.left} y={CHART.top - 2} width={CHART.right - CHART.left} height={CHART.foot - CHART.top + 4} />
      </clipPath>
      {lines.map(({ loss, stroke, row }) => (
        <g key={loss}>
          <line
            x1={12}
            y1={row - 4}
            x2={40}
            y2={row - 4}
            stroke={stroke}
            strokeWidth={3}
            strokeDasharray={dash(loss)}
          />
          <text x={48} y={row} fontSize={13} className="fill-current">
            {w(loss)}
          </text>
        </g>
      ))}
      {[0, most / 2, most].map((grams) => (
        <g key={grams}>
          <line
            x1={CHART.left}
            y1={y(grams)}
            x2={CHART.right}
            y2={y(grams)}
            stroke="currentColor"
            strokeOpacity={grams === 0 ? 1 : 0.25}
          />
          <text x={CHART.left - 6} y={y(grams) + 4} fontSize={13} textAnchor="end" className="fill-current">
            {formatNumber(grams, 0, locale)}
          </text>
        </g>
      ))}
      <line
        x1={CHART.left}
        y1={y(today)}
        x2={CHART.right}
        y2={y(today)}
        stroke="currentColor"
        strokeWidth={1.5}
        strokeDasharray="2 4"
      />
      <line
        x1={chartX(setup.age_myr)}
        y1={CHART.top}
        x2={chartX(setup.age_myr)}
        y2={CHART.foot}
        stroke="currentColor"
        strokeOpacity={0.6}
      />
      {lines.map(({ loss, stroke }) => (
        <polyline
          key={loss}
          points={ages
            .map((age) => `${chartX(age).toFixed(1)},${y(saltAt({ ...setup, loss }, age)).toFixed(1)}`)
            .join(" ")}
          clipPath={`url(#${clip})`}
          fill="none"
          stroke={stroke}
          strokeWidth={3}
          strokeDasharray={dash(loss)}
        />
      ))}
      <circle cx={chartX(setup.age_myr)} cy={y(shown.salt_g_l)} r={5} fill="currentColor" />
      {[0, 100, 200, 300, 400, 500].map((age) => (
        <text
          key={age}
          x={chartX(age)}
          y={CHART.foot + 17}
          fontSize={13}
          textAnchor={age === AGE_MYR[1] ? "end" : "middle"}
          className="fill-current"
        >
          {age}
        </text>
      ))}
      <text
        x={(CHART.left + CHART.right) / 2}
        y={CHART.height - 12}
        fontSize={13}
        textAnchor="middle"
        className="fill-current"
      >
        {w("axis_x")}
      </text>
    </svg>
  );
}

const STAY = { width: 360, height: 214, left: 126, decade: 33, top: 8, step: 25, tall: 15 } as const;
/** The bars begin at ten thousand years; each line is ten times the one before. */
const FIRST_DECADE = 4;
const DECADES = [5, 6, 7, 8] as const;
const stayX = (years: number) => STAY.left + STAY.decade * (Math.log10(years) - FIRST_DECADE);

/** How long each ion and the water itself stay in the sea; each would be the sea's age by Joly's rule. */
export function StayView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const w = (key: string, values?: Record<string, string>) => t(`experiments.seasalt.stay.${key}`, values);
  const bars = [
    ...ION_NAMES.map((ion) => ({ key: ion as string, years: residenceYears(ion) })),
    { key: "water", years: waterYears() },
  ];
  const words = (years: number) =>
    years >= 1e6
      ? w("million", { n: formatNumber(years / 1e6, years < 1e7 ? 1 : 0, locale) })
      : formatNumber(1000 * Math.round(years / 1000), 0, locale);
  const foot = STAY.top + STAY.step * bars.length;
  return (
    <svg
      viewBox={`0 0 ${STAY.width} ${STAY.height}`}
      role="img"
      aria-label={t("experiments.seasalt.view_stay")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {DECADES.map((decade) => (
        <line
          key={decade}
          x1={stayX(10 ** decade)}
          y1={STAY.top}
          x2={stayX(10 ** decade)}
          y2={foot}
          stroke="currentColor"
          strokeOpacity={0.25}
        />
      ))}
      {bars.map(({ key, years }, i) => {
        const y = STAY.top + STAY.step * i + 5;
        const text = words(years);
        return (
          <g key={key}>
            <text x={STAY.left - 8} y={y + 12} fontSize={13} textAnchor="end" className="fill-current">
              {w(key)}
            </text>
            <rect
              x={STAY.left}
              y={y}
              width={stayX(years) - STAY.left}
              height={STAY.tall}
              fill={hue(
                key === "water" ? WATER_HUE : (KINDS.find(({ ions }) => ions.some((ion) => ion === key))?.hue ?? 1),
              )}
            />
            <rect
              x={stayX(years) + 3}
              y={y - 1}
              width={7.4 * text.length + 4}
              height={STAY.tall + 2}
              fill="var(--bg-surface-2)"
            />
            <text x={stayX(years) + 5} y={y + 12} fontSize={13} fontWeight={600} className="fill-current">
              {text}
            </text>
          </g>
        );
      })}
      <line x1={STAY.left} y1={STAY.top} x2={STAY.left} y2={foot} stroke="currentColor" />
    </svg>
  );
}
