/**
 * The drawings of the hot-air balloon's page: `SceneView`, `LiftChart`, `TrickView`. The page (`balloon-page.tsx`)
 * holds the state and the play, `balloon-sections.tsx` the text below it. Every number drawn is the port's
 * (`simulate/balloon.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { airAt, HOTTEST_C, liftKg, TOP_M, type Balloon, type BalloonFigures } from "./simulate/balloon";
import { STAGE, VIEW_FRAME } from "./stage";

const COLD_HUE = 0;
const WARM_HUE = 1;
const LOAD_HUE = 4;

/** The scene in its own units: the bag's middle, the basket's floor, the air's box, the scale of heights. */
const SCENE = { width: 560, height: 290, cx: 215, floor: 262, left: 8, right: 424, top: 28 };
const SCALE = { x: 492, foot: 270, head: 34 };
/** The basket's height, the ropes', and how many units a metre of the bag's radius and of the ground's fall takes. */
const BASKET = { high: 18, half: 15, ropes: 18 };
const PER_M = 8;
const FALL_PER_M = 0.2;
/** The bag's foot below its middle, half its mouth and the points where the round part ends, in its radius. */
const BAG = { foot: 1.3, mouth: 0.22, x: 0.766, y: 0.643 };
/** Dots of air for `FULL` kg/m³, a little more than the coldest air of the page has. */
const DOTS = 460;
const FULL = 1.4;
/** The dots' places, spread evenly by the plastic number: any first part of them is spread evenly too. */
const PLACES = Array.from({ length: DOTS }, (_, k) => [
  SCENE.left + 6 + ((0.7548776662 * (k + 1)) % 1) * (SCENE.right - SCENE.left - 12),
  SCENE.top + 6 + ((0.569840291 * (k + 1)) % 1) * (SCENE.height - SCENE.top - 12),
]);

/** Where a dot lies: in the bag, in the open air, or on a line, where none is drawn. */
function placeOf(x: number, y: number, cy: number, r: number): "inside" | "outside" | null {
  const across = Math.abs(x - SCENE.cx);
  const down = y - cy;
  if (down <= BAG.y * r) {
    const away = Math.hypot(across, down);
    if (away < r - 4) return "inside";
    return away > r + 5 ? "outside" : null;
  }
  if (down <= BAG.foot * r) {
    const share = (down / r - BAG.y) / (BAG.foot - BAG.y);
    const half = r * (BAG.x + share * (BAG.mouth - BAG.x));
    if (across < half - 4) return "inside";
    return across > half + 5 ? "outside" : null;
  }
  return across > r * BAG.mouth + 8 ? "outside" : null;
}

/** The bag's outline, from one side of its mouth round to the other. */
function outline(cy: number, r: number): string {
  const { cx } = SCENE;
  const at = (x: number, y: number) => `${(cx + x * r).toFixed(1)},${(cy + y * r).toFixed(1)}`;
  const round = `A${r.toFixed(1)},${r.toFixed(1)} 0 1 1 ${at(BAG.x, BAG.y)}`;
  return `M${at(-BAG.mouth, BAG.foot)} L${at(-BAG.x, BAG.y)} ${round} L${at(BAG.mouth, BAG.foot)} Z`;
}

/** Basket, ropes, the people's heads and, while it burns, the flame in the mouth. */
function Basket({ r, people, burning }: { r: number; people: number; burning: boolean }) {
  const hue = useChartHue();
  const { cx, floor } = SCENE;
  const rim = floor - BASKET.high;
  const mouth = rim - BASKET.ropes;
  return (
    <g>
      {[-1, 1].map((side) => (
        <line
          key={side}
          x1={cx + side * BAG.mouth * r}
          y1={mouth}
          x2={cx + side * BASKET.half}
          y2={rim}
          stroke="currentColor"
        />
      ))}
      {burning && (
        <path
          d={`M${cx - 4},${mouth + 6} Q${cx - 7},${mouth - 8} ${cx},${mouth - 26} Q${cx + 7},${mouth - 8} ${cx + 4},${mouth + 6} Z`}
          fill={hue(LOAD_HUE)}
        />
      )}
      {Array.from({ length: people }, (_, k) => (
        <circle key={k} cx={cx + (k - (people - 1) / 2) * 6} cy={rim - 3} r={2.6} className="fill-current" />
      ))}
      <rect x={cx - BASKET.half} y={rim} width={2 * BASKET.half} height={BASKET.high} rx={2} className="fill-current" />
    </g>
  );
}

/** The heights up to the end of the layer reckoned, and where the balloon is now. */
function HeightScale({ height }: { height: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const y = (m: number) => SCALE.foot - (m / TOP_M) * (SCALE.foot - SCALE.head);
  return (
    <g>
      <line x1={SCALE.x} y1={SCALE.foot} x2={SCALE.x} y2={SCALE.head} stroke="currentColor" />
      {[0, 2, 4, 6, 8, 10].map((km) => (
        <g key={km}>
          <line x1={SCALE.x} y1={y(km * 1000)} x2={SCALE.x + 5} y2={y(km * 1000)} stroke="currentColor" />
          <text x={SCALE.x + 9} y={y(km * 1000) + 4} fontSize={11} className="fill-current">
            {`${km} km`}
          </text>
        </g>
      ))}
      <circle cx={SCALE.x} cy={y(height)} r={5} fill={hue(LOAD_HUE)} />
      <text
        x={SCALE.x - 9}
        y={y(height) + 4}
        fontSize={12}
        fontWeight={600}
        textAnchor="end"
        style={{ fill: "var(--text-primary)" }}
      >
        {`${formatNumber(height, 0, locale)} m`}
      </text>
      <text x={SCENE.width - 8} y={18} fontSize={12} textAnchor="end" className="fill-current">
        {t("experiments.balloon.scene.height")}
      </text>
    </g>
  );
}

/**
 * The balloon in section: the air as dots, as many as its density asks for, fewer in the warm bag than outside, and
 * fewer everywhere higher up; the basket with its people; the ground, which falls away as the balloon rises; and the
 * scale of heights. The bag is as large as its volume makes it, the basket larger than to scale.
 */
export function SceneView({ balloon, height, burning }: { balloon: Balloon; height: number; burning: boolean }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const r = PER_M * ((3 * balloon.volume_m3) / (4 * Math.PI)) ** (1 / 3);
  const cy = SCENE.floor - BASKET.high - BASKET.ropes - BAG.foot * r;
  const air = airAt(balloon, height);
  const ground = SCENE.floor + height * FALL_PER_M;
  const shown = { inside: (DOTS * air.inside_kg_m3) / FULL, outside: (DOTS * air.outside_kg_m3) / FULL };
  const label = (key: string, celsius: number, density: number) =>
    `${t(`experiments.balloon.scene.${key}`)} ${formatNumber(celsius, 0, locale)} °C · ${formatNumber(density, 3, locale)} kg/m³`;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.balloon.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path d={outline(cy, r)} fill={hue(WARM_HUE)} fillOpacity={0.12} stroke="currentColor" strokeWidth={2.5} />
      {PLACES.map(([x, y], k) => {
        const place = placeOf(x, y, cy, r);
        if (!place || k >= shown[place] || y > ground - 4) return null;
        return <circle key={k} cx={x} cy={y} r={1.9} fill={hue(place === "inside" ? WARM_HUE : COLD_HUE)} />;
      })}
      <Basket r={r} people={balloon.people} burning={burning} />
      {ground < SCENE.height && (
        <rect
          x={0}
          y={ground}
          width={SCENE.right + 4}
          height={SCENE.height - ground}
          className="fill-current"
          fillOpacity={0.35}
        />
      )}
      <text x={8} y={18} fontSize={11} className="fill-current">
        {label("outside", air.outside_c, air.outside_kg_m3)}
      </text>
      <text x={SCENE.right} y={18} fontSize={11} textAnchor="end" className="fill-current">
        {label("inside", balloon.inside_c, air.inside_kg_m3)}
      </text>
      <HeightScale height={height} />
    </svg>
  );
}

/** The chart's frame, in its own units. */
const CHART = { width: 340, height: 186, left: 34, right: 326, base: 152, top: 28 };

/**
 * What the balloon carries at the ground over the temperature inside, from as cold as outside to the hottest the fabric
 * is flown at; the load as a dashed line, the temperature where the two meet, and where the balloon is now.
 */
export function LiftChart({ balloon, shown }: { balloon: Balloon; shown: BalloonFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const n = (v: number) => formatNumber(v, 0, locale);
  const cold = balloon.outside_c;
  const lift = (celsius: number) => liftKg({ ...balloon, inside_c: celsius }, 0);
  const top = Math.max(lift(HOTTEST_C), shown.load_kg) * 1.12;
  const x = (celsius: number) => CHART.left + ((celsius - cold) / (HOTTEST_C - cold)) * (CHART.right - CHART.left);
  const y = (kg: number) => CHART.base - (kg / top) * (CHART.base - CHART.top);
  const points = Array.from({ length: 61 }, (_, k) => cold + (k * (HOTTEST_C - cold)) / 60)
    .map((celsius) => `${x(celsius).toFixed(1)},${y(lift(celsius)).toFixed(1)}`)
    .join(" ");
  const { needed_c: needed } = shown;
  // The needed temperature under its tick, left out where it would run into the axis' two ends.
  const between = needed !== null && x(needed) > CHART.left + 46 && x(needed) < CHART.right - 46;
  // The load's words over its line at the left, where the lift is still small; where it is not, under it at the right.
  const early = needed !== null && x(needed) < CHART.left + 110;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.balloon.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      <line
        x1={CHART.left}
        y1={y(shown.load_kg)}
        x2={CHART.right}
        y2={y(shown.load_kg)}
        stroke={hue(LOAD_HUE)}
        strokeDasharray="5 4"
      />
      {needed !== null && (
        <line
          x1={x(needed)}
          y1={y(shown.load_kg)}
          x2={x(needed)}
          y2={CHART.base + 4}
          stroke="currentColor"
          strokeDasharray="2 3"
        />
      )}
      <polyline points={points} fill="none" stroke={hue(WARM_HUE)} strokeWidth={2.5} />
      <circle cx={x(balloon.inside_c)} cy={y(shown.lift_kg)} r={4.5} fill={hue(WARM_HUE)} />
      <text
        x={early ? CHART.right : CHART.left + 5}
        y={y(shown.load_kg) + (early ? 12 : -5)}
        fontSize={10}
        textAnchor={early ? "end" : "start"}
        className="fill-current"
      >
        {`${t("experiments.balloon.chart.load")} ${n(shown.load_kg)} kg`}
      </text>
      <text x={CHART.left - 5} y={CHART.base} fontSize={10} textAnchor="end" className="fill-current">
        0
      </text>
      <text x={CHART.left - 5} y={CHART.top + 8} fontSize={10} textAnchor="end" className="fill-current">
        {n(top)}
      </text>
      <text x={CHART.left} y={CHART.base + 15} fontSize={10} textAnchor="middle" className="fill-current">
        {`${n(cold)} °C`}
      </text>
      <text x={CHART.right} y={CHART.base + 15} fontSize={10} textAnchor="end" className="fill-current">
        {`${n(HOTTEST_C)} °C`}
      </text>
      {between && (
        <text
          x={x(needed)}
          y={CHART.base + 15}
          fontSize={10}
          fontWeight={600}
          textAnchor="middle"
          style={{ fill: "var(--text-primary)" }}
        >
          {`${n(needed)} °C`}
        </text>
      )}
      <text x={CHART.right} y={CHART.height - 5} fontSize={10} textAnchor="end" className="fill-current">
        {t("experiments.balloon.chart.axis_inside")}
      </text>
      <text x={6} y={14} fontSize={10} className="fill-current">
        {t("experiments.balloon.chart.axis_lift")}
      </text>
    </svg>
  );
}

/** The trick's drawing in its own units: the bag's middle and radius, its longest arrow, the scale beside it. */
const TRICK = { width: 340, height: 196, cx: 104, cy: 100, r: 62, arrow: 26, scale: 210 };

/**
 * Where the lift takes hold: how much harder the air inside presses on the skin than the air outside, as arrows, from
 * nothing at the open mouth to the most at the crown, for the balloon given; beside it the same on a scale of heights.
 */
export function TrickView({ shown }: { shown: BalloonFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { cx, cy, r, arrow, scale } = TRICK;
  // From the crown, 0, round to near the mouth; the same on the other side.
  const angles = [-150, -125, -100, -75, -50, -25, 0, 25, 50, 75, 100, 125, 150].map((d) => (d * Math.PI) / 180);
  const mouth = (18 * Math.PI) / 180;
  const pa = (share: number) => `+${formatNumber(share * shown.crown_pa, 0, locale)} Pa`;
  const marks: [number, string, string][] = [
    [cy - r, "crown", pa(1)],
    [cy, "middle", pa(0.5)],
    [cy + r, "mouth", "0 Pa"],
  ];
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.balloon.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <marker
          id="balloon-head"
          viewBox="0 0 8 8"
          refX={7}
          refY={4}
          markerWidth={4.5}
          markerHeight={4.5}
          orient="auto"
        >
          <path d="M0,0 L8,4 L0,8 Z" fill={hue(WARM_HUE)} />
        </marker>
      </defs>
      <path
        d={`M${cx - r * Math.sin(mouth)},${cy + r * Math.cos(mouth)} A${r},${r} 0 1 1 ${cx + r * Math.sin(mouth)},${cy + r * Math.cos(mouth)}`}
        fill={hue(WARM_HUE)}
        fillOpacity={0.12}
        stroke="currentColor"
        strokeWidth={2.5}
      />
      {angles.map((a) => {
        const long = (arrow * (1 + Math.cos(a))) / 2;
        const [from, to] = [r + 2, r + 2 + long];
        return (
          <line
            key={a}
            x1={cx + from * Math.sin(a)}
            y1={cy - from * Math.cos(a)}
            x2={cx + to * Math.sin(a)}
            y2={cy - to * Math.cos(a)}
            stroke={hue(WARM_HUE)}
            strokeWidth={2.2}
            markerEnd={long > 5 ? "url(#balloon-head)" : undefined}
          />
        );
      })}
      <line x1={scale} y1={cy - r} x2={scale} y2={cy + r} stroke="currentColor" />
      {marks.map(([y, key, value]) => (
        <g key={key}>
          <line x1={scale - 4} y1={y} x2={scale + 4} y2={y} stroke="currentColor" />
          <text x={scale + 9} y={y - 1} fontSize={11} className="fill-current">
            {t(`experiments.balloon.trick.${key}`)}
          </text>
          <text x={scale + 9} y={y + 13} fontSize={12} fontWeight={600} style={{ fill: "var(--text-primary)" }}>
            {value}
          </text>
        </g>
      ))}
    </svg>
  );
}
