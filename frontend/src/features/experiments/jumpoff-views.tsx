/**
 * The drawings of the page of the jump off a small world: `SceneView`, `EscapeChart`, and lengths, speeds and times as words.
 *
 * Apart from `jumpoff-page.tsx` (the size limits): the page holds the state and the play, `jumpoff-sections.tsx` the text below it. Every
 * number drawn is the port's (`simulate/jumpoff.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { figures, WORLD_NAMES, WORLDS, type Leap, type LeapFigures } from "./simulate/jumpoff";
import { STAGE, VIEW_FRAME } from "./stage";

const WORLD_HUE = 0;
const JUMPER_HUE = 1;
const NBSP = "\u00a0";

/** A length from centimetres to thousands of kilometres. */
export function lengthText(m: number, locale: string): string {
  if (m >= 1000) return `${formatNumber(m / 1000, m < 1e5 ? 1 : 0, locale)}${NBSP}km`;
  return `${formatNumber(m, m < 10 ? 2 : m < 100 ? 1 : 0, locale)}${NBSP}m`;
}

/** A speed from a centimetre to kilometres a second. */
export function speedText(mS: number, locale: string): string {
  if (mS >= 1000) return `${formatNumber(mS / 1000, 1, locale)}${NBSP}km/s`;
  return `${formatNumber(mS, mS < 10 ? 2 : mS < 100 ? 1 : 0, locale)}${NBSP}m/s`;
}

type Translate = (key: string, values: Record<string, string>) => string;

/** A time from tenths of a second to years. */
export function timeText(s: number, t: Translate, locale: string): string {
  if (s < 120) return `${formatNumber(s, 1, locale)}${NBSP}s`;
  if (s < 7200) return `${formatNumber(s / 60, 0, locale)}${NBSP}min`;
  if (s < 172_800) return `${formatNumber(s / 3600, 1, locale)}${NBSP}h`;
  const days = s / 86_400;
  if (days < 730) return t("experiments.jumpoff.time.days", { n: formatNumber(days, 0, locale) });
  return t("experiments.jumpoff.time.years", { n: formatNumber(days / 365.25, 0, locale) });
}

/** The scene in its own units: where the flight is drawn, and the room above for the words and below for the world. */
const SCENE = { width: 400, height: 300, x: 200, top: 34, foot: 286 } as const;
/** The jumper's height, m, and the size in the drawing under which a dot stands for the body. */
const BODY_M = 1.75;
const LEAST_BODY = 16;
/** A ball wider than this, in the drawing's units, is drawn as the bow of its top. */
const WIDE_BALL = 4000;

/** The camera: as much air as the flight needs, and under the ground two fifths of that or the whole world. */
function camera(height: number, radius: number) {
  const above = 1.1 * height + 3;
  const below = Math.min(2 * radius, 0.4 * above);
  const scale = (SCENE.foot - SCENE.top) / (above + below);
  return { scale, ground: SCENE.top + above * scale };
}

/** The round length nearest under `most`: 1, 2 or 5 times a power of ten. */
export function roundUnder(most: number): number {
  const power = 10 ** Math.floor(Math.log10(most) + 1e-9);
  const lead = most / power;
  return (lead >= 5 ? 5 : lead >= 2 ? 2 : 1) * power;
}

/** The world: a ball, or the bow of its top where the ball is far wider than the drawing. */
function Ground({ radius, scale, ground }: { radius: number; scale: number; ground: number }) {
  const hue = useChartHue();
  const r = Math.max(2, radius * scale);
  const paint = { fill: hue(WORLD_HUE), fillOpacity: 0.35, stroke: hue(WORLD_HUE), strokeWidth: 1.5 };
  if (r <= WIDE_BALL) return <circle data-testid="world" cx={SCENE.x} cy={ground + r} r={r} {...paint} />;
  // Beyond the scene on both sides: a wide drawing shows more than its own units.
  const reach = 2 * SCENE.width;
  const drop = reach ** 2 / (2 * r);
  // A flat bow is a parabola: its control point lies as far above the middle as the edges lie below it.
  return (
    <path
      data-testid="world"
      d={`M${SCENE.x - reach},${ground + drop} Q${SCENE.x},${ground - drop} ${SCENE.x + reach},${ground + drop} V${ground + drop + SCENE.height} H${SCENE.x - reach} Z`}
      {...paint}
    />
  );
}

/** The jumper, feet at `y`: a figure while there is room for one, then a dot with a ring. */
function Jumper({ y, body, flying }: { y: number; body: number; flying: boolean }) {
  const hue = useChartHue();
  const ink = hue(JUMPER_HUE);
  const { x } = SCENE;
  if (body < LEAST_BODY) {
    return (
      <g>
        <circle cx={x} cy={y} r={3.5} fill={ink} />
        <circle cx={x} cy={y} r={8} fill="none" stroke={ink} strokeWidth={1.5} />
      </g>
    );
  }
  const at = (up: number) => y - up * body;
  const arm = flying ? 0.98 : 0.48;
  const leg = flying ? 0.05 : 0.1;
  return (
    <g stroke={ink} strokeWidth={Math.max(2, 0.07 * body)} strokeLinecap="round" fill="none">
      <circle cx={x} cy={at(0.92)} r={0.08 * body} fill={ink} stroke="none" />
      <path
        d={`M${x},${at(0.82)} V${at(0.47)} M${x - leg * body},${at(0)} L${x},${at(0.47)} L${x + leg * body},${at(0)}`}
      />
      <path d={`M${x - 0.2 * body},${at(arm)} L${x},${at(0.78)} L${x + 0.2 * body},${at(arm)}`} />
    </g>
  );
}

/**
 * The world and the jumper to scale, the drawing drawing back as the jumper climbs: the height and the time in words, how much faster than
 * in truth it runs, and a bar for the scale.
 */
export function SceneView({
  leap,
  height,
  seconds,
  pace,
}: {
  leap: Leap;
  /** The jumper's height over the ground, m. */
  height: number;
  seconds: number;
  /** How many times faster than in truth the flight is shown. */
  pace: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string) => t(`experiments.jumpoff.scene.${key}`);
  const radius = leap.diameter_m / 2;
  const { scale, ground } = camera(height, radius);
  const feet = ground - height * scale;
  const bar = roundUnder(100 / scale);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.jumpoff.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Ground radius={radius} scale={scale} ground={ground} />
      {height > 0 && (
        <line x1={SCENE.x} y1={ground} x2={SCENE.x} y2={feet} stroke="currentColor" strokeDasharray="3 4" />
      )}
      <Jumper y={feet} body={BODY_M * scale} flying={height > 0} />
      <text x={12} y={20} fontSize={13} className="fill-current">
        {s("height")} <tspan fontWeight={600}>{lengthText(height, locale)}</tspan>
      </text>
      <text x={SCENE.width - 12} y={20} fontSize={13} textAnchor="end" className="fill-current">
        {s("time")} <tspan fontWeight={600}>{timeText(seconds, t, locale)}</tspan>
      </text>
      {pace > 1 && (
        <text x={SCENE.width - 12} y={38} fontSize={12} textAnchor="end" className="fill-current">
          {t("experiments.jumpoff.scene.pace", { pace: formatNumber(pace, 0, locale) })}
        </text>
      )}
      <path d={`M12,36 V44 M12,40 H${12 + bar * scale} M${12 + bar * scale},36 V44`} stroke="currentColor" />
      <text x={12} y={58} fontSize={12} className="fill-current">
        {bar >= 1000 ? `${formatNumber(bar / 1000, 0, locale)}${NBSP}km` : `${formatNumber(bar, 0, locale)}${NBSP}m`}
      </text>
    </svg>
  );
}

/** The chart in its own units: the diameter from 0.1 km to 20 000 km, the escape speed from 1 cm/s to 20 km/s, both by powers of ten. */
const CHART = { width: 400, height: 262, left: 60, right: 388, top: 28, base: 218 } as const;
const ACROSS_KM = [0.1, 20_000] as const;
const SPEED_M_S = [0.01, 20_000] as const;
const share = (v: number, [low, high]: readonly [number, number]) => Math.log(v / low) / Math.log(high / low);
const chartX = (km: number) => CHART.left + share(km, ACROSS_KM) * (CHART.right - CHART.left);
const chartY = (mS: number) => CHART.base - share(mS, SPEED_M_S) * (CHART.base - CHART.top);
const KM_TICKS = [0.1, 1, 10, 100, 1000, 10_000] as const;
const SPEED_TICKS = [0.01, 1, 100, 10_000] as const;

/**
 * The escape speed over the world's size: a line for the density set, the four worlds as dots, a ring for the reader's own, and the jump
 * across. Under the jump's line are the worlds one can jump off.
 */
export function EscapeChart({ leap, shown }: { leap: Leap; shown: LeapFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.jumpoff.chart.${key}`);
  const jump = chartY(shown.speed_m_s);
  // The escape speed is in proportion to the size: a straight line, cut where the chart ends.
  const perKm = (1000 * shown.escape_m_s) / leap.diameter_m;
  const last = Math.min(ACROSS_KM[1], SPEED_M_S[1] / perKm);
  const km = leap.diameter_m / 1000;
  const inside = km >= ACROSS_KM[0] && km <= ACROSS_KM[1] && shown.escape_m_s <= SPEED_M_S[1];
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.jumpoff.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <text x={8} y={16} fontSize={12} className="fill-current">
        {c("speed")}
      </text>
      <rect
        x={CHART.left}
        y={jump}
        width={CHART.right - CHART.left}
        height={CHART.base - jump}
        fill={hue(JUMPER_HUE)}
        fillOpacity={0.12}
      />
      <path d={`M${CHART.left},${CHART.top} V${CHART.base} H${CHART.right}`} fill="none" stroke="currentColor" />
      {SPEED_TICKS.map((v) => (
        <g key={v}>
          <line x1={CHART.left - 4} y1={chartY(v)} x2={CHART.left} y2={chartY(v)} stroke="currentColor" />
          <text x={CHART.left - 7} y={chartY(v) + 4} fontSize={12} textAnchor="end" className="fill-current">
            {formatNumber(v, v < 1 ? 2 : 0, locale)}
          </text>
        </g>
      ))}
      {KM_TICKS.map((v) => (
        <g key={v}>
          <line x1={chartX(v)} y1={CHART.base} x2={chartX(v)} y2={CHART.base + 4} stroke="currentColor" />
          <text x={chartX(v)} y={CHART.base + 17} fontSize={12} textAnchor="middle" className="fill-current">
            {formatNumber(v, v < 1 ? 1 : 0, locale)}
          </text>
        </g>
      ))}
      <text x={CHART.right} y={CHART.base + 34} fontSize={12} textAnchor="end" className="fill-current">
        {c("diameter")}
      </text>
      <line
        x1={chartX(ACROSS_KM[0])}
        y1={chartY(Math.max(SPEED_M_S[0], perKm * ACROSS_KM[0]))}
        x2={chartX(last)}
        y2={chartY(perKm * last)}
        stroke={hue(WORLD_HUE)}
        strokeWidth={2}
      />
      <line x1={CHART.left} y1={jump} x2={CHART.right} y2={jump} stroke={hue(JUMPER_HUE)} strokeWidth={2} />
      <text x={CHART.right - 6} y={jump + 15} fontSize={12} textAnchor="end" className="fill-current">
        {c("jump")}
      </text>
      <text
        x={CHART.right - 6}
        y={CHART.base - 8}
        fontSize={12}
        fontWeight={600}
        textAnchor="end"
        className="fill-current"
      >
        {c("off")}
      </text>
      {WORLD_NAMES.map((name) => {
        const [diameter_m, density] = WORLDS[name];
        const y = chartY(figures({ ...leap, diameter_m, density }).escape_m_s);
        const x = chartX(diameter_m / 1000);
        return (
          <g key={name}>
            <circle cx={x} cy={y} r={3.5} className="fill-current" />
            {/* Left of its dot, or right of it under the line where the axis would run through the word. */}
            <text
              x={x < CHART.left + 60 ? x + 7 : x - 9}
              y={x < CHART.left + 60 ? y + 13 : y - 5}
              fontSize={12}
              textAnchor={x < CHART.left + 60 ? "start" : "end"}
              className="fill-current"
            >
              {t(`experiments.jumpoff.worlds.${name}`)}
            </text>
          </g>
        );
      })}
      {inside && (
        <circle
          data-testid="own"
          cx={chartX(km)}
          cy={chartY(shown.escape_m_s)}
          r={7}
          fill="none"
          stroke={hue(WORLD_HUE)}
          strokeWidth={2}
        />
      )}
    </svg>
  );
}
