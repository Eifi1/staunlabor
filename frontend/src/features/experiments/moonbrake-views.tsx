/**
 * The drawings of the page of the Moon that brakes the day: `SceneView`,
 * `DistanceChart`, `MeetingsChart`.
 *
 * Apart from `moonbrake-page.tsx` from the first line (the size limits,
 * Marcel, 2026-12-11): the page holds the state and the play,
 * `moonbrake-sections.tsx` the text below it, and this file the drawings.
 * Every length and time drawn is the port's (`simulate/moonbrake.ts`); that
 * the globes are drawn too large and the tide far too high, the captions say.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  DISTANCE_M,
  EARTH_KM,
  FIRST_GA,
  LAST_GA,
  MEETINGS,
  MOON_KM,
  ROCKS_GA,
  ROCKS_SHARE,
  SUN_GA,
  distanceM,
  earthRate,
  figures,
  moonRate,
  type MoonbrakeFigures,
  type Setup,
} from "./simulate/moonbrake";
import { STAGE, VIEW_FRAME } from "./stage";

/** The palette's blue for the earth, purple for the Moon, red for the pull and the brake. */
const EARTH_HUE = 2;
const MOON_HUE = 1;
const PULL_HUE = 4;

type Translate = (key: string, values?: Record<string, string>) => string;

/** One turn as the page writes it: hours, or days once it takes more than a hundred hours. */
export function turnText(hours: number, t: Translate, locale: string): string {
  return hours < 100
    ? `${formatNumber(hours, 2, locale)} h`
    : `${formatNumber(hours / 24, 1, locale)} ${t("experiments.moonbrake.play.days")}`;
}

/** The Moon's distance as the page writes it, km: today's as measured, any other to hundreds. */
export function kmText(shown: MoonbrakeFigures, locale: string): string {
  const km = shown.state === "today" ? shown.distance_km : 100 * Math.round(shown.distance_km / 100);
  return formatNumber(km, 0, locale);
}

/** When it is: today, so many billion years ago, or in so many. */
function whenText(at: number, t: Translate, locale: string): string {
  const key = at === 0 ? "now" : at < 0 ? "ago" : "in";
  return t(`experiments.moonbrake.play.when.${key}`, { ga: formatNumber(Math.abs(at), 2, locale) });
}

/** The scene in its own units: the earth's middle and radius, the Moon's radius (the two to one
 *  scale), and the length left for the widest gap between them, that of the outer meeting. */
const SCENE = { width: 560, height: 246, cx: 74, cy: 104, r: 42, moon: 11.5, widest: 400 };
/** The bar of the angular momentum. */
const BAR = { x: 40, y: 194, width: 480, height: 16 };
/** How far the tide's bulges stand ahead of the Moon at today's friction, degrees, drawn far too large. */
const AHEAD_DEG = 18;

const gapKm = (a: number) => a / 1000 - EARTH_KM - MOON_KM;
/** Where the Moon's middle is drawn: the gap between the two surfaces to scale. */
const moonX = (gap: number) => SCENE.cx + SCENE.r + (gap / gapKm(MEETINGS[1])) * SCENE.widest + SCENE.moon;

/** The earth from above the north pole, turned by `turned` radians against the line to the Moon, in its
 *  tide; the arrow at its left is the brake. */
function EarthDrawn({ turned, ahead, braked }: { turned: number; ahead: number; braked: boolean }) {
  const hue = useChartHue();
  const { cx, cy, r } = SCENE;
  const spokes = [0, 1, 2, 3, 4, 5].map((k) => turned + (k * Math.PI) / 3);
  const [placeX, placeY] = [cx + 0.72 * r * Math.cos(turned), cy - 0.72 * r * Math.sin(turned)];
  return (
    <g>
      <ellipse
        cx={cx}
        cy={cy}
        rx={r * 1.16}
        ry={r * 1.02}
        transform={`rotate(${(-ahead).toFixed(2)} ${cx} ${cy})`}
        fill={hue(EARTH_HUE)}
        fillOpacity={0.35}
      />
      <circle cx={cx} cy={cy} r={r} fill={hue(EARTH_HUE)} fillOpacity={0.55} stroke="currentColor" />
      {spokes.map((angle, k) => (
        <line
          key={k}
          x1={cx}
          y1={cy}
          x2={cx + r * Math.cos(angle)}
          y2={cy - r * Math.sin(angle)}
          stroke="currentColor"
          strokeOpacity={0.45}
        />
      ))}
      <circle cx={placeX} cy={placeY} r={4.5} fill={hue(PULL_HUE)} stroke="currentColor" />
      {braked && (
        <path
          d={`M${cx - 50.2},${cy + 29} A58,58 0 0 1 ${cx - 50.2},${cy - 29}`}
          fill="none"
          stroke={hue(PULL_HUE)}
          strokeWidth={2.4}
          markerEnd="url(#moonbrake-head)"
        />
      )}
    </g>
  );
}

/** The angular momentum the two share: the earth's part and the Moon's, the bar always as long. */
function Store({ share }: { share: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  // Both to the same digit, so that they add up to a hundred.
  const digits = Math.min(share, 1 - share) < 0.01 ? 1 : 0;
  const s = (key: string, part: number) =>
    t(`experiments.moonbrake.scene.${key}`, { share: formatNumber(100 * part, digits, locale) });
  const earth = BAR.width * share;
  return (
    <g>
      <rect x={BAR.x} y={BAR.y} width={earth} height={BAR.height} fill={hue(EARTH_HUE)} fillOpacity={0.75} />
      <rect
        x={BAR.x + earth}
        y={BAR.y}
        width={BAR.width - earth}
        height={BAR.height}
        fill={hue(MOON_HUE)}
        fillOpacity={0.6}
      />
      <rect x={BAR.x} y={BAR.y} width={BAR.width} height={BAR.height} fill="none" stroke="currentColor" />
      <text x={BAR.x} y={BAR.y - 7} fontSize={12} className="fill-current">
        {s("earth", share)}
      </text>
      <text x={BAR.x + BAR.width} y={BAR.y - 7} fontSize={12} textAnchor="end" className="fill-current">
        {s("moon", 1 - share)}
      </text>
      <text x={SCENE.width / 2} y={BAR.y + 33} fontSize={12} textAnchor="middle" className="fill-current">
        {t("experiments.moonbrake.scene.store")}
      </text>
    </g>
  );
}

/**
 * The earth from above its north pole and the Moon at its right, the gap
 * between them to scale: the tide's bulges carried ahead of the Moon, the pull
 * forward on the Moon and the brake on the earth; dashed, where the Moon is
 * today and where turn and month will be equal; under them the angular
 * momentum the two share.
 */
export function SceneView({ setup, shown, turned }: { setup: Setup; shown: MoonbrakeFigures; turned: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.moonbrake.scene.${key}`, values);
  const drifting = shown.state !== "contact" && shown.state !== "locked";
  const { cx, cy, r, moon } = SCENE;
  const x = moonX(shown.gap_km);
  const [today, meeting] = [moonX(gapKm(DISTANCE_M)), moonX(gapKm(MEETINGS[1]))];
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.moonbrake.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <marker
          id="moonbrake-head"
          viewBox="0 0 8 8"
          refX={6}
          refY={4}
          markerWidth={4.5}
          markerHeight={4.5}
          orient="auto"
        >
          <path d="M0,0 L8,4 L0,8 Z" fill={hue(PULL_HUE)} />
        </marker>
      </defs>
      <text x={8} y={18} fontSize={13} className="fill-current">
        {s("turn", { turn: turnText(shown.turn_h, t, locale) })}
      </text>
      <text x={SCENE.width / 2} y={38} fontSize={13} fontWeight={600} textAnchor="middle" className="fill-current">
        {whenText(setup.at_ga, t, locale)}
      </text>
      <text x={SCENE.width - 8} y={18} fontSize={13} textAnchor="end" className="fill-current">
        {s("distance", { km: kmText(shown, locale) })}
      </text>
      <line x1={cx + r} y1={cy} x2={x} y2={cy} stroke="currentColor" strokeOpacity={0.4} strokeDasharray="2 4" />
      {[today, meeting].map((at, k) => (
        <circle
          key={k}
          cx={at}
          cy={cy}
          r={moon}
          fill="none"
          stroke="currentColor"
          strokeOpacity={0.7}
          strokeDasharray="3 3"
        />
      ))}
      <text x={today} y={cy + 32} fontSize={12} textAnchor="middle" className="fill-current">
        {s("today")}
      </text>
      <text x={SCENE.width - 8} y={cy + 50} fontSize={12} textAnchor="end" className="fill-current">
        {s("meeting")}
      </text>
      <line x1={meeting} y1={cy + moon + 3} x2={meeting} y2={cy + 38} stroke="currentColor" strokeOpacity={0.5} />
      <EarthDrawn turned={turned} ahead={drifting ? AHEAD_DEG * setup.friction : 0} braked={drifting} />
      <circle cx={x} cy={cy} r={moon} fill={hue(MOON_HUE)} fillOpacity={0.8} stroke="currentColor" />
      {drifting && (
        <line
          x1={x}
          y1={cy - moon - 2}
          x2={x}
          y2={cy - moon - 30}
          stroke={hue(PULL_HUE)}
          strokeWidth={2.4}
          markerEnd="url(#moonbrake-head)"
        />
      )}
      <Store share={shown.earth_share} />
    </svg>
  );
}

/** The chart's frame, in its own units; its top in thousand km. */
const CHART = { width: 320, height: 186, left: 30, right: 312, top: 32, base: 164, most: 600 };
const timeX = (ga: number) => CHART.left + ((ga - FIRST_GA) / (LAST_GA - FIRST_GA)) * (CHART.right - CHART.left);
const kmY = (a: number) => CHART.base - (a / 1e6 / CHART.most) * (CHART.base - CHART.top);

/** The Moon's distance over all the time shown at one friction: from the inner meeting on, if it falls in it. */
function curve(friction: number): string {
  const from = Math.max(FIRST_GA, figures({ at_ga: 0, friction }).contact_ga);
  return Array.from({ length: 161 }, (_, i) => {
    // Closer together at the start, where the Moon leaves fast.
    const at_ga = Math.min(LAST_GA, from + (LAST_GA - from) * (i / 160) ** 3);
    return `${timeX(at_ga).toFixed(1)},${kmY(distanceM({ at_ga, friction })).toFixed(1)}`;
  }).join(" ");
}

/**
 * The Moon's distance from its birth to sixteen billion years from now, at the
 * friction set and, dashed, at today's; the rocks' distance as a square, where
 * the Moon is now as a ring; upright, today and when the sun is likely a red
 * giant.
 */
export function DistanceChart({ setup, shown }: { setup: Setup; shown: MoonbrakeFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.moonbrake.chart.${key}`);
  const [rocksX, rocksY] = [timeX(-ROCKS_GA), kmY(ROCKS_SHARE * DISTANCE_M)];
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.moonbrake.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      {[200, 400, 600].map((km) => (
        <g key={km}>
          <line
            x1={CHART.left}
            y1={kmY(km * 1e6)}
            x2={CHART.right}
            y2={kmY(km * 1e6)}
            stroke="currentColor"
            strokeOpacity={0.15}
          />
          <text x={CHART.left - 4} y={kmY(km * 1e6) + 3.5} fontSize={10} textAnchor="end" className="fill-current">
            {formatNumber(km, 0, locale)}
          </text>
        </g>
      ))}
      {[-4, 0, 5, 10, 15].map((ga) => (
        <text key={ga} x={timeX(ga)} y={CHART.base + 14} fontSize={10} textAnchor="middle" className="fill-current">
          {formatNumber(ga, 0, locale)}
        </text>
      ))}
      {[0, SUN_GA].map((ga) => (
        <line
          key={ga}
          x1={timeX(ga)}
          y1={ga === 0 ? 26 : 14}
          x2={timeX(ga)}
          y2={CHART.base}
          stroke="currentColor"
          strokeOpacity={0.5}
          strokeDasharray="2 3"
        />
      ))}
      <text x={timeX(0) + 3} y={26} fontSize={10} className="fill-current">
        {c("today")}
      </text>
      <text x={timeX(SUN_GA) + 3} y={14} fontSize={10} className="fill-current">
        {c("sun")}
      </text>
      {setup.friction !== 1 && (
        <polyline points={curve(1)} fill="none" stroke="currentColor" strokeWidth={1.4} strokeDasharray="4 3" />
      )}
      <polyline points={curve(setup.friction)} fill="none" stroke={hue(MOON_HUE)} strokeWidth={2.2} />
      <rect x={rocksX - 3} y={rocksY - 3} width={6} height={6} fill={hue(PULL_HUE)} />
      <circle
        cx={timeX(setup.at_ga)}
        cy={kmY(shown.distance_km * 1000)}
        r={5}
        fill="none"
        stroke={hue(MOON_HUE)}
        strokeWidth={2.4}
      />
    </svg>
  );
}

/** The trick's frame, in its own units: hours upwards by powers of ten, thousand km to the right. */
const MEET = { width: 320, height: 220, left: 34, right: 310, top: 16, base: 194, low: 2, high: 4000, km: 600 };
const meetX = (a: number) => MEET.left + (a / 1e6 / MEET.km) * (MEET.right - MEET.left);
const meetY = (hours: number) => {
  const at = Math.log(Math.min(MEET.high, Math.max(MEET.low, hours)) / MEET.low) / Math.log(MEET.high / MEET.low);
  return MEET.base - at * (MEET.base - MEET.top);
};
const hoursOf = (rate: number) => (rate > 0 ? (2 * Math.PI) / rate / 3600 : MEET.high);

/** One of the two times over the distance; the samples closer together outwards, where the turn shoots up. */
function timeCurve(rate: (a: number) => number): string {
  const [from, to] = [0.7 * MEETINGS[0], 558.1e6];
  return Array.from({ length: 200 }, (_, i) => {
    const a = to - (to - from) * (1 - i / 199) ** 2;
    return `${meetX(a).toFixed(1)},${meetY(hoursOf(rate(a))).toFixed(1)}`;
  }).join(" ");
}

/**
 * How long one turn of the earth and one month take, whatever the Moon's
 * distance, with the angular momentum there is: the two curves meet twice;
 * between the meetings the turn is the shorter, and there the Moon is today.
 */
export function MeetingsChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.moonbrake.trick.${key}`);
  const [near, far] = MEETINGS;
  const [nearH, farH] = [hoursOf(moonRate(near)), hoursOf(moonRate(far))];
  return (
    <svg
      viewBox={`0 0 ${MEET.width} ${MEET.height}`}
      role="img"
      aria-label={t("experiments.moonbrake.view_meetings")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <line x1={MEET.left} y1={MEET.base} x2={MEET.right} y2={MEET.base} stroke="currentColor" />
      <line x1={MEET.left} y1={MEET.top} x2={MEET.left} y2={MEET.base} stroke="currentColor" />
      {[1, 10, 100].map((days) => (
        <g key={days}>
          <line
            x1={MEET.left}
            y1={meetY(days * 24)}
            x2={MEET.right}
            y2={meetY(days * 24)}
            stroke="currentColor"
            strokeOpacity={0.15}
          />
          <text x={MEET.left - 4} y={meetY(days * 24) + 3.5} fontSize={10} textAnchor="end" className="fill-current">
            {`${formatNumber(days, 0, locale)} d`}
          </text>
        </g>
      ))}
      {[200, 400, 600].map((km) => (
        <text
          key={km}
          x={meetX(km * 1e6)}
          y={MEET.base + 14}
          fontSize={10}
          textAnchor="middle"
          className="fill-current"
        >
          {formatNumber(km, 0, locale)}
        </text>
      ))}
      <line
        x1={meetX(DISTANCE_M)}
        y1={meetY(hoursOf(moonRate(DISTANCE_M)))}
        x2={meetX(DISTANCE_M)}
        y2={meetY(hoursOf(earthRate(DISTANCE_M)))}
        stroke="currentColor"
        strokeDasharray="3 3"
      />
      <text x={meetX(DISTANCE_M) - 5} y={meetY(120)} fontSize={11} textAnchor="end" className="fill-current">
        {c("today")}
      </text>
      <polyline points={timeCurve(moonRate)} fill="none" stroke={hue(MOON_HUE)} strokeWidth={2.2} />
      <polyline points={timeCurve(earthRate)} fill="none" stroke={hue(EARTH_HUE)} strokeWidth={2.2} />
      <text
        x={meetX(180e6)}
        y={meetY(hoursOf(moonRate(180e6))) - 14}
        fontSize={11}
        textAnchor="end"
        className="fill-current"
      >
        {c("month")}
      </text>
      <text x={meetX(200e6)} y={meetY(hoursOf(earthRate(200e6))) + 18} fontSize={11} className="fill-current">
        {c("turn")}
      </text>
      <circle cx={meetX(near)} cy={meetY(nearH)} r={4} fill={hue(PULL_HUE)} />
      <circle cx={meetX(far)} cy={meetY(farH)} r={4} fill={hue(PULL_HUE)} />
      <text x={meetX(near) + 8} y={meetY(nearH) + 13} fontSize={11} className="fill-current">
        {`${formatNumber(nearH, 1, locale)} h`}
      </text>
      <text x={meetX(far) - 8} y={meetY(farH) - 8} fontSize={11} textAnchor="end" className="fill-current">
        {`${formatNumber(farH / 24, 1, locale)} d`}
      </text>
    </svg>
  );
}
