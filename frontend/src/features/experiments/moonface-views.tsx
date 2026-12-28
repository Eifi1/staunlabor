/**
 * The drawings of the page of the Moon's one face: `SceneView`, `LockChart`, `RoundsView`, and the times and turns as words.
 *
 * Apart from `moonface-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `moonface-sections.tsx` the text below it, and this file the drawings. Every time and turn is the port's (`simulate/moonface.ts`).
 * The moon and its bulges are drawn far too large, which the caption says; its seas are circles of their catalogued place and size, a sketch.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { SEAS } from "./simulate/libration";
import { AGE_A, DISTANCE, MOONS, figures, type Moon, type MoonfaceFigures, type Setup } from "./simulate/moonface";
import { STAGE, VIEW_FRAME } from "./stage";

/** The palette's blue for the planet, purple for the moon chosen, red for the brake and the middle of the face. */
const PLANET_HUE = 2;
const MOON_HUE = 1;
const PULL_HUE = 4;
/** The moon's two halves and its seas, the same in both themes, as the moon is. */
const NEAR = "#f4efe0";
const FAR = "#a39e90";
const SEA = "#8f8b80";

const RAD = Math.PI / 180;
const TURN = 2 * Math.PI;
type Translate = (key: string, values?: Record<string, string>) => string;
type Point = readonly [number, number];
const points = (list: readonly Point[]) => list.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
/** `r` away from a point, at an angle counted against the clock. */
const away = ([x, y]: Point, r: number, angle: number): Point => [x + r * Math.cos(angle), y - r * Math.sin(angle)];

/** The units a time is written in, years each, the longest first. */
const UNITS = [
  ["trillion", 1e12],
  ["billion", 1e9],
  ["million", 1e6],
  ["years", 1],
  ["day", 1 / 365.25],
] as const;

/** A time as the page writes it: days, years, then millions, billions and trillions of them, long ones to three digits. */
export function timeText(years: number, t: Translate, locale: string): string {
  const [key, unit] = UNITS.find(([, length]) => years * 1.0005 >= length) ?? UNITS[UNITS.length - 1];
  const n = years / unit;
  const step = n < 1000 ? 1 : 10 ** (Math.floor(Math.log10(n)) - 2);
  const whole = n >= (unit > 1 ? 99.95 : 9.95);
  return t(`experiments.moonface.time.${key}`, {
    n: formatNumber(whole ? step * Math.round(n / step) : n, whole ? 0 : 1, locale),
  });
}

/** One turn as the page writes it: hours, or days once it takes more than two of them. */
export function turnText(hours: number, t: Translate, locale: string): string {
  return hours < 48.05
    ? `${formatNumber(hours, 1, locale)}\u00a0h`
    : `${formatNumber(hours / 24, 1, locale)}\u00a0${t("experiments.moonface.time.days")}`;
}

/** Turns a round: a moon that is not locked yet never reads as exactly one. */
export function ratioText(shown: MoonfaceFigures, locale: string): string {
  if (shown.state === "locked") return formatNumber(1, 0, locale);
  const digits = Math.abs(shown.ratio - 1) < 0.05 ? 4 : shown.ratio < 10 ? 2 : shown.ratio < 1000 ? 1 : 0;
  return formatNumber(shown.ratio, digits, locale);
}

/** The scene in its own units: the path from above on the left, the moon's disc as its planet sees it on the right. */
const SCENE = { width: 480, height: 322 } as const;
const PATH = { at: [124, 152], r: 90, moon: 19, planet: 15 } as const;
const DISC = { x: 362, y: 152, r: 102 } as const;
/** How far the bulges stand ahead of the planet, or behind, degrees: drawn far too large. */
const LEAD_DEG = 24;

/** The moon from above, `towards` the angle to its planet and `turned` how far the middle of its face is from there, radians. */
function MoonFromAbove({ at, r, towards, turned }: { at: Point; r: number; towards: number; turned: number }) {
  const hue = useChartHue();
  const face = towards + turned;
  const [ax, ay] = away(at, r, face - Math.PI / 2);
  const [bx, by] = away(at, r, face + Math.PI / 2);
  const [mx, my] = away(at, r - 3, face);
  return (
    <g>
      <circle cx={at[0]} cy={at[1]} r={r} fill={FAR} stroke="currentColor" />
      <path d={`M${ax},${ay} A${r},${r} 0 0 0 ${bx},${by} Z`} fill={NEAR} stroke="currentColor" />
      <circle cx={mx} cy={my} r={4} fill={hue(PULL_HUE)} stroke="currentColor" />
    </g>
  );
}

/** The path from above its north: the planet, the moon with its two bulges, and the brake or the push on its turning. */
function PathView({
  moon,
  shown,
  round,
  turned,
}: {
  moon: Moon;
  shown: MoonfaceFigures;
  round: number;
  turned: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string) => t(`experiments.moonface.scene.${key}`);
  const [cx, cy] = PATH.at;
  const at = away(PATH.at, PATH.r, round);
  const towards = round + Math.PI;
  const way = shown.state === "locked" ? 0 : shown.ratio > 1 ? 1 : -1;
  const bulges = towards + way * LEAD_DEG * RAD;
  // On the side away from the planet, against the turning where it is too fast.
  const arc = Array.from({ length: 13 }, (_, k) => away(at, PATH.moon + 12, round - way * (k / 6 - 1) * 50 * RAD));
  return (
    <g>
      <text x={cx} y={18} fontSize={13} textAnchor="middle" className="fill-current">
        {s("above")}
      </text>
      <circle cx={cx} cy={cy} r={PATH.r} fill="none" stroke="currentColor" strokeOpacity={0.4} />
      <line x1={cx} y1={cy} x2={at[0]} y2={at[1]} stroke="currentColor" strokeOpacity={0.6} strokeDasharray="3 3" />
      <circle cx={cx} cy={cy} r={PATH.planet} fill={hue(PLANET_HUE)} stroke="currentColor" />
      <text
        x={cx}
        y={cy + 33}
        fontSize={13}
        textAnchor="middle"
        className="fill-current"
        stroke="var(--bg-surface-2)"
        strokeWidth={4}
        paintOrder="stroke"
      >
        {s(`planets.${moon}`)}
      </text>
      <ellipse
        cx={at[0]}
        cy={at[1]}
        rx={PATH.moon * 1.4}
        ry={PATH.moon * 1.02}
        transform={`rotate(${(-bulges / RAD).toFixed(2)} ${at[0].toFixed(2)} ${at[1].toFixed(2)})`}
        fill={hue(MOON_HUE)}
        fillOpacity={0.6}
      />
      <MoonFromAbove at={at} r={PATH.moon} towards={towards} turned={turned} />
      {way !== 0 && (
        <polyline
          points={points(arc)}
          fill="none"
          stroke={hue(PULL_HUE)}
          strokeWidth={2.4}
          markerEnd="url(#moonface-head)"
        />
      )}
      <text x={cx} y={292} fontSize={13} textAnchor="middle" className="fill-current">
        {s("ratio")}
      </text>
      <text x={cx} y={312} fontSize={15} fontWeight={600} textAnchor="middle" className="fill-current">
        {ratioText(shown, locale)}
      </text>
    </g>
  );
}

/** The outline of a sea turned by `turned`, or null while all of it is behind the edge; what is behind stands on the edge. */
function seaDrawn([lat, lon, km]: readonly [number, number, number], turned: number): Point[] | null {
  const reach = km / 2 / 1737.15;
  const outline = Array.from({ length: 24 }, (_, k) => {
    const angle = (k * TURN) / 24;
    const north = lat * RAD + reach * Math.sin(angle);
    const east = lon * RAD + turned + (reach * Math.cos(angle)) / Math.cos(lat * RAD);
    const [right, up] = [Math.cos(north) * Math.sin(east), Math.sin(north)];
    return { right, up, near: Math.cos(north) * Math.cos(east) };
  });
  if (outline.every(({ near }) => near <= 0)) return null;
  return outline.map(({ right, up, near }) => {
    const out = near >= 0 ? 1 : 1 / Math.max(1e-6, Math.hypot(right, up));
    return [DISC.x + DISC.r * right * out, DISC.y - DISC.r * up * out];
  });
}

/** The far half's part of the disc: from one edge to the line between the halves, itself half an ellipse. */
function farHalf(turned: number): string | null {
  const { x, y, r } = DISC;
  const left = Math.sin(turned) > 0;
  const edge = (left ? -1 : 1) * Math.cos(turned) * r;
  // Face on: nothing of it, not even a hair's breadth along the edge.
  if (Math.abs(Math.sin(turned)) < 1e-6 && Math.cos(turned) > 0) return null;
  return `M${x},${y - r} A${r},${r} 0 0 ${left ? 0 : 1} ${x},${y + r} A${Math.abs(edge)},${r} 0 0 ${edge > 0 ? 0 : 1} ${x},${y - r} Z`;
}

/** The moon's disc as the planet sees it, north up. */
function DiscView({ moon, shown, turned }: { moon: Moon; shown: MoonfaceFigures; turned: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string) => t(`experiments.moonface.scene.${key}`);
  const { x, y, r } = DISC;
  const far = farHalf(turned);
  const seas = moon === "moon" ? Object.entries(SEAS) : [];
  return (
    <g>
      <text x={x} y={18} fontSize={13} textAnchor="middle" className="fill-current">
        {s(`seen.${moon}`)}
      </text>
      <circle cx={x} cy={y} r={r} fill={NEAR} />
      {far && <path d={far} fill={FAR} />}
      {seas.map(([name, sea]) => {
        const outline = seaDrawn(sea, turned);
        return outline && <polygon key={name} points={points(outline)} fill={SEA} fillOpacity={0.85} />;
      })}
      <circle cx={x} cy={y} r={r} fill="none" stroke="currentColor" />
      {Math.cos(turned) > 0 && (
        <ellipse
          cx={x + r * Math.sin(turned)}
          cy={y}
          rx={Math.max(1.5, 7 * Math.cos(turned))}
          ry={7}
          fill={hue(PULL_HUE)}
          stroke="#33363f"
        />
      )}
      <text x={x} y={292} fontSize={13} textAnchor="middle" className="fill-current">
        {s("again")}
      </text>
      <text x={x} y={312} fontSize={15} fontWeight={600} textAnchor="middle" className="fill-current">
        {shown.again_h === null ? s("always") : turnText(shown.again_h, t, locale)}
      </text>
    </g>
  );
}

/**
 * On the left the moon on its path from above, its bulges ahead of its planet or behind it and the red arrow for the brake or the
 * push; on the right its disc as the planet sees it, turned by the same angle. `round` is the way round and `turned` how far the
 * middle of the face stands from the planet, both in turns.
 */
export function SceneView({
  setup,
  shown,
  round,
  turned,
}: {
  setup: Setup;
  shown: MoonfaceFigures;
  round: number;
  turned: number;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.moonface.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <marker
          id="moonface-head"
          viewBox="0 0 8 8"
          refX={5}
          refY={4}
          markerWidth={4.5}
          markerHeight={4.5}
          orient="auto"
        >
          <path d="M0,0 L8,4 L0,8 Z" fill={hue(PULL_HUE)} />
        </marker>
      </defs>
      <PathView moon={setup.moon} shown={shown} round={round * TURN} turned={turned * TURN} />
      <DiscView moon={setup.moon} shown={shown} turned={turned * TURN} />
    </svg>
  );
}

/** The chart's frame, in its own units: years upwards and shares of the real distance to the right, both by powers of ten. */
const CHART = { width: 360, height: 232, left: 36, right: 292, top: 24, base: 200, decades: 18 } as const;
const chartX = (share: number) =>
  CHART.left + (Math.log(share / DISTANCE[0]) / Math.log(DISTANCE[1] / DISTANCE[0])) * (CHART.right - CHART.left);
const chartY = (years: number) => CHART.base - (Math.log10(years) / CHART.decades) * (CHART.base - CHART.top);
const DECADES = [
  [3, "10³"],
  [6, "10⁶"],
  [9, "10⁹"],
  [12, "10¹²"],
  [15, "10¹⁵"],
] as const;

/** The time to the lock over the distance; what is under a year is left out. */
function lockCurve(moon: Moon, turn_h: number): string {
  const list = Array.from({ length: 81 }, (_, i): Point => {
    const share = Math.min(DISTANCE[1], DISTANCE[0] * (DISTANCE[1] / DISTANCE[0]) ** (i / 80));
    return [share, figures({ moon, distance: share, turn_h, gone: 0 }).lock_a];
  });
  return points(list.filter(([, years]) => years >= 1).map(([share, years]) => [chartX(share), chartY(years)]));
}

/**
 * How long each of the page's moons takes to the lock at other distances, from the first turn set: the moon chosen in colour, a ring
 * at the distance set; across, the 4.5 billion years there have been.
 */
export function LockChart({ setup, shown }: { setup: Setup; shown: MoonfaceFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.moonface.chart.${key}`);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.moonface.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <text x={8} y={14} fontSize={11} className="fill-current">
        {c("years")}
      </text>
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      {DECADES.map(([power, word]) => (
        <g key={power}>
          <line
            x1={CHART.left}
            y1={chartY(10 ** power)}
            x2={CHART.right}
            y2={chartY(10 ** power)}
            stroke="currentColor"
            strokeOpacity={0.15}
          />
          <text x={CHART.left - 4} y={chartY(10 ** power) + 4} fontSize={11} textAnchor="end" className="fill-current">
            {word}
          </text>
        </g>
      ))}
      {[0.1, 0.3, 1, 3].map((share) => (
        <text
          key={share}
          x={chartX(share)}
          y={CHART.base + 15}
          fontSize={11}
          textAnchor="middle"
          className="fill-current"
        >
          {`${formatNumber(share, share < 1 ? 1 : 0, locale)}×`}
        </text>
      ))}
      <line
        x1={CHART.left}
        y1={chartY(AGE_A)}
        x2={CHART.right}
        y2={chartY(AGE_A)}
        stroke={hue(PULL_HUE)}
        strokeDasharray="5 3"
      />
      {MOONS.map((moon) => {
        const chosen = moon === setup.moon;
        const end = figures({ ...setup, moon, distance: DISTANCE[1], gone: 0 }).lock_a;
        return (
          <g key={moon}>
            <polyline
              points={lockCurve(moon, setup.turn_h)}
              fill="none"
              stroke={chosen ? hue(MOON_HUE) : "currentColor"}
              strokeOpacity={chosen ? 1 : 0.5}
              strokeWidth={chosen ? 2.4 : 1.2}
            />
            <text
              x={CHART.right + 6}
              y={chartY(end) + 4}
              fontSize={11}
              fontWeight={chosen ? 600 : 400}
              className="fill-current"
            >
              {t(`experiments.moonface.play.moons.${moon}`)}
            </text>
          </g>
        );
      })}
      <text
        x={130}
        y={chartY(AGE_A) + 13}
        fontSize={11}
        textAnchor="middle"
        className="fill-current"
        stroke="var(--bg-surface-2)"
        strokeWidth={4}
        paintOrder="stroke"
      >
        {c("age")}
      </text>
      {shown.lock_a >= 1 && (
        <circle
          cx={chartX(setup.distance)}
          cy={chartY(shown.lock_a)}
          r={5}
          fill="none"
          stroke={hue(MOON_HUE)}
          strokeWidth={2.4}
        />
      )}
    </svg>
  );
}

/** The trick's two rounds, in their own units. */
const ROUNDS = { width: 480, height: 236, y: 122, r: 72, moon: 17 } as const;

/**
 * Two rounds from above, the moon drawn at four places: on the left it turns once on the way and keeps its pale half towards the
 * planet, on the right it does not turn, and the planet sees all of it.
 */
export function RoundsView() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const both = [
    { key: "once", x: 120, turns: true },
    { key: "never", x: 360, turns: false },
  ];
  return (
    <svg
      viewBox={`0 0 ${ROUNDS.width} ${ROUNDS.height}`}
      role="img"
      aria-label={t("experiments.moonface.view_rounds")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {both.map(({ key, x, turns }) => (
        <g key={key}>
          <text x={x} y={20} fontSize={13} fontWeight={600} textAnchor="middle" className="fill-current">
            {t(`experiments.moonface.trick.${key}`)}
          </text>
          <circle cx={x} cy={ROUNDS.y} r={ROUNDS.r} fill="none" stroke="currentColor" strokeOpacity={0.4} />
          <circle cx={x} cy={ROUNDS.y} r={14} fill={hue(PLANET_HUE)} stroke="currentColor" />
          {[0, 1, 2, 3].map((quarter) => {
            const round = (quarter * Math.PI) / 2;
            return (
              <MoonFromAbove
                key={quarter}
                at={away([x, ROUNDS.y], ROUNDS.r, round)}
                r={ROUNDS.moon}
                towards={round + Math.PI}
                turned={turns ? 0 : -round}
              />
            );
          })}
        </g>
      ))}
    </svg>
  );
}
