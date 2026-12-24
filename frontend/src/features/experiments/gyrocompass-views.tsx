/**
 * The drawings of the page of the compass without a magnet: `SceneView`, `HeadingChart`, `TurnsView`.
 *
 * Apart from `gyrocompass-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds
 * the state and the play, `gyrocompass-sections.tsx` the text below it, and this file the drawings. Every
 * number drawn is the port's (`simulate/gyrocompass.ts`).
 */

import { memo, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  figures,
  off,
  path,
  restDeg,
  turnParts,
  EARTH_M,
  EARTH_RAD_S,
  NEAR_DEG,
  type CompassFigures,
  type Setup,
  type State,
} from "./simulate/gyrocompass";
import { STAGE, VIEW_FRAME } from "./stage";

/** The axle, the turn along the ground (and the rest it draws the axle to), the travel's part. */
const AXLE_HUE = 0;
const TURN_HUE = 2;
const TRAVEL_HUE = 3;

const RAD = Math.PI / 180;
/** Naught, never "−0", for what the last digit does not show. */
const plain = (v: number, digits: number) => (Math.abs(v) < 0.5 * 10 ** -digits ? 0 : v);

/** Standing this exactly against its rest, degrees, and slower than this, degrees a second, the axle has
 *  nothing to tip it either way. */
const UPSIDE = 179.9;
const SLOW = 0.3;
/** A swing no wider than this counts as none where no damping will ever end it, degrees. */
const STILL_DEG = 0.05;

/** What the axle does now, as the key of its words. Whether it has come to rest is told by its energy, as the
 *  engine tells when it is calm for good: a slow swing is slow on its way through the middle too. */
export function motionKey(setup: Setup, shown: CompassFigures, now: State): "upside" | "stands" | "forever" | "swings" {
  const { rest_deg: rest, period_s: period } = shown;
  const undamped = setup.damping_per_s === 0;
  if (rest !== null && period !== null) {
    const away = off(now.heading_deg - rest);
    if (Math.abs(away) > UPSIDE && Math.abs(now.rate_deg_s) < SLOW) return "upside";
    const pull = ((2 * Math.PI) / period) ** 2;
    const energy = (now.rate_deg_s * RAD) ** 2 / 2 + pull * (1 - Math.cos(away * RAD));
    if (energy <= pull * (1 - Math.cos((undamped ? STILL_DEG : NEAR_DEG) * RAD))) return "stands";
  }
  return undamped ? "forever" : "swings";
}

/** The scene in its own units: the wheel from above at the left, the earth from the side at the right. */
const SCENE = { width: 560, height: 330 };
const ROSE = { x: 165, y: 165, r: 128, letters: 111, tip: 92, wheel: 50 };
const GLOBE = { x: 432, y: 146, r: 66, turn: 62 };
const LETTERS = ["north", "east", "south", "west"] as const;

/** An arrow from a point by `(dx, dy)`, its head of the same ink; a short one thinner, so it stays an arrow. */
function Arrow({
  x,
  y,
  dx,
  dy,
  ink,
  width,
}: {
  x: number;
  y: number;
  dx: number;
  dy: number;
  ink: string;
  width: number;
}) {
  const long = Math.hypot(dx, dy);
  if (long < 2) return null;
  const wide = Math.min(width, long / 5);
  const head = 2.6 * wide + 3;
  const turn = Math.atan2(dx, -dy) / RAD;
  return (
    <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${turn.toFixed(2)})`}>
      <line x1={0} y1={0} x2={0} y2={-(long - head + 1)} stroke={ink} strokeWidth={wide} strokeLinecap="round" />
      <path d={`M0,${-long} l${-head / 2},${head} h${head} Z`} fill={ink} />
    </g>
  );
}

/** The card with its letters, a tick every ten degrees; at the pole, where no way is north, without letters. */
function Rose({ letters }: { letters: boolean }) {
  const { t } = useTranslation();
  const { x, y, r } = ROSE;
  return (
    <>
      <circle cx={x} cy={y} r={r} fill="currentColor" fillOpacity={0.05} stroke="currentColor" strokeWidth={2} />
      {Array.from({ length: 36 }, (_, i) => (
        <line
          key={i}
          x1={x}
          y1={y - r}
          x2={x}
          y2={y - r + (i % 9 === 0 ? 4 : 7)}
          stroke="currentColor"
          strokeOpacity={0.5}
          transform={`rotate(${10 * i} ${x} ${y})`}
        />
      ))}
      {letters &&
        LETTERS.map((key, i) => (
          <text
            key={key}
            x={x + ROSE.letters * Math.sin(90 * i * RAD)}
            y={y - ROSE.letters * Math.cos(90 * i * RAD) + 6}
            fontSize={17}
            fontWeight={600}
            textAnchor="middle"
            className="fill-current"
          >
            {t(`experiments.gyrocompass.letters.${key}`)}
          </text>
        ))}
    </>
  );
}

/** The wheel from above: its rim edge on between the bearings of a ring that turns about the upright, and the
 *  axle, the end that seeks north an arrow. */
function Wheel({ heading }: { heading: number }) {
  const hue = useChartHue();
  const { x, y, wheel, tip } = ROSE;
  return (
    <g data-testid="axle" transform={`rotate(${heading.toFixed(1)} ${x} ${y})`}>
      <circle cx={x} cy={y} r={wheel + 14} fill="none" stroke="currentColor" strokeWidth={3} strokeOpacity={0.6} />
      <line x1={x} y1={y + tip - 14} x2={x} y2={y - tip + 14} stroke={hue(AXLE_HUE)} strokeWidth={6} />
      <path d={`M${x},${y - tip} l-9,18 h18 Z`} fill={hue(AXLE_HUE)} />
      <rect x={x - wheel} y={y - 11} width={2 * wheel} height={22} rx={3} fill="var(--bg-surface-2)" />
      <rect
        x={x - wheel}
        y={y - 11}
        width={2 * wheel}
        height={22}
        rx={3}
        fill="currentColor"
        fillOpacity={0.35}
        stroke="currentColor"
        strokeWidth={2}
      />
      {/* The rim's teeth, closer towards its sides as on any round thing seen edge on. */}
      {[-60, -40, -20, 0, 20, 40, 60].map((a) => (
        <line
          key={a}
          x1={x + wheel * Math.sin(a * RAD)}
          y1={y - 11}
          x2={x + wheel * Math.sin(a * RAD)}
          y2={y + 11}
          stroke="currentColor"
          strokeOpacity={0.6}
        />
      ))}
    </g>
  );
}

/** The earth from the side: at the wheel's place its turn, an arrow along the axis, and the part of it along
 *  the ground, which is all the level axle feels. */
function Globe({ latitude }: { latitude: number }) {
  const hue = useChartHue();
  const { x, y, r, turn } = GLOBE;
  const [sin, cos] = [Math.sin(latitude * RAD), Math.cos(latitude * RAD)];
  const [px, py] = [x + r * cos, y - r * sin];
  return (
    <g data-testid="globe">
      <circle cx={x} cy={y} r={r} fill="currentColor" fillOpacity={0.08} stroke="currentColor" strokeWidth={2} />
      <line x1={x - r} y1={y} x2={x + r} y2={y} stroke="currentColor" strokeOpacity={0.4} />
      <line x1={x} y1={y + r + 12} x2={x} y2={y - r - 12} stroke="currentColor" strokeDasharray="5 4" />
      {/* The ground at the wheel's place. */}
      <line
        x1={px + 26 * sin}
        y1={py + 26 * cos}
        x2={px - 26 * sin}
        y2={py - 26 * cos}
        stroke="currentColor"
        strokeOpacity={0.6}
      />
      <Arrow x={px} y={py} dx={-turn * cos * sin} dy={-turn * cos * cos} ink={hue(TURN_HUE)} width={7} />
      <Arrow x={px} y={py} dx={0} dy={-turn} ink="currentColor" width={2} />
      <circle cx={px} cy={py} r={4.5} fill={hue(AXLE_HUE)} stroke="currentColor" />
    </g>
  );
}

/** The wheel on its card from above, the way it is drawn to, its travel; and the earth's turn at its place. */
export function SceneView({ setup, now, fast }: { setup: Setup; now: State; fast: boolean }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { x, y, r } = ROSE;
  const rest = restDeg(setup);
  const atPole = setup.latitude_deg === 90;
  const s = (key: string, values?: Record<string, string>) => t(`experiments.gyrocompass.scene.${key}`, values);
  /** An angle from north with the side it lies on; at the pole there is none. */
  const bearing = (angle: number) => {
    if (atPole) return "–";
    const short = plain(off(angle), 1);
    const side = short === 0 ? "" : ` ${t(`experiments.gyrocompass.letters.${short > 0 ? "east" : "west"}`)}`;
    return `${formatNumber(Math.abs(short), 1, locale)}°${side}`;
  };
  const rows = [
    s("axle", { n: bearing(now.heading_deg) }),
    s("rest", { n: rest === null ? "–" : bearing(rest) }),
    s(fast ? "fast" : "real"),
  ];
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.gyrocompass.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Rose letters={!atPole} />
      {rest !== null && (
        <g data-testid="rest" transform={`rotate(${rest.toFixed(1)} ${x} ${y})`}>
          <line x1={x} y1={y} x2={x} y2={y - 96} stroke={hue(TURN_HUE)} strokeWidth={3} strokeDasharray="6 4" />
          <path d={`M${x},${y - r} l-8,-14 h16 Z`} fill={hue(TURN_HUE)} />
        </g>
      )}
      <Wheel heading={now.heading_deg} />
      {setup.speed_kmh > 0 && (
        <g data-testid="course" transform={`rotate(${setup.course_deg} ${x} ${y})`}>
          <path d={`M${x},${y - r - 35} l-9,10 h5 v8 h8 v-8 h5 Z`} fill={hue(TRAVEL_HUE)} stroke="currentColor" />
        </g>
      )}
      <Globe latitude={setup.latitude_deg} />
      {rows.map((text, i) => (
        <text key={i} x={330} y={252 + 27 * i} fontSize={17} className="fill-current" opacity={i === 2 ? 0.75 : 1}>
          {text}
        </text>
      ))}
    </svg>
  );
}

const CHART = { width: 340, height: 186, left: 28, right: 330, top: 20, base: 152 };
const SAMPLES = 240;
const BEARINGS = [
  { deg: 180, key: "south" },
  { deg: 90, key: "east" },
  { deg: 0, key: "north" },
  { deg: -90, key: "west" },
  { deg: -180, key: "south" },
] as const;

/** Where the axle points over the time since it was let go or something was changed: how it will swing, thin,
 *  how it has, thick, the way it is drawn to, dashed, and now, the dot. */
export function HeadingChart({
  setup,
  from,
  seconds,
  now,
  span,
}: {
  setup: Setup;
  from: State;
  seconds: number;
  now: State;
  span: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, top, base } = CHART;
  const xOf = (s: number) => left + (s / span) * (right - left);
  const yOf = (deg: number) => base - ((deg + 180) / 360) * (base - top);
  const course = useMemo(() => path(setup, from, span, SAMPLES).map(off), [setup, from, span]);
  /** The curve up to a sample, lifted where the axle passes south from one side to the other. */
  const curve = (count: number) =>
    course
      .slice(0, count)
      .map((deg, i) => {
        const pen = i === 0 || Math.abs(deg - course[i - 1]) > 180 ? "M" : "L";
        return `${pen}${xOf((i / SAMPLES) * span).toFixed(1)},${yOf(deg).toFixed(1)}`;
      })
      .join(" ");
  const rest = restDeg(setup);
  const done = Math.floor((Math.min(seconds, span) / span) * SAMPLES) + 1;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.gyrocompass.view_chart")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={left} y1={top} x2={left} y2={base} stroke="currentColor" />
      {BEARINGS.map(({ deg, key }) => (
        <g key={deg}>
          <line x1={left} y1={yOf(deg)} x2={right} y2={yOf(deg)} stroke="currentColor" strokeOpacity={0.2} />
          {setup.latitude_deg < 90 && (
            <text x={left - 6} y={yOf(deg) + 3.5} fontSize={10} textAnchor="end" className="fill-current">
              {t(`experiments.gyrocompass.letters.${key}`)}
            </text>
          )}
        </g>
      ))}
      {[0, 1, 2, 3, 4].map((i) => (
        <text
          key={i}
          x={xOf((i * span) / 4)}
          y={base + 13}
          fontSize={10}
          textAnchor={i === 4 ? "end" : "middle"}
          className="fill-current"
        >
          {formatNumber((i * span) / 4, 0, locale)}
        </text>
      ))}
      <text x={right} y={CHART.height - 6} fontSize={10} textAnchor="end" className="fill-current">
        {t("experiments.gyrocompass.chart.axis_time")}
      </text>
      {rest !== null && (
        <line
          x1={left}
          y1={yOf(rest)}
          x2={right}
          y2={yOf(rest)}
          stroke={hue(TURN_HUE)}
          strokeWidth={2}
          strokeDasharray="6 4"
        />
      )}
      <path d={curve(SAMPLES + 1)} fill="none" stroke={hue(AXLE_HUE)} strokeOpacity={0.65} strokeWidth={1.4} />
      <path d={curve(done)} fill="none" stroke={hue(AXLE_HUE)} strokeWidth={2.6} />
      <circle
        data-testid="now"
        cx={xOf(Math.min(seconds, span))}
        cy={yOf(off(now.heading_deg))}
        r={5}
        fill={hue(AXLE_HUE)}
        stroke="currentColor"
      />
    </svg>
  );
}

const TURNS = { width: 340, height: 196, foot: 134, unit: 9, panel: 340 / 3 };
/** The airliner of the page's text, km/h. */
const PLANE_KMH = 900;

/** Three wheels at one latitude: one that stands, one flown north, one flown west as fast as the ground goes
 *  east. The earth's part of the turn, the travel's, and their sum, along which each axle comes to rest. */
export const TurnsView = memo(function TurnsView({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const w = (key: string, values?: Record<string, string>) => t(`experiments.gyrocompass.turns.${key}`, values);
  const ground = EARTH_RAD_S * EARTH_M * Math.cos(start.latitude_deg * RAD) * 3.6;
  const panels = [
    { key: "stands", speed_kmh: 0, course_deg: 0 },
    { key: "north", speed_kmh: PLANE_KMH, course_deg: 0 },
    { key: "west", speed_kmh: ground, course_deg: 270 },
  ];
  const { foot, unit, panel } = TURNS;
  const perHour = unit * (3600 / RAD);
  const speed = (v: number) => `${formatNumber(v, 0, locale)} km/h`;
  return (
    <svg
      viewBox={`0 0 ${TURNS.width} ${TURNS.height}`}
      role="img"
      aria-label={t("experiments.gyrocompass.view_turns")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {panels.map(({ key, speed_kmh, course_deg }, i) => {
        const setup = { ...start, speed_kmh, course_deg };
        const [earth] = turnParts({ ...setup, speed_kmh: 0 });
        const [north, west] = turnParts(setup);
        const away = Math.abs(figures(setup).rest_deg ?? 0);
        const middle = panel * (i + 0.5);
        const x = middle + (key === "north" ? 30 : 0);
        const cancels = key === "west";
        return (
          <g key={key}>
            <Arrow
              x={x - (cancels ? 8 : 0)}
              y={foot}
              dx={0}
              dy={-perHour * earth}
              ink="currentColor"
              width={cancels || key === "stands" ? 3 : 2.4}
            />
            <Arrow
              x={x + (cancels ? 8 : 0)}
              y={cancels ? foot - perHour * earth : foot}
              dx={-perHour * west}
              dy={-perHour * (north - earth)}
              ink={hue(TRAVEL_HUE)}
              width={3}
            />
            {!cancels && (
              <Arrow x={x} y={foot} dx={-perHour * west} dy={-perHour * north} ink={hue(TURN_HUE)} width={5} />
            )}
            {!cancels && <circle cx={x} cy={foot} r={4} fill={hue(AXLE_HUE)} stroke="currentColor" />}
            <text x={middle} y={156} fontSize={11} fontWeight={600} textAnchor="middle" className="fill-current">
              {key === "stands" ? w("stands") : speed(speed_kmh)}
            </text>
            <text x={middle} y={170} fontSize={11} textAnchor="middle" className="fill-current">
              {key === "stands" ? "" : w(`to_${key}`)}
            </text>
            <text x={middle} y={186} fontSize={11} textAnchor="middle" className="fill-current">
              {cancels ? w("nothing") : w("off", { n: formatNumber(plain(away, 0), 0, locale) })}
            </text>
          </g>
        );
      })}
    </svg>
  );
});
