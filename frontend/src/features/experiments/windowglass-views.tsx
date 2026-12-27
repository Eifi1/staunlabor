/**
 * The drawings of the page of the old pane with the thick foot: `PaneView`, `ViscosityChart`, `TrickView`.
 *
 * Apart from `windowglass-page.tsx` from the first line (the size limits): the page holds the state and the play,
 * `windowglass-sections.tsx` the text below it. Every number drawn is the port's (`simulate/windowglass.ts`), but the
 * measured points of the chart, which are the federal institute's.
 */

import { superscriptNumber } from "@eifi1/ui-kit";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber, formatSig } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  CUTS_MM,
  NOTICED,
  SETTLED_C,
  SPANS_S,
  TEMPERATURES_C,
  figures,
  liquidLog,
  logViscosity,
  type Pane,
  type PaneFigures,
} from "./simulate/windowglass";
import { STAGE, VIEW_FRAME } from "./stage";
import { duration, length, written } from "./windowglass-units";

const GLASS_HUE = 0;
const LIQUID_HUE = 1;
const MARK_HUE = 3;

/** The pane from the side: a metre or three always as tall, a millimetre of thickness `mm` wide. */
const SCENE = { width: 560, height: 326, middle: 142, floor: 288, tall: 226, mm: 14 };
/** The ruler of what the foot gained: powers of ten of a metre, an atom's width among them. */
const RULER = {
  left: 262,
  right: 536,
  y: 132,
  thick: 18,
  low: -21,
  high: -2,
  atom: -10,
  ticks: [-18, -14, -10, -6, -2],
};

/** The pane's outline from its slices: down one side and up the other. */
function shape(rows: readonly (readonly [number, number])[], heightM: number): string {
  const y = (h: number) => (SCENE.floor - (h / heightM) * SCENE.tall).toFixed(1);
  const x = (mm: number, side: number) => (SCENE.middle + (side * mm * SCENE.mm) / 2).toFixed(1);
  const left = rows.map(([h, mm]) => `${x(mm, -1)},${y(h)}`);
  const right = rows.map(([h, mm]) => `${x(mm, 1)},${y(h)}`).reverse();
  return [...left, ...right].join(" ");
}

/** The pane from the side, far too thick against its height, and on a ruler how much thicker its foot has become. */
export function PaneView({ pane, shown }: { pane: Pane; shown: PaneFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const v = (key: string) => t(`experiments.windowglass.view.${key}`);
  const [head, foot] = CUTS_MM[pane.cut];
  const { gain_m: gain } = shown;
  const thick = (mm: number) => `${formatNumber(mm, 2, locale)} mm`;
  const top = gain === null ? SCENE.floor - 40 : SCENE.floor - (shown.outline[0][0] / pane.height_m) * SCENE.tall;
  const middle = (RULER.left + RULER.right) / 2;
  const x = (power: number) =>
    RULER.left + ((power - RULER.low) / (RULER.high - RULER.low)) * (RULER.right - RULER.left);
  const reached = gain === null ? RULER.high : Math.min(RULER.high, Math.max(RULER.low, Math.log10(gain)));
  const word = (at: number, y: number, text: string, size = 15) => (
    <text x={at} y={y} textAnchor="middle" fontSize={size} className="fill-current">
      {text}
    </text>
  );
  const mark = (power: number, text: string) => (
    <g>
      <line x1={x(power)} y1={RULER.y - 10} x2={x(power)} y2={RULER.y + RULER.thick} stroke="currentColor" />
      {word(x(power), RULER.y - 16, text, 14)}
    </g>
  );
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.windowglass.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {gain === null ? (
        <path
          d={`M52,${SCENE.floor} Q${SCENE.middle},${SCENE.floor - 60} 232,${SCENE.floor} Z`}
          fill={hue(GLASS_HUE)}
          opacity={0.6}
        />
      ) : (
        <polygon points={shape(shown.outline, pane.height_m)} fill={hue(GLASS_HUE)} opacity={0.6} />
      )}
      <polygon
        points={shape(
          [
            [pane.height_m, head],
            [0, foot],
          ],
          pane.height_m,
        )}
        fill="none"
        stroke="currentColor"
        strokeDasharray="4 4"
      />
      <line x1={20} y1={SCENE.floor} x2={236} y2={SCENE.floor} stroke="currentColor" strokeWidth={2} />
      {word(SCENE.middle, SCENE.floor - SCENE.tall - 12, thick(head))}
      {gain !== null && word(SCENE.middle, SCENE.floor + 24, thick(foot + 1000 * gain))}
      <line x1={58} y1={top} x2={58} y2={SCENE.floor} stroke="currentColor" />
      {word(29, 180, `${formatNumber(pane.height_m, 1, locale)} m`, 14)}
      {word(middle, 52, v("gained"))}
      <rect
        x={RULER.left}
        y={RULER.y}
        width={RULER.right - RULER.left}
        height={RULER.thick}
        fill="none"
        stroke="currentColor"
      />
      <rect x={RULER.left} y={RULER.y} width={x(reached) - RULER.left} height={RULER.thick} fill={hue(GLASS_HUE)} />
      {mark(RULER.atom, v("atom"))}
      {mark(Math.log10((NOTICED * foot) / 1000), v("noticed"))}
      {RULER.ticks.map((power) => (
        <g key={power}>
          <line
            x1={x(power)}
            y1={RULER.y + RULER.thick}
            x2={x(power)}
            y2={RULER.y + RULER.thick + 5}
            stroke="currentColor"
          />
          {word(x(power), RULER.y + RULER.thick + 20, `10${superscriptNumber(power)}${power === -2 ? " m" : ""}`, 13)}
        </g>
      ))}
      <text x={middle} y={220} textAnchor="middle" fontSize={28} fontWeight={600} className="fill-current">
        {gain === null ? v("run_down") : written(length(gain), locale)}
      </text>
      {word(
        middle,
        250,
        `${t(`experiments.windowglass.play.spans.${pane.span}`)}, ${formatSig(pane.temperature_c, locale)} °C`,
      )}
    </svg>
  );
}

/** The chart's frame, in its own units: °C across, powers of ten of a Pa·s up. */
const CHART = { width: 330, height: 226, left: 36, right: 318, top: 22, base: 190, wide_c: 1000, most: 26 };
/** The federal institute's points, °C and Pa·s (Standard Glass 1's sheet, which has ten times these, in dPa·s). */
const MEASURED: readonly (readonly [number, number])[] = [
  [500, 1.02e14],
  [600, 5.66e9],
  [700, 9.88e6],
  [800, 1.76e5],
  [900, 1.12e4],
  [1000, 1.49e3],
];
const STEP_C = 10;

/** Temperatures from `from` to `to`, both of them in. */
const every = (from: number, to: number) => {
  const count = Math.ceil((to - from) / STEP_C);
  return Array.from({ length: count + 1 }, (_, i) => Math.min(to, from + i * STEP_C));
};

/** How tough the glass is over its temperature: the melt, the frozen glass, and where the melt would have gone. */
export function ViscosityChart({ pane, shown }: { pane: Pane; shown: PaneFigures }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const x = (tC: number) => CHART.left + (tC / CHART.wide_c) * (CHART.right - CHART.left);
  const y = (power: number) => CHART.base - (power / CHART.most) * (CHART.base - CHART.top);
  const curve = (temperatures: number[], log: (tC: number) => number) =>
    temperatures.map((tC) => `${x(tC).toFixed(1)},${y(log(tC)).toFixed(1)}`).join(" ");
  // The viscosity at which the time chosen is just enough for a foot a tenth thicker.
  const enough = shown.log_viscosity + Math.log10(SPANS_S[pane.span] / shown.noticed_s);
  const label = (at: number, up: number, text: string, anchor: "start" | "middle" | "end" = "middle") => (
    <text x={at} y={up} fontSize={9} textAnchor={anchor} className="fill-current">
      {text}
    </text>
  );
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.windowglass.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={CHART.left} y1={CHART.top - 4} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line
        x1={CHART.left}
        y1={y(enough)}
        x2={CHART.right}
        y2={y(enough)}
        stroke={hue(MARK_HUE)}
        strokeDasharray="5 3"
      />
      {label(CHART.right, y(enough) - 4, t(`experiments.windowglass.play.spans.${pane.span}`), "end")}
      <polyline
        points={curve(every(400, SETTLED_C), liquidLog)}
        fill="none"
        stroke={hue(LIQUID_HUE)}
        strokeWidth={1.5}
        strokeDasharray="2 3"
      />
      <polyline
        points={curve(every(SETTLED_C, CHART.wide_c), logViscosity)}
        fill="none"
        stroke={hue(LIQUID_HUE)}
        strokeWidth={2.5}
      />
      <polyline
        points={curve(every(TEMPERATURES_C[0], SETTLED_C), logViscosity)}
        fill="none"
        stroke={hue(GLASS_HUE)}
        strokeWidth={2.5}
      />
      {MEASURED.map(([tC, eta]) => (
        <circle key={tC} cx={x(tC)} cy={y(Math.log10(eta))} r={2.6} fill="none" stroke="currentColor" />
      ))}
      <circle cx={x(pane.temperature_c)} cy={y(shown.log_viscosity)} r={4.5} className="fill-current" />
      {label(x(40), y(9.4), t("experiments.windowglass.view.glass"), "start")}
      {label(x(610), y(4.6), t("experiments.windowglass.view.melt"), "end")}
      {[0, 5, 10, 15, 20, 25].map((power) => (
        <g key={power}>{label(CHART.left - 4, y(power) + 3, `10${superscriptNumber(power)}`, "end")}</g>
      ))}
      {label(CHART.left - 4, 10, "Pa·s")}
      {[0, 200, 400, 600, 800, 1000].map((tC) => (
        <g key={tC}>{label(x(tC), CHART.base + 13, String(tC))}</g>
      ))}
      {label(CHART.right, CHART.base + 27, "°C", "end")}
    </svg>
  );
}

/** The trick's drawing in its own units: a row a temperature, its bar on a scale of powers of ten of a second. */
const TRICK = { width: 340, height: 216, left: 104, right: 324, most: 21, top: 36, row: 35, tall: 14 };
const ROWS_C = [20, 100, 300, 600, 700];

/** How long until the foot of a metre of glass is a tenth thicker, at five temperatures, against 800 years and all time. */
export function TrickView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const words = { days: t("experiments.windowglass.days"), years: t("experiments.windowglass.years") };
  const x = (s: number) => TRICK.left + (Math.log10(s) / TRICK.most) * (TRICK.right - TRICK.left);
  const spans = [
    { key: "cathedral", s: SPANS_S.cathedral, text: t("experiments.windowglass.play.spans.cathedral") },
    { key: "universe", s: SPANS_S.universe, text: t("experiments.windowglass.view.universe") },
  ];
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.windowglass.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {ROWS_C.map((temperature_c, i) => {
        const y = TRICK.top + TRICK.row * i;
        const { noticed_s, frozen } = figures({ temperature_c, span: "cathedral", height_m: 1, cut: "even" });
        return (
          <g key={temperature_c}>
            <text x={10} y={y + 5} fontSize={11} fontWeight={600} className="fill-current">
              {`${temperature_c} °C`}
            </text>
            <text x={10} y={y + 19} fontSize={10} className="fill-current">
              {written(duration(noticed_s, words), locale)}
            </text>
            <rect
              x={TRICK.left}
              y={y}
              width={x(noticed_s) - TRICK.left}
              height={TRICK.tall}
              fill={hue(frozen ? GLASS_HUE : LIQUID_HUE)}
            />
          </g>
        );
      })}
      {spans.map(({ key, s, text }) => (
        <g key={key}>
          <line x1={x(s)} y1={22} x2={x(s)} y2={TRICK.height - 10} stroke="currentColor" strokeDasharray="3 3" />
          <text x={x(s)} y={15} fontSize={10} textAnchor="middle" className="fill-current">
            {text}
          </text>
        </g>
      ))}
    </svg>
  );
}
