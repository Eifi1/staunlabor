/**
 * The drawings of the page of the reaction that runs back: `TubeView`, `DenserChart`, `SidesView`.
 *
 * Apart from `lechatelier-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the
 * page holds the state and the play, `lechatelier-sections.tsx` the text below it, and this file the
 * drawings. Every colour, share and temperature is the port's (`simulate/lechatelier.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { css } from "./simulate/colour";
import {
  ICE_K,
  LONG_CM,
  REST_S,
  UNITS,
  WIDE_CM,
  colourThrough,
  figures,
  mixture,
  volumeAt,
  type Course,
  type Setup,
  type ShiftFigures,
} from "./simulate/lechatelier";
import { STAGE, VIEW_FRAME } from "./stage";

const REAL_HUE = 2;
const COOL_HUE = 1;

/** The tube lying down: its left end, its top, units a centimetre, the rod's end, the words' lines. */
const TUBE = {
  width: 560,
  height: 284,
  left: 24,
  top: 18,
  cm: 60,
  rod: 540,
  glass: 7,
  line: 232,
  legend: 264,
} as const;
/** The two patches that touch, so that the eye can compare: before and now. */
const PATCH = { x: 400, y: 244, width: 68, height: 30 } as const;
/** Thirty couples of NO₂, each drawn as a pair or as two singles; the golden steps that scatter them. */
const COUPLES = 30;
const STEP_X = 0.7548776662466927;
const STEP_Y = 0.5698402909980532;
/** How many couples change a second of the run: one parts as another joins. */
const CHANGES_S = 1.5;
/** Fixed inks: they lie on the gas's own colour, which is the same in light and dark. */
const SINGLE_INK = "#451a03";
const PAIR_INK = "#ffffff";

function Single({ x, y }: { x: number; y: number }) {
  return <circle cx={x} cy={y} r={4} fill={SINGLE_INK} stroke={PAIR_INK} strokeWidth={0.8} />;
}

function Pair({ x, y }: { x: number; y: number }) {
  return (
    <g fill={PAIR_INK} stroke={SINGLE_INK} strokeWidth={0.9}>
      <circle cx={x - 3.6} cy={y} r={4} />
      <circle cx={x + 3.6} cy={y} r={4} />
    </g>
  );
}

/** Sixty NO₂ in the space the piston leaves, as many of them in pairs as the port says. */
function Molecules({ shown, seconds }: { shown: ShiftFigures; seconds: number }) {
  const pairs = Math.round(COUPLES * (1 - shown.single_share));
  const turn = Math.floor(seconds * CHANGES_S);
  const long = shown.volume * LONG_CM * TUBE.cm - 40;
  const wide = WIDE_CM * TUBE.cm - 30;
  return (
    <g>
      {Array.from({ length: COUPLES }, (_, j) => {
        const x = TUBE.left + 20 + ((0.5 + (j + 1) * STEP_X) % 1) * long;
        const y = TUBE.top + 15 + ((0.5 + (j + 1) * STEP_Y) % 1) * wide;
        if ((j * 11 + turn) % COUPLES < pairs) return <Pair key={j} x={x} y={y} />;
        const [dx, dy] = [9 * Math.cos(j * 2.4), 9 * Math.sin(j * 2.4)];
        return (
          <g key={j}>
            <Single x={x - dx} y={y - dy} />
            <Single x={x + dx} y={y + dy} />
          </g>
        );
      })}
    </g>
  );
}

/** The glass, open on the right, the piston in it with its rod, and a dashed line where it will stop. */
function Glass({ setup, volume }: { setup: Setup; volume: number }) {
  const { left, top, cm, glass } = TUBE;
  const [right, foot] = [left + LONG_CM * cm, top + WIDE_CM * cm];
  const at = left + volume * LONG_CM * cm;
  const stop = left + volumeAt(setup, setup.press_s) * LONG_CM * cm;
  return (
    <g>
      {Math.abs(stop - at) > 1 && (
        <line x1={stop} y1={top} x2={stop} y2={foot} stroke={SINGLE_INK} strokeWidth={1.5} strokeDasharray="5 4" />
      )}
      <line x1={at} y1={(top + foot) / 2} x2={TUBE.rod} y2={(top + foot) / 2} stroke="currentColor" strokeWidth={9} />
      <rect x={at} y={top + 1} width={13} height={foot - top - 2} rx={2} className="fill-current" />
      <path
        d={`M${right + 26},${top - glass / 2} H${left - glass / 2} V${foot + glass / 2} H${right + 26}`}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.45}
        strokeWidth={glass}
      />
    </g>
  );
}

/**
 * The tube from the side: the gas in the colour daylight has after three centimetres of it, its
 * molecules, the piston; below them the temperature and the pressure, what the dots are, and the
 * gas before beside the gas now.
 */
export function TubeView({ setup, shown }: { setup: Setup; shown: ShiftFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const w = (key: string, o?: Record<string, string>) => t(`experiments.lechatelier.scene.${key}`, o);
  const now = css(colourThrough(shown.single, WIDE_CM));
  const before = css(colourThrough(shown.single / shown.denser, WIDE_CM));
  const { left, top, cm, line, legend } = TUBE;
  return (
    <svg
      viewBox={`0 0 ${TUBE.width} ${TUBE.height}`}
      role="img"
      aria-label={t("experiments.lechatelier.view_tube")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect x={left} y={top} width={shown.volume * LONG_CM * cm} height={WIDE_CM * cm} fill={now} />
      <Molecules shown={shown} seconds={setup.seconds} />
      <Glass setup={setup} volume={shown.volume} />
      <text x={left} y={line} fontSize={16} fontWeight={600} className="fill-current">
        {w("state", { celsius: formatNumber(shown.celsius, 0, locale), bar: formatNumber(shown.bar, 1, locale) })}
      </text>
      <Single x={left + 5} y={legend - 5} />
      <text x={left + 15} y={legend} fontSize={14} className="fill-current">
        {w("single")}
      </text>
      <Pair x={left + 178} y={legend - 5} />
      <text x={left + 191} y={legend} fontSize={14} className="fill-current">
        {w("pair")}
      </text>
      <rect x={PATCH.x} y={PATCH.y} width={PATCH.width} height={PATCH.height} fill={before} />
      <rect x={PATCH.x + PATCH.width} y={PATCH.y} width={PATCH.width} height={PATCH.height} fill={now} />
      <g fontSize={14} textAnchor="middle" className="fill-current">
        <text x={PATCH.x + PATCH.width / 2} y={PATCH.y - 7}>
          {w("before")}
        </text>
        <text x={PATCH.x + 1.5 * PATCH.width} y={PATCH.y - 7}>
          {w("now")}
        </text>
      </g>
    </svg>
  );
}

/** The chart's frame, in its own units. */
const CHART = { width: 320, height: 184, left: 34, right: 308, top: 22, base: 142, legend: 174 } as const;

/** How dense the brown gas is over the run, against before: as it is, and if it never warmed (dashed). */
export function DenserChart({ setup, run, shown }: { setup: Setup; run: Course; shown: ShiftFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const span = setup.press_s + REST_S;
  const top = 1.08 * Math.max(1, shown.extreme);
  const tick = top > 2.5 ? 1 : 0.5;
  const x = (seconds: number) => CHART.left + (seconds / span) * (CHART.right - CHART.left);
  const y = (denser: number) => CHART.base - (denser / top) * (CHART.base - CHART.top);
  const before = shown.single / shown.denser;
  const single = (kelvin: number, seconds: number) => mixture(kelvin, UNITS / volumeAt(setup, seconds))[0];
  const curve = (kelvins: (i: number) => number) =>
    run.times.map((s, i) => `${x(s).toFixed(1)},${y(single(kelvins(i), s) / before).toFixed(1)}`).join(" ");
  const lines = [
    { key: "cool", points: curve(() => setup.wall_c + ICE_K), hue: hue(COOL_HUE), dash: "5 3", at: 140 },
    { key: "real", points: curve((i) => run.kelvins[i]), hue: hue(REAL_HUE), dash: undefined, at: 34 },
  ];
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.lechatelier.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={y(1)} x2={CHART.right} y2={y(1)} stroke="currentColor" strokeOpacity={0.25} />
      {lines.map((line) => (
        <g key={line.key}>
          <polyline points={line.points} fill="none" stroke={line.hue} strokeWidth={2} strokeDasharray={line.dash} />
          <line
            x1={line.at}
            y1={CHART.legend - 3}
            x2={line.at + 18}
            y2={CHART.legend - 3}
            stroke={line.hue}
            strokeWidth={2}
            strokeDasharray={line.dash}
          />
          <text x={line.at + 23} y={CHART.legend} fontSize={10} className="fill-current">
            {t(`experiments.lechatelier.chart.${line.key}`)}
          </text>
        </g>
      ))}
      <circle cx={x(setup.seconds)} cy={y(shown.denser)} r={4} fill={hue(REAL_HUE)} />
      <text x={4} y={12} fontSize={10} className="fill-current">
        {t("experiments.lechatelier.chart.axis_denser")}
      </text>
      {Array.from({ length: Math.floor(top / tick) + 1 }, (_, i) => i * tick).map((value) => (
        <text key={value} x={CHART.left - 5} y={y(value) + 3} fontSize={10} textAnchor="end" className="fill-current">
          {formatNumber(value, tick === 1 ? 0 : 1, locale)}
        </text>
      ))}
      <text x={CHART.right} y={CHART.base + 14} fontSize={10} textAnchor="end" className="fill-current">
        {t("experiments.lechatelier.chart.axis_time", { s: formatNumber(span, 1, locale) })}
      </text>
    </svg>
  );
}

/** The trick's drawing: units a centimetre, the columns' middles, the rows. */
const SIDES = {
  width: 340,
  height: 186,
  cm: 14,
  columns: [60, 170, 280],
  side: 48,
  end: 146,
  words: [38, 116],
} as const;

/**
 * The same gas before, just pressed and cooled down, seen from the side, through a tube that stays
 * as wide as it was, and from its end, through a gas that has become shorter.
 */
export function SidesView({ start, run }: { start: Setup; run: Course }) {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.lechatelier.sides.${key}`);
  const { cm, columns } = SIDES;
  const moments = [
    { key: "before", seconds: 0 },
    { key: "pressed", seconds: start.press_s },
    { key: "cooled", seconds: start.press_s + REST_S },
  ].map((moment) => ({ ...moment, shown: figures({ ...start, seconds: moment.seconds }, run) }));
  return (
    <svg
      viewBox={`0 0 ${SIDES.width} ${SIDES.height}`}
      role="img"
      aria-label={t("experiments.lechatelier.view_sides")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {moments.map(({ key, shown }, i) => {
        const long = LONG_CM * shown.volume;
        return (
          <g key={key}>
            <text x={columns[i]} y={16} fontSize={12} fontWeight={600} textAnchor="middle" className="fill-current">
              {w(key)}
            </text>
            <rect
              x={columns[i] - (long * cm) / 2}
              y={SIDES.side}
              width={long * cm}
              height={WIDE_CM * cm}
              fill={css(colourThrough(shown.single, WIDE_CM))}
              stroke="currentColor"
            />
            <circle
              cx={columns[i]}
              cy={SIDES.end}
              r={(WIDE_CM * cm) / 2}
              fill={css(colourThrough(shown.single, long))}
              stroke="currentColor"
            />
          </g>
        );
      })}
      {(["side", "end"] as const).map((key, i) => (
        <text key={key} x={12} y={SIDES.words[i]} fontSize={11} className="fill-current">
          {w(key)}
        </text>
      ))}
    </svg>
  );
}
