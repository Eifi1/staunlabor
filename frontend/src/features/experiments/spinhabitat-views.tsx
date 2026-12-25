/**
 * The drawings of the turning ring's page: `RingView`, `TurnsChart`, `OffsetChart`. The page holds the state and the
 * play, `spinhabitat-sections.tsx` the text below it. Every number drawn is the port's (`simulate/spinhabitat.ts`).
 */

import { useId, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  dropOffsetM,
  figures,
  outside,
  PERSON_M,
  PROPOSALS_RPM,
  RADIUS_M,
  rate,
  riding,
  RPM,
  type HabitatFigures,
  type Setup,
} from "./simulate/spinhabitat";
import { STAGE, VIEW_FRAME } from "./stage";

const BALL_HUE = 1;
const OFFSET_HUE = 4;
const LIMIT_HUE = 2;

export type Seen = "inside" | "outside";
type Point = readonly [number, number];

/** The scene in its own units: the band the ring is drawn in, the feet's line and the room the whole flight gets. */
const SCENE = { width: 360, height: 300, top: 28, bottom: 262, floor: 248, wide: 290, high: 208 };
const SAMPLES = 90;
/** Room beside the outermost thing drawn, m; the marks on the floor stand about this far apart, units. */
const ASIDE_M = 0.6;
const MARKS = 48;
/** A person is drawn at least this tall, units: to scale one would not be seen in the largest rings. */
const SMALLEST = 12;

/** The floor `angle` round from where the feet stood at the throw, metres along and up. */
const floorAt = (radius: number, angle: number): Point => [radius * Math.sin(angle), radius * (1 - Math.cos(angle))];

interface Fit {
  scale: number;
  middle: number;
}

/** The largest scale at which the whole flight, and whoever stands in the ring meanwhile, has room. */
function fitOf(setup: Setup, seen: Seen, path: Point[], turned: number): Fit {
  const feet = Array.from({ length: SAMPLES + 1 }, (_, i) =>
    floorAt(setup.radius_m, seen === "outside" ? (turned * i) / SAMPLES : 0),
  );
  const xs = [...path, ...feet].map(([x]) => x);
  const top = Math.max(PERSON_M, setup.height_m, ...path.map(([, y]) => y), ...feet.map(([, y]) => y));
  const [low, high] = [Math.min(...xs) - ASIDE_M, Math.max(...xs) + ASIDE_M];
  return { scale: Math.min(SCENE.wide / (high - low), SCENE.high / top), middle: (low + high) / 2 };
}

const toScene = ({ scale, middle }: Fit, [x, y]: Point): Point => [
  SCENE.width / 2 + (x - middle) * scale,
  SCENE.floor - y * scale,
];

const line = (fit: Fit, points: Point[]) =>
  points
    .map((p) => toScene(fit, p))
    .map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`)
    .join(" ");

/** Points along the floor from one angle to another. */
const arc = (radius: number, from: number, to: number): Point[] =>
  Array.from({ length: 121 }, (_, i) => floorAt(radius, from + ((to - from) * i) / 120));

/** How far round, either way, the floor can be seen in the drawing. */
function inSight(radius: number, { scale, middle }: Fit): number {
  const reach = Math.abs(middle) + SCENE.width / 2 / scale;
  return reach >= radius ? Math.PI : Math.asin(reach / radius);
}

/** The floor, with marks that go round with it, so that one sees it turn from outside. */
function Floor({ radius, fit, turned }: { radius: number; fit: Fit; turned: number }) {
  const sight = inSight(radius, fit);
  const step = (2 * Math.PI) / Math.max(6, Math.round((2 * Math.PI * radius * fit.scale) / MARKS));
  const first = Math.ceil((-sight - turned) / step);
  const count = Math.min(64, Math.floor((2 * sight) / step) + 1);
  return (
    <g stroke="currentColor">
      <polyline points={line(fit, arc(radius, -sight, sight))} fill="none" strokeWidth={3} />
      {Array.from({ length: count }, (_, i) => {
        const angle = turned + (first + i) * step;
        const [x, y] = toScene(fit, floorAt(radius, angle));
        return (
          <line key={i} x1={x} y1={y} x2={x + 7 * Math.sin(angle)} y2={y + 7 * Math.cos(angle)} strokeWidth={1.5} />
        );
      })}
    </g>
  );
}

/** Somebody standing on the floor `angle` round, the head towards the axis. */
function Person({ radius, angle, fit, faint = false }: { radius: number; angle: number; fit: Fit; faint?: boolean }) {
  const [x, y] = toScene(fit, floorAt(radius, angle));
  const h = Math.max(SMALLEST, PERSON_M * fit.scale);
  const turn = (-angle * 180) / Math.PI;
  return (
    <g
      transform={`translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${turn.toFixed(2)})`}
      stroke="currentColor"
      strokeOpacity={faint ? 0.35 : 1}
      strokeWidth={Math.min(3, Math.max(1.2, h / 30))}
      strokeLinecap="round"
      fill="none"
    >
      <circle cx={0} cy={-0.91 * h} r={0.09 * h} />
      <path
        d={[
          `M0,${(-0.82 * h).toFixed(1)} V${(-0.45 * h).toFixed(1)}`,
          `M${(-0.1 * h).toFixed(1)},0 L0,${(-0.45 * h).toFixed(1)} L${(0.1 * h).toFixed(1)},0`,
          `M${(-0.15 * h).toFixed(1)},${(-0.5 * h).toFixed(1)} L0,${(-0.75 * h).toFixed(1)}`,
          `L${(0.15 * h).toFixed(1)},${(-0.5 * h).toFixed(1)}`,
        ].join(" ")}
      />
    </g>
  );
}

/** A distance along the floor in words: centimetres below a metre. */
export function lengthText(metres: number, locale: string): string {
  const far = Math.abs(metres);
  return far < 0.995 ? `${formatNumber(100 * far, 0, locale)}\u00a0cm` : `${formatNumber(far, 2, locale)}\u00a0m`;
}

/** The drawing's last line: where the ball came down. */
function useLanded(shown: HabitatFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const v = (key: string, o?: Record<string, string>) => t(`experiments.spinhabitat.drawing.${key}`, o);
  if (shown.offset_m === null) return v(shown.still ? "never" : "drifts");
  if (Math.abs(shown.offset_m) < 0.005) return v("feet");
  return v(shown.offset_m < 0 ? "behind" : "ahead", { d: lengthText(shown.offset_m, locale) });
}

/**
 * The part of the ring where the ball flies, the axis above: as the people in the ring see it, who stand still, or
 * from outside, where they go round with the floor. The path whole and faint, the part flown strong; once the ball is
 * down, the stretch of floor from the feet to it.
 */
export function RingView({
  setup,
  shown,
  seen,
  clock,
  end,
}: {
  setup: Setup;
  shown: HabitatFigures;
  seen: Seen;
  /** The time since the throw and the flight's whole length, s. */
  clock: number;
  end: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const clip = useId();
  const landed = useLanded(shown);
  const { radius_m: radius, height_m: height } = setup;
  const place = seen === "inside" ? riding : outside;
  const turned = seen === "inside" ? 0 : rate(setup.rpm) * clock;
  const { path, fit } = useMemo(() => {
    const at = seen === "inside" ? riding : outside;
    const points = Array.from({ length: SAMPLES + 1 }, (_, i): Point => at(setup, (end * i) / SAMPLES));
    return { path: points, fit: fitOf(setup, seen, points, rate(setup.rpm) * end) };
  }, [setup, seen, end]);
  const now = place(setup, clock);
  const flown = [...path.filter((_, i) => (end * i) / SAMPLES < clock), now];
  const [ballX, ballY] = toScene(fit, now);
  const [handX, handY] = toScene(fit, [0, height]);
  const [footX, footY] = toScene(fit, [0, 0]);
  const down = clock >= end;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t(`experiments.spinhabitat.view_${seen}`)}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <clipPath id={clip}>
          <rect x={0} y={SCENE.top} width={SCENE.width} height={SCENE.bottom - SCENE.top} />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clip})`}>
        <Floor radius={radius} fit={fit} turned={turned} />
        {down && shown.offset_m !== null && (
          <polyline
            points={line(fit, arc(radius, turned, turned + shown.offset_m / radius))}
            fill="none"
            stroke={hue(OFFSET_HUE)}
            strokeWidth={6}
          />
        )}
        <line x1={handX} y1={handY} x2={footX} y2={footY} stroke="currentColor" strokeDasharray="3 4" />
        {seen === "outside" && <Person radius={radius} angle={0} fit={fit} faint />}
        <Person radius={radius} angle={turned} fit={fit} />
        <polyline
          points={line(fit, path)}
          fill="none"
          stroke={hue(BALL_HUE)}
          strokeOpacity={0.5}
          strokeWidth={1.5}
          strokeDasharray="4 4"
        />
        <polyline points={line(fit, flown)} fill="none" stroke={hue(BALL_HUE)} strokeWidth={2.5} />
        <circle cx={handX} cy={handY} r={4} fill="none" stroke={hue(BALL_HUE)} strokeWidth={1.5} />
        <circle cx={ballX} cy={ballY} r={6} fill={hue(BALL_HUE)} />
      </g>
      <text x={10} y={19} fontSize={12} className="fill-current">
        {`${t("experiments.spinhabitat.drawing.turning")} →`}
      </text>
      <text x={SCENE.width - 10} y={19} fontSize={12} textAnchor="end" className="fill-current">
        {`${formatNumber(clock, 2, locale)}\u00a0s`}
      </text>
      {(down || shown.offset_m === null) && (
        <text x={SCENE.width / 2} y={284} fontSize={12} textAnchor="middle" className="fill-current">
          {landed}
        </text>
      )}
    </svg>
  );
}

/** Both charts' frame, in their own units: the ring's radius to the right, on a logarithmic scale. */
const CHART = { width: 360, height: 230, left: 40, right: 346, base: 188, top: 28 };
const RADII = [10, 100, 1000];

const radiusX = (radius: number) =>
  CHART.left + (Math.log(radius / RADIUS_M[0]) / Math.log(RADIUS_M[1] / RADIUS_M[0])) * (CHART.right - CHART.left);

/** Radii evenly spread over the logarithmic axis. */
const ALONG = Array.from({ length: 81 }, (_, i) =>
  Math.min(RADIUS_M[1], RADIUS_M[0] * (RADIUS_M[1] / RADIUS_M[0]) ** (i / 80)),
);

/** The axes, the radius' marks and the two axes' words. */
function Axes({ words }: { words: string }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { left, right, base, top, height } = CHART;
  return (
    <>
      <path d={`M${left},${top} V${base} H${right}`} fill="none" stroke="currentColor" />
      {RADII.map((radius) => (
        <g key={radius}>
          <line x1={radiusX(radius)} y1={base} x2={radiusX(radius)} y2={base + 4} stroke="currentColor" />
          <text
            x={radiusX(radius)}
            y={base + 17}
            fontSize={11}
            textAnchor={radius === RADIUS_M[1] ? "end" : "middle"}
            className="fill-current"
          >
            {formatNumber(radius, 0, locale)}
          </text>
        </g>
      ))}
      <text x={6} y={16} fontSize={11} className="fill-current">
        {words}
      </text>
      <text x={right} y={height - 7} fontSize={11} textAnchor="end" className="fill-current">
        {t("experiments.spinhabitat.chart.radius")}
      </text>
    </>
  );
}

const TURNS = [1, 3, 4, 6, 10];
/** The proposals' limits, each once. */
const LIMITS = [...new Set(PROPOSALS_RPM)];

const turnsY = (rpm: number) =>
  CHART.base - (Math.log(rpm / RPM[0]) / Math.log(RPM[1] / RPM[0])) * (CHART.base - CHART.top);

/** Turns a minute over the ring's radius: the line on which one weighs as much as on the Earth, the proposals' limits
 *  dashed, and the ring now. */
export function TurnsChart({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { left, right, width, height } = CHART;
  const { oneG, last } = useMemo(() => {
    const turns = ALONG.map((radius) => figures({ ...setup, radius_m: radius }).one_g_rpm);
    return {
      oneG: turns.map((rpm, i) => `${radiusX(ALONG[i]).toFixed(1)},${turnsY(rpm).toFixed(1)}`).join(" "),
      last: turnsY(turns[turns.length - 1]),
    };
  }, [setup]);
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      data-no-dock
      aria-label={t("experiments.spinhabitat.view_turns")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes words={t("experiments.spinhabitat.chart.turns")} />
      {LIMITS.map((rpm) => (
        <line
          key={rpm}
          x1={left}
          y1={turnsY(rpm)}
          x2={right}
          y2={turnsY(rpm)}
          stroke={hue(LIMIT_HUE)}
          strokeWidth={1.5}
          strokeDasharray="5 4"
        />
      ))}
      {TURNS.map((rpm) => (
        <text key={rpm} x={left - 6} y={turnsY(rpm) + 4} fontSize={11} textAnchor="end" className="fill-current">
          {rpm}
        </text>
      ))}
      <polyline points={oneG} fill="none" stroke={hue(OFFSET_HUE)} strokeWidth={2} />
      <text x={right - 2} y={last - 10} fontSize={11} textAnchor="end" className="fill-current">
        1 g
      </text>
      <circle
        cx={radiusX(setup.radius_m)}
        cy={turnsY(setup.rpm)}
        r={5.5}
        fill={hue(BALL_HUE)}
        stroke="var(--bg-surface-2)"
        strokeWidth={1.5}
      />
    </svg>
  );
}

/** The trick's ball is let go from here, m; the rings named on its curve, m; the axis' marks, cm. */
const FROM_M = 1.5;
const NAMED = [10, 56, 224];
const BEHIND_CM = [0, 50, 100];

const behindY = (cm: number) => CHART.base - (cm / 100) * (CHART.base - CHART.top);

/** How far behind the feet a ball let go lands, over the ring's radius: one curve for every turning. */
export function OffsetChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, width, height } = CHART;
  const curve = ALONG.map(
    (radius) => `${radiusX(radius).toFixed(1)},${behindY(100 * dropOffsetM(radius, FROM_M)).toFixed(1)}`,
  ).join(" ");
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      data-no-dock
      aria-label={t("experiments.spinhabitat.view_offset")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes words={t("experiments.spinhabitat.chart.behind")} />
      {BEHIND_CM.map((cm) => (
        <text key={cm} x={left - 6} y={behindY(cm) + 4} fontSize={11} textAnchor="end" className="fill-current">
          {cm}
        </text>
      ))}
      <polyline points={curve} fill="none" stroke={hue(BALL_HUE)} strokeWidth={2} />
      {NAMED.map((radius) => {
        const behind = dropOffsetM(radius, FROM_M);
        const [x, y] = [radiusX(radius), behindY(100 * behind)];
        return (
          <g key={radius}>
            <circle cx={x} cy={y} r={4.5} fill={hue(OFFSET_HUE)} />
            <text x={x + 8} y={y - 7} fontSize={11} className="fill-current">
              {`${radius}\u00a0m: ${lengthText(behind, locale)}`}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
