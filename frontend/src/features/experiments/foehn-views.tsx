/**
 * The drawings of the föhn's page: `SceneView` (the mountain, the air that stands before it and the air that crosses),
 * `SharesChart` (how much warmer it arrives, over the height it comes from, in its two shares) and `TrickView` (the
 * temperature over height of air from the valley and of air from the crest's height, beside the standing air's).
 *
 * Apart from `foehn-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `foehn-sections.tsx` the text. Every number drawn is the port's (`simulate/foehn.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { airAt, figures, type Air, type Crossing, type FoehnFigures } from "./simulate/foehn";
import { STAGE, VIEW_FRAME } from "./stage";

/** The scene in its own units; its heights are to one scale, the ground at `ground`, `highest` metres at `top`. */
const SCENE = { width: 440, height: 250, ground: 208, top: 46, highest: 4000 };
const HILL = { left: 8, footL: 112, peak: 216, footR: 320, right: 432 };
/** The air floats this far above the slope and the ground; its radius; where it starts and where it ends. */
const LIFT = 10;
const RADIUS = 8;
const FROM_X = 68;
const TO_X = 396;
/** The physical colours: the cloud, the rain, the rock, the cold air that stands. */
const CLOUD = "#94a3b8";
const RAIN = "#0284c7";
const ROCK = "#78716c";
/** A label's halo in the drawing's own background, so it reads over the cloud and a line. */
const HALO = { stroke: "var(--bg-surface-2)", strokeWidth: 3, paintOrder: "stroke" } as const;

const yOf = (z: number) => SCENE.ground - (z / SCENE.highest) * (SCENE.ground - SCENE.top);
/** The windward or the lee slope's place at a height. */
const windwardX = (z: number, crest: number) => HILL.footL + (z / crest) * (HILL.peak - HILL.footL);
const leeX = (z: number, crest: number) => HILL.footR - (z / crest) * (HILL.footR - HILL.peak);
const points = (list: readonly (readonly [number, number])[]) =>
  list.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

/** A temperature's colour, cold blue to warm red. */
function warmth(tC: number): string {
  const share = Math.min(1, Math.max(0, (tC + 20) / 55));
  return `hsl(${Math.round(220 - 220 * share)} 75% 52%)`;
}

/** Where the air is drawn: coming in level (−1 to 0), up the slope to 1, down the lee and out into its valley at 2. */
function placeOf(c: Crossing, air: Air, way: number): [number, number] {
  const y = yOf(air.height_m) - LIFT;
  const start = windwardX(c.source_m, c.crest_m);
  if (way < 0) return [FROM_X + (way + 1) * (start - FROM_X), y];
  if (way <= 1) return [windwardX(air.height_m, c.crest_m), y];
  // The last stretch leaves the slope, so the air ends in the valley and not on the mountain's foot.
  const out = Math.max(0, (way - 1.85) / 0.15);
  return [leeX(air.height_m, c.crest_m) + out * (TO_X - HILL.footR), y];
}

/** The cloud on the windward slope from its base to the crest, and the rain falling from it. */
function CloudOnSlope({ base, crest }: { base: number; crest: number }) {
  const n = Math.max(1, Math.round((yOf(base) - yOf(crest)) / 11));
  const puffs = Array.from({ length: n + 1 }, (_, i) => {
    const z = base + ((crest - base) * i) / n;
    return [windwardX(z, crest) - 8, yOf(z) - LIFT] as const;
  });
  return (
    <g>
      {puffs
        .slice(0, -1)
        .flatMap(([x, y]) =>
          [-5, 1].map((d) => (
            <line key={`${y}-${d}`} x1={x + d} y1={y + 9} x2={x + d - 1} y2={y + 18} stroke={RAIN} strokeWidth={1.2} />
          )),
        )}
      <g opacity={0.6}>
        {puffs.map(([x, y]) => (
          <circle key={y} cx={x} cy={y} r={10} fill={CLOUD} />
        ))}
      </g>
    </g>
  );
}

/** Two lines under the ground: what it is, and its number. */
function Under({
  x,
  anchor,
  name,
  value,
}: {
  x: number;
  anchor: "start" | "middle" | "end";
  name: string;
  value: string;
}) {
  return (
    <g textAnchor={anchor} className="fill-current">
      <text x={x} y={226} fontSize={11}>
        {name}
      </text>
      <text x={x} y={241} fontSize={12} fontWeight={600}>
        {value}
      </text>
    </g>
  );
}

/**
 * The mountain in section, its heights to scale: before it, tinted, the air below the source height, which stays; the
 * way of the air that crosses, dashed; its cloud and rain, if it makes any; the air now, with its temperature. Under
 * the ground the temperatures on both sides and the crest's height.
 */
export function SceneView({
  crossing: c,
  f,
  air,
  way,
}: {
  crossing: Crossing;
  f: FoehnFigures;
  air: Air;
  way: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string) => t(`experiments.foehn.scene.${key}`);
  const degrees = (v: number) => `${formatNumber(v, 1, locale)} °C`;
  const metres = (v: number) => `${formatNumber(v, 0, locale)} m`;
  const [x, y] = placeOf(c, air, way);
  const from = yOf(c.source_m);
  const hill = [
    [HILL.left, SCENE.ground],
    [HILL.footL, SCENE.ground],
    [HILL.peak, yOf(c.crest_m)],
    [HILL.footR, SCENE.ground],
    [HILL.right, SCENE.ground],
    [HILL.right, SCENE.ground + 5],
    [HILL.left, SCENE.ground + 5],
  ] as const;
  const still = [
    [HILL.left, SCENE.ground],
    [HILL.left, from],
    [windwardX(c.source_m, c.crest_m), from],
    [HILL.footL, SCENE.ground],
  ] as const;
  const path = [
    [HILL.left, from - LIFT],
    [windwardX(c.source_m, c.crest_m), from - LIFT],
    [HILL.peak, yOf(c.crest_m) - LIFT],
    [HILL.footR, SCENE.ground - LIFT],
    [HILL.right, SCENE.ground - LIFT],
  ] as const;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.foehn.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <polygon points={points(still)} fill={hue(0)} fillOpacity={0.18} />
      <polygon points={points(hill)} fill={ROCK} fillOpacity={0.4} />
      <polyline points={points(path)} fill="none" stroke="currentColor" strokeOpacity={0.6} strokeDasharray="4 3" />
      {f.cloud_base_m !== null && <CloudOnSlope base={f.cloud_base_m} crest={c.crest_m} />}
      <text x={HILL.left} y={14} fontSize={11} className="fill-current">
        {s("wind")}
      </text>
      <text x={HILL.left} y={from - LIFT - 4} fontSize={11} className="fill-current" {...HALO}>
        {metres(c.source_m)}
      </text>
      {/* The words only where the standing air is deep enough to hold them. */}
      {SCENE.ground - from > 24 && (
        <text x={HILL.left + 6} y={SCENE.ground - 8} fontSize={11} className="fill-current">
          {s("stays")}
        </text>
      )}
      <circle cx={x} cy={y} r={RADIUS} fill={warmth(air.temp_c)} stroke="currentColor" />
      {/* Never so far left that it runs into the height the air comes from. */}
      <text
        x={Math.max(x, 86)}
        y={y - 13}
        fontSize={11}
        fontWeight={600}
        textAnchor="middle"
        className="fill-current"
        {...HALO}
      >
        {degrees(air.temp_c)}
      </text>
      <Under x={HILL.left} anchor="start" name={s("before")} value={degrees(c.temp_c)} />
      <Under x={HILL.peak} anchor="middle" name={s("crest")} value={metres(c.crest_m)} />
      <Under x={HILL.right} anchor="end" name={s("behind")} value={degrees(f.lee_c)} />
    </svg>
  );
}

/** The shares' chart in its own units, and at how many heights it is reckoned. */
const CHART = { width: 320, height: 190, left: 30, right: 306, top: 34, base: 154 };
const SAMPLES = 30;

/** Two coloured names in a row above a chart. */
function Key({ names }: { names: readonly { name: string; colour: string }[] }) {
  return (
    <g>
      {names.map(({ name, colour }, i) => (
        <g key={name}>
          <rect x={CHART.left + 138 * i} y={5} width={9} height={9} fill={colour} fillOpacity={0.6} />
          <text x={CHART.left + 138 * i + 13} y={13} fontSize={9} className="fill-current">
            {name}
          </text>
        </g>
      ))}
    </g>
  );
}

/**
 * How much warmer the air arrives than the windward valley's, over the height it comes from: the share of sinking
 * below, the rain's on top; the reader's height as an upright line with its total.
 */
export function SharesChart({ crossing: c, f }: { crossing: Crossing; f: FoehnFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string) => t(`experiments.foehn.chart.${key}`);
  const { crest_m, temp_c, lapse_k_km, humidity_pct } = c;
  const rows = useMemo(
    () =>
      Array.from({ length: SAMPLES + 1 }, (_, i) => {
        const source_m = (crest_m * i) / SAMPLES;
        const at = figures({ source_m, crest_m, temp_c, lapse_k_km, humidity_pct });
        return { source_m, drawn: at.drawdown_k, all: at.drawdown_k + at.rain_k };
      }),
    [crest_m, temp_c, lapse_k_km, humidity_pct],
  );
  const most = Math.max(5, Math.ceil(Math.max(...rows.map((r) => r.all)) / 5) * 5);
  const x = (z: number) => CHART.left + (z / crest_m) * (CHART.right - CHART.left);
  const y = (k: number) => CHART.base - (k / most) * (CHART.base - CHART.top);
  const line = (key: "drawn" | "all") => rows.map((r) => [x(r.source_m), y(r[key])] as const);
  const floor = [
    [CHART.right, CHART.base],
    [CHART.left, CHART.base],
  ] as const;
  const at = x(c.source_m);
  const total = formatNumber(f.warmer_k, 1, locale);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.foehn.view_chart")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Key
        names={[
          { name: s("drawn"), colour: hue(0) },
          { name: s("rain"), colour: hue(1) },
        ]}
      />
      <polygon points={points([...line("drawn"), ...floor])} fill={hue(0)} fillOpacity={0.6} />
      <polygon points={points([...line("all"), ...line("drawn").reverse()])} fill={hue(1)} fillOpacity={0.6} />
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      <line x1={at} y1={CHART.top - 2} x2={at} y2={CHART.base} stroke="currentColor" strokeWidth={1.5} />
      <circle cx={at} cy={y(f.drawdown_k + f.rain_k)} r={4} className="fill-current" />
      <text
        x={Math.min(CHART.right - 16, Math.max(CHART.left + 16, at))}
        y={CHART.top - 6}
        fontSize={10}
        fontWeight={600}
        textAnchor="middle"
        className="fill-current"
      >
        {`${total} K`}
      </text>
      {[0, most / 2, most].map((k) => (
        <text key={k} x={CHART.left - 4} y={y(k) + 3} fontSize={9} textAnchor="end" className="fill-current">
          {formatNumber(k, Number.isInteger(k) ? 0 : 1, locale)}
        </text>
      ))}
      <text x={3} y={CHART.top - 9} fontSize={9} className="fill-current">
        K
      </text>
      <text x={CHART.left} y={CHART.base + 13} fontSize={9} className="fill-current">
        0
      </text>
      <text x={CHART.right} y={CHART.base + 13} fontSize={9} textAnchor="end" className="fill-current">
        {`${formatNumber(crest_m, 0, locale)} m`}
      </text>
      <text
        x={(CHART.left + CHART.right) / 2}
        y={CHART.base + 28}
        fontSize={9}
        textAnchor="middle"
        className="fill-current"
      >
        {s("axis")}
      </text>
    </svg>
  );
}

/** The trick's frame in its own units, and how many points a way has. */
const TRICK = { width: 320, height: 220, left: 22, right: 302, top: 20, base: 180 };
const WAY_POINTS = 40;

/**
 * Why the thermometer does not tell the two apart: temperature over height, the standing air's dashed; air from the
 * valley, which cools in its cloud hardly faster than the standing air does with height; air from the crest's height;
 * and both down the lee, side by side. For the page's air as it is set.
 */
export function TrickView({ crossing: c }: { crossing: Crossing }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string, o?: Record<string, string>) => t(`experiments.foehn.trick.${key}`, o);
  const climbs = { ...c, source_m: 0 };
  const drawn = { ...c, source_m: c.crest_m };
  const climbing = Array.from({ length: WAY_POINTS + 1 }, (_, i) => airAt(climbs, (2 * i) / WAY_POINTS));
  const sinking = [1, 2].map((way) => airAt(drawn, way));
  const temps = [...climbing, ...sinking].map((a) => a.temp_c);
  const lo = Math.floor(Math.min(...temps) / 5) * 5;
  const hi = Math.ceil(Math.max(...temps) / 5) * 5;
  const x = (v: number) => TRICK.left + ((v - lo) / (hi - lo)) * (TRICK.right - TRICK.left);
  const y = (z: number) => TRICK.base - (z / c.crest_m) * (TRICK.base - TRICK.top);
  const line = (airs: readonly Air[]) => points(airs.map((a) => [x(a.temp_c), y(a.height_m)] as const));
  const ends = [
    { key: "from_valley", t: climbing[WAY_POINTS].temp_c, colour: hue(1) },
    { key: "from_aloft", t: sinking[1].temp_c, colour: hue(0) },
  ];
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.foehn.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={TRICK.left} y1={TRICK.base} x2={TRICK.right} y2={TRICK.base} stroke="currentColor" />
      <line x1={TRICK.left} y1={TRICK.top} x2={TRICK.left} y2={TRICK.base} stroke="currentColor" />
      <line
        x1={x(c.temp_c)}
        y1={y(0)}
        x2={x(sinking[0].temp_c)}
        y2={y(c.crest_m)}
        stroke="currentColor"
        strokeDasharray="4 3"
      />
      <polyline points={line(climbing)} fill="none" stroke={hue(1)} strokeWidth={2} />
      <polyline points={line(sinking)} fill="none" stroke={hue(0)} strokeWidth={2} />
      {ends.map(({ key, t: end, colour }) => (
        <circle key={key} cx={x(end)} cy={y(0)} r={3.5} fill={colour} />
      ))}
      {/* The upper right stays free: high up all the air is cold. */}
      {ends.map(({ key, t: end, colour }, i) => (
        <g key={key}>
          <line x1={176} y1={27 + 15 * i} x2={190} y2={27 + 15 * i} stroke={colour} strokeWidth={2} />
          <text x={194} y={30 + 15 * i} fontSize={9} className="fill-current" {...HALO}>
            {s(key, { t: formatNumber(end, 1, locale) })}
          </text>
        </g>
      ))}
      <line x1={176} y1={57} x2={190} y2={57} stroke="currentColor" strokeDasharray="4 3" />
      <text x={194} y={60} fontSize={9} className="fill-current" {...HALO}>
        {s("standing")}
      </text>
      <text x={TRICK.left} y={TRICK.top - 8} fontSize={9} className="fill-current">
        {`${formatNumber(c.crest_m, 0, locale)} m`}
      </text>
      {[lo, hi, ...(x(hi) - x(c.temp_c) > 26 ? [c.temp_c] : [])].map((v, i) => (
        <text key={i} x={x(v)} y={TRICK.base + 13} fontSize={9} textAnchor="middle" className="fill-current">
          {formatNumber(v, Number.isInteger(v) ? 0 : 1, locale)}
        </text>
      ))}
      <text x={TRICK.right} y={TRICK.height - 8} fontSize={9} textAnchor="end" className="fill-current">
        {s("axis")}
      </text>
    </svg>
  );
}
