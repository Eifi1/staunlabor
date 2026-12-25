/**
 * The drawings of the page of the light that bounces like a ball: `SceneView`, `TriangleView`, `ShiftChart`, `TrickView`.
 *
 * Apart from `compton-page.tsx` from the first line (the size limits): the page holds the state and the play,
 * `compton-sections.tsx` the text below it. Every number drawn is the port's (`simulate/compton.ts`), but for Compton's
 * own readings in the chart.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { decimals, energyText, waveText } from "./compton-units";
import { ANGLES_DEG, WAVES_PM, figures, shiftPm, type Bounce, type ComptonFigures } from "./simulate/compton";
import { STAGE, VIEW_FRAME } from "./stage";

const BEFORE_HUE = 2;
const AFTER_HUE = 1;
const ELECTRON_HUE = 4;

const RAD = Math.PI / 180;

/**
 * The scene in its own units: where the electron rests; the packet's length, its waves' and their height; and how far
 * the packet's front is from the electron at the start (before it, so below naught) and at the end.
 */
const SCENE = { width: 400, height: 262, x: 245, y: 150, packet: 90, wave: 14, high: 9 };
const START = -145;
const END = 120;
/** What the light runs in a second, and the seconds from its start to its end. */
const RUN = 110;
export const RUN_S = (END - START) / RUN;
/** The points a packet is drawn with. */
const FINE = 72;

/** A piece of the packet whose front stands at `front`: the part before the electron, or the part turned by `turn`. */
function packet(front: number, turn: number, wave: number, before: boolean): string {
  const from = before ? front - SCENE.packet : Math.max(0, front - SCENE.packet);
  const to = before ? Math.min(0, front) : front;
  if (to <= from) return "";
  const [cos, sin] = before ? [1, 0] : [Math.cos(turn), Math.sin(turn)];
  return Array.from({ length: FINE + 1 }, (_, k) => {
    const way = from + ((to - from) * k) / FINE;
    const behind = front - way;
    const up = SCENE.high * Math.sin((Math.PI * behind) / SCENE.packet) * Math.sin((2 * Math.PI * behind) / wave);
    const x = SCENE.x + way * cos - up * sin;
    const y = SCENE.y - way * sin - up * cos;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  }).join(" ");
}

/** The three figures in the corner no light gets to: the wave before and after, and the electron's kick. */
function SceneWords({ bounce, shown }: { bounce: Bounce; shown: ComptonFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string) => t(`experiments.compton.scene.${key}`);
  const rows: [string, number, string][] = [
    ["before", BEFORE_HUE, waveText(bounce.wave_pm, locale)],
    ["after", AFTER_HUE, waveText(shown.out_pm, locale)],
    ["electron", ELECTRON_HUE, energyText(shown.kick_ev, locale)],
  ];
  return (
    <g className="fill-current" fontSize={12}>
      {rows.map(([key, colour, value], i) => (
        <g key={key}>
          <circle cx={16} cy={206 + 20 * i} r={5} fill={hue(colour)} />
          <text x={27} y={210 + 20 * i}>
            {`${s(key)}: ${value}`}
          </text>
        </g>
      ))}
    </g>
  );
}

/**
 * The bounce: a small wave for the one quantum of light comes from the left, meets the electron and goes on to the
 * counter, its waves longer in the true ratio. `clock` is the seconds since it was sent; `null` shows before and after at
 * once. The electron keeps its true speed beside the light's.
 */
export function SceneView({ bounce, shown, clock }: { bounce: Bounce; shown: ComptonFigures; clock: number | null }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const turn = bounce.angle_deg * RAD;
  const long = SCENE.wave * (1 + shown.longer);
  const front = clock === null ? END : Math.min(END, START + RUN * clock);
  /** The electron moves from when the packet's middle meets it. */
  const run = Math.max(0, front - SCENE.packet / 2) * shown.electron_c;
  const lean = (shown.electron_deg ?? 0) * RAD;
  const kicked = (way: number) => ({ x: SCENE.x + way * Math.cos(lean), y: SCENE.y + way * Math.sin(lean) });
  const [now, far] = [kicked(run), kicked(100)];
  const out = { x: SCENE.x + END * Math.cos(turn), y: SCENE.y - END * Math.sin(turn) };
  const faint = clock === null ? 1 : 0.25;
  const line = (points: string, colour: number, opacity = 1) => (
    <polyline points={points} fill="none" stroke={hue(colour)} strokeWidth={2.5} strokeOpacity={opacity} />
  );
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.compton.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g stroke="currentColor" strokeOpacity={0.45} strokeDasharray="3 4">
        <line x1={10} y1={SCENE.y} x2={SCENE.x + END} y2={SCENE.y} />
        <line x1={SCENE.x} y1={SCENE.y} x2={out.x} y2={out.y} />
      </g>
      {shown.electron_deg !== null && (
        <line x1={SCENE.x} y1={SCENE.y} x2={far.x} y2={far.y} stroke={hue(ELECTRON_HUE)} strokeDasharray="3 4" />
      )}
      <rect
        x={END + 6}
        y={-13}
        width={8}
        height={26}
        fill="currentColor"
        transform={`translate(${SCENE.x} ${SCENE.y}) rotate(${-bounce.angle_deg})`}
      />
      {line(packet(START, 0, SCENE.wave, true), BEFORE_HUE, faint)}
      {line(packet(END, turn, long, false), AFTER_HUE, faint)}
      {clock !== null && line(packet(front, 0, SCENE.wave, true), BEFORE_HUE)}
      {clock !== null && line(packet(front, turn, long, false), AFTER_HUE)}
      <circle cx={SCENE.x} cy={SCENE.y} r={6} fill="none" stroke="currentColor" />
      <circle cx={now.x} cy={now.y} r={6} fill={hue(ELECTRON_HUE)} />
      <SceneWords bounce={bounce} shown={shown} />
    </svg>
  );
}

/** An arrow whose head never is longer than the arrow. */
function Arrow({ from, to, colour }: { from: [number, number]; to: [number, number]; colour: string }) {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
  if (length < 0.5) return null;
  const head = Math.min(10, length);
  const turn = Math.atan2(to[1] - from[1], to[0] - from[0]) / RAD;
  return (
    <g transform={`translate(${from[0]} ${from[1]}) rotate(${turn.toFixed(2)})`}>
      <line x1={0} y1={0} x2={length - head} y2={0} stroke={colour} strokeWidth={3} />
      <path d={`M${length},0 l${-head},${-head / 2} v${head} Z`} fill={colour} />
    </g>
  );
}

/** The arrows of momentum in their own units: where they begin, and the first one's length. */
const TRIANGLE = { width: 320, height: 200, x: 150, y: 142, long: 118 };

/** The momenta: the light's before, broad and pale; its own after and the electron's, which together make up the first. */
export function TriangleView({ bounce, shown }: { bounce: Bounce; shown: ComptonFigures }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const w = (key: string) => t(`experiments.compton.triangle.${key}`);
  const { x, y, long } = TRIANGLE;
  const turn = bounce.angle_deg * RAD;
  // The momentum is h over the wavelength.
  const left = (long * bounce.wave_pm) / shown.out_pm;
  const corner: [number, number] = [x + left * Math.cos(turn), y - left * Math.sin(turn)];
  const words: [string, number, number, number][] = [
    ["before", BEFORE_HUE, 12, 172],
    ["after", AFTER_HUE, 168, 172],
    ["electron", ELECTRON_HUE, 12, 190],
  ];
  return (
    <svg
      viewBox={`0 0 ${TRIANGLE.width} ${TRIANGLE.height}`}
      role="img"
      aria-label={t("experiments.compton.view_triangle")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={x} y1={y} x2={x + long} y2={y} stroke={hue(BEFORE_HUE)} strokeWidth={9} strokeOpacity={0.4} />
      <path d={`M${x + long + 8},${y} l-12,-11 v22 Z`} fill={hue(BEFORE_HUE)} fillOpacity={0.4} />
      <Arrow from={[x, y]} to={corner} colour={hue(AFTER_HUE)} />
      <Arrow from={corner} to={[x + long, y]} colour={hue(ELECTRON_HUE)} />
      <g className="fill-current" fontSize={11}>
        {words.map(([key, colour, at, base]) => (
          <g key={key}>
            <rect x={at} y={base - 8} width={8} height={8} fill={hue(colour)} />
            <text x={at + 12} y={base}>
              {w(key)}
            </text>
          </g>
        ))}
      </g>
    </svg>
  );
}

/** The chart's frame, in its own units, and the picometres at its top. */
const CHART = { width: 320, height: 200, left: 34, right: 306, top: 14, base: 158, most: 5 };
/** What Compton read in 1923: the angle and how much longer the wave was, pm; molybdenum's X-rays first, then gamma. */
const READINGS: readonly (readonly [number, number])[] = [
  [90, 2.2],
  [45, 0.8],
  [90, 2.1],
  [135, 4.6],
];

/** How much longer the wave is for every angle, one curve for all light; the reader's bounce and Compton's readings. */
export function ShiftChart({ bounce, shown }: { bounce: Bounce; shown: ComptonFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const x = (deg: number) => CHART.left + (deg / ANGLES_DEG[1]) * (CHART.right - CHART.left);
  const y = (pm: number) => CHART.base - (pm / CHART.most) * (CHART.base - CHART.top);
  const points = Array.from({ length: 61 }, (_, k) => `${x(3 * k).toFixed(1)},${y(shiftPm(3 * k)).toFixed(1)}`);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.compton.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <polyline points={points.join(" ")} fill="none" stroke={hue(AFTER_HUE)} strokeWidth={3} />
      {READINGS.map(([deg, pm], i) => (
        <rect
          key={i}
          x={x(deg) - 4}
          y={y(pm) - 4}
          width={8}
          height={8}
          fill={i === 0 ? "currentColor" : "none"}
          stroke="currentColor"
          strokeWidth={1.5}
        />
      ))}
      <circle cx={x(bounce.angle_deg)} cy={y(shown.shift_pm)} r={5} fill={hue(ELECTRON_HUE)} />
      <g className="fill-current" fontSize={11}>
        {[0, 1, 2, 3, 4, 5].map((pm) => (
          <text key={pm} x={CHART.left - 6} y={y(pm) + 4} textAnchor="end">
            {formatNumber(pm, 0, locale)}
          </text>
        ))}
        <text x={CHART.left + 8} y={CHART.top + 4}>
          {t("experiments.compton.chart.longer")}
        </text>
        {[0, 45, 90, 135, 180].map((deg) => (
          <text key={deg} x={x(deg)} y={CHART.base + 15} textAnchor="middle">
            {`${deg}°`}
          </text>
        ))}
        <text x={(CHART.left + CHART.right) / 2} y={CHART.height - 9} textAnchor="middle">
          {t("experiments.compton.chart.angle")}
        </text>
      </g>
    </svg>
  );
}

/** The trick's chart in its own units: both axes in powers of ten, the wavelength's and the per cent's. */
const LOG = { width: 440, height: 250, left: 66, right: 424, top: 16, base: 196, waves: [0, 6], shares: [-4, 3] };
/** The three lights the page's buttons set, and where their words stand beside their dots. */
const LIGHTS = [
  { key: "gamma", wave_pm: 2.2, dx: 10, dy: -4, anchor: "start" },
  { key: "xray", wave_pm: 70.8, dx: 10, dy: -4, anchor: "start" },
  { key: "green", wave_pm: 550_000, dx: -12, dy: 9, anchor: "end" },
] as const;

/** By how many per cent a wave is longer at a right angle, for every light: the same step, on ever longer waves. */
export function TrickView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const spread =
    ([low, high]: readonly number[], from: number, to: number) =>
    (value: number) =>
      from + ((Math.log10(value) - low) / (high - low)) * (to - from);
  const x = spread(LOG.waves, LOG.left, LOG.right);
  const y = spread(LOG.shares, LOG.base, LOG.top);
  const percent = (wave_pm: number) => 100 * figures({ wave_pm, angle_deg: 90 }).longer;
  return (
    <svg
      viewBox={`0 0 ${LOG.width} ${LOG.height}`}
      role="img"
      aria-label={t("experiments.compton.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={LOG.left} y1={LOG.top} x2={LOG.left} y2={LOG.base} stroke="currentColor" />
      <line x1={LOG.left} y1={LOG.base} x2={LOG.right} y2={LOG.base} stroke="currentColor" />
      <line
        x1={x(WAVES_PM[0])}
        y1={y(percent(WAVES_PM[0]))}
        x2={x(WAVES_PM[1])}
        y2={y(percent(WAVES_PM[1]))}
        stroke={hue(AFTER_HUE)}
        strokeWidth={3}
      />
      <g className="fill-current" fontSize={12}>
        {LIGHTS.map(({ key, wave_pm, dx, dy, anchor }) => {
          const share = percent(wave_pm);
          return (
            <g key={key}>
              <circle cx={x(wave_pm)} cy={y(share)} r={5} fill={hue(ELECTRON_HUE)} />
              <text x={x(wave_pm) + dx} y={y(share) + dy} textAnchor={anchor}>
                {`${t(`experiments.compton.play.${key}`)}: ${formatNumber(share, Math.min(4, decimals(share)), locale)} %`}
              </text>
            </g>
          );
        })}
        {[100, 1, 0.01, 0.0001].map((share) => (
          <text key={share} x={LOG.left - 6} y={y(share) + 4} textAnchor="end">
            {`${formatNumber(share, Math.max(0, -Math.log10(share)), locale)} %`}
          </text>
        ))}
        {[1, 100, 10_000, 1_000_000].map((pm) => (
          <text key={pm} x={x(pm)} y={LOG.base + 17} textAnchor={pm === 1_000_000 ? "end" : "middle"}>
            {formatNumber(pm, 0, locale)}
          </text>
        ))}
        <text x={(LOG.left + LOG.right) / 2} y={LOG.height - 12} textAnchor="middle">
          {t("experiments.compton.trick.wave")}
        </text>
      </g>
    </svg>
  );
}
