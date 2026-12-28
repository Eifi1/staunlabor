/**
 * The drawings of why ice is slippery: `SceneView`, `FrictionChart`, `PressureChart`.
 *
 * The page (`slipperyice-page.tsx`) holds the state and the play, `slipperyice-sections.tsx` the text below it, and this file the
 * drawings. Each view's own comment says what it shows. Every number drawn is the port's (`simulate/slipperyice.ts`).
 */

import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  GLASS_FRICTION,
  grooveFriction,
  hardnessMpa,
  meltingMpa,
  surfaceFriction,
  wayMm,
  type IceFigures,
  type Setup,
} from "./simulate/slipperyice";
import { STAGE, VIEW_FRAME } from "./stage";

const LAYER_HUE = 1;
const GROOVE_HUE = 2;
const BALL_HUE = 4;

/** The scene in its own units: where the ball starts, a millimetre, the ball drawn, the two lanes' surfaces, the ruler. */
const SCENE = { width: 360, height: 250, start: 42, mm: 13.5, ball: 13, ice: 64, glass: 170, deep: 38, ruler: 220 };
/** The molecules drawn: columns this far apart, rows under the surface. */
const COLUMN = 9;
const ROWS = [5, 14, 23, 32];
/** Twelve columns more on each side than the scene is wide: on a wide screen its frame is wider. */
const COLUMNS = Array.from({ length: 63 }, (_, i) => 9 + (i - 12) * COLUMN);
/** How far the loosest molecules stray, and how fast they tremble by the scene's clock, 1/s: about once a second as shown. */
const STRAY = 3.6;
const TREMBLE = 70;
const RULER_MM = [0, 5, 10, 15, 20];

/** Where a molecule of the top row stands off its place: the looser, the farther; each to a beat of its own. */
function strayOf(column: number, mobility: number, clock: number): { dx: number; dy: number } {
  const phase = column * 2.4;
  const reach = STRAY * mobility;
  return {
    dx: reach * Math.sin(phase + clock * TREMBLE),
    dy: -reach * Math.abs(Math.cos(phase * 1.7 + clock * TREMBLE)),
  };
}

/** One lane: its slab with the molecules in rows, the way slid, the ball with its push, and the way in figures. */
function Lane({
  y,
  name,
  way,
  mobility,
  grooved,
  clock,
}: {
  y: number;
  name: string;
  /** How far the ball has slid, mm. */
  way: number;
  /** How loose the top row is, 0 for glass. */
  mobility: number;
  grooved: boolean;
  clock: number | null;
}) {
  const locale = useLocale();
  const hue = useChartHue();
  const x = SCENE.start + way * SCENE.mm;
  return (
    <g>
      <rect x={-SCENE.width} y={y} width={3 * SCENE.width} height={SCENE.deep} fill="currentColor" fillOpacity={0.08} />
      {ROWS.map((row, r) =>
        COLUMNS.map((column, i) => {
          const loose = r === 0 && mobility > 0;
          const { dx, dy } = loose ? strayOf(i, mobility, clock ?? 0) : { dx: 0, dy: 0 };
          return (
            <circle
              key={`${row}-${column}`}
              cx={column + (r % 2 ? COLUMN / 2 : 0) + dx}
              cy={y + row + dy}
              r={2.2}
              fill={loose ? hue(LAYER_HUE) : "currentColor"}
              fillOpacity={loose ? 1 : 0.4}
            />
          );
        }),
      )}
      {way > 0 && (
        <line
          x1={SCENE.start}
          y1={y}
          x2={x}
          y2={y}
          stroke={hue(grooved ? GROOVE_HUE : BALL_HUE)}
          strokeWidth={grooved ? 5 : 2}
        />
      )}
      <circle cx={x} cy={y - SCENE.ball} r={SCENE.ball} fill={hue(BALL_HUE)} />
      {clock === null && (
        <path
          d={`M4,${y - SCENE.ball} H22 M16,${y - SCENE.ball - 5} L23,${y - SCENE.ball} L16,${y - SCENE.ball + 5}`}
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
        />
      )}
      <text x={8} y={y - 36} fontSize={13} className="fill-current">
        {name}
      </text>
      <text x={352} y={y - 36} fontSize={13} textAnchor="end" className="fill-current tabular-nums">
        {`${formatNumber(way, 1, locale)}\u00a0mm`}
      </text>
    </g>
  );
}

/**
 * Two lanes from the side, ice above and glass below, a ball on each after the same push, the way to scale on the ruler. The dots are
 * molecules, drawn far too large: the ice's top row strays from its places, the farther the more mobile it is; a thick line behind the
 * ball is the groove, where the groove is what brakes it.
 */
export function SceneView({ setup, shown, clock }: { setup: Setup; shown: IceFigures; clock: number | null }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.slipperyice.scene.${key}`, values);
  const seconds = clock ?? 0;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.slipperyice.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Lane
        y={SCENE.ice}
        name={s("ice", { c: formatNumber(setup.temperature_c, 1, locale) })}
        way={wayMm(shown.friction, seconds)}
        mobility={shown.mobility}
        grooved={shown.groove > shown.surface}
        clock={clock}
      />
      <Lane
        y={SCENE.glass}
        name={s("glass")}
        way={wayMm(GLASS_FRICTION, seconds)}
        mobility={0}
        grooved={false}
        clock={clock}
      />
      <path
        d={`M${SCENE.start},${SCENE.ruler} H${SCENE.start + 22 * SCENE.mm}`}
        stroke="currentColor"
        strokeOpacity={0.6}
      />
      {RULER_MM.map((mm) => (
        <g key={mm}>
          <line
            x1={SCENE.start + mm * SCENE.mm}
            y1={SCENE.ruler}
            x2={SCENE.start + mm * SCENE.mm}
            y2={SCENE.ruler + 5}
            stroke="currentColor"
          />
          <text
            x={SCENE.start + mm * SCENE.mm}
            y={SCENE.ruler + 19}
            fontSize={11}
            textAnchor="middle"
            className="fill-current"
          >
            {mm}
          </text>
        </g>
      ))}
      <text x={352} y={SCENE.ruler + 19} fontSize={11} textAnchor="end" className="fill-current">
        mm
      </text>
    </svg>
  );
}

/** The charts' frame, in their own units. */
const CHART = { width: 340, height: 222, left: 42, right: 328, top: 24, base: 180 };

function ChartFrame({
  label,
  yName,
  xMarks,
  yMarks,
  x,
  y,
  digits,
  children,
}: {
  label: string;
  yName: string;
  xMarks: readonly number[];
  yMarks: readonly number[];
  x: (c: number) => number;
  y: (v: number) => number;
  digits: (v: number) => number;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={label}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path d={`M${CHART.left},${CHART.top} V${CHART.base} H${CHART.right}`} fill="none" stroke="currentColor" />
      {yMarks.map((v) => (
        <g key={v}>
          <line x1={CHART.left - 3} y1={y(v)} x2={CHART.left} y2={y(v)} stroke="currentColor" />
          <text x={CHART.left - 7} y={y(v) + 3.5} fontSize={10} textAnchor="end" className="fill-current">
            {formatNumber(v, digits(v), locale)}
          </text>
        </g>
      ))}
      {xMarks.map((c) => (
        <g key={c}>
          <line x1={x(c)} y1={CHART.base} x2={x(c)} y2={CHART.base + 3} stroke="currentColor" />
          <text x={x(c)} y={CHART.base + 14} fontSize={10} textAnchor="middle" className="fill-current">
            {formatNumber(c, 0, locale)}
          </text>
        </g>
      ))}
      <text x={6} y={13} fontSize={10} className="fill-current">
        {yName}
      </text>
      <text x={CHART.right} y={CHART.base + 31} fontSize={10} textAnchor="end" className="fill-current">
        {t("experiments.slipperyice.chart.axis_c")}
      </text>
      {children}
    </svg>
  );
}

const line = (points: readonly (readonly [number, number])[]) =>
  points.map(([px, py]) => `${px.toFixed(1)},${py.toFixed(1)}`).join(" ");

/** The friction's scale, logarithmic, and the temperatures the curves are drawn at: close together near the melting point. */
const FRICTION_RANGE = { low: 0.004, high: 1 };
const FRICTION_MARKS = [0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1];
const DRAWN_C = [
  ...Array.from({ length: 49 }, (_, i) => -100 + 2 * i),
  ...Array.from({ length: 18 }, (_, i) => -(20 - i) / 10),
];
/** What Weber and others measured with the steel ball: the friction at −100 and at −7 °C. */
const MEASURED = [
  [-100, 0.5],
  [-7, 0.01],
] as const;

/** Whether this is the ball of the measurements, whose two points are drawn. */
const isSteelBall = (setup: Setup) => Math.abs(setup.radius_mm - 2.4) < 1e-6 && Math.abs(setup.load_n - 1) < 1e-6;

/**
 * The friction over the temperature, on a logarithmic scale: the loose layer's curve falling, the groove's rising, broad behind them the
 * larger of the two, which counts; dashed the glass, a dot the reader's ice, and for the steel ball squares, what was measured.
 */
export function FrictionChart({ setup, shown }: { setup: Setup; shown: IceFigures }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const span = Math.log(FRICTION_RANGE.high / FRICTION_RANGE.low);
  const x = (c: number) => CHART.left + ((c + 100) / 100) * (CHART.right - CHART.left);
  const y = (mu: number) => CHART.base - (Math.log(mu / FRICTION_RANGE.low) / span) * (CHART.base - CHART.top);
  const surface = DRAWN_C.map((c) => [c, surfaceFriction(c)] as const);
  const groove = DRAWN_C.map((c) => [c, grooveFriction({ ...setup, temperature_c: c })] as const);
  const larger = surface.map(([c, mu], i) => [c, Math.max(mu, groove[i][1])] as const);
  const drawn = (curve: readonly (readonly [number, number])[]) => line(curve.map(([c, mu]) => [x(c), y(mu)] as const));
  const g = (key: string) => t(`experiments.slipperyice.chart.${key}`);
  return (
    <ChartFrame
      label={t("experiments.slipperyice.view_chart")}
      yName={g("axis_mu")}
      xMarks={[-100, -80, -60, -40, -20, 0]}
      yMarks={FRICTION_MARKS}
      x={x}
      y={y}
      digits={(v) => (v < 0.1 ? 2 : v < 1 ? 1 : 0)}
    >
      <polyline points={drawn(larger)} fill="none" stroke="currentColor" strokeOpacity={0.25} strokeWidth={9} />
      <polyline points={drawn(surface)} fill="none" stroke={hue(LAYER_HUE)} strokeWidth={2} />
      <polyline points={drawn(groove)} fill="none" stroke={hue(GROOVE_HUE)} strokeWidth={2} />
      <line
        x1={CHART.left}
        y1={y(GLASS_FRICTION)}
        x2={CHART.right}
        y2={y(GLASS_FRICTION)}
        stroke="currentColor"
        strokeDasharray="4 3"
      />
      <text x={CHART.right - 14} y={y(GLASS_FRICTION) - 4} fontSize={10} textAnchor="end" className="fill-current">
        {g("glass")}
      </text>
      {isSteelBall(setup) &&
        MEASURED.map(([c, mu]) => (
          <rect
            key={c}
            x={x(c) - 4}
            y={y(mu) - 4}
            width={8}
            height={8}
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
          />
        ))}
      <circle cx={x(setup.temperature_c)} cy={y(shown.friction)} r={5} fill={hue(BALL_HUE)} />
    </ChartFrame>
  );
}

/** The names of the chart's marks under it, in words a phone can show at their full size. */
export function FrictionLegend({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const g = (key: string) => t(`experiments.slipperyice.chart.${key}`);
  return (
    <ul className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-caption text-muted">
      {(
        [
          ["layer", LAYER_HUE],
          ["groove", GROOVE_HUE],
        ] as const
      ).map(([key, at]) => (
        <li key={key} className="flex items-center gap-2">
          <span aria-hidden="true" className="h-1 w-5 rounded" style={{ backgroundColor: hue(at) }} />
          {g(key)}
        </li>
      ))}
      {isSteelBall(setup) && (
        <li className="flex items-center gap-2">
          <span aria-hidden="true" className="size-2.5 border-2 border-current" />
          {g("measured")}
        </li>
      )}
    </ul>
  );
}

/** The trick's chart: from −8 °C to 0, up to 110 MPa; Joly's skate, 466 atmospheres, in MPa. */
const COLDEST_C = -8;
const MOST_MPA = 110;
const JOLY_MPA = 466 * 0.101325;
const PRESSED_C = Array.from({ length: 81 }, (_, i) => (COLDEST_C * (80 - i)) / 80);

/**
 * The pressure ice bears before it gives way, and the pressure that would melt it, over the temperature: they meet at −1.5 °C, and at any
 * colder ice the melting line lies far above. Dashed the pressure Joly worked out for a skate.
 */
export function PressureChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const x = (c: number) => CHART.left + (1 - c / COLDEST_C) * (CHART.right - CHART.left);
  const y = (mpa: number) => CHART.base - (mpa / MOST_MPA) * (CHART.base - CHART.top);
  const curve = (of: (c: number) => number) => line(PRESSED_C.map((c) => [x(c), y(of(c))] as const));
  const g = (key: string, values?: Record<string, string>) => t(`experiments.slipperyice.trick.${key}`, values);
  return (
    <ChartFrame
      label={t("experiments.slipperyice.view_trick")}
      yName={g("axis_mpa")}
      xMarks={[-8, -6, -4, -2, 0]}
      yMarks={[0, 25, 50, 75, 100]}
      x={x}
      y={y}
      digits={() => 0}
    >
      <polyline points={curve(meltingMpa)} fill="none" stroke={hue(LAYER_HUE)} strokeWidth={2} />
      <polyline points={curve(hardnessMpa)} fill="none" stroke={hue(GROOVE_HUE)} strokeWidth={2} />
      <line
        x1={CHART.left}
        y1={y(JOLY_MPA)}
        x2={CHART.right}
        y2={y(JOLY_MPA)}
        stroke="currentColor"
        strokeDasharray="4 3"
      />
      <text x={x(-5.6)} y={y(80)} fontSize={10} className="fill-current">
        {g("melts")}
      </text>
      <text x={CHART.left + 6} y={y(hardnessMpa(COLDEST_C)) + 20} fontSize={10} className="fill-current">
        {g("yields")}
      </text>
      <text x={CHART.right} y={y(JOLY_MPA) - 5} fontSize={10} textAnchor="end" className="fill-current">
        {g("joly", { mpa: formatNumber(JOLY_MPA, 0, locale) })}
      </text>
    </ChartFrame>
  );
}
