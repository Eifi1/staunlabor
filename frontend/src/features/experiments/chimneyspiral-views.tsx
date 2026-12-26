/**
 * The drawings of the page `chimneyspiral`: `ChimneyView`, the chimney from windward and its top from above with the vortices
 * behind it; `WindChart`, the steady sway over the wind; `TraceChart`, the sway over the last two minutes; `SharesView`, how much
 * each tenth of the height pushes. The page (`chimneyspiral-page.tsx`) holds the state and the play, `chimneyspiral-sections.tsx`
 * the text. The sway, the push and the vortices' beat are the port's (`simulate/chimneyspiral.ts`); how a vortex looks is drawn.
 */

import { useMemo, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  BOUNDS,
  DIAMETER_M,
  pushShare,
  reachMm,
  STROUHAL,
  swayMm,
  type Setup,
  type State,
} from "./simulate/chimneyspiral";
import { STAGE, VIEW_FRAME } from "./stage";

const CHIMNEY_HUE = 2;
const SPIRAL_HUE = 3;
const LEFT_HUE = 4;
const RIGHT_HUE = 5;

/** What the drawings are of: the setting, the chimney and its wake now, and how far the air has run, in diameters. */
export interface Scene {
  setup: Setup;
  state: State;
  drift: number;
}

/** The scene in its own units: the ground, a metre of height, half the tube's drawn width, and a millimetre of sway, far larger. */
const FRONT = { x: 90, ground: 262, metre: 8.8, half: 7, sway: 0.45, fin: 4 };
/** The top from above: the tube's middle and radius, where the picture of the wake ends. */
const TOP = { x: 268, y: 214, r: 14, end: 34 };
/** A vortex pair is some four diameters long and its rows some one apart (the vortex street's page). */
const STREET = { pair: 4.05, half: 0.57, first: 1 };
/** Three spirals, one turn in five diameters, as the standard asks. */
const PITCH_M = 2.5;
const MM_IN_DIAMETER = 1000 * DIAMETER_M;

const line = (points: [number, number][]) => points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

/** An arrow's head with its tip at a place, pointing `degrees` clockwise from the right. */
function Head({
  x,
  y,
  degrees,
  color,
  size = 4,
}: {
  x: number;
  y: number;
  degrees: number;
  color: string;
  size?: number;
}) {
  return (
    <path
      d={`M ${size} 0 L ${-size} ${size} L ${-size} ${-size} Z`}
      transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${degrees})`}
      fill={color}
    />
  );
}

/** The bent tube's middle at the share `z` of its height. */
function middle({ setup, state }: Scene, z: number): [number, number] {
  return [FRONT.x + FRONT.sway * MM_IN_DIAMETER * state[0] * z * z, FRONT.ground - FRONT.metre * setup.height_m * z];
}

/** The parts of one spiral that lie on the side towards the eye. */
function fins(scene: Scene, start: number): [number, number][][] {
  const { height_m: height, spiral_pct: covered } = scene.setup;
  const parts: [number, number][][] = [[]];
  const from = 1 - covered / 100;
  const steps = Math.ceil(((1 - from) * height) / 0.1);
  for (let i = 0; i <= steps; i++) {
    const z = from + ((1 - from) * i) / Math.max(1, steps);
    const angle = 2 * Math.PI * ((z * height) / PITCH_M + start / 3);
    const [x, y] = middle(scene, z);
    if (Math.cos(angle) >= 0) parts[parts.length - 1].push([x + (FRONT.half + FRONT.fin) * Math.sin(angle), y]);
    else if (parts[parts.length - 1].length > 0) parts.push([]);
  }
  return parts.filter((part) => part.length > 1);
}

/** The chimney from windward: the tube, its spirals and, where it has none, the push of the vortices. */
function FromTheFront({ scene }: { scene: Scene }) {
  const hue = useChartHue();
  const { setup, state } = scene;
  const heights = Array.from({ length: 21 }, (_, i) => middle(scene, i / 20));
  const outline = [
    ...heights.map(([x, y]): [number, number] => [x - FRONT.half, y]),
    ...heights.map(([x, y]): [number, number] => [x + FRONT.half, y]).reverse(),
  ];
  const push = 8 * state[2];
  const way = Math.sign(push) || 1;
  return (
    <g>
      <line x1={12} y1={FRONT.ground} x2={168} y2={FRONT.ground} stroke="currentColor" strokeWidth={2} />
      <line
        x1={FRONT.x}
        y1={FRONT.ground}
        x2={FRONT.x}
        y2={middle(scene, 1)[1] - 8}
        stroke="currentColor"
        strokeOpacity={0.45}
        strokeDasharray="2 4"
      />
      <polygon points={line(outline)} fill={hue(CHIMNEY_HUE)} fillOpacity={0.55} stroke={hue(CHIMNEY_HUE)} />
      {[0, 1, 2].flatMap((start) =>
        fins(scene, start).map((part, i) => (
          <polyline
            key={`${start}-${i}`}
            points={line(part)}
            fill="none"
            stroke={hue(SPIRAL_HUE)}
            strokeWidth={2.2}
            strokeLinecap="round"
          />
        )),
      )}
      {Math.abs(push) > 3 &&
        [0.95, 0.75, 0.55, 0.35]
          .filter((z) => z < 1 - setup.spiral_pct / 100)
          .map((z) => {
            const [x, y] = middle(scene, z);
            const from = x + way * (FRONT.half + 4);
            const color = hue(way > 0 ? RIGHT_HUE : LEFT_HUE);
            return (
              <g key={z}>
                <line x1={from} y1={y} x2={from + push} y2={y} stroke={color} strokeWidth={2} />
                <Head x={from + push} y={y} degrees={way > 0 ? 0 : 180} color={color} />
              </g>
            );
          })}
    </g>
  );
}

/** One vortex: most of a circle with a head on it, turning clockwise or the other way. */
function Vortex({ x, y, r, clockwise, color }: { x: number; y: number; r: number; clockwise: boolean; color: string }) {
  const turn = clockwise ? 1 : 0;
  const end = clockwise ? -r : r;
  return (
    <g>
      <path
        d={`M ${x} ${y - r} A ${r} ${r} 0 1 ${turn} ${x + end} ${y}`}
        fill="none"
        stroke={color}
        strokeWidth={r > 6 ? 2.2 : 1.5}
      />
      <Head x={x + end} y={y} degrees={-90} color={color} size={r > 6 ? 4 : 2.2} />
    </g>
  );
}

/** Where the small, scattered vortices behind the spiral stand: across, in radii, their size and which way they turn. */
const SCATTERED = [
  { across: -1.1, r: 4, clockwise: true },
  { across: 0.7, r: 3, clockwise: true },
  { across: -0.2, r: 5, clockwise: false },
  { across: 1.3, r: 4, clockwise: false },
  { across: -0.7, r: 3, clockwise: false },
  { across: 0.3, r: 4, clockwise: true },
  { across: -1.4, r: 3, clockwise: false },
];

/** The wake over the chimney's top: two rows by turns, or, behind a spiral, small vortices without a common beat. */
function Wake({ scene }: { scene: Scene }) {
  const hue = useChartHue();
  const { setup, state, drift } = scene;
  const across = 2 * TOP.r;
  const long = TOP.y - TOP.end;
  if (setup.spiral_pct > 0) {
    return SCATTERED.map(({ across: aside, r, clockwise }, i) => {
      const gone = (TOP.r + 8 + i * 26 + drift * across) % (long - TOP.r);
      const color = hue(clockwise ? LEFT_HUE : RIGHT_HUE);
      const place = { x: TOP.x + aside * TOP.r, y: TOP.y - TOP.r - 6 - gone };
      return <Vortex key={i} {...place} r={r} clockwise={clockwise} color={color} />;
    });
  }
  const wake = (2 * Math.PI * STROUHAL * setup.wind_m_s) / DIAMETER_M;
  const turn = Math.atan2(-state[3] / wake, state[2]) / (2 * Math.PI) + 1;
  return [0, 1].flatMap((side) =>
    [0, 1].map((pair) => {
      const gone = STREET.first + STREET.pair * (((turn + side / 2) % 1) + pair);
      const y = TOP.y - gone * across;
      if (y < TOP.end + 9) return null;
      const x = TOP.x + (side === 0 ? -1 : 1) * STREET.half * across;
      const color = hue(side === 0 ? LEFT_HUE : RIGHT_HUE);
      return <Vortex key={`${side}-${pair}`} x={x} y={y} r={10} clockwise={side === 0} color={color} />;
    }),
  );
}

/** The top from above: the wind from below, the tube as it sways, with its fins if it wears a spiral. */
function FromAbove({ scene }: { scene: Scene }) {
  const hue = useChartHue();
  const x = TOP.x + FRONT.sway * MM_IN_DIAMETER * scene.state[0];
  return (
    <g>
      <Wake scene={scene} />
      {[-36, 0, 36].map((aside) => (
        <g key={aside}>
          <line
            x1={TOP.x + aside}
            y1={FRONT.ground}
            x2={TOP.x + aside}
            y2={FRONT.ground - 18}
            stroke="currentColor"
            strokeWidth={2}
          />
          <Head x={TOP.x + aside} y={FRONT.ground - 18} degrees={-90} color="currentColor" />
        </g>
      ))}
      {scene.setup.spiral_pct > 0 &&
        [90, 210, 330].map((degrees) => {
          const [c, s] = [Math.cos((degrees * Math.PI) / 180), Math.sin((degrees * Math.PI) / 180)];
          return (
            <line
              key={degrees}
              x1={x + TOP.r * c}
              y1={TOP.y - TOP.r * s}
              x2={x + (TOP.r + 5) * c}
              y2={TOP.y - (TOP.r + 5) * s}
              stroke={hue(SPIRAL_HUE)}
              strokeWidth={3.5}
            />
          );
        })}
      <circle cx={x} cy={TOP.y} r={TOP.r} fill={hue(CHIMNEY_HUE)} fillOpacity={0.55} stroke={hue(CHIMNEY_HUE)} />
    </g>
  );
}

/** The chimney from windward on the left, its top from above on the right. */
export function ChimneyView({ scene }: { scene: Scene }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const v = (key: string, o?: Record<string, string>) => t(`experiments.chimneyspiral.scene.${key}`, o);
  const reach = formatNumber(reachMm(scene.setup, scene.state), 0, locale);
  return (
    <svg
      viewBox="0 0 360 290"
      role="img"
      aria-label={t("experiments.chimneyspiral.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={180} y1={8} x2={180} y2={282} stroke="currentColor" strokeOpacity={0.3} />
      <FromTheFront scene={scene} />
      <FromAbove scene={scene} />
      <g fontSize={12} className="fill-current">
        <text x={90} y={18} textAnchor="middle">
          {v("sways", { mm: reach })}
        </text>
        <text x={268} y={18} textAnchor="middle">
          {v("above")}
        </text>
        <text x={90} y={280} textAnchor="middle">
          {v("front")}
        </text>
        <text x={268} y={280} textAnchor="middle">
          {v("wind", { v: formatNumber(scene.setup.wind_m_s, 2, locale) })}
        </text>
      </g>
    </svg>
  );
}

/** Both charts' frame and their common height: 75 mm, more than any setting's sway. */
const CHART = { width: 320, height: 190, left: 34, right: 308, top: 30, base: 152, most: 75 };
const MARKS_MM = [0, 20, 40, 60];
const chartY = (mm: number) => CHART.base - (Math.min(mm, CHART.most) / CHART.most) * (CHART.base - CHART.top);

function ChartFrame({
  label,
  axis,
  ticks,
  children,
}: {
  label: string;
  axis: string;
  ticks: { at: number; text: string }[];
  children: ReactNode;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { left, right, base, width, height } = CHART;
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={label}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {MARKS_MM.map((mm) => (
        <g key={mm}>
          <line
            x1={left}
            y1={chartY(mm)}
            x2={right}
            y2={chartY(mm)}
            stroke="currentColor"
            strokeOpacity={mm === 0 ? 1 : 0.2}
          />
          <text x={left - 5} y={chartY(mm) + 3.5} fontSize={10.5} textAnchor="end" className="fill-current">
            {formatNumber(mm, 0, locale)}
          </text>
        </g>
      ))}
      {children}
      {ticks.map(({ at, text }) => (
        <text key={at} x={at} y={base + 14} fontSize={10.5} textAnchor="middle" className="fill-current">
          {text}
        </text>
      ))}
      <text x={6} y={15} fontSize={10.5} className="fill-current">
        {t("experiments.chimneyspiral.chart.sway")}
      </text>
      <text x={right} y={height - 7} fontSize={10.5} textAnchor="end" className="fill-current">
        {axis}
      </text>
    </svg>
  );
}

const windX = (wind: number) => {
  const [low, high] = BOUNDS.wind_m_s;
  return CHART.left + ((wind - low) / (high - low)) * (CHART.right - CHART.left);
};

/** The steady sway of `setup` over every wind of the slider, as a point list. */
function curve(setup: Setup): string {
  const [low, high] = BOUNDS.wind_m_s;
  return line(
    Array.from({ length: 351 }, (_, i): [number, number] => {
      const wind = low + ((high - low) * i) / 350;
      return [windX(wind), chartY(swayMm({ ...setup, wind_m_s: wind }))];
    }),
  );
}

/** The widest steady sway over the wind: the chosen chimney, dashed the same without its spiral, the dot the chimney now. */
export function WindChart({ scene }: { scene: Scene }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { setup, state } = scene;
  const { spiral_pct, decrement, height_m } = setup;
  const chosen = useMemo(
    () => curve({ wind_m_s: 1, spiral_pct, decrement, height_m }),
    [spiral_pct, decrement, height_m],
  );
  const bare = useMemo(() => curve({ wind_m_s: 1, spiral_pct: 0, decrement, height_m }), [decrement, height_m]);
  return (
    <ChartFrame
      label={t("experiments.chimneyspiral.view_wind")}
      axis={t("experiments.chimneyspiral.chart.wind")}
      ticks={[1, 2, 3, 4].map((wind) => ({ at: windX(wind), text: formatNumber(wind, 0, locale) }))}
    >
      {spiral_pct > 0 && (
        <polyline points={bare} fill="none" stroke="currentColor" strokeWidth={1.4} strokeDasharray="4 3" />
      )}
      <polyline points={chosen} fill="none" stroke={hue(CHIMNEY_HUE)} strokeWidth={2} />
      <circle cx={windX(setup.wind_m_s)} cy={chartY(reachMm(setup, state))} r={4.5} fill={hue(SPIRAL_HUE)} />
    </ChartFrame>
  );
}

/** How long the trace looks back, s. */
export const TRACE_S = 120;

/** The sway to either side over the last two minutes, now on the right. */
export function TraceChart({ trace, now }: { trace: readonly [number, number][]; now: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const x = (s: number) => CHART.right - ((now - s) / TRACE_S) * (CHART.right - CHART.left);
  return (
    <ChartFrame
      label={t("experiments.chimneyspiral.view_trace")}
      axis={t("experiments.chimneyspiral.chart.time")}
      ticks={[-120, -90, -60, -30, 0].map((s) => ({ at: x(now + s), text: formatNumber(s, 0, locale) }))}
    >
      <polyline
        points={line(trace.filter(([s]) => s >= now - TRACE_S).map(([s, mm]) => [x(s), chartY(mm)]))}
        fill="none"
        stroke={hue(CHIMNEY_HUE)}
        strokeWidth={2}
      />
    </ChartFrame>
  );
}

const SHARES = { width: 320, height: 250, top: 26, row: 20, tube: 22, left: 66, scale: 7 };

/** How much of the push on the top each tenth of the height gives, the chimney beside it with a spiral over the upper three. */
export function SharesView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { top, row, tube, left, scale } = SHARES;
  return (
    <svg
      viewBox={`0 0 ${SHARES.width} ${SHARES.height}`}
      role="img"
      aria-label={t("experiments.chimneyspiral.view_shares")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={8} y={16} fontSize={10.5} className="fill-current">
        {t("experiments.chimneyspiral.shares.title")}
      </text>
      {Array.from({ length: 10 }, (_, i) => {
        const share = 100 * (pushShare(10 * i) - pushShare(10 * (i + 1)));
        const y = top + i * row;
        const color = hue(i < 3 ? SPIRAL_HUE : CHIMNEY_HUE);
        return (
          <g key={i}>
            <rect x={tube} y={y} width={16} height={row} fill={hue(CHIMNEY_HUE)} fillOpacity={0.55} />
            {i < 3 &&
              [2, 9, 16].map((down) => (
                <line
                  key={down}
                  x1={tube - 4}
                  y1={y + down + 5}
                  x2={tube + 20}
                  y2={y + down - 2}
                  stroke={color}
                  strokeWidth={2}
                />
              ))}
            <rect x={left} y={y + 3} width={scale * share} height={row - 6} fill={color} fillOpacity={0.75} />
            <text x={left + scale * share + 6} y={y + 14} fontSize={10.5} className="fill-current">
              {`${formatNumber(share, share < 1 ? 1 : 0, locale)}\u00a0%`}
            </text>
          </g>
        );
      })}
      <line x1={8} y1={top + 10 * row} x2={52} y2={top + 10 * row} stroke="currentColor" strokeWidth={2} />
      <text x={8} y={SHARES.height - 8} fontSize={10.5} className="fill-current">
        {t("experiments.chimneyspiral.shares.foot")}
      </text>
    </svg>
  );
}
