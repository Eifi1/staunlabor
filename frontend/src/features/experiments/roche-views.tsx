/**
 * The drawings of the page about a moon too close to its planet: `SceneView`,
 * `DensityChart`, `ShapeChart`.
 *
 * Apart from `roche-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `roche-sections.tsx` the
 * text below it, and this file the drawings. Every length drawn is the port's
 * (`simulate/roche.ts`); that the moon on the map is drawn too large, the
 * caption says.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  DENSITIES,
  DENSITY,
  DISTANCES,
  LAST_LENGTH,
  LAST_SHAPE,
  LAST_WIDTH,
  LOCKED,
  LOOSE,
  MOONS,
  RADIUS_KM,
  RINGS_KM,
  balance,
  densityAt,
  drift,
  type Axes,
  type Planet,
  type RocheFigures,
  type Setup,
} from "./simulate/roche";
import { STAGE, VIEW_FRAME } from "./stage";

/** The palette's blue for the planet and its rings, purple for the moon, red for the tide. */
const PLANET_HUE = 2;
const MOON_HUE = 1;
const TIDE_HUE = 4;

/** The scene in its own units: the map's middle and a planet's radius, how far out it reaches. */
const MAP = { width: 560, height: 300, cx: 152, cy: 152, r: 34, most: 4.2, moon: 5 };
/** The moon enlarged: its frame, its middle and the radius of the ball. */
const CLOSE = { x: 312, y: 30, width: 240, height: 172, cx: 432, cy: 116, r: 32 };
/** The two bars under it: the moon's own pull is always as long. */
const BARS = { x: 312, own: 106, width: 240, first: 232, second: 270, height: 9 };
/** The pieces a loose moon is drawn with. */
const PIECES = 140;

/** The pieces' places in a disc of radius 1, by the golden angle. */
const PLACES = Array.from({ length: PIECES }, (_, k) => {
  const r = Math.sqrt((k + 0.5) / PIECES);
  const a = k * 2.399963229728653;
  return [r * Math.cos(a), r * Math.sin(a)] as const;
});
const LAST_AXES: Axes = [LAST_LENGTH, LAST_WIDTH * LAST_LENGTH, LAST_SHAPE * LAST_LENGTH];

/** Where the pieces are, in the moon's radii from its middle: in the shape it has or had last, or let go. */
function piecesAt(axes: Axes | null, rounds: number): (readonly [number, number])[] {
  const [long, wide] = axes ?? LAST_AXES;
  return PLACES.map(([x, y]) =>
    axes || rounds === 0 ? ([x * long, y * wide] as const) : drift(x * long, y * wide, rounds),
  );
}

/** Saturn's three main rings to scale; the other planets are drawn without. */
function Rings() {
  const hue = useChartHue();
  const opacity = [0.22, 0.6, 0.42];
  return (
    <g>
      {RINGS_KM.map(([inner, outer], k) => (
        <circle
          key={inner}
          cx={MAP.cx}
          cy={MAP.cy}
          r={((inner + outer) / 2 / RADIUS_KM.saturn) * MAP.r}
          fill="none"
          stroke={hue(PLANET_HUE)}
          strokeOpacity={opacity[k]}
          strokeWidth={((outer - inner) / RADIUS_KM.saturn) * MAP.r}
        />
      ))}
    </g>
  );
}

/** One of the two limits as a circle, where it lies outside the planet and on the map. */
function Limit({ planet, km, loose }: { planet: Planet; km: number; loose: boolean }) {
  const hue = useChartHue();
  const radii = km / RADIUS_KM[planet];
  if (radii < 1 || radii > MAP.most) return null;
  return (
    <circle
      cx={MAP.cx}
      cy={MAP.cy}
      r={radii * MAP.r}
      fill="none"
      stroke={loose ? hue(TIDE_HUE) : "currentColor"}
      strokeWidth={loose ? 2 : 1.4}
      strokeDasharray={loose ? "6 4" : "1.5 3.5"}
    />
  );
}

/** The planet from above its pole, its rings, the two limits, and the moon or its pieces on their round. */
function MapDrawn({ setup, shown, rounds }: { setup: Setup; shown: RocheFigures; rounds: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { cx, cy, r } = MAP;
  const flying = shown.state === "torn" && rounds > 0;
  return (
    <g>
      {setup.planet === "saturn" && <Rings />}
      <circle cx={cx} cy={cy} r={setup.distance * r} fill="none" stroke="currentColor" strokeOpacity={0.3} />
      <Limit planet={setup.planet} km={shown.loose_km} loose />
      <Limit planet={setup.planet} km={shown.locked_km} loose={false} />
      <circle cx={cx} cy={cy} r={r} className="fill-current" fillOpacity={0.12} stroke="currentColor" />
      <text x={cx} y={cy + 4} fontSize={12.5} textAnchor="middle" className="fill-current">
        {t(`experiments.roche.play.planets.${setup.planet}`)}
      </text>
      {flying ? (
        piecesAt(null, rounds).map(([x, y], k) => {
          const away = (setup.distance + (x * setup.radius_km) / RADIUS_KM[setup.planet]) * r;
          const angle = (y * setup.radius_km) / shown.distance_km;
          return (
            <circle
              key={k}
              cx={cx + away * Math.cos(angle)}
              cy={cy - away * Math.sin(angle)}
              r={1.8}
              fill={hue(MOON_HUE)}
            />
          );
        })
      ) : (
        <circle cx={cx + setup.distance * r} cy={cy} r={MAP.moon} fill={hue(MOON_HUE)} stroke="currentColor" />
      )}
    </g>
  );
}

/** Loose stones at a firm moon's two ends: lying on it, or on their way. */
function Stones({ lifting }: { lifting: boolean }) {
  const hue = useChartHue();
  const { cx, cy, r } = CLOSE;
  return (
    <g>
      {[-1, 1].flatMap((side) =>
        [-24, -12, 0, 12, 24].map((degrees, k) => {
          const angle = (degrees * Math.PI) / 180;
          const away = r + 3 + (lifting ? 9 + 7 * ((k * 2) % 5) : 0);
          return (
            <circle
              key={`${side} ${degrees}`}
              cx={cx + side * away * Math.cos(angle)}
              cy={cy + away * Math.sin(angle)}
              r={2.6}
              fill={hue(TIDE_HUE)}
            />
          );
        }),
      )}
    </g>
  );
}

/** The moon enlarged, the planet at its left, seen turning along with it. */
function CloseDrawn({ setup, shown, rounds }: { setup: Setup; shown: RocheFigures; rounds: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const s = (key: string) => t(`experiments.roche.scene.${key}`);
  const { x, y, width, height, cx, cy, r } = CLOSE;
  return (
    <g>
      <defs>
        <clipPath id="roche-close">
          <rect x={x} y={y} width={width} height={height} rx={6} />
        </clipPath>
        <marker id="roche-head" viewBox="0 0 8 8" refX={6} refY={4} markerWidth={5} markerHeight={5} orient="auto">
          <path d="M0,0 L8,4 L0,8 Z" fill="currentColor" />
        </marker>
      </defs>
      <text x={x} y={21} fontSize={15} className="fill-current">
        {s("close")}
      </text>
      {setup.body === "loose" && shown.state === "torn" && rounds > 0 && (
        // Where the moon was: its pieces soon leave the frame, and an empty one would look broken.
        <ellipse
          data-testid="gone"
          cx={cx}
          cy={cy}
          rx={r * LAST_AXES[0]}
          ry={r * LAST_AXES[1]}
          fill="none"
          stroke={hue(MOON_HUE)}
          strokeOpacity={0.7}
          strokeDasharray="4 4"
        />
      )}
      <g clipPath="url(#roche-close)">
        {setup.body === "firm" ? (
          <>
            <circle cx={cx} cy={cy} r={r} fill={hue(MOON_HUE)} fillOpacity={0.75} stroke="currentColor" />
            <Stones lifting={shown.state === "lifting"} />
          </>
        ) : (
          piecesAt(shown.axes, rounds).map(([px, py], k) => (
            <circle key={k} cx={cx + r * px} cy={cy - r * py} r={2.6} fill={hue(MOON_HUE)} />
          ))
        )}
      </g>
      <rect x={x} y={y} width={width} height={height} rx={6} fill="none" stroke="currentColor" strokeOpacity={0.5} />
      <line
        x1={x + 34}
        y1={y + height - 12}
        x2={x + 10}
        y2={y + height - 12}
        stroke="currentColor"
        strokeWidth={1.6}
        markerEnd="url(#roche-head)"
      />
      <text x={x + 40} y={y + height - 7} fontSize={14} className="fill-current">
        {s("planet")}
      </text>
    </g>
  );
}

/** The moon's own pull and the tide's on the surface of a ball, as two bars; a stroke where the moon set gives way. */
function Bars({ setup, shown }: { setup: Setup; shown: RocheFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string, share: number) =>
    t(`experiments.roche.scene.${key}`, { share: formatNumber(100 * share, share < 0.1 ? 1 : 0, locale) });
  const { x, own, width, first, second, height } = BARS;
  const enough = setup.body === "loose" ? (LOCKED / LOOSE) ** 3 : 1;
  return (
    <g>
      <text x={x} y={first - 6} fontSize={15} className="fill-current">
        {s("own", 1)}
      </text>
      <rect x={x} y={first} width={own} height={height} fill={hue(MOON_HUE)} />
      <text x={x} y={second - 6} fontSize={15} className="fill-current">
        {s("tide", shown.tide)}
      </text>
      <rect x={x} y={second} width={Math.min(width, own * shown.tide)} height={height} fill={hue(TIDE_HUE)} />
      <line
        x1={x + own * enough}
        y1={second - 2}
        x2={x + own * enough}
        y2={second + height + 6}
        stroke="currentColor"
        strokeWidth={2}
      />
    </g>
  );
}

/**
 * On the left the planet from above with Saturn's rings, the limits for a loose
 * and for a firm moon and the moon on its round, or its pieces spreading along
 * it; on the right the moon enlarged, and under it the moon's own pull beside
 * the tide's.
 */
export function SceneView({ setup, shown, rounds }: { setup: Setup; shown: RocheFigures; rounds: number }) {
  const { t } = useTranslation();
  return (
    <svg
      viewBox={`0 0 ${MAP.width} ${MAP.height}`}
      role="img"
      aria-label={t("experiments.roche.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <MapDrawn setup={setup} shown={shown} rounds={rounds} />
      <CloseDrawn setup={setup} shown={shown} rounds={rounds} />
      <Bars setup={setup} shown={shown} />
    </svg>
  );
}

/** The density chart's frame, in its own units: planet's radii to the right, density upwards by equal factors. */
const CHART = { width: 320, height: 190, left: 34, right: 312, top: 14, base: 166 };
const awayX = (radii: number) => CHART.left + ((radii - 1) / 3.1) * (CHART.right - CHART.left);
const denseY = (density: number) =>
  CHART.base - (Math.log(density / DENSITIES[0]) / Math.log(DENSITIES[1] / DENSITIES[0])) * (CHART.base - CHART.top);
/** The moons named on the chart, by their place in the engine's list; the others are dots alone. */
const NAMED = [
  { at: 0, name: "Pan", dx: -6, dy: 4, anchor: "end" },
  { at: 5, name: "Janus", dx: 6, dy: 4, anchor: "start" },
  { at: 6, name: "Mimas", dx: 6, dy: -3, anchor: "start" },
] as const;

/** Saturn's rings as a band along the foot and its inner moons as dots. */
function SaturnMarks() {
  const hue = useChartHue();
  const place = ([km, density]: readonly [number, number]) => [awayX(km / RADIUS_KM.saturn), denseY(density)] as const;
  return (
    <g>
      {RINGS_KM.map(([inner, outer]) => (
        <rect
          key={inner}
          x={awayX(inner / RADIUS_KM.saturn)}
          y={CHART.base - 7}
          width={awayX(outer / RADIUS_KM.saturn) - awayX(inner / RADIUS_KM.saturn)}
          height={7}
          fill={hue(PLANET_HUE)}
          fillOpacity={0.6}
        />
      ))}
      {MOONS.map((moon) => {
        const [x, y] = place(moon);
        return <circle key={moon[0]} cx={x} cy={y} r={3} fill={hue(PLANET_HUE)} stroke="currentColor" />;
      })}
      {NAMED.map(({ at, name, dx, dy, anchor }) => {
        const [x, y] = place(MOONS[at]);
        return (
          <text key={name} x={x + dx} y={y + dy} fontSize={10} textAnchor={anchor} className="fill-current">
            {name}
          </text>
        );
      })}
    </g>
  );
}

/**
 * The least density a loose moon needs, over the distance from the planet:
 * under the curve it comes apart, above it holds. At Saturn the rings and the
 * inner moons beside it; a ring marks the moon set.
 */
export function DensityChart({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.roche.chart.${key}`);
  const { planet } = setup;
  // From where the curve enters at the chart's top, so that it is not drawn along the edge.
  const from = Math.max(1, LOOSE * (DENSITY[planet] / DENSITIES[1]) ** (1 / 3));
  const to = Math.min(4.1, LOOSE * (DENSITY[planet] / DENSITIES[0]) ** (1 / 3));
  const curve = Array.from({ length: 61 }, (_, k) => {
    const radii = from + ((to - from) * k) / 60;
    return `${awayX(radii).toFixed(1)},${denseY(densityAt(planet, radii, LOOSE)).toFixed(1)}`;
  }).join(" ");
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.roche.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {[500, 1000, 2000, 4000].map((density) => (
        <g key={density}>
          <line
            x1={CHART.left}
            y1={denseY(density)}
            x2={CHART.right}
            y2={denseY(density)}
            stroke="currentColor"
            strokeOpacity={0.15}
          />
          <text x={CHART.left - 4} y={denseY(density) + 3.5} fontSize={10} textAnchor="end" className="fill-current">
            {formatNumber(density, 0, locale)}
          </text>
        </g>
      ))}
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      {[1, 2, 3, DISTANCES[1]].map((radii) => (
        <text
          key={radii}
          x={awayX(radii)}
          y={CHART.base + 14}
          fontSize={10}
          textAnchor="middle"
          className="fill-current"
        >
          {formatNumber(radii, 0, locale)}
        </text>
      ))}
      {planet === "saturn" && <SaturnMarks />}
      <polyline points={curve} fill="none" stroke={hue(TIDE_HUE)} strokeWidth={2.2} />
      <text x={CHART.left + 6} y={CHART.base - 48} fontSize={10} className="fill-current">
        {c("torn")}
      </text>
      <text x={CHART.right - 4} y={CHART.top + 13} fontSize={10} textAnchor="end" className="fill-current">
        {c("whole")}
      </text>
      <circle
        cx={awayX(setup.distance)}
        cy={denseY(setup.density)}
        r={5.5}
        fill="none"
        stroke={hue(MOON_HUE)}
        strokeWidth={2.4}
      />
    </svg>
  );
}

/** The trick's frame, in its own units: the scaled distance to the right, length over thickness upwards. */
const TRICK = { width: 320, height: 200, left: 30, right: 310, top: 30, base: 174, from: 1, to: 5, most: 2.2 };
const atX = (at: number) => TRICK.left + ((at - TRICK.from) / (TRICK.to - TRICK.from)) * (TRICK.right - TRICK.left);
const longY = (long: number) => TRICK.base - ((long - 0.9) / (TRICK.most - 0.9)) * (TRICK.base - TRICK.top);

/**
 * How long a loose moon is, over its thickness, the nearer it comes: hardly
 * longer at first, then ever faster, and at 2.46 no shape is left. A firm moon
 * keeps its form; at 1.44 loose stones leave it.
 */
export function ShapeChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string, values?: Record<string, string>) => t(`experiments.roche.trick.${key}`, values);
  const curve = useMemo(
    () =>
      Array.from({ length: 70 }, (_, k) => {
        // Closer together towards the limit, where the curve stands upright.
        const thin = LAST_SHAPE + (0.984 - LAST_SHAPE) * (k / 69);
        const at = (4 / (3 * balance(thin)[1])) ** (1 / 3);
        return `${atX(Math.min(TRICK.to, at)).toFixed(1)},${longY(1 / thin).toFixed(1)}`;
      }).join(" "),
    [],
  );
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.roche.view_shape")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <line x1={TRICK.left} y1={TRICK.base} x2={TRICK.right} y2={TRICK.base} stroke="currentColor" />
      <line x1={TRICK.left} y1={TRICK.top} x2={TRICK.left} y2={TRICK.base} stroke="currentColor" />
      {[1, 1.5, 2].map((long) => (
        <text
          key={long}
          x={TRICK.left - 4}
          y={longY(long) + 3.5}
          fontSize={10}
          textAnchor="end"
          className="fill-current"
        >
          {formatNumber(long, 1, locale)}
        </text>
      ))}
      {[1, 2, 3, 4, 5].map((at) => (
        <text key={at} x={atX(at)} y={TRICK.base + 14} fontSize={10} textAnchor="middle" className="fill-current">
          {formatNumber(at, 0, locale)}
        </text>
      ))}
      {[LOCKED, LOOSE].map((at) => (
        <line
          key={at}
          x1={atX(at)}
          y1={at === LOOSE ? 16 : 34}
          x2={atX(at)}
          y2={TRICK.base}
          stroke={at === LOOSE ? hue(TIDE_HUE) : "currentColor"}
          strokeDasharray="4 3"
        />
      ))}
      <text x={atX(LOOSE) + 5} y={24} fontSize={10.5} className="fill-current">
        {c("loose", { at: formatNumber(LOOSE, 2, locale) })}
      </text>
      <text x={atX(LOCKED) + 5} y={longY(1) - 24} fontSize={10.5} className="fill-current">
        {c("firm", { at: formatNumber(LOCKED, 2, locale) })}
      </text>
      <line
        x1={atX(LOCKED)}
        y1={longY(1)}
        x2={TRICK.right}
        y2={longY(1)}
        stroke="currentColor"
        strokeWidth={1.8}
        strokeOpacity={0.7}
      />
      <polyline points={curve} fill="none" stroke={hue(MOON_HUE)} strokeWidth={2.4} />
      <circle cx={atX(LOOSE)} cy={longY(1 / LAST_SHAPE)} r={4} fill={hue(TIDE_HUE)} />
    </svg>
  );
}
