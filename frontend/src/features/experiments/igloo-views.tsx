/**
 * The drawings of the snow house's page: `SceneView`, `WallChart`.
 *
 * Apart from `igloo-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `igloo-sections.tsx` the
 * text below it, and this file the drawings. The temperatures and the wall's
 * thickness are the port's (`simulate/igloo.ts`); the sunken entrance, the
 * vent and the people are drawn as such houses have them, not computed.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { LAMP_W, WALL_CM, figures, type IglooFigures, type Setup } from "./simulate/igloo";
import { STAGE, VIEW_FRAME } from "./stage";

/** The palette's blue for what is colder than freezing, its orange for what is warmer. */
const COLD_HUE = 2;
const WARM_HUE = 3;
/** Words over a colour stay readable: the frame's colour round the letters. */
const HALO = {
  stroke: "var(--bg-surface-2)",
  strokeWidth: 3.5,
  paintOrder: "stroke",
  strokeLinejoin: "round",
} as const;

/** The scene in its own units, 60 to the metre: the widest house with the thickest wall fits. */
const SCENE = { width: 440, height: 276, middle: 205, ground: 215, metre: 60 } as const;
/** The wall's temperature is drawn in so many layers, its blocks at so many joints. */
const LAYERS = 8;
const JOINTS = 11;
/** The entrance's trench: its depth, the passage's roof under the ground, its two shafts' width. */
const TRENCH = { deep: 36, roof: 12, shaft: 24 } as const;
/** The full tint's temperatures, °C. */
const COLDEST_C = 50;
const WARMEST_C = 25;

/** How a temperature is tinted: blue below freezing, orange above, the stronger the farther. */
function useTint(): (celsius: number) => { fill: string; fillOpacity: number } {
  const hue = useChartHue();
  return (celsius) =>
    celsius < 0
      ? { fill: hue(COLD_HUE), fillOpacity: 0.08 + 0.55 * Math.min(1, -celsius / COLDEST_C) }
      : { fill: hue(WARM_HUE), fillOpacity: 0.08 + 0.45 * Math.min(1, celsius / WARMEST_C) };
}

/** Half a ring round the floor's middle, from one radius to a larger one. */
function halfRing(inner: number, outer: number): string {
  const { middle: x, ground: y } = SCENE;
  return `M${x - outer},${y} A${outer},${outer} 0 0 1 ${x + outer},${y} H${x + inner} A${inner},${inner} 0 0 0 ${x - inner},${y} Z`;
}

/** The snow that is left, tinted from its inner side's temperature to its outer side's, its joints and its vent. */
function Wall({ inner, outer, shown }: { inner: number; outer: number; shown: IglooFigures }) {
  const tint = useTint();
  const { middle: x, ground: y } = SCENE;
  const at = (radius: number, turn: number) =>
    `${(x - radius * Math.cos(turn)).toFixed(1)},${(y - radius * Math.sin(turn)).toFixed(1)}`;
  const deep = (outer - inner) / LAYERS;
  return (
    <g data-wall>
      <path d={halfRing(inner, outer)} fill="var(--bg-surface-2)" />
      {Array.from({ length: LAYERS }, (_, k) => {
        const celsius = shown.wall_c + ((shown.outer_c - shown.wall_c) * (k + 0.5)) / LAYERS;
        return <path key={k} d={halfRing(inner + k * deep, inner + (k + 1) * deep)} {...tint(celsius)} />;
      })}
      {Array.from({ length: JOINTS }, (_, k) => {
        const turn = ((k + 1) * Math.PI) / (JOINTS + 1);
        return (
          <path
            key={k}
            d={`M${at(inner, turn)} L${at(outer, turn)}`}
            stroke="currentColor"
            strokeOpacity={0.35}
            fill="none"
          />
        );
      })}
      <path d={halfRing(inner, outer)} fill="none" stroke="currentColor" strokeWidth={1.5} />
      <path d={`M${at(inner - 1, 1.18)} L${at(outer + 1, 1.18)}`} stroke="var(--bg-surface-2)" strokeWidth={6} />
    </g>
  );
}

/** The passage dug under the wall, as cold as outside: the cold air lies in it. */
function Entrance({ inner, outer, outside }: { inner: number; outer: number; outside: number }) {
  const tint = useTint();
  const { middle, ground: y } = SCENE;
  const { deep, roof, shaft } = TRENCH;
  const from = middle + inner / 2;
  const to = middle + outer + shaft + 4;
  const d = `M${from},${y} V${y + deep} H${to} V${y} H${to - shaft} V${y + roof} H${from + shaft} V${y} Z`;
  return (
    <g data-entrance>
      <path d={d} fill="var(--bg-surface-2)" />
      <path d={d} {...tint(outside)} stroke="currentColor" strokeWidth={1.2} />
    </g>
  );
}

/** Whoever sits in the house, on the side away from the entrance, and the lamp with a flame as large as its heat. */
function Heaters({ setup, inner }: { setup: Setup; inner: number }) {
  const hue = useChartHue();
  const { middle, ground: y } = SCENE;
  const apart = Math.min(28, (inner * 0.64) / Math.max(1, setup.people - 1));
  const lamp = middle + inner * 0.3;
  const flame = 24 * Math.sqrt(setup.lamp_w / LAMP_W[1]);
  return (
    <g>
      {Array.from({ length: setup.people }, (_, k) => {
        const x = middle + inner * 0.02 - k * apart;
        return (
          <g key={k} data-person>
            <path
              d={`M${x - 11},${y - 1} q-1,-31 11,-31 q12,0 11,31 z`}
              fill="var(--bg-surface-2)"
              stroke="currentColor"
              strokeWidth={2}
            />
            <circle cx={x} cy={y - 39} r={7.5} fill="var(--bg-surface-2)" stroke="currentColor" strokeWidth={2} />
          </g>
        );
      })}
      {flame > 0 && (
        <path
          d={`M${lamp},${y - 7 - flame} q${flame / 2},${flame * 0.7} 0,${flame} q${-flame / 2},${-flame * 0.3} 0,${-flame} z`}
          fill={hue(WARM_HUE)}
          stroke="currentColor"
          strokeWidth={0.8}
          data-flame
        />
      )}
      <path d={`M${lamp - 8},${y - 7} h16 l-4,6 h-8 z`} className="fill-current" />
    </g>
  );
}

/**
 * The snow house cut open: the room as warm as people and lamp make it, the
 * wall from its inner side's temperature to its outer side's, and dashed where
 * it began before it melted.
 */
export function SceneView({ setup, shown, day }: { setup: Setup; shown: IglooFigures & Left; day: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const tint = useTint();
  const { width, height, middle, ground, metre } = SCENE;
  const room = (setup.floor_m / 2) * metre;
  const outer = room + (setup.wall_cm / 100) * metre;
  const inner = outer - (shown.left_cm / 100) * metre;
  const s = (key: string, value: number, digits: number) =>
    t(`experiments.igloo.scene.${key}`, { value: formatNumber(value, digits, locale) });
  const [px, py] = [middle + inner * Math.cos(0.7), ground - inner * Math.sin(0.7)];
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.igloo.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect x={0} y={0} width={width} height={ground} {...tint(setup.outside_c)} />
      <path d={halfRing(0, inner)} fill="var(--bg-surface-2)" />
      <path d={halfRing(0, inner)} {...tint(shown.air_c)} data-room />
      <Wall inner={inner} outer={outer} shown={shown} />
      {inner - room > 0.5 && (
        <path
          d={`M${middle - room},${ground} A${room},${room} 0 0 1 ${middle + room},${ground}`}
          fill="none"
          stroke="currentColor"
          strokeDasharray="4 4"
          data-began
        />
      )}
      <line x1={0} y1={ground} x2={width} y2={ground} stroke="currentColor" strokeWidth={1.5} />
      <Entrance inner={room} outer={outer} outside={setup.outside_c} />
      <Heaters setup={setup} inner={room} />
      <text
        x={middle}
        y={ground - room * 0.74}
        fontSize={15}
        fontWeight={600}
        textAnchor="middle"
        className="fill-current"
        {...HALO}
      >
        {`${formatNumber(shown.air_c, 1, locale)} °C`}
      </text>
      <text x={12} y={20} fontSize={13} className="fill-current" {...HALO}>
        {s("outside", setup.outside_c, 0)}
      </text>
      <line x1={404} y1={26} x2={px} y2={py} stroke="currentColor" strokeWidth={1} />
      <circle cx={px} cy={py} r={3} className="fill-current" />
      <text x={width - 12} y={20} fontSize={13} textAnchor="end" className="fill-current" {...HALO}>
        {s("wall", shown.wall_c, 1)}
      </text>
      <text x={12} y={height - 9} fontSize={13} className="fill-current">
        {`${s("left", shown.left_cm, 1)} · ${s("day", day, 1)}`}
      </text>
    </svg>
  );
}

/** What is left of the wall, cm, which the figures were asked with. */
export interface Left {
  left_cm: number;
}

/** The chart in its own units: walls from 1 cm on, temperatures from −50 to 30 °C. */
const CHART = { width: 320, height: 226, left: 32, right: 310, top: 42, base: 192, low: -50, high: 30 } as const;
const TICKS_C = [-40, -20, 0, 20];
const TICKS_CM = [10, 20, 30, 40, 50, 60];
const THINNEST_CM = 1;

/**
 * How warm the room and the wall's inner side are, over the wall's thickness,
 * with this heat and this cold: both level off once the wall melts.
 */
export function WallChart({ setup, shown }: { setup: Setup; shown: IglooFigures & Left }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { width, height, left, right, top, base, low, high } = CHART;
  const thickest = WALL_CM[1];
  const x = (cm: number) => left + ((cm - THINNEST_CM) / (thickest - THINNEST_CM)) * (right - left);
  const y = (celsius: number) => base - ((celsius - low) / (high - low)) * (base - top);
  const walls = Array.from({ length: 119 }, (_, k) => THINNEST_CM + k / 2);
  const houses = walls.map((cm) => figures({ ...setup, wall_cm: thickest }, cm));
  const curves = [
    { key: "air", colour: hue(WARM_HUE), of: (f: IglooFigures) => f.air_c, dash: undefined },
    { key: "wall", colour: hue(COLD_HUE), of: (f: IglooFigures) => f.wall_c, dash: "6 3" },
  ];
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.igloo.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {TICKS_C.map((c) => (
        <g key={c}>
          <line x1={left} y1={y(c)} x2={right} y2={y(c)} stroke="currentColor" strokeOpacity={c === 0 ? 0.9 : 0.2} />
          <text x={left - 4} y={y(c) + 3} fontSize={9} textAnchor="end" className="fill-current">
            {formatNumber(c, 0, locale)}
          </text>
        </g>
      ))}
      <line x1={left} y1={base} x2={right} y2={base} stroke="currentColor" strokeOpacity={0.5} />
      {TICKS_CM.map((cm) => (
        <text key={cm} x={x(cm)} y={base + 13} fontSize={9} textAnchor="middle" className="fill-current">
          {cm}
        </text>
      ))}
      {shown.holds_cm !== null && shown.holds_cm >= THINNEST_CM && shown.holds_cm <= thickest && (
        <line
          x1={x(shown.holds_cm)}
          y1={top}
          x2={x(shown.holds_cm)}
          y2={base}
          stroke="currentColor"
          strokeDasharray="2 3"
          data-holds
        />
      )}
      {curves.map(({ key, colour, of, dash }, k) => (
        <g key={key}>
          <polyline
            points={houses.map((f, i) => `${x(walls[i]).toFixed(1)},${y(of(f)).toFixed(1)}`).join(" ")}
            fill="none"
            stroke={colour}
            strokeWidth={2.4}
            strokeDasharray={dash}
          />
          <circle
            cx={x(Math.max(THINNEST_CM, shown.left_cm))}
            cy={y(of(shown))}
            r={4}
            fill={colour}
            stroke="currentColor"
          />
          <line
            x1={left}
            y1={9 + 13 * k}
            x2={left + 20}
            y2={9 + 13 * k}
            stroke={colour}
            strokeWidth={2.4}
            strokeDasharray={dash}
          />
          <text x={left + 26} y={12 + 13 * k} fontSize={9} className="fill-current">
            {t(`experiments.igloo.chart.${key}`)}
          </text>
        </g>
      ))}
      <text x={left - 4} y={12} fontSize={9} textAnchor="end" className="fill-current">
        °C
      </text>
      <text x={right} y={height - 7} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.igloo.chart.across")}
      </text>
    </svg>
  );
}
