/**
 * The drawings of the page of the beat of the ice ages: `PathScene`, `TimeChart`, `BeatsChart`.
 *
 * Apart from `iceage-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `iceage-sections.tsx` the
 * text below it, and this file the drawings. Every value drawn is the port's
 * (`simulate/iceage.ts`); how much the path and the axis are exaggerated stands
 * here and in the caption.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  FIRST_KA,
  LAST_KA,
  MOVES,
  MUD_HIGH,
  MUD_LOW,
  TILT_MIDDLE_DEG,
  beats,
  lightRecord,
  lightWM2,
  mudAt,
  pathAt,
  type IceageFigures,
  type Setup,
} from "./simulate/iceage";
import { MUD_STEP_KA } from "./simulate/iceage-series";
import { STAGE, VIEW_FRAME } from "./stage";

/** The palette's ochre for the sun and its light, blue for earth and ice, red for the nearest point and the axis. */
const SUN_HUE = 3;
const ICE_HUE = 2;
const NEAR_HUE = 4;

const rad = (deg: number) => (deg * Math.PI) / 180;
const points = (at: readonly (readonly [number, number])[]) =>
  at.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

/** The scene in its own units: the path from above at the left, the June earth from the side at the right. */
const SCENE = { width: 560, height: 280 } as const;
/** The sun, the path's half length, and how many times more stretched it is drawn. */
const PATH = { x: 172, y: 144, half: 78, stretch: 6 } as const;
/** The globe, the reach of its axis past the middle, how many times its swing is drawn, and the cap's
 *  edge with the least ice and with the most, degrees north. */
const GLOBE = { x: 456, y: 146, r: 60, axis: 82, swing: 5, capLeast: 80, capMost: 50 } as const;

/** The path from above, seen from the north: June always at the right, the nearest point where it falls. */
function PathView({ shown }: { shown: IceageFigures }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const s = (key: string) => t(`experiments.iceage.scene.${key}`);
  const e = PATH.stretch * shown.path.eccentricity;
  // The nearest point's angle from June, against the clock as the earth goes.
  const turned = shown.path.nearest_deg - 90;
  const way = (deg: number): [number, number] => [Math.cos(rad(deg)), -Math.sin(rad(deg))];
  const [ux, uy] = way(turned);
  /** The path's distance from the sun in the direction `deg` from June. */
  const away = (deg: number) => (PATH.half * (1 - e * e)) / (1 + e * Math.cos(rad(deg - turned)));
  const [june, december] = [PATH.x + away(0), PATH.x - away(180)];
  const near = PATH.half * (1 - e);
  return (
    <g>
      <ellipse
        cx={PATH.x - PATH.half * e * ux}
        cy={PATH.y - PATH.half * e * uy}
        rx={PATH.half}
        ry={PATH.half * Math.sqrt(1 - e * e)}
        transform={`rotate(${-turned} ${PATH.x - PATH.half * e * ux} ${PATH.y - PATH.half * e * uy})`}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.6}
      />
      <line
        x1={PATH.x}
        y1={PATH.y}
        x2={PATH.x + near * ux}
        y2={PATH.y + near * uy}
        stroke={hue(NEAR_HUE)}
        strokeDasharray="4 3"
      />
      <line x1={PATH.x} y1={PATH.y} x2={june} y2={PATH.y} stroke={hue(SUN_HUE)} strokeWidth={2.4} />
      <circle cx={PATH.x} cy={PATH.y} r={12} fill={hue(SUN_HUE)} />
      {/* Wider than the earth, so that it shows round it when the nearest point falls in June. */}
      <circle cx={PATH.x + near * ux} cy={PATH.y + near * uy} r={9} fill={hue(NEAR_HUE)} />
      <circle cx={december} cy={PATH.y} r={5} fill="var(--bg-surface-2)" stroke={hue(ICE_HUE)} strokeWidth={1.6} />
      <circle cx={june} cy={PATH.y} r={6} fill={hue(ICE_HUE)} />
      {/* The months outside the path, or its line runs through them. */}
      <text x={june + 12} y={PATH.y + 4} fontSize={13} className="fill-current">
        {s("june")}
      </text>
      <text x={december - 14} y={PATH.y + 4} fontSize={13} textAnchor="end" className="fill-current">
        {s("december")}
      </text>
      <circle cx={16} cy={SCENE.height - 12} r={5} fill={hue(NEAR_HUE)} />
      <text x={27} y={SCENE.height - 8} fontSize={14} className="fill-current">
        {s("nearest")}
      </text>
    </g>
  );
}

/** A point of the globe's outline: `lat` north on the side `side` (−1 the sun's, 1 the other) of an axis leaning by `lean`. */
function rim(lat: number, side: -1 | 1, lean: number): [number, number] {
  const [up, out] = [GLOBE.r * Math.sin(rad(lat)), side * GLOBE.r * Math.cos(rad(lat))];
  return [GLOBE.x - up * Math.sin(lean) + out * Math.cos(lean), GLOBE.y - up * Math.cos(lean) - out * Math.sin(lean)];
}

/** The earth in June from the side, its north leaning to the sun at the left; the cap from the mud, none ahead. */
function GlobeView({ setup, shown }: { setup: Setup; shown: IceageFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const lean = rad(TILT_MIDDLE_DEG + GLOBE.swing * (shown.path.tilt_deg - TILT_MIDDLE_DEG));
  const [ax, ay] = [GLOBE.axis * Math.sin(lean), GLOBE.axis * Math.cos(lean)];
  const edge = shown.ice === null ? null : GLOBE.capLeast - shown.ice * (GLOBE.capLeast - GLOBE.capMost);
  const [left, right] = [rim(setup.lat_deg, -1, lean), rim(setup.lat_deg, 1, lean)];
  return (
    <g>
      {[-36, -12, 12, 36].map((dy) => (
        <g key={dy} stroke={hue(SUN_HUE)} strokeWidth={2.2} fill="none">
          <path d={`M334,${GLOBE.y + dy} h34 m-7,-4 l7,4 l-7,4`} />
        </g>
      ))}
      <line
        x1={GLOBE.x}
        y1={GLOBE.y + GLOBE.axis}
        x2={GLOBE.x}
        y2={GLOBE.y - GLOBE.axis}
        stroke="currentColor"
        strokeOpacity={0.5}
        strokeDasharray="3 4"
      />
      <line
        x1={GLOBE.x + ax}
        y1={GLOBE.y + ay}
        x2={GLOBE.x - ax}
        y2={GLOBE.y - ay}
        stroke={hue(NEAR_HUE)}
        strokeWidth={2.4}
      />
      <circle cx={GLOBE.x} cy={GLOBE.y} r={GLOBE.r} fill={hue(ICE_HUE)} />
      {edge !== null && (
        <path
          d={`M${rim(edge, -1, lean).join(",")} A${GLOBE.r},${GLOBE.r} 0 0 1 ${rim(edge, 1, lean).join(",")} Z`}
          fill="white"
          stroke={hue(ICE_HUE)}
          strokeWidth={1}
        />
      )}
      <line
        x1={left[0]}
        y1={left[1]}
        x2={right[0]}
        y2={right[1]}
        stroke={hue(SUN_HUE)}
        strokeWidth={2.4}
        strokeDasharray="5 3"
      />
      <text x={GLOBE.x} y={GLOBE.y - 112} fontSize={14} textAnchor="middle" className="fill-current">
        {`${t("experiments.iceage.scene.axis")} ${formatNumber(shown.path.tilt_deg, 1, locale)}°`}
      </text>
      <text
        x={GLOBE.x}
        y={GLOBE.y + 116}
        fontSize={18}
        fontWeight={700}
        textAnchor="middle"
        className="fill-current"
        data-part="light"
      >
        {`${formatNumber(shown.light_w_m2, 0, locale)} W/m²`}
      </text>
    </g>
  );
}

/**
 * Left, the earth's path from above with the sun, June at the right and the
 * nearest point where it falls in the year, stretched six times; right, the
 * earth in June from the side, the swing of its axis drawn five times, its cap as
 * large as the mud says, the latitude's circle, and the day's mean light there.
 */
export function PathScene({ setup, shown }: { setup: Setup; shown: IceageFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const ka = Math.round(setup.at_ka);
  const years = formatNumber(1000 * Math.abs(ka), 0, locale);
  const when = ka === 0 ? "now" : ka < 0 ? "past" : "ahead";
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.iceage.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <PathView shown={shown} />
      <GlobeView setup={setup} shown={shown} />
      <text x={12} y={20} fontSize={14} fontWeight={600} className="fill-current">
        {t(`experiments.iceage.play.when.${when}`, { years })}
      </text>
    </svg>
  );
}

/** The two curves' frame, in its own units: the light's panel above, the mud's below. */
const TIME = { width: 560, height: 290, left: 44, right: 548, top: 30, light: 128, mudTop: 160, mud: 236 } as const;
const TICKS_KA = [-800, -600, -400, -200, 0];

/** The mud's curve never changes: its share of the way down, warm above, from the present back. */
const MUD_WAY = Array.from({ length: -FIRST_KA / MUD_STEP_KA + 1 }, (_, k) => {
  const at = -k * MUD_STEP_KA;
  return [at, ((mudAt(at) ?? MUD_LOW) - MUD_LOW) / (MUD_HIGH - MUD_LOW)] as const;
});

/**
 * The midsummer light every thousand years and the mud's record below it, with
 * the moment shown as a line through both. The light's panel is as high at every
 * choice of what moves, so that one change alone looks as small as it is.
 */
export function TimeChart({ setup, shown }: { setup: Setup; shown: IceageFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string, values?: Record<string, string>) => t(`experiments.iceage.chart.${key}`, values);
  const { lat_deg, moves } = setup;
  const [low, high] = useMemo(() => {
    const all = MOVES.flatMap((one) => lightRecord(lat_deg, one));
    return [Math.min(...all), Math.max(...all)];
  }, [lat_deg]);
  const record = useMemo(() => lightRecord(lat_deg, moves), [lat_deg, moves]);
  const x = (ka: number) => TIME.left + ((ka - FIRST_KA) / (LAST_KA - FIRST_KA)) * (TIME.right - TIME.left);
  const yLight = (w: number) => TIME.light - ((w - low) / (high - low)) * (TIME.light - TIME.top);
  const yMud = (share: number) => TIME.mudTop + share * (TIME.mud - TIME.mudTop);
  const today = yLight(lightWM2(pathAt(0), lat_deg));
  const at = x(setup.at_ka);
  const w = (value: number) => formatNumber(value, 0, locale);
  return (
    <svg
      viewBox={`0 0 ${TIME.width} ${TIME.height}`}
      role="img"
      aria-label={t("experiments.iceage.view_time")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <line
        x1={TIME.left}
        y1={today}
        x2={TIME.right}
        y2={today}
        stroke="currentColor"
        strokeOpacity={0.6}
        strokeDasharray="4 4"
      />
      <polyline
        points={points(record.map((value, k) => [x(FIRST_KA + k), yLight(value)] as const))}
        fill="none"
        stroke={hue(SUN_HUE)}
        strokeWidth={1.6}
      />
      <polyline
        points={points(MUD_WAY.map(([ka, share]) => [x(ka), yMud(share)] as const))}
        fill="none"
        stroke={hue(ICE_HUE)}
        strokeWidth={1.8}
      />
      <line x1={at} y1={TIME.top} x2={at} y2={TIME.mud} stroke={hue(NEAR_HUE)} strokeWidth={1.4} />
      <circle cx={at} cy={yLight(shown.light_w_m2)} r={4.5} fill={hue(NEAR_HUE)} />
      {shown.ice !== null && <circle cx={at} cy={yMud(shown.ice)} r={4.5} fill={hue(NEAR_HUE)} />}
      <text x={TIME.left} y={18} fontSize={14} className="fill-current">
        {c("light", { lat: w(lat_deg) })}
      </text>
      <text x={TIME.left - 5} y={TIME.top + 5} fontSize={13} textAnchor="end" className="fill-current">
        {w(high)}
      </text>
      <text x={TIME.left - 5} y={TIME.light + 3} fontSize={13} textAnchor="end" className="fill-current">
        {w(low)}
      </text>
      {/* On a rim of the ground's colour: the moment's line runs behind the words. */}
      <text
        x={TIME.left}
        y={TIME.mudTop - 9}
        fontSize={14}
        className="fill-current"
        stroke="var(--bg-surface-2)"
        strokeWidth={5}
        strokeLinejoin="round"
        paintOrder="stroke"
      >
        {c("mud")}
      </text>
      <line x1={TIME.left} y1={TIME.mud + 6} x2={TIME.right} y2={TIME.mud + 6} stroke="currentColor" />
      {TICKS_KA.map((ka) => (
        <g key={ka}>
          <line x1={x(ka)} y1={TIME.mud + 6} x2={x(ka)} y2={TIME.mud + 11} stroke="currentColor" />
          <text x={x(ka)} y={TIME.mud + 24} fontSize={13} textAnchor="middle" className="fill-current">
            {w(ka)}
          </text>
        </g>
      ))}
      <text x={TIME.right} y={TIME.height - 7} fontSize={13} textAnchor="end" className="fill-current">
        {c("axis")}
      </text>
    </svg>
  );
}

/** The beats' frame: two rows of equal height over one axis, the slow beats at the left. */
const BEATS = { width: 400, height: 232, left: 14, right: 388, row: 74, first: 98, second: 192 } as const;
const BEAT_TICKS_KA = [100, 41, 23, 19];

/**
 * How strongly each beat swings in the midsummer light at 65° north (above) and
 * in the mud (below), each against its own strongest; the axis is even in beats a
 * million years, its marks are their lengths in thousands of years.
 */
export function BeatsChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.iceage.trick.${key}`);
  const found = useMemo(() => beats(), []);
  const [least, most] = [1000 / found.periods_ka[0], 1000 / found.periods_ka[found.periods_ka.length - 1]];
  const x = (ka: number) => BEATS.left + ((1000 / ka - least) / (most - least)) * (BEATS.right - BEATS.left);
  const rows = [
    { key: "light", base: BEATS.first, values: found.light, color: hue(SUN_HUE) },
    { key: "mud", base: BEATS.second, values: found.mud, color: hue(ICE_HUE) },
  ] as const;
  return (
    <svg
      viewBox={`0 0 ${BEATS.width} ${BEATS.height}`}
      role="img"
      aria-label={t("experiments.iceage.view_beats")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {BEAT_TICKS_KA.map((ka) => (
        <g key={ka}>
          <line
            x1={x(ka)}
            y1={BEATS.first - BEATS.row}
            x2={x(ka)}
            y2={BEATS.second + 4}
            stroke="currentColor"
            strokeOpacity={0.45}
            strokeDasharray="3 3"
          />
          <text x={x(ka)} y={BEATS.second + 17} fontSize={11} textAnchor="middle" className="fill-current">
            {formatNumber(ka, 0, locale)}
          </text>
        </g>
      ))}
      {rows.map(({ key, base, values, color }) => (
        <g key={key}>
          <polyline
            points={points(found.periods_ka.map((ka, k) => [x(ka), base - values[k] * (BEATS.row - 8)] as const))}
            fill="none"
            stroke={color}
            strokeWidth={2}
          />
          <line x1={BEATS.left} y1={base} x2={BEATS.right} y2={base} stroke="currentColor" />
        </g>
      ))}
      <text x={BEATS.left} y={15} fontSize={11} className="fill-current">
        {c("light")}
      </text>
      {/* On a rim of the ground's colour, since two of the marks' lines run behind the words. */}
      <text
        x={BEATS.right}
        y={BEATS.second - BEATS.row + 8}
        fontSize={11}
        textAnchor="end"
        className="fill-current"
        stroke="var(--bg-surface-2)"
        strokeWidth={5}
        strokeLinejoin="round"
        paintOrder="stroke"
      >
        {c("mud")}
      </text>
      <text x={BEATS.right} y={BEATS.height - 5} fontSize={11} textAnchor="end" className="fill-current">
        {c("axis")}
      </text>
    </svg>
  );
}
