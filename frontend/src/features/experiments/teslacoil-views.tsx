/**
 * The drawings of the page of the coil that throws sparks: `CoilView`, `VoltCharts`, `TuningView`.
 *
 * Apart from `teslacoil-page.tsx` from the first line (the size limits): the page holds the state and the play,
 * `teslacoil-sections.tsx` the text below it. Every number drawn is the port's (`simulate/teslacoil.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { SPAN_US, STEPS, TUNINGS_PCT, figures, type Build, type CoilFigures, type CoilRun } from "./simulate/teslacoil";
import { STAGE, VIEW_FRAME } from "./stage";

const FIRST_HUE = 1;
const SECOND_HUE = 2;
const HEAT_HUE = 3;

/** The moment of the run nearest to `clock`. */
const indexAt = (clock: number) => Math.min(STEPS, Math.max(0, Math.round((clock / SPAN_US) * STEPS)));
/** The sparks are lit by the highest voltage of the last half swing, so they stand still and do not flicker. */
const LOOK_BACK = 24;

const SCENE = { width: 460, height: 266, ball: { x: 225, y: 70, r: 22 }, foot: 214 };
/** The sparks from the ball: zigzags round it, each point its angle and its distance in the ball's radii. */
const SPARKS = [-172, -138, -104, -70, -36, -6].map((angle, i) =>
  [
    [0, 1.05],
    [9, 1.45],
    [-7, 1.85],
    [6, 2.2],
    [-2, i % 2 === 0 ? 2.75 : 2.5],
  ].map(([aside, far]) => {
    const w = ((angle + aside) * Math.PI) / 180;
    const { x, y, r } = SCENE.ball;
    return `${(x + far * r * Math.cos(w)).toFixed(1)},${(y + far * r * Math.sin(w)).toFixed(1)}`;
  }),
);

/** The tall coil with its ball, the second circuit. */
function TallCoil({ lit, sparks }: { lit: number; sparks: boolean }) {
  const hue = useChartHue();
  const { ball, foot } = SCENE;
  return (
    <g>
      <circle cx={ball.x} cy={ball.y} r={ball.r + 9} fill={hue(SECOND_HUE)} opacity={0.45 * lit} />
      {sparks &&
        SPARKS.map((points) => (
          <polyline
            key={points[0]}
            points={points.join(" ")}
            fill="none"
            stroke={hue(SECOND_HUE)}
            strokeWidth={2.2}
            strokeLinejoin="round"
          />
        ))}
      <rect
        x={ball.x - 18}
        y={ball.y + ball.r}
        width={36}
        height={foot - ball.y - ball.r}
        style={{ fill: "var(--bg-surface-2)" }}
        stroke="currentColor"
      />
      {Array.from({ length: 29 }, (_, i) => (
        <line
          key={i}
          x1={ball.x - 18}
          x2={ball.x + 18}
          y1={ball.y + ball.r + 4 + i * 4}
          y2={ball.y + ball.r + 2 + i * 4}
          stroke={hue(SECOND_HUE)}
          strokeWidth={1.6}
        />
      ))}
      <circle
        cx={ball.x}
        cy={ball.y}
        r={ball.r}
        style={{ fill: "var(--bg-surface-2)" }}
        stroke="currentColor"
        strokeWidth={2}
      />
      <text x={ball.x} y={ball.y + 5} fontSize={14} textAnchor="middle" className="fill-current">
        C₂
      </text>
      {/* The coil's foot is earthed. */}
      <path
        d={`M${ball.x},${foot} V247 M${ball.x - 11},247 h22 M${ball.x - 7},252 h14 M${ball.x - 3},257 h6`}
        stroke="currentColor"
        fill="none"
        strokeWidth={1.5}
      />
    </g>
  );
}

/** The first circuit: the capacitor with its charge, the spark gap, the few turns round the tall coil's foot. */
function FirstCircuit({ charge }: { charge: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { ball, foot } = SCENE;
  const sign = Math.abs(charge) < 0.03 ? ["", ""] : charge > 0 ? ["+", "−"] : ["−", "+"];
  return (
    <g>
      <g fill="none" stroke="currentColor" strokeWidth={2}>
        <path d={`M50,162 V130 H101 M123,130 H165 V${foot}`} />
        <path d={`M50,176 V238 H196 V${foot + 9}`} />
      </g>
      {[60, 50, 40].map((r) => (
        <ellipse key={r} cx={ball.x} cy={foot} rx={r} ry={r / 6} fill="none" stroke={hue(FIRST_HUE)} strokeWidth={3} />
      ))}
      <g fill={hue(FIRST_HUE)}>
        <rect x={28} y={160} width={44} height={5} opacity={0.35 + 0.65 * Math.min(1, Math.abs(charge))} />
        <rect x={28} y={173} width={44} height={5} opacity={0.35 + 0.65 * Math.min(1, Math.abs(charge))} />
      </g>
      <circle cx={101} cy={130} r={4.5} fill="currentColor" />
      <circle cx={123} cy={130} r={4.5} fill="currentColor" />
      <path d="M105,130 l4,-4 l3,7 l3,-6 l4,3" fill="none" stroke={hue(SECOND_HUE)} strokeWidth={2.2} />
      <g fontSize={14} className="fill-current">
        <text x={18} y={158} textAnchor="middle">
          {sign[0]}
        </text>
        <text x={18} y={190} textAnchor="middle">
          {sign[1]}
        </text>
        <text x={80} y={174}>
          C₁
        </text>
        <text x={143} y={202}>
          L₁
        </text>
        <text x={250} y={186}>
          L₂
        </text>
        <text x={112} y={113} fontSize={13} textAnchor="middle">
          {t("experiments.teslacoil.scene.gap")}
        </text>
      </g>
    </g>
  );
}

const BARS = { base: 214, tall: 144, width: 26, at: [336, 382, 428] };

/** Where the energy is: below, above, gone as heat; the three together always 100 %. */
function EnergyBars({ first, second }: { first: number; second: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  // The shared field counts half to each circuit, so a circuit's own part may dip a little below naught.
  const [below, above] = first < 0 ? [0, first + second] : second < 0 ? [first + second, 0] : [first, second];
  const bars = [
    { key: "below", share: below, colour: hue(FIRST_HUE) },
    { key: "above", share: above, colour: hue(SECOND_HUE) },
    { key: "heat", share: Math.max(0, 1 - first - second), colour: hue(HEAT_HUE) },
  ];
  return (
    <g fontSize={13} className="fill-current">
      <text x={BARS.at[1]} y={36} textAnchor="middle">
        {t("experiments.teslacoil.scene.energy")}
      </text>
      <line x1={316} x2={448} y1={BARS.base} y2={BARS.base} stroke="currentColor" />
      {bars.map((bar, i) => (
        <g key={bar.key}>
          <rect
            x={BARS.at[i] - BARS.width / 2}
            y={BARS.base - bar.share * BARS.tall}
            width={BARS.width}
            height={bar.share * BARS.tall}
            fill={bar.colour}
          />
          <text x={BARS.at[i]} y={BARS.base - bar.share * BARS.tall - 5} textAnchor="middle">
            {`${formatNumber(100 * bar.share, 0, locale)} %`}
          </text>
          <text x={BARS.at[i]} y={BARS.base + 17} textAnchor="middle">
            {t(`experiments.teslacoil.scene.${bar.key}`)}
          </text>
        </g>
      ))}
    </g>
  );
}

/** The coil at the moment `clock`, microseconds after the spark in the gap. */
export function CoilView({
  build,
  shown,
  run,
  clock,
}: {
  build: Build;
  shown: CoilFigures;
  run: CoilRun;
  clock: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const at = indexAt(clock);
  const lately = run.second_kv.slice(Math.max(0, at - LOOK_BACK), at + 1).reduce((m, v) => Math.max(m, Math.abs(v)), 0);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.teslacoil.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <TallCoil lit={Math.min(1, lately / shown.ideal_kv)} sparks={lately > shown.breaks_kv} />
      <FirstCircuit charge={run.first_kv[at] / build.volts_kv} />
      <EnergyBars first={run.first_share[at]} second={run.second_share[at]} />
      <g fontSize={15} fontWeight={600} className="fill-current">
        <text x={50} y={258} textAnchor="middle">
          {`${formatNumber(run.first_kv[at], 1, locale)} kV`}
        </text>
        <text x={247} y={152}>
          {`${formatNumber(run.second_kv[at], 0, locale)} kV`}
        </text>
      </g>
    </svg>
  );
}

/** Two charts one above the other on one time axis, in their own units. */
const CHART = { width: 340, height: 262, left: 44, right: 328, first: 62, second: 178, half: 42 };

/** The largest of 1, 2, 5, 10, 20 … that is no larger than `most`. */
function roundBelow(most: number): number {
  const ten = 10 ** Math.floor(Math.log10(most));
  return ten * (most >= 5 * ten ? 5 : most >= 2 * ten ? 2 : 1);
}

/** Both voltages over the run: the first circuit's dies away as the second's grows, and the other way round. */
export function VoltCharts({
  build,
  shown,
  run,
  clock,
}: {
  build: Build;
  shown: CoilFigures;
  run: CoilRun;
  clock: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.teslacoil.chart.${key}`);
  const x = (us: number) => CHART.left + (us / SPAN_US) * (CHART.right - CHART.left);
  const lines = useMemo(() => {
    const path = (values: number[], middle: number, most: number) =>
      values
        .map((v, i) => {
          const at = CHART.left + (i / STEPS) * (CHART.right - CHART.left);
          return `${at.toFixed(1)},${(middle - (v / most) * CHART.half).toFixed(1)}`;
        })
        .join(" ");
    return [
      path(run.first_kv, CHART.first, build.volts_kv),
      path(run.second_kv, CHART.second, shown.ideal_kv),
    ] as const;
  }, [run, build.volts_kv, shown.ideal_kv]);
  const at = indexAt(clock);
  const panels = [
    { key: "first", middle: CHART.first, most: build.volts_kv, now: run.first_kv[at], hue: FIRST_HUE, line: lines[0] },
    {
      key: "second",
      middle: CHART.second,
      most: shown.ideal_kv,
      now: run.second_kv[at],
      hue: SECOND_HUE,
      line: lines[1],
    },
  ];
  const breaks = (shown.breaks_kv / shown.ideal_kv) * CHART.half;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.teslacoil.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {panels.map((panel) => {
        const tick = roundBelow(panel.most);
        return (
          <g key={panel.key}>
            <text x={CHART.left} y={panel.middle - CHART.half - 6} fontSize={11} className="fill-current">
              {c(panel.key)}
            </text>
            <line x1={CHART.left} x2={CHART.right} y1={panel.middle} y2={panel.middle} stroke="currentColor" />
            <line
              x1={CHART.left}
              x2={CHART.left}
              y1={panel.middle - CHART.half}
              y2={panel.middle + CHART.half}
              stroke="currentColor"
            />
            {[tick, 0, -tick].map((volts) => (
              <text
                key={volts}
                x={CHART.left - 5}
                y={panel.middle - (volts / panel.most) * CHART.half + 3.5}
                fontSize={10}
                textAnchor="end"
                className="fill-current"
              >
                {formatNumber(volts, 0, locale)}
              </text>
            ))}
            <polyline points={panel.line} fill="none" stroke={hue(panel.hue)} strokeWidth={1.4} />
            {panel.key === "second" &&
              breaks < CHART.half &&
              [-breaks, breaks].map((far) => (
                <line
                  key={far}
                  x1={CHART.left}
                  x2={CHART.right}
                  y1={panel.middle + far}
                  y2={panel.middle + far}
                  stroke="currentColor"
                  strokeDasharray="4 3"
                />
              ))}
            <circle
              cx={x((at / STEPS) * SPAN_US)}
              cy={panel.middle - (panel.now / panel.most) * CHART.half}
              r={4}
              fill={hue(panel.hue)}
              stroke="currentColor"
            />
          </g>
        );
      })}
      {[0, 20, 40, 60, 80, 100, 120].map((us) => (
        <text
          key={us}
          x={x(us)}
          y={CHART.second + CHART.half + 15}
          fontSize={10}
          textAnchor="middle"
          className="fill-current"
        >
          {us}
        </text>
      ))}
      <text x={CHART.right} y={CHART.second + CHART.half + 32} fontSize={11} textAnchor="end" className="fill-current">
        {c("time")}
      </text>
    </svg>
  );
}

const TUNING = { width: 330, height: 196, left: 40, right: 316, top: 34, base: 156 };
const POINTS = 120;
const CURVES = [
  { coupling: 0.05, hue: FIRST_HUE, dash: "2 3" },
  { coupling: 0.1, hue: SECOND_HUE, dash: undefined },
  { coupling: 0.2, hue: HEAT_HUE, dash: "7 3" },
] as const;

/** How much of the ideal voltage is left when the first circuit swings too slowly or too fast, for three couplings. */
export function TuningView({ build }: { build: Build }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const [slow, fast] = TUNINGS_PCT;
  const x = (pct: number) => TUNING.left + ((pct - slow) / (fast - slow)) * (TUNING.right - TUNING.left);
  const y = (share: number) => TUNING.base - share * (TUNING.base - TUNING.top);
  return (
    <svg
      viewBox={`0 0 ${TUNING.width} ${TUNING.height}`}
      role="img"
      aria-label={t("experiments.teslacoil.view_tuning")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={TUNING.left} x2={TUNING.right} y1={TUNING.base} y2={TUNING.base} stroke="currentColor" />
      <line x1={TUNING.left} x2={TUNING.left} y1={TUNING.top} y2={TUNING.base} stroke="currentColor" />
      {CURVES.map((curve, i) => (
        <g key={curve.coupling}>
          <polyline
            points={Array.from({ length: POINTS + 1 }, (_, n) => {
              const tuning_pct = slow + ((fast - slow) * n) / POINTS;
              const { tuned_share } = figures({ ...build, coupling: curve.coupling, tuning_pct });
              return `${x(tuning_pct).toFixed(1)},${y(tuned_share).toFixed(1)}`;
            }).join(" ")}
            fill="none"
            stroke={hue(curve.hue)}
            strokeWidth={2.2}
            strokeDasharray={curve.dash}
          />
          <line
            x1={TUNING.left + i * 92}
            x2={TUNING.left + 20 + i * 92}
            y1={13}
            y2={13}
            stroke={hue(curve.hue)}
            strokeWidth={2.2}
            strokeDasharray={curve.dash}
          />
          <text x={TUNING.left + 25 + i * 92} y={17} fontSize={11} className="fill-current">
            {`k = ${formatNumber(curve.coupling, 2, locale)}`}
          </text>
        </g>
      ))}
      {[0, 50, 100].map((pct) => (
        <text
          key={pct}
          x={TUNING.left - 5}
          y={y(pct / 100) + 3.5}
          fontSize={10}
          textAnchor="end"
          className="fill-current"
        >
          {`${pct} %`}
        </text>
      ))}
      {[-30, -20, -10, 0, 10, 20, 30].map((pct) => (
        <text key={pct} x={x(pct)} y={TUNING.base + 14} fontSize={10} textAnchor="middle" className="fill-current">
          {`${pct > 0 ? "+" : ""}${formatNumber(pct, 0, locale)}`}
        </text>
      ))}
      <text x={TUNING.right} y={TUNING.base + 31} fontSize={11} textAnchor="end" className="fill-current">
        {t("experiments.teslacoil.trick.axis")}
      </text>
    </svg>
  );
}
