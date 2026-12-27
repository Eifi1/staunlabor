/**
 * The drawings of the water that waits: `RackView`, `ChanceChart`, `SeedChart`.
 *
 * Apart from `supercooling-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `supercooling-sections.tsx` the text below it. Every chance, share and size is the port's
 * (`simulate/supercooling.ts`). All are 360 units wide, so that their words stay legible on a phone.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { BELOW_K, figures, TUBES, type CoolFigures, type Setup, type Water } from "./simulate/supercooling";
import { STAGE, VIEW_FRAME } from "./stage";

/** The colours: the water, and silver iodide's curve beside the glass's. */
const WATER_HUE = 1;
const IODIDE_HUE = 2;
const SEED_HUE = 4;

/** The rack: ten tubes in a bath, a line of words above and two below. */
const RACK = { width: 360, height: 222, head: 17, bath: 44, floor: 172, lines: [192, 212] } as const;
const TUBE = { first: 18, apart: 36, half: 12, top: 32, water: 54, foot: 164 } as const;
/** The needles of a tube that is ice through and through; a tube has the share of them that is ice, and a few more to be seen. */
const NEEDLES = 150;
const LEAST_NEEDLES = 14;
/** Two steps that never fall in step (the golden ratio's), so the needles stand evenly and never in rows. */
const ACROSS = 0.61803;
const DOWN = 0.38197;

/** One tube's ice as strokes, from the surface down to where the ice has come. */
function needles(tube: number, grown: number, share: number): string {
  const depth = TUBE.foot - TUBE.water;
  let path = "";
  for (let i = 0; i < Math.round(LEAST_NEEDLES + share * NEEDLES); i += 1) {
    const across = ((i + 1) * ACROSS + tube * DOWN) % 1;
    const down = ((i + 1) * DOWN * DOWN * 1.9 + tube * ACROSS) % 1;
    if (down > grown) continue;
    const x = TUBE.first + tube * TUBE.apart + (across - 0.5) * 12;
    const y = TUBE.water + 6 + down * (depth - 22);
    const lean = i % 2 === 0 ? 4 : -4;
    path += `M${(x - lean).toFixed(1)} ${(y - 5).toFixed(1)}l${2 * lean} 10`;
  }
  return path;
}

/** A tube's outline: straight sides and a round foot, from `top` down. */
function outline(tube: number, top: number): string {
  const x = TUBE.first + tube * TUBE.apart;
  const { half, foot } = TUBE;
  return `M${x - half} ${top}V${foot - half}A${half} ${half} 0 0 0 ${x + half} ${foot - half}V${top}`;
}

/**
 * Ten tubes in the bath, blue while liquid; from the surface down the ice stands as needles, the more of them the larger the
 * share that froze. `grown` is how far down each tube's ice has come, 0 to 1.
 */
export function RackView({ setup, shown, grown }: { setup: Setup; shown: CoolFigures; grown: readonly number[] }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const w = (key: string, o?: Record<string, string>) => t(`experiments.supercooling.scene.${key}`, o);
  const n = (value: number, digits: number) => formatNumber(value, digits, locale);
  const cold = n(-setup.below_k, 1);
  const frozen = grown.filter((each) => each > 0).length;
  const lines = [
    w("liquid", { still: n(TUBES - frozen, 0), cold }),
    frozen === 0 ? w("no_ice") : w("frozen", { iced: n(frozen, 0), ice: n(100 * shown.ice_share, 0) }),
  ];
  return (
    <svg
      viewBox={`0 0 ${RACK.width} ${RACK.height}`}
      role="img"
      aria-label={t("experiments.supercooling.view_rack")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect
        x={2}
        y={RACK.bath}
        width={RACK.width - 4}
        height={RACK.floor - RACK.bath}
        rx={5}
        fill="currentColor"
        fillOpacity={0.08}
      />
      {grown.map((each, tube) => (
        <g key={tube}>
          <path d={`${outline(tube, TUBE.water)}Z`} fill={hue(WATER_HUE)} fillOpacity={each > 0 ? 0.12 : 0.4} />
          {setup.water === "iodide" && (
            <circle cx={TUBE.first + tube * TUBE.apart} cy={TUBE.foot - 5} r={2.6} fill={hue(IODIDE_HUE)} />
          )}
          {each > 0 && (
            <path d={needles(tube, each, shown.ice_share)} stroke="currentColor" strokeWidth={1.6} fill="none" />
          )}
          <path d={outline(tube, TUBE.top)} fill="none" stroke="currentColor" strokeWidth={1.6} />
        </g>
      ))}
      <g fontSize={12.5} className="fill-current">
        <text x={8} y={RACK.head} fontWeight={600}>
          {w("bath", { cold })}
        </text>
        <text x={RACK.width - 8} y={RACK.head} textAnchor="end">
          {w("clock", { minutes: n(Math.floor(setup.elapsed_s / 60), 0) })}
        </text>
        {lines.map((line, i) => (
          <text key={RACK.lines[i]} x={8} y={RACK.lines[i]}>
            {line}
          </text>
        ))}
      </g>
    </svg>
  );
}

/** The charts' frame, in their own units, and how many points a curve has. */
const CHART = { width: 360, height: 204, left: 46, right: 346, top: 30, base: 164 } as const;
const STEPS = 150;
const TICKS_K = [1, 4, 8, 12, 16] as const;

const acrossOf = (belowK: number) =>
  CHART.left + ((belowK - BELOW_K[0]) / (BELOW_K[1] - BELOW_K[0])) * (CHART.right - CHART.left);
const heightOf = (share: number) => CHART.base - share * (CHART.base - CHART.top);

/** A curve over the bath's whole range, from what `value` makes of the figures there, 0 to 1. */
function curveOf(water: Water, value: (at: CoolFigures) => number): string {
  return Array.from({ length: STEPS + 1 }, (_, i) => {
    const below_k = BELOW_K[0] + (i / STEPS) * (BELOW_K[1] - BELOW_K[0]);
    const at = figures({ water, below_k, elapsed_s: 0, seed: 1 });
    return `${acrossOf(below_k).toFixed(1)},${heightOf(value(at)).toFixed(1)}`;
  }).join(" ");
}

/** The two axes, the bath's temperatures along the foot and what they are. */
function Axes({ title }: { title: string }) {
  const { t } = useTranslation();
  const locale = useLocale();
  return (
    <g>
      <path d={`M${CHART.left} ${CHART.top}V${CHART.base}H${CHART.right}`} fill="none" stroke="currentColor" />
      <g fontSize={11} className="fill-current">
        <text x={6} y={14}>
          {title}
        </text>
        {TICKS_K.map((below) => (
          <text key={below} x={acrossOf(below)} y={CHART.base + 15} textAnchor="middle">
            {formatNumber(-below, 0, locale)}
          </text>
        ))}
        <text x={CHART.right} y={CHART.height - 7} textAnchor="end">
          {t("experiments.supercooling.chart.axis_bath")}
        </text>
      </g>
    </g>
  );
}

/** The chance of ice within the hour over the bath's temperature, for both waters; the dot is the page's. */
export function ChanceChart({ setup, shown }: { setup: Setup; shown: CoolFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const w = (key: string) => t(`experiments.supercooling.chart.${key}`);
  const curves = useMemo(
    () => ({
      glass: curveOf("glass", (at) => at.chance_hour),
      iodide: curveOf("iodide", (at) => at.chance_hour),
    }),
    [],
  );
  const width = (water: Water) => (setup.water === water ? 3 : 1.5);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.supercooling.view_chance")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes title={w("axis_chance")} />
      <polyline points={curves.iodide} fill="none" stroke={hue(IODIDE_HUE)} strokeWidth={width("iodide")} />
      <polyline points={curves.glass} fill="none" stroke={hue(WATER_HUE)} strokeWidth={width("glass")} />
      <circle
        cx={acrossOf(setup.below_k)}
        cy={heightOf(shown.chance_hour)}
        r={5}
        fill={hue(setup.water === "glass" ? WATER_HUE : IODIDE_HUE)}
        stroke="currentColor"
      />
      <g fontSize={11} className="fill-current">
        {[0, 0.5, 1].map((share) => (
          <text key={share} x={CHART.left - 6} y={heightOf(share) + 4} textAnchor="end">
            {`${formatNumber(100 * share, 0, locale)} %`}
          </text>
        ))}
        <text x={acrossOf(6.2)} y={heightOf(0.78)}>
          {w("iodide")}
        </text>
        <text x={acrossOf(11.6)} y={heightOf(0.3)} textAnchor="end">
          {w("glass")}
        </text>
      </g>
    </svg>
  );
}

/** The seed chart's height, nm, and the colds whose seeds it names. */
const SEED_TOP_NM = 60;
const NAMED_K = [1, 8, 16] as const;

/** The least seed of ice that grows, over the bath's temperature: fifty nanometres just below zero, a few in the deep cold. */
export function SeedChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const w = (key: string) => t(`experiments.supercooling.chart.${key}`);
  const curve = useMemo(() => curveOf("glass", (at) => at.seed_nm / SEED_TOP_NM), []);
  const named = NAMED_K.map((below_k) => ({
    below_k,
    seed: figures({ water: "glass", below_k, elapsed_s: 0, seed: 1 }).seed_nm,
  }));
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.supercooling.view_seed")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes title={w("axis_seed")} />
      <polyline points={curve} fill="none" stroke={hue(SEED_HUE)} strokeWidth={2.5} />
      {named.map(({ below_k, seed }) => {
        const [x, y] = [acrossOf(below_k), heightOf(seed / SEED_TOP_NM)];
        // The first stands right of its dot, the others above, the last ending with the frame.
        const first = below_k === NAMED_K[0];
        return (
          <g key={below_k}>
            <circle cx={x} cy={y} r={4} fill={hue(SEED_HUE)} stroke="currentColor" />
            <text
              x={first ? x + 10 : x}
              y={first ? y + 4 : y - 10}
              fontSize={11}
              textAnchor={first ? "start" : below_k === NAMED_K[2] ? "end" : "middle"}
              className="fill-current"
            >
              {`${formatNumber(seed, 1, locale)} nm`}
            </text>
          </g>
        );
      })}
      <g fontSize={11} className="fill-current">
        {[0, 20, 40, 60].map((nm) => (
          <text key={nm} x={CHART.left - 6} y={heightOf(nm / SEED_TOP_NM) + 4} textAnchor="end">
            {formatNumber(nm, 0, locale)}
          </text>
        ))}
        <text x={acrossOf(8)} y={heightOf(0.62)} textAnchor="middle">
          {w("grows")}
        </text>
        <text x={acrossOf(1.3)} y={CHART.base - 6}>
          {w("melts")}
        </text>
      </g>
    </svg>
  );
}
