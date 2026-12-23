/**
 * The drawings of the gears' page: `PairView`, `CloseView`, `PaceChart`, `StringView`.
 *
 * Apart from `gears-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `gears-sections.tsx` the
 * text below it, and this file the drawings. Every circle, tooth, contact and
 * speed drawn is the port's (`simulate/gears.ts`), in millimetres, the first
 * axis at the origin and the second to its right.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  ADDENDUM,
  baseMm,
  figures,
  MODULE_MM,
  PEG,
  pegLean,
  pitchMm,
  PRESSURE,
  reachMm,
  tooth,
  type GearFigures,
  type Pair,
} from "./simulate/gears";
import { STAGE, VIEW_FRAME } from "./stage";

const FIRST_HUE = 2;
const SECOND_HUE = 4;
const PUSH_HUE = 1;
/** Half a peg's thickness, and how far below the pitch circle the rim of a wheel with pegs ends. */
const PEG_R = (PEG * MODULE_MM) / 2;
const RIM = 0.72 * MODULE_MM;

const point = (radius: number, angle: number) =>
  `${(radius * Math.cos(angle)).toFixed(3)},${(radius * Math.sin(angle)).toFixed(3)}`;

/** One tooth's outline, closed at its foot, `turn` round the wheel from the first. */
const toothPoints = (teeth: number, turn: number) => tooth(teeth).map(([radius, angle]) => point(radius, angle + turn));

/**
 * A wheel in its own place, its pushing flank or peg at angle naught as the
 * port gives it: the second wheel is the same drawing turned by half a turn.
 * One tooth is filled darker, so a turn can be counted.
 */
function Wheel({ pair, second, hue }: { pair: Pair; second: boolean; hue: string }) {
  const teeth = second ? pair.teeth_2 : pair.teeth_1;
  const lean = pegLean(pair);
  const step = (2 * Math.PI) / teeth;
  // Backwards round the wheel, as each tooth runs from its pushing flank to the one behind it.
  const outline = useMemo(
    () => Array.from({ length: teeth }, (_, k) => toothPoints(teeth, (-k * 2 * Math.PI) / teeth).join(" ")).join(" "),
    [teeth],
  );
  const line = { stroke: hue, strokeWidth: 1.4, vectorEffect: "non-scaling-stroke" as const };
  if (pair.flank === "involute") {
    return (
      <g>
        <polygon points={outline} fill={hue} fillOpacity={0.22} {...line} />
        <polygon points={toothPoints(teeth, 0).join(" ")} fill={hue} />
      </g>
    );
  }
  return (
    <g>
      <circle r={pitchMm(teeth) - RIM} fill={hue} fillOpacity={0.22} {...line} />
      {Array.from({ length: teeth }, (_, k) => (
        <circle
          key={k}
          cx={pitchMm(teeth) * Math.cos(k * step - lean)}
          cy={pitchMm(teeth) * Math.sin(k * step - lean)}
          r={PEG_R}
          fill={hue}
          fillOpacity={k === 0 ? 1 : 0.35}
          {...line}
        />
      ))}
    </g>
  );
}

/** Both wheels as they stand, in millimetres, y upwards. */
function Wheels({ pair, shown }: { pair: Pair; shown: GearFigures }) {
  const hue = useChartHue();
  const degrees = (passed: number, teeth: number) => ((passed % teeth) * 360) / teeth;
  const axis = pitchMm(pair.teeth_1) + pitchMm(pair.teeth_2);
  return (
    <>
      <g transform={`rotate(${degrees(pair.passed, pair.teeth_1)})`}>
        <Wheel pair={pair} second={false} hue={hue(FIRST_HUE)} />
      </g>
      <g transform={`translate(${axis},0) rotate(180) rotate(${-degrees(shown.driven, pair.teeth_2)})`}>
        <Wheel pair={pair} second hue={hue(SECOND_HUE)} />
      </g>
    </>
  );
}

/** The whole pair's frame, in its own units. */
const FRAME = { width: 560, height: 300, margin: 10 };

/** The two wheels turning, the first on the left, each with its number of teeth at its axis. */
export function PairView({ pair, shown }: { pair: Pair; shown: GearFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const r1 = pitchMm(pair.teeth_1);
  const r2 = pitchMm(pair.teeth_2);
  const tip = ADDENDUM * MODULE_MM;
  const wide = 2 * (r1 + r2 + tip);
  const high = 2 * (Math.max(r1, r2) + tip);
  const scale = Math.min((FRAME.width - 2 * FRAME.margin) / wide, (FRAME.height - 2 * FRAME.margin) / high);
  const x1 = FRAME.width / 2 - (scale * wide) / 2 + scale * (r1 + tip);
  const x2 = x1 + scale * (r1 + r2);
  const y = FRAME.height / 2;
  return (
    <svg
      viewBox={`0 0 ${FRAME.width} ${FRAME.height}`}
      role="img"
      aria-label={t("experiments.gears.view_pair")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g transform={`translate(${x1.toFixed(2)},${y}) scale(${scale.toFixed(5)},${(-scale).toFixed(5)})`}>
        <Wheels pair={pair} shown={shown} />
      </g>
      {[
        { x: x1, teeth: pair.teeth_1 },
        { x: x2, teeth: pair.teeth_2 },
      ].map(({ x, teeth }, k) => (
        <text key={k} x={x} y={y + 9} fontSize={26} fontWeight={600} textAnchor="middle" className="fill-current">
          {formatNumber(teeth, 0, locale)}
        </text>
      ))}
    </svg>
  );
}

/** Which way the teeth push: the curved ones along their one line, a peg from the crossing through the
 *  contact, or, where the two coincide, as two pegs lean whose push runs through the pitch point. */
function pushDirection(pair: Pair, shown: GearFigures): [number, number] {
  if (pair.flank === "involute") return [Math.sin(PRESSURE), Math.cos(PRESSURE)];
  const [dx, dy] = [shown.contacts[0].x_mm - shown.crossing_mm, shown.contacts[0].y_mm];
  const far = Math.hypot(dx, dy);
  const lean = pegLean(pair) / 2;
  return far < 1e-6 ? [Math.sin(lean), Math.cos(lean)] : [dx / far, dy / far];
}

/** The close-up's frame, in its own units: a millimetre is ten of them, the pitch point in the middle. */
const CLOSE = { width: 480, height: 300, scale: 10 };

/**
 * The teeth where they meet, ten times larger: each contact a dot, the line
 * along which they push, and where it crosses the line between the axes (a
 * ring), beside the mark of the place that would give the average speed.
 */
export function CloseView({ pair, shown }: { pair: Pair; shown: GearFigures }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const r1 = pitchMm(pair.teeth_1);
  const px = (x: number) => CLOSE.width / 2 + (x - r1) * CLOSE.scale;
  const py = (y: number) => CLOSE.height / 2 - y * CLOSE.scale;
  const along = pushDirection(pair, shown);
  const far = 40;
  return (
    <svg
      viewBox={`0 0 ${CLOSE.width} ${CLOSE.height}`}
      role="img"
      aria-label={t("experiments.gears.view_close")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g transform={`translate(${px(0)},${py(0)}) scale(${CLOSE.scale},${-CLOSE.scale})`}>
        <Wheels pair={pair} shown={shown} />
      </g>
      <line x1={0} y1={py(0)} x2={CLOSE.width} y2={py(0)} stroke="currentColor" strokeOpacity={0.6} />
      <line x1={px(r1)} y1={py(0) - 12} x2={px(r1)} y2={py(0) + 12} stroke="currentColor" strokeWidth={2} />
      <line
        x1={px(shown.crossing_mm - far * along[0])}
        y1={py(-far * along[1])}
        x2={px(shown.crossing_mm + far * along[0])}
        y2={py(far * along[1])}
        stroke={hue(PUSH_HUE)}
        strokeWidth={2.5}
        strokeDasharray="9 5"
      />
      <circle
        cx={px(shown.crossing_mm)}
        cy={py(0)}
        r={9}
        fill="none"
        stroke={hue(PUSH_HUE)}
        strokeWidth={3}
        data-testid="crossing"
      />
      {shown.contacts.map((c, k) => (
        <circle
          key={k}
          cx={px(c.x_mm)}
          cy={py(c.y_mm)}
          r={6}
          fill={hue(PUSH_HUE)}
          stroke="var(--bg-surface-2)"
          strokeWidth={1.5}
          data-testid="contact"
        />
      ))}
    </svg>
  );
}

/** The chart's frame, in its own units: two teeth across, the speed from 92 to 108 % up. */
const CHART = { width: 360, height: 190, left: 44, right: 348, top: 26, base: 158, low: 0.92, high: 1.08 };
const TEETH_SHOWN = 2;
const SAMPLES = 160;

/** The second wheel's speed over two teeth, curved and pegs, the chosen one strong, and where it stands now. */
export function PaceChart({ pair, shown }: { pair: Pair; shown: GearFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { teeth_1, teeth_2 } = pair;
  const x = (passed: number) => CHART.left + (passed / TEETH_SHOWN) * (CHART.right - CHART.left);
  const y = (pace: number) => CHART.base - ((pace - CHART.low) / (CHART.high - CHART.low)) * (CHART.base - CHART.top);
  const pegs = useMemo(
    () =>
      Array.from({ length: SAMPLES + 1 }, (_, i) => {
        const passed = (i * TEETH_SHOWN) / SAMPLES;
        return [passed, figures({ teeth_1, teeth_2, flank: "pegs", passed }).pace];
      }),
    [teeth_1, teeth_2],
  );
  const curved = pair.flank === "involute";
  const percent = (v: number) => `${formatNumber(100 * v, 0, locale)} %`;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.gears.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {[0.95, 1, 1.05].map((v) => (
        <g key={v}>
          <line x1={CHART.left} y1={y(v)} x2={CHART.right} y2={y(v)} stroke="currentColor" strokeOpacity={0.2} />
          <text x={CHART.left - 5} y={y(v) + 4} fontSize={11} textAnchor="end" className="fill-current">
            {percent(v)}
          </text>
        </g>
      ))}
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <polyline
        points={pegs.map(([passed, pace]) => `${x(passed).toFixed(1)},${y(pace).toFixed(1)}`).join(" ")}
        fill="none"
        stroke={hue(SECOND_HUE)}
        strokeOpacity={curved ? 0.45 : 1}
        strokeWidth={curved ? 1.5 : 2.5}
      />
      <line
        x1={CHART.left}
        y1={y(1)}
        x2={CHART.right}
        y2={y(1)}
        stroke={hue(FIRST_HUE)}
        strokeOpacity={curved ? 1 : 0.45}
        strokeWidth={curved ? 2.5 : 1.5}
      />
      <circle
        cx={x(pair.passed % TEETH_SHOWN)}
        cy={y(shown.pace)}
        r={5}
        fill={hue(curved ? FIRST_HUE : SECOND_HUE)}
        stroke="var(--bg-surface-2)"
      />
      <text x={6} y={15} fontSize={11} className="fill-current">
        {t("experiments.gears.chart.axis")}
      </text>
      {[0, 1, 2].map((n) => (
        <text key={n} x={x(n)} y={CHART.base + 14} fontSize={11} textAnchor="middle" className="fill-current">
          {formatNumber(n, 0, locale)}
        </text>
      ))}
      <text
        x={(CHART.left + CHART.right) / 2}
        y={CHART.height - 4}
        fontSize={11}
        textAnchor="middle"
        className="fill-current"
      >
        {t("experiments.gears.chart.x")}
      </text>
    </svg>
  );
}

/** The trick's frame: millimetres times `scale`, the pitch point `up` millimetres below the middle. */
const STRING = { width: 400, height: 260, scale: 6, up: 6 };

/** The first wheel's pushing flank as a line, its contact `s` along the string from the pitch point. */
function flankAt(teeth: number, s: number): string {
  const turned = s / baseMm(teeth);
  const front = tooth(teeth);
  return front
    .slice(1, front.length / 2)
    .map(([radius, angle]) => point(radius, angle + turned))
    .join(" ");
}

/**
 * The string behind the curve: the two base circles, a taut thread that leaves
 * the one and runs onto the other as a crossed belt does, and a knot in it at
 * three moments with the first wheel's flank through it.
 */
export function StringView({ pair }: { pair: Pair }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { teeth_1, teeth_2 } = pair;
  const r1 = pitchMm(teeth_1);
  const axis = r1 + pitchMm(teeth_2);
  const along = (s: number): [number, number] => [r1 + s * Math.sin(PRESSURE), s * Math.cos(PRESSURE)];
  const [start, end] = [along(-r1 * Math.sin(PRESSURE)), along(pitchMm(teeth_2) * Math.sin(PRESSURE))];
  const knots = [-0.9 * reachMm(teeth_2), 0, 0.9 * reachMm(teeth_1)];
  const thin = { vectorEffect: "non-scaling-stroke" as const, fill: "none" };
  return (
    <svg
      viewBox={`0 0 ${STRING.width} ${STRING.height}`}
      role="img"
      aria-label={t("experiments.gears.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g
        transform={`translate(${STRING.width / 2 - r1 * STRING.scale},${STRING.height / 2 + STRING.up * STRING.scale}) scale(${STRING.scale},${-STRING.scale})`}
      >
        <circle r={baseMm(teeth_1)} stroke={hue(FIRST_HUE)} strokeWidth={2} {...thin} />
        <circle cx={axis} r={baseMm(teeth_2)} stroke={hue(SECOND_HUE)} strokeWidth={2} {...thin} />
        <line x1={0} y1={0} x2={axis} y2={0} stroke="currentColor" strokeOpacity={0.5} {...thin} />
        <line x1={start[0]} y1={start[1]} x2={end[0]} y2={end[1]} stroke={hue(PUSH_HUE)} strokeWidth={3} {...thin} />
        {knots.map((s) => (
          <g key={s}>
            <polyline points={flankAt(teeth_1, s)} stroke={hue(FIRST_HUE)} strokeWidth={3} {...thin} />
            <circle cx={along(s)[0]} cy={along(s)[1]} r={0.9} fill={hue(PUSH_HUE)} />
          </g>
        ))}
      </g>
    </svg>
  );
}
