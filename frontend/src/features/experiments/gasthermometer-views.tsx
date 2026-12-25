/**
 * The drawings of the page of the gas thermometer: `FlaskView`, `LinesChart`, `ZeroChart`, `ThinChart`.
 *
 * Apart from `gasthermometer-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `gasthermometer-sections.tsx` the text below it, and this file the drawings. Every number drawn is the port's
 * (`simulate/gasthermometer.ts`).
 */

import { memo, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  BOILS_C,
  coefficient,
  FILL_BAR,
  fillOf,
  GASES,
  LOOK_C,
  MEASURED_MM,
  MMHG_BAR,
  REGNAULT,
  ZERO_C,
  type Flask,
  type Gas,
  type Moment,
  type Setup,
} from "./simulate/gasthermometer";
import { STAGE, VIEW_FRAME } from "./stage";

/** Each gas wears one hue on every drawing, and its formula for a name. */
const HUES: Readonly<Record<Gas, number>> = { hydrogen: 0, nitrogen: 1, dioxide: 2 };
const FORMULAS: Readonly<Record<Gas, string>> = { hydrogen: "H₂", nitrogen: "N₂", dioxide: "CO₂" };

/** A drawing's words, in its ink. */
function Words({
  x,
  y,
  children,
  anchor = "start",
  size = 11,
}: {
  x: number;
  y: number;
  children: ReactNode;
  anchor?: "start" | "middle" | "end";
  size?: number;
}) {
  return (
    <text x={x} y={y} fontSize={size} textAnchor={anchor} className="fill-current">
      {children}
    </text>
  );
}

/** The flask in its own units, narrow so that its words are read on a phone. */
const SCENE = { width: 360, height: 212 };
const BULB = { x: 92, y: 140, r: 60 };
const DIAL = { x: 92, y: 32, r: 22 };
const TUBE = { x: 212, top: 34, bottom: 190, half: 5 };
const DOT_R = 2.6;
/** Molecules drawn for every bar of filling, a picture and not a count. */
const DOTS_PER_BAR = 12;
/** A trail is as long as the way of this many seconds of the film. */
const TRAIL_S = 0.35;
const GOLDEN = 2.399963;

const tubeY = (tC: number) => TUBE.top + ((LOOK_C[1] - tC) / (LOOK_C[1] - LOOK_C[0])) * (TUBE.bottom - TUBE.top);

/** A molecule after `way` in the round flask, thrown back by the wall as light by a mirror: where it is, and where its trail
 *  begins, at most as far back as its last knock. */
function dotAt(index: number, way: number, trail: number) {
  const reach = BULB.r - DOT_R - 2;
  const slant = 1.25 * (((index * 0.618034) % 1) - 0.5) * 2;
  const chord = 2 * reach * Math.cos(slant);
  const along = way + chord * ((index * 0.754878) % 1);
  const knocks = Math.floor(along / chord);
  const wall = (k: number) => {
    const angle = index * GOLDEN + k * (Math.PI - 2 * slant);
    return [BULB.x + reach * Math.cos(angle), BULB.y + reach * Math.sin(angle)] as const;
  };
  const [from, to] = [wall(knocks), wall(knocks + 1)];
  const at = (way_: number) => {
    const share = way_ / chord;
    return [from[0] + share * (to[0] - from[0]), from[1] + share * (to[1] - from[1])] as const;
  };
  const gone = along - knocks * chord;
  return { now: at(gone), since: at(Math.max(0, gone - trail)) };
}

/** The needle's gauge: empty at the lower left, full at what the flask has at 100 °C. */
function Dial({ share }: { share: number }) {
  const angle = ((135 + 270 * share) * Math.PI) / 180;
  const tip = (r: number, a: number) => [DIAL.x + r * Math.cos(a), DIAL.y + r * Math.sin(a)] as const;
  const [x, y] = tip(DIAL.r - 6, angle);
  return (
    <g>
      <circle cx={DIAL.x} cy={DIAL.y} r={DIAL.r} fill="var(--bg-surface-2)" stroke="currentColor" strokeWidth={2} />
      {[0, 0.25, 0.5, 0.75, 1].map((mark) => {
        const a = ((135 + 270 * mark) * Math.PI) / 180;
        const [x1, y1] = tip(DIAL.r - 5, a);
        const [x2, y2] = tip(DIAL.r - 1, a);
        return <line key={mark} x1={x1} y1={y1} x2={x2} y2={y2} stroke="currentColor" />;
      })}
      <line data-testid="needle" x1={DIAL.x} y1={DIAL.y} x2={x} y2={y} stroke="currentColor" strokeWidth={2.5} />
      <circle cx={DIAL.x} cy={DIAL.y} r={2.5} className="fill-current" />
    </g>
  );
}

/** The thermometer's scale down to the zero, and beside it what the line is worth there. */
function Tube({ setup, lookC }: { setup: Setup; lookC: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const colour = hue(HUES[setup.gas]);
  const boils = BOILS_C[setup.gas];
  const zones = [
    { key: "measured", high: setup.hot_c, low: 0, strong: 0.75 },
    { key: "extended", high: 0, low: boils, strong: 0.3 },
    { key: "condensed", high: boils, low: LOOK_C[0], strong: 0.1 },
  ];
  const { x, top, bottom, half } = TUBE;
  return (
    <g>
      {zones.map((zone) => (
        <g key={zone.key}>
          <rect
            x={x + 42}
            y={tubeY(zone.high)}
            width={6}
            height={tubeY(zone.low) - tubeY(zone.high)}
            fill={colour}
            fillOpacity={zone.strong}
            stroke={colour}
          />
          <Words x={x + 54} y={(tubeY(zone.high) + tubeY(zone.low)) / 2 + 4}>
            {t(`experiments.gasthermometer.scene.${zone.key}`)}
          </Words>
        </g>
      ))}
      <rect
        x={x - half}
        y={top - 6}
        width={2 * half}
        height={bottom - top + 6}
        rx={half}
        fill="none"
        stroke="currentColor"
      />
      <rect x={x - half + 2} y={tubeY(lookC)} width={2 * half - 4} height={bottom - tubeY(lookC)} fill={colour} />
      <circle cx={x} cy={bottom + 5} r={8} fill={colour} stroke="currentColor" />
      {[100, 0, -100, -200, -273].map((mark) => (
        <g key={mark}>
          <line x1={x + half} y1={tubeY(mark)} x2={x + half + 4} y2={tubeY(mark)} stroke="currentColor" />
          <Words x={x + 38} y={tubeY(mark) + 4} anchor="end">
            {formatNumber(mark, 0, locale)}
          </Words>
        </g>
      ))}
    </g>
  );
}

/** The chosen flask with its gauge, its molecules `way` on their paths, and the thermometer beside it. */
export function FlaskView({
  setup,
  lookC,
  now,
  full,
  way,
  pace,
}: {
  setup: Setup;
  lookC: number;
  now: Moment;
  /** The pressure at which the gauge is at its end, bar. */
  full: number;
  /** How far every molecule has come, and how fast it goes, in the drawing's units and units a second. */
  way: number;
  pace: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const colour = hue(HUES[setup.gas]);
  const dots = Math.round(DOTS_PER_BAR * fillOf(setup, setup.gas));
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.gasthermometer.view_flask")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path
        d={`M${BULB.x - 7},${DIAL.y + DIAL.r} V${BULB.y - BULB.r + 1} M${BULB.x + 7},${DIAL.y + DIAL.r} V${BULB.y - BULB.r + 1}`}
        stroke="currentColor"
        strokeWidth={2}
      />
      <circle
        cx={BULB.x}
        cy={BULB.y}
        r={BULB.r}
        fill={colour}
        fillOpacity={0.08}
        stroke="currentColor"
        strokeWidth={2}
      />
      {Array.from({ length: dots }, (_, index) => {
        const { now: at, since } = dotAt(index, way, pace * TRAIL_S);
        return (
          <g key={index}>
            <line
              x1={since[0]}
              y1={since[1]}
              x2={at[0]}
              y2={at[1]}
              stroke={colour}
              strokeWidth={1.6}
              strokeOpacity={0.45}
            />
            <circle data-testid={index === 0 ? "molecule" : undefined} cx={at[0]} cy={at[1]} r={DOT_R} fill={colour} />
          </g>
        );
      })}
      <Dial share={Math.min(1, now.pressure_bar / full)} />
      <Words x={DIAL.x + DIAL.r + 8} y={DIAL.y + 4} size={12}>
        {`${formatNumber(now.pressure_bar, 2, locale)}\u00a0bar`}
      </Words>
      <Words x={8} y={16} size={12}>
        {FORMULAS[setup.gas]}
      </Words>
      <Words x={TUBE.x - 8} y={17} size={12}>
        {`${formatNumber(lookC, 0, locale)}\u00a0°C`}
      </Words>
      <Tube setup={setup} lookC={lookC} />
    </svg>
  );
}

interface Axis {
  low: number;
  high: number;
  ticks: readonly number[];
}
interface Box {
  height: number;
  left: number;
  top: number;
}

const WIDTH = 360;
const RIGHT = 346;
const FOOT = 40;

/** A chart's frame, its ticks and names, and what `draw` puts in. */
function Chart({
  label,
  box: { height, left, top },
  across,
  up,
  names,
  digits = 0,
  draw,
}: {
  label: string;
  box: Box;
  across: Axis;
  /** Left out for a chart with rows instead of a scale. */
  up?: Axis;
  names: { across: string; up?: string };
  /** The decimals of the scale up the side. */
  digits?: number;
  draw: (x: (v: number) => number, y: (v: number) => number, base: number) => ReactNode;
}) {
  const locale = useLocale();
  const base = height - FOOT;
  const x = (v: number) => left + ((v - across.low) / (across.high - across.low)) * (RIGHT - left);
  const y = (v: number) => (up ? base - ((v - up.low) / (up.high - up.low)) * (base - top) : base);
  return (
    <svg
      viewBox={`0 0 ${WIDTH} ${height}`}
      role="img"
      aria-label={label}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {up && <line x1={left} y1={top} x2={left} y2={base} stroke="currentColor" />}
      <line x1={left} y1={base} x2={RIGHT} y2={base} stroke="currentColor" />
      {up?.ticks.map((v) => (
        <g key={v}>
          <line x1={left} y1={y(v)} x2={RIGHT} y2={y(v)} stroke="currentColor" strokeOpacity={0.15} />
          <Words x={left - 5} y={y(v) + 4} anchor="end">
            {formatNumber(v, digits, locale)}
          </Words>
        </g>
      ))}
      {across.ticks.map((v) => (
        <g key={v}>
          <line x1={x(v)} y1={base} x2={x(v)} y2={base + 4} stroke="currentColor" />
          <Words x={x(v)} y={base + 16} anchor="middle">
            {formatNumber(v, 0, locale)}
          </Words>
        </g>
      ))}
      {names.up && (
        <Words x={6} y={15}>
          {names.up}
        </Words>
      )}
      <Words x={RIGHT} y={height - 7} anchor="end">
        {names.across}
      </Words>
      {draw(x, y, base)}
    </svg>
  );
}

/** The three gases' colours and formulas, above a chart. */
function Keys({ from }: { from: number }) {
  const hue = useChartHue();
  return GASES.map((gas, k) => (
    <g key={gas}>
      <line x1={from + 62 * k} y1={11} x2={from + 62 * k + 16} y2={11} stroke={hue(HUES[gas])} strokeWidth={2.6} />
      <Words x={from + 62 * k + 21} y={15}>
        {FORMULAS[gas]}
      </Words>
    </g>
  ));
}

/** Where the line would have to end for an ideal gas. */
function ZeroLine({ x, top, base }: { x: number; top: number; base: number }) {
  return <line data-testid="zero" x1={x} y1={top} x2={x} y2={base} stroke="currentColor" strokeDasharray="4 4" />;
}

const LINES: Axis = { low: -300, high: 110, ticks: [-273, -200, -100, 0, 100] };
const STEPS_BAR = [0.5, 1, 2];

/** Three flasks, three lines: what was read between the ice and the warmest bath, and the lines drawn on to no pressure. */
export function LinesChart({
  setup,
  shown,
  lookC,
  now,
}: {
  setup: Setup;
  shown: readonly Flask[];
  lookC: number;
  now: Moment;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const high = 1.05 * Math.max(...shown.map((flask) => flask.slope * (LOOK_C[1] - flask.read_zero_c)));
  const step = STEPS_BAR.find((bar) => high / bar <= 5) ?? STEPS_BAR[STEPS_BAR.length - 1];
  const ticks = Array.from({ length: Math.floor(high / step) + 1 }, (_, k) => k * step);
  const box = { height: 232, left: 36, top: 26 };
  return (
    <Chart
      label={t("experiments.gasthermometer.view_lines")}
      box={box}
      across={LINES}
      up={{ low: 0, high, ticks }}
      names={{ across: t("experiments.gasthermometer.chart.axis_t"), up: "bar" }}
      digits={1}
      draw={(x, y, base) => (
        <>
          <ZeroLine x={x(ZERO_C)} top={box.top} base={base} />
          {shown.map((flask) => {
            const colour = hue(HUES[flask.gas]);
            const chosen = flask.gas === setup.gas;
            const on = (tC: number) => y(flask.slope * (tC - flask.read_zero_c));
            const end = Math.max(LINES.low, flask.read_zero_c);
            const width = chosen ? 3 : 1.8;
            return (
              <g key={flask.gas}>
                <line
                  x1={x(end)}
                  y1={on(end)}
                  x2={x(0)}
                  y2={on(0)}
                  stroke={colour}
                  strokeWidth={width}
                  strokeDasharray="6 4"
                />
                <line
                  x1={x(0)}
                  y1={on(0)}
                  x2={x(setup.hot_c)}
                  y2={on(setup.hot_c)}
                  stroke={colour}
                  strokeWidth={width}
                />
                {flask.readings.map(([tC, bar]) => (
                  <circle key={tC} cx={x(tC)} cy={y(bar)} r={chosen ? 3.4 : 2.6} fill={colour} />
                ))}
              </g>
            );
          })}
          <circle
            data-testid="now"
            cx={x(lookC)}
            cy={y(now.pressure_bar)}
            r={6.5}
            fill="none"
            stroke="currentColor"
            strokeWidth={2.5}
          />
          <Keys from={60} />
        </>
      )}
    />
  );
}

/** The degrees between two ticks around the zero; the scale reaches two and a half such steps to either side. */
const STEPS_C = [1, 2, 5, 10, 20, 50, 100, 200];

/** The same zeros close up: where each line read ends, how far luck takes it, and where the gas's own line ends. */
export function ZeroChart({ shown }: { shown: readonly Flask[] }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const farthest = Math.max(
    ...shown.flatMap((f) => [Math.abs(f.read_zero_c - ZERO_C) + f.spread_c, f.line_zero_c - ZERO_C]),
  );
  const step = STEPS_C.find((degrees) => farthest <= 2.4 * degrees) ?? STEPS_C[STEPS_C.length - 1];
  const box = { height: 146, left: 40, top: 10 };
  return (
    <Chart
      label={t("experiments.gasthermometer.view_zeros")}
      box={box}
      across={{
        low: ZERO_C - 2.5 * step,
        high: ZERO_C + 2.5 * step,
        ticks: [-2, -1, 0, 1, 2].map((k) => -273 + k * step),
      }}
      names={{ across: t("experiments.gasthermometer.chart.axis_t") }}
      draw={(x, _y, base) => (
        <>
          <ZeroLine x={x(ZERO_C)} top={box.top} base={base} />
          {shown.map((flask, k) => {
            const row = 26 + 30 * k;
            const colour = hue(HUES[flask.gas]);
            return (
              <g key={flask.gas}>
                <Words x={8} y={row + 4}>
                  {FORMULAS[flask.gas]}
                </Words>
                <line
                  x1={x(flask.read_zero_c - flask.spread_c)}
                  y1={row}
                  x2={x(flask.read_zero_c + flask.spread_c)}
                  y2={row}
                  stroke={colour}
                  strokeWidth={3}
                  strokeOpacity={0.6}
                />
                <circle data-testid={`read-${flask.gas}`} cx={x(flask.read_zero_c)} cy={row} r={5} fill={colour} />
                <line
                  x1={x(flask.line_zero_c)}
                  y1={row - 10}
                  x2={x(flask.line_zero_c)}
                  y2={row + 10}
                  stroke="currentColor"
                  strokeWidth={2.5}
                />
              </g>
            );
          })}
        </>
      )}
    />
  );
}

/** The thinner the gas, the nearer its line's end to −273.15 °C: the page's rule, Chappuis' three values it rests on, and
 *  Regnault's older ones. */
export const ThinChart = memo(function ThinChart() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const zeroOf = (gas: Gas, bar: number) => -1 / coefficient(gas, bar);
  const chappuis = MEASURED_MM * MMHG_BAR;
  const box = { height: 226, left: 40, top: 26 };
  const fills = Array.from({ length: 21 }, (_, k) => (k * FILL_BAR[1]) / 20);
  return (
    <Chart
      label={t("experiments.gasthermometer.view_thin")}
      box={box}
      across={{ low: 0, high: FILL_BAR[1], ticks: [0, 1, 2, 3, 4, 5] }}
      up={{ low: -275, high: -255, ticks: [-275, -270, -265, -260, -255] }}
      names={{ across: t("experiments.gasthermometer.chart.axis_fill"), up: "°C" }}
      draw={(x, y) => (
        <>
          <line x1={box.left} y1={y(ZERO_C)} x2={RIGHT} y2={y(ZERO_C)} stroke="currentColor" strokeDasharray="4 4" />
          {GASES.map((gas) => (
            <g key={gas}>
              <polyline
                points={fills.map((bar) => `${x(bar).toFixed(1)},${y(zeroOf(gas, bar)).toFixed(1)}`).join(" ")}
                fill="none"
                stroke={hue(HUES[gas])}
                strokeWidth={2.4}
              />
              <circle cx={x(chappuis)} cy={y(zeroOf(gas, chappuis))} r={4.5} fill={hue(HUES[gas])} />
            </g>
          ))}
          {REGNAULT.map(([gas, mm, beta]) => (
            <circle
              key={`${gas} ${mm}`}
              cx={x(mm * MMHG_BAR)}
              cy={y(-1 / beta)}
              r={4}
              fill="none"
              stroke={hue(HUES[gas])}
              strokeWidth={2}
            />
          ))}
          <Keys from={60} />
        </>
      )}
    />
  );
});
