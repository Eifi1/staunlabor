/**
 * The drawings of the ice without a puddle: `SceneView` (the vessel under its piston and the phase diagram) and
 * `LadderView` (from which pressure on water and carbon dioxide have a liquid at all).
 *
 * Apart from `dryice-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `dryice-sections.tsx` the text below it, and this file the drawings. Every number drawn is the port's
 * (`simulate/dryice.ts`); how tall the layers stand is this file's, and the caption says so.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  ATMOSPHERE_PA,
  BAR_PA,
  meltingK,
  PRESSURES_BAR,
  sublimationPa,
  TEMPERATURES_C,
  TRIPLE_K,
  TRIPLE_PA,
  vapourPa,
  WATER_TRIPLE_PA,
  ZERO_K,
  type DryiceFigures,
  type Phase,
  type Setup,
} from "./simulate/dryice";
import { STAGE, VIEW_FRAME } from "./stage";

const HUES: Record<Phase, number> = { solid: 0, liquid: 2, gas: 1 };
const PHASES: readonly Phase[] = ["solid", "liquid", "gas"];

/** Words over a drawing's lines keep a rim of the ground's colour. */
const HALO = { paintOrder: "stroke", stroke: "var(--bg-surface-2)", strokeWidth: 3 } as const;

/** The scene in its own units: the vessel, and the diagram beside it. */
const SCENE = { width: 450, height: 322 };
const VESSEL = { left: 28, right: 168, floor: 240 };
/** How tall all of it stands as ice, as liquid and as gas; the gas far too low, to fit. */
const TALL: Record<Phase, number> = { solid: 46, liquid: 58, gas: 146 };
const PISTON = 8;
const CHART = { left: 232, right: 438, top: 24, foot: 272 };

const [COLD, WARM] = TEMPERATURES_C;
const [LOW, HIGH] = PRESSURES_BAR;
const xOf = (celsius: number) => CHART.left + ((celsius - COLD) / (WARM - COLD)) * (CHART.right - CHART.left);
const yOf = (bar: number) => CHART.foot - (Math.log10(bar / LOW) / Math.log10(HIGH / LOW)) * (CHART.foot - CHART.top);

/** A pressure's figures: two after the point while it is small, one from ten bar on. */
export const barDigits = (bar: number) => (bar < 9.995 ? 2 : 1);

/** The dots of a layer: rows and columns in the ice, jostled in the liquid, far apart in the gas. */
function Dots({ phase, top, foot }: { phase: Phase; top: number; foot: number }) {
  const hue = useChartHue();
  const fill = hue(HUES[phase]);
  const width = VESSEL.right - VESSEL.left;
  const places: (readonly [number, number])[] = [];
  if (phase === "gas") {
    // As many as the gas's share: the places are spread by the golden ratio's steps over the layer.
    const count = Math.round((26 * (foot - top)) / TALL.gas);
    for (let i = 0; i < count; i++) {
      const across = (0.5 + i * 0.6180339887) % 1;
      places.push([VESSEL.left + 6 + across * (width - 12), top + 5 + ((i + 0.5) / count) * (foot - top - 10)]);
    }
  } else {
    const jostle = phase === "liquid" ? 2.6 : 0;
    for (let row = 0; foot - 6 - 11 * row > top + 3; row++) {
      for (let column = 0; column < 12; column++) {
        const turn = 2.4 * (12 * row + column);
        places.push([
          VESSEL.left + 9.5 + 11 * column + jostle * Math.cos(turn),
          foot - 6 - 11 * row + jostle * Math.sin(turn),
        ]);
      }
    }
  }
  return (
    <g fill={fill}>
      {places.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={phase === "gas" ? 2.4 : 3.2} />
      ))}
    </g>
  );
}

/** The vessel: ice below, liquid over it, gas over both, and the piston that holds the pressure. */
function Vessel({ setup, shown }: { setup: Setup; shown: DryiceFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, floor } = VESSEL;
  const middle = (left + right) / 2;
  const shares: Record<Phase, number> = { solid: shown.solid, liquid: shown.liquid, gas: shown.gas };
  const iceTop = floor - TALL.solid * shares.solid;
  const liquidTop = iceTop - TALL.liquid * shares.liquid;
  const gasTop = liquidTop - TALL.gas * shares.gas;
  const layers = [
    { phase: "solid" as const, top: iceTop, foot: floor },
    { phase: "liquid" as const, top: liquidTop, foot: iceTop },
    { phase: "gas" as const, top: gasTop, foot: liquidTop },
  ];
  const arrow = 10 + 9 * Math.log10(setup.pressure_bar / LOW);
  const head = gasTop - PISTON - 1;
  return (
    <g>
      {layers
        .filter(({ top, foot }) => foot - top > 0.5)
        .map(({ phase, top, foot }) => (
          <g key={phase} data-testid={`layer-${phase}`}>
            <rect
              x={left}
              y={top}
              width={right - left}
              height={foot - top}
              fill={hue(HUES[phase])}
              fillOpacity={phase === "gas" ? 0.08 : 0.24}
            />
            <Dots phase={phase} top={top} foot={foot} />
          </g>
        ))}
      <rect x={left} y={gasTop - PISTON} width={right - left} height={PISTON} className="fill-current" />
      {[-40, 0, 40].map((dx) => (
        <path
          key={dx}
          d={`M${middle + dx},${head - arrow} V${head} M${middle + dx - 4},${head - 5} L${middle + dx},${head} L${middle + dx + 4},${head - 5}`}
          fill="none"
          stroke="currentColor"
          strokeWidth={1.8}
        />
      ))}
      <path d={`M${left - 2},44 V${floor + 2} H${right + 2} V44`} fill="none" stroke="currentColor" strokeWidth={2.5} />
      <text x={middle} y={20} fontSize={15} fontWeight={600} textAnchor="middle" className="fill-current">
        {`${formatNumber(setup.pressure_bar, barDigits(setup.pressure_bar), locale)} bar`}
      </text>
      <text x={middle} y={floor + 22} fontSize={16} fontWeight={600} textAnchor="middle" className="fill-current">
        {`${formatNumber(setup.celsius, 1, locale)} °C`}
      </text>
      {PHASES.map((phase, i) => (
        <g key={phase}>
          <rect x={left} y={floor + 33 + 15 * i} width={9} height={9} rx={2} fill={hue(HUES[phase])} />
          <text x={left + 15} y={floor + 41 + 15 * i} fontSize={11} className="fill-current">
            {`${t(`experiments.dryice.scene.${phase}`)}: ${formatNumber(100 * shares[phase], 0, locale)} %`}
          </text>
        </g>
      ))}
    </g>
  );
}

const path = (points: readonly (readonly [number, number])[]) =>
  points.map(([celsius, bar]) => `${xOf(celsius).toFixed(1)},${yOf(bar).toFixed(1)}`).join(" L");

/** A curve of the diagram, °C and bar, cut to its frame. */
function curve(pascal: (kelvin: number) => number, from: number, to: number) {
  const points = Array.from({ length: 41 }, (_, i) => from + ((to - from) * i) / 40);
  return points
    .map((celsius) => [celsius, pascal(celsius + ZERO_K) / BAR_PA] as const)
    .filter(([, bar]) => bar >= LOW && bar <= HIGH);
}

const TRIPLE = [TRIPLE_K - ZERO_K, TRIPLE_PA / BAR_PA] as const;
const SUBLIMATION = [...curve(sublimationPa, COLD, TRIPLE[0] - 0.01), TRIPLE];
const BOILING = [TRIPLE, ...curve(vapourPa, TRIPLE[0] + 0.01, WARM)];
const MELTING = [TRIPLE, [meltingK(HIGH * BAR_PA) - ZERO_K, HIGH] as const];
const [SUBLIMES_FROM] = SUBLIMATION[0];
const [BOILS_TO] = BOILING[BOILING.length - 1];
const FIELDS: Record<Phase, (readonly [number, number])[]> = {
  solid: [[COLD, LOW], [SUBLIMES_FROM, LOW], ...SUBLIMATION, ...MELTING, [COLD, HIGH]],
  liquid: [...BOILING, [BOILS_TO, HIGH], ...[...MELTING].reverse()],
  gas: [[SUBLIMES_FROM, LOW], ...SUBLIMATION, ...BOILING, [BOILS_TO, HIGH], [WARM, HIGH], [WARM, LOW]],
};
/** Where the fields' names stand, °C and bar. */
const NAMES: Record<Phase, readonly [number, number]> = { solid: [-92, 6], liquid: [-27, 40], gas: [-14, 0.4] };

/** The phase diagram: what the substance is at each pressure and temperature, the way it warms, and where it stands. */
function Diagram({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, top, foot } = CHART;
  const y = yOf(setup.pressure_bar);
  return (
    <g>
      {PHASES.map((phase) => (
        <path key={phase} d={`M${path(FIELDS[phase])} Z`} fill={hue(HUES[phase])} fillOpacity={0.2} />
      ))}
      {[SUBLIMATION, BOILING, MELTING].map((line, i) => (
        <path key={i} d={`M${path(line)}`} fill="none" stroke="currentColor" strokeWidth={2} />
      ))}
      <path d={`M${left},${top} V${foot} H${right}`} fill="none" stroke="currentColor" />
      {[0.1, 1, 10, 70].map((bar) => (
        <text key={bar} x={left - 5} y={yOf(bar) + 3.5} fontSize={12} textAnchor="end" className="fill-current">
          {formatNumber(bar, bar < 1 ? 1 : 0, locale)}
        </text>
      ))}
      <text x={left - 5} y={top - 9} fontSize={12} textAnchor="end" className="fill-current">
        bar
      </text>
      {[-120, -80, -40, 0].map((celsius) => (
        // The first one stands right of the corner, clear of the pressure's lowest figure.
        <text
          key={celsius}
          x={celsius === -120 ? left - 3 : xOf(celsius)}
          y={foot + 14}
          fontSize={12}
          textAnchor={celsius === -120 ? "start" : "middle"}
          className="fill-current"
        >
          {formatNumber(celsius, 0, locale)}
        </text>
      ))}
      <text x={right} y={foot + 14} fontSize={12} textAnchor="end" className="fill-current">
        °C
      </text>
      <line x1={left} y1={y} x2={right} y2={y} stroke="currentColor" strokeDasharray="4 4" data-testid="way" />
      <g style={HALO} fontSize={12} textAnchor="middle">
        {PHASES.map((phase) => (
          <text key={phase} x={xOf(NAMES[phase][0])} y={yOf(NAMES[phase][1])} className="fill-current">
            {t(`experiments.dryice.scene.${phase}`)}
          </text>
        ))}
      </g>
      <circle cx={xOf(TRIPLE[0])} cy={yOf(TRIPLE[1])} r={3.5} fill="var(--bg-surface-2)" stroke="currentColor" />
      <text x={xOf(TRIPLE[0]) + 10} y={yOf(TRIPLE[1]) + 15} fontSize={12} className="fill-current" style={HALO}>
        {`${formatNumber(TRIPLE[1], 2, locale)} bar`}
      </text>
      <circle cx={xOf(setup.celsius)} cy={y} r={5.5} className="fill-current" data-testid="state" />
    </g>
  );
}

/**
 * The vessel, its ice, liquid and gas as layers under the piston, and beside it the phase diagram: the dashed line is the
 * pressure held, the dot runs along it as it warms.
 */
export function SceneView({ setup, shown }: { setup: Setup; shown: DryiceFigures }) {
  const { t } = useTranslation();
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.dryice.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Vessel setup={setup} shown={shown} />
      <Diagram setup={setup} />
    </svg>
  );
}

/** The ladder in its own units: five powers of ten from a thousandth of a bar to a hundred. */
const LADDER = { width: 420, height: 172, left: 20, decade: 76, foot: 146 };
const ladderX = (bar: number) => LADDER.left + LADDER.decade * (Math.log10(bar) + 3);

/** From which pressure on water and carbon dioxide can be liquid at all, and where the air's pressure lies between them. */
export function LadderView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const w = (key: string) => t(`experiments.dryice.ladder.${key}`);
  const air = ladderX(ATMOSPHERE_PA / BAR_PA);
  const rows = [
    { key: "water", bar: WATER_TRIPLE_PA / BAR_PA, digits: 4, y: 48 },
    { key: "co2", bar: TRIPLE_PA / BAR_PA, digits: 2, y: 100 },
  ];
  return (
    <svg
      viewBox={`0 0 ${LADDER.width} ${LADDER.height}`}
      role="img"
      aria-label={t("experiments.dryice.view_ladder")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {rows.map(({ key, bar, digits, y }) => (
        <g key={key}>
          <text x={LADDER.left} y={y - 6} fontSize={12} fontWeight={600} className="fill-current">
            {w(key)}
          </text>
          <rect
            x={ladderX(bar)}
            y={y}
            width={ladderX(100) - ladderX(bar)}
            height={16}
            rx={3}
            fill={hue(HUES.liquid)}
            fillOpacity={0.6}
          />
          <text x={ladderX(bar) - 5} y={y + 12} fontSize={12} textAnchor="end" className="fill-current">
            {`${formatNumber(bar, digits, locale)}`}
          </text>
        </g>
      ))}
      <line x1={air} y1={22} x2={air} y2={LADDER.foot} stroke="currentColor" strokeWidth={2} strokeDasharray="5 3" />
      <text x={air} y={16} fontSize={12} textAnchor="middle" className="fill-current">
        {w("air")}
      </text>
      <path d={`M${LADDER.left},${LADDER.foot} H${ladderX(100)}`} stroke="currentColor" />
      {[0.001, 0.01, 0.1, 1, 10, 100].map((bar, i) => (
        <text
          key={bar}
          x={ladderX(bar)}
          y={LADDER.foot + 15}
          fontSize={12}
          textAnchor={i === 0 ? "start" : i === 5 ? "end" : "middle"}
          className="fill-current"
        >
          {`${formatNumber(bar, Math.max(0, 3 - i), locale)}${i === 5 ? " bar" : ""}`}
        </text>
      ))}
    </svg>
  );
}
