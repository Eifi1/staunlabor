/**
 * The drawings of the page on the way round the Moon and home: `SceneView`, `MissChart`, `MirrorView`.
 *
 * Apart from `freereturn-page.tsx` (the size limits): the page holds the state and the play, `freereturn-sections.tsx` the text below it. Every
 * way drawn is the port's (`simulate/freereturn.ts`), in the picture that turns with the Moon, so that Earth and Moon stand still in it.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  EARTH_KM,
  MOON_KM,
  PUSH_M_S,
  TURN_H,
  figures,
  misses,
  type Flight,
  type FreereturnFigures,
  type Point,
  type Setup,
} from "./simulate/freereturn";
import { STAGE, VIEW_FRAME } from "./stage";

const OUT_HUE = 1;
const HOME_HUE = 2;
const PUSH_HUE = 4;

/** The whole way above, the two close-ups below, in the scene's units. */
const SCENE = { width: 360, height: 372, x: 30, y: 100, perKm: 0.00073 } as const;
const PANEL = { y: 226, width: 168, height: 138, earth: 8, moon: 184 } as const;
/** How far the close-up of the Earth shows, from its centre up and down, km; of the Moon at least and at most. */
const EARTH_REACH_KM = 27_000;
const MOON_REACH_KM = [3_000, 7_500] as const;
/** The trick's drawing. */
const MIRROR = { width: 360, height: 200, x: 30, y: 100, perKm: 0.00073 } as const;
const CHART = { width: 340, height: 200, left: 38, right: 328, top: 26, base: 158 } as const;
/** The chart's heights over the Earth, thousands of km: from under the ground to the first top that holds the curve; and its pushes, m/s. */
const LOWEST = -8;
const TOPS = [25, 125] as const;
const PUSHES = Array.from({ length: 36 }, (_, i) => PUSH_M_S[0] + 2 * i);

interface Look {
  x: number;
  y: number;
  perKm: number;
}

const spot = (look: Look, x: number, y: number) => [look.x + look.perKm * x, look.y - look.perKm * y] as const;
const line = (look: Look, points: readonly Point[]) =>
  points
    .map(([, x, y]) => spot(look, x, y))
    .map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`)
    .join(" ");

/** Where the ship is at an hour, between the two steps beside it; at the end once the way is over. */
export function shipAt(path: readonly Point[], hour: number): Point {
  let [low, high] = [0, path.length - 1];
  if (hour >= path[high][0]) return path[high];
  while (high - low > 1) {
    const middle = (low + high) >> 1;
    if (path[middle][0] <= hour) low = middle;
    else high = middle;
  }
  const [[t0, x0, y0], [t1, x1, y1]] = [path[low], path[high]];
  const share = t1 > t0 ? (hour - t0) / (t1 - t0) : 0;
  return [hour, x0 + share * (x1 - x0), y0 + share * (y1 - y0)];
}

/** The way out, to the lowest point over the Moon, and the way back. */
function halves(flight: Flight): [Point[], Point[]] {
  const turn = shipAt(flight.path, flight.moon_h);
  const out = flight.path.filter(([hour]) => hour < flight.moon_h);
  const back = flight.path.filter(([hour]) => hour > flight.moon_h);
  return [
    [...out, turn],
    [turn, ...back],
  ];
}

function Ways({ flight, look, width = 1.8 }: { flight: Flight; look: Look; width?: number }) {
  const hue = useChartHue();
  const [out, back] = useMemo(() => halves(flight), [flight]);
  return (
    <g fill="none" strokeWidth={width} strokeLinejoin="round">
      <polyline points={line(look, out)} stroke={hue(OUT_HUE)} />
      <polyline points={line(look, back)} stroke={hue(HOME_HUE)} />
    </g>
  );
}

/** Words on the drawing, on a rim of the ground so that a line behind them does not cross them. */
function Words({
  x,
  y,
  anchor = "middle",
  fill,
  children,
}: {
  x: number;
  y: number;
  anchor?: "start" | "middle" | "end";
  fill?: string;
  children: string;
}) {
  return (
    <text
      x={x}
      y={y}
      textAnchor={anchor}
      fontSize={11.5}
      fill={fill ?? "currentColor"}
      stroke="var(--bg-surface-2)"
      strokeWidth={3}
      paintOrder="stroke"
    >
      {children}
    </text>
  );
}

/** Earth and Moon on their line, too small to see at this scale and so drawn larger. */
function Bodies({ look, distance_km }: { look: Look; distance_km: number }) {
  const { t } = useTranslation();
  const [ex, ey] = spot(look, 0, 0);
  const [mx, my] = spot(look, distance_km, 0);
  return (
    <g>
      <circle cx={ex} cy={ey} r={6} fill="currentColor" />
      <circle cx={mx} cy={my} r={3} fill="currentColor" fillOpacity={0.7} />
      <Words x={ex} y={ey + 34}>
        {t("experiments.freereturn.scene.earth")}
      </Words>
      <Words x={352} y={my - 16} anchor="end">
        {t("experiments.freereturn.scene.moon")}
      </Words>
    </g>
  );
}

/** Where a push was given: a ring on the way and its word above or below. */
function Mark({ flight, hour, word, below = false }: { flight: Flight; hour: number; word: string; below?: boolean }) {
  const hue = useChartHue();
  const [, x, y] = shipAt(flight.path, hour);
  const [px, py] = spot(SCENE, x, y);
  return (
    <g>
      <circle cx={px} cy={py} r={4} fill="var(--bg-surface-2)" stroke={hue(PUSH_HUE)} strokeWidth={2} />
      <Words x={Math.min(px, 300)} y={below ? py + 19 : py - 10}>
        {word}
      </Words>
    </g>
  );
}

function Ship({ look, at }: { look: Look; at: Point }) {
  const hue = useChartHue();
  const [x, y] = spot(look, at[1], at[2]);
  return <circle cx={x} cy={y} r={4.5} fill={hue(PUSH_HUE)} stroke="var(--bg-surface-2)" strokeWidth={1.5} />;
}

/** A close-up: a window on one of the two bodies, to scale, its words above it. */
function Panel({
  id,
  left,
  title,
  look,
  radius_km,
  flight,
  at,
}: {
  id: string;
  left: number;
  title: string;
  look: Look;
  radius_km: number;
  flight: Flight;
  at: Point;
}) {
  const box = { x: left, y: PANEL.y, width: PANEL.width, height: PANEL.height, rx: 6 };
  return (
    <g>
      <Words x={left + 2} y={PANEL.y - 8} anchor="start">
        {title}
      </Words>
      <clipPath id={id}>
        <rect {...box} />
      </clipPath>
      <rect {...box} fill="none" stroke="currentColor" strokeOpacity={0.4} />
      <g clipPath={`url(#${id})`}>
        <Ways flight={flight} look={look} width={2} />
        <circle
          cx={left + PANEL.width / 2}
          cy={PANEL.y + PANEL.height / 2}
          r={radius_km * look.perKm}
          fill="currentColor"
          fillOpacity={0.55}
        />
        <Ship look={look} at={at} />
      </g>
    </g>
  );
}

/** A close-up's look: a body in the middle of its window, `reach` km from there to its upper edge. */
function closeUp(left: number, body_km: number, reach: number): Look {
  const perKm = PANEL.height / 2 / reach;
  return { x: left + PANEL.width / 2 - perKm * body_km, y: PANEL.y + PANEL.height / 2, perKm };
}

/** The two close-ups' words: how high the ship passes the Moon, and how it arrives at the Earth. */
function usePanelWords(flight: Flight): { moon: string; earth: string } {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.freereturn.scene.${key}`, values);
  const km = (value: number) => formatNumber(value, 0, locale);
  const moon = flight.outcome === "moon" ? s("moon_struck") : s("moon_height", { height: km(flight.moon_km) });
  if (flight.outcome === "moon") return { moon, earth: s("earth_never") };
  if (flight.angle_deg === null) return { moon, earth: s("earth_height", { height: km(flight.earth_km ?? 0) }) };
  return { moon, earth: s("earth_angle", { angle: formatNumber(flight.angle_deg, 1, locale) }) };
}

/**
 * The way in the picture that turns with the Moon: above all of it, Earth left and Moon right, below both ends close up and to scale. The way
 * out in one colour, the way back in another, a ring at each push, and the ship at `hour`.
 */
export function SceneView({ setup, flight, hour }: { setup: Setup; flight: Flight; hour: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const words = usePanelWords(flight);
  const s = (key: string, values?: Record<string, string>) => t(`experiments.freereturn.scene.${key}`, values);
  const at = shipAt(flight.path, hour);
  const reach = Math.min(MOON_REACH_KM[1], Math.max(MOON_REACH_KM[0], 1.25 * (MOON_KM + flight.moon_km)));
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.freereturn.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Ways flight={flight} look={SCENE} />
      <Bodies look={SCENE} distance_km={setup.distance_km} />
      {setup.course === "landing" && <Mark flight={flight} hour={TURN_H} word={s("turn")} />}
      {setup.push_m_s !== 0 && <Mark flight={flight} hour={setup.push_h} word={s("push")} below />}
      <Ship look={SCENE} at={at} />
      <Words x={8} y={200} anchor="start">
        {s("hour", { hour: formatNumber(at[0], 1, locale) })}
      </Words>
      <Panel
        id="freereturn-earth"
        left={PANEL.earth}
        title={words.earth}
        look={closeUp(PANEL.earth, 0, EARTH_REACH_KM)}
        radius_km={EARTH_KM}
        flight={flight}
        at={at}
      />
      <Panel
        id="freereturn-moon"
        left={PANEL.moon}
        title={words.moon}
        look={closeUp(PANEL.moon, setup.distance_km, reach)}
        radius_km={MOON_KM}
        flight={flight}
        at={at}
      />
    </svg>
  );
}

const chartX = (push: number) =>
  CHART.left + ((push - PUSH_M_S[0]) / (PUSH_M_S[1] - PUSH_M_S[0])) * (CHART.right - CHART.left);
function chartY(km: number, top: number): number {
  const share = (km / 1000 - LOWEST) / (top - LOWEST);
  return CHART.base - Math.min(1, Math.max(0, share)) * (CHART.base - CHART.top);
}

/** The chart's axes: the height over the Earth, the ground at naught, and the push. */
function ChartAxes({ top }: { top: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (value: number) => formatNumber(value, 0, locale);
  return (
    <g>
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line
        x1={CHART.left}
        y1={chartY(0, top)}
        x2={CHART.right}
        y2={chartY(0, top)}
        stroke="currentColor"
        strokeDasharray="4 3"
      />
      {[0, 1, 2, 3, 4, 5]
        .map((i) => (i * top) / 5)
        .map((height) => (
          <text key={height} x={CHART.left - 5} y={chartY(1000 * height, top) + 4} textAnchor="end" fontSize={11}>
            {n(height)}
          </text>
        ))}
      {[-10, 0, 10, 20, 30, 40, 50, 60].map((push) => (
        <text key={push} x={chartX(push)} y={CHART.base + 14} textAnchor="middle" fontSize={11}>
          {n(push)}
        </text>
      ))}
      <text x={8} y={15} fontSize={11}>
        {t("experiments.freereturn.chart.height")}
      </text>
      <text x={(CHART.left + CHART.right) / 2} y={CHART.base + 32} textAnchor="middle" fontSize={11}>
        {t("experiments.freereturn.chart.push")}
      </text>
    </g>
  );
}

/** How far the ship misses the Earth by the push at the chosen hour: the curve, the push that meets the air, and the push now. */
export function MissChart({ setup, shown }: { setup: Setup; shown: FreereturnFigures }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { course, distance_km, aim_km, push_h } = setup;
  const { curve, top } = useMemo(() => {
    const heights = misses({ course, distance_km, aim_km, push_h, push_m_s: 0 }, PUSHES);
    const highest = Math.max(...heights.map((km) => km ?? 0)) / 1000;
    const top = highest > TOPS[0] ? TOPS[1] : TOPS[0];
    const curve = PUSHES.flatMap((push, i) => {
      const km = heights[i];
      return km === null ? [] : [`${chartX(push).toFixed(1)},${chartY(km, top).toFixed(1)}`];
    }).join(" ");
    return { curve, top };
  }, [course, distance_km, aim_km, push_h]);
  const now = shown.flight.earth_km;
  const needed = shown.needed_m_s;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.freereturn.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      fill="currentColor"
      data-no-dock
    >
      <ChartAxes top={top} />
      <polyline points={curve} fill="none" stroke={hue(HOME_HUE)} strokeWidth={2} />
      {needed !== null && (
        <line
          x1={chartX(needed)}
          y1={CHART.top}
          x2={chartX(needed)}
          y2={CHART.base}
          stroke={hue(PUSH_HUE)}
          strokeWidth={1.5}
        />
      )}
      {now !== null && <circle cx={chartX(setup.push_m_s)} cy={chartY(now, top)} r={4.5} fill={hue(PUSH_HUE)} />}
    </svg>
  );
}

/** The trick: the free return and its mirror line, both halves alike; and dashed the landing course, whose way back is not its way out. */
export function MirrorView({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const [free, landing] = useMemo(
    () => (["free", "landing"] as const).map((course) => figures({ ...start, course, push_m_s: 0 }).flight),
    [start],
  );
  const s = (key: string) => t(`experiments.freereturn.scene.${key}`);
  return (
    <svg
      viewBox={`0 0 ${MIRROR.width} ${MIRROR.height}`}
      role="img"
      aria-label={t("experiments.freereturn.view_mirror")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={8} y1={MIRROR.y} x2={352} y2={MIRROR.y} stroke="currentColor" strokeDasharray="2 4" />
      <polyline
        points={line(MIRROR, landing.path)}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.8}
        strokeDasharray="5 4"
      />
      <Ways flight={free} look={MIRROR} width={2.2} />
      <Bodies look={MIRROR} distance_km={start.distance_km} />
      <Words x={190} y={32}>
        {s("out")}
      </Words>
      <Words x={190} y={176}>
        {s("back")}
      </Words>
    </svg>
  );
}
