/**
 * The drawings of why it is colder on the mountain: `SceneView` (the parcel
 * of air on its way over the mountain, the cloud and the rain on the windward
 * side, beside its temperature over height, the standard atmosphere's for
 * comparison) and `TrickView` (how fast saturated air cools, over its
 * temperature, against clear air's and the standard's).
 *
 * Apart from `mountain-page.tsx` from the first line (the size limits,
 * Marcel, 2026-12-11): the page holds the state and the play,
 * `mountain-sections.tsx` the text below it, and this file the drawings.
 * Every number drawn is the port's (`simulate/mountain.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  STANDARD_LAPSE_K_M,
  dryLapseKM,
  figures,
  moistLapseKM,
  type Climb,
  type MountainFigures,
  type Parcel,
  type Profile,
} from "./simulate/mountain";
import { STAGE, VIEW_FRAME } from "./stage";

/** The scene in its own units: the mountain on the left, the chart on the right, one height scale for both. */
const SCENE = { width: 440, height: 280, top: 26, foot: 248 };
const HILL = { left: 8, footL: 36, peak: 128, footR: 220, right: 248 };
const CHART = { left: 282, right: 430 };
/** The parcel floats this far above the slope, px; its radius. */
const LIFT_PX = 10;
const PARCEL_PX = 8;
/** Room a reading needs left of the parcel, px. */
const LABEL_ROOM_PX = 56;
/** The physical colours: the cloud, the rain, the rock. */
const CLOUD = "#94a3b8";
const RAIN = "#0284c7";
const ROCK = "#78716c";

/** The height scale both halves share: from a little under the valley to a little over the crest. */
function heightScale(c: Climb) {
  const rise = c.crest_m - c.valley_m;
  const low = c.valley_m - 0.08 * rise;
  const high = c.crest_m + 0.1 * rise;
  return (z: number) => SCENE.foot - ((z - low) / (high - low)) * (SCENE.foot - SCENE.top);
}

/** Where on the slope a height is: windward on the way up (`way` ≤ 1), lee on the way down. */
function slopeX(c: Climb, z: number, lee: boolean): number {
  const share = (z - c.valley_m) / (c.crest_m - c.valley_m);
  return lee ? HILL.footR - share * (HILL.footR - HILL.peak) : HILL.footL + share * (HILL.peak - HILL.footL);
}

/** A temperature's colour, cold blue to warm red, for the parcel. */
function warmth(tC: number): string {
  const share = Math.min(1, Math.max(0, (tC + 20) / 55));
  return `hsl(${Math.round(220 - 220 * share)} 75% 52%)`;
}

/** A label's halo in the drawing's own background, so it reads over the cloud and the rock. */
const HALO = { stroke: "var(--bg-surface-2)", strokeWidth: 3, paintOrder: "stroke" } as const;

/** The cloud hugging the windward slope from its base to the crest, a puff every 12 px of height, rain
 *  falling from it onto the slope; one group's opacity, so the puffs merge rather than darken. */
function CloudOnSlope({ climb, base, y }: { climb: Climb; base: number; y: (z: number) => number }) {
  if (base >= climb.crest_m) return null;
  const n = Math.max(2, Math.round((y(base) - y(climb.crest_m)) / 12));
  const puffs = Array.from({ length: n + 1 }, (_, i) => {
    const z = base + ((climb.crest_m - base) * i) / n;
    return { z, cx: slopeX(climb, z, false) - 8, cy: y(z) - LIFT_PX };
  });
  return (
    <g>
      {puffs
        .slice(0, -1)
        .map(({ z, cx, cy }) =>
          [0, 1].map((k) => (
            <line
              key={`${z}-${k}`}
              x1={cx - 5 + 6 * k}
              y1={cy + 9}
              x2={cx - 6 + 6 * k}
              y2={cy + 19}
              stroke={RAIN}
              strokeWidth={1.2}
            />
          )),
        )}
      <g opacity={0.6}>
        {puffs.map(({ z, cx, cy }) => (
          <circle key={z} cx={cx} cy={cy} r={11} fill={CLOUD} />
        ))}
      </g>
    </g>
  );
}

/** The mountain, its cloud and rain, the cloud base, and the parcel on its way. */
function MountainSide({ climb, f, parcel, way }: { climb: Climb; f: MountainFigures; parcel: Parcel; way: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const y = heightScale(climb);
  const valleyY = y(climb.valley_m);
  const peakY = y(climb.crest_m);
  const hill = [
    [HILL.left, valleyY],
    [HILL.footL, valleyY],
    [HILL.peak - 4, peakY + 2],
    [HILL.peak, peakY],
    [HILL.peak + 4, peakY + 2],
    [HILL.footR, valleyY],
    [HILL.right, valleyY],
    [HILL.right, SCENE.height - 6],
    [HILL.left, SCENE.height - 6],
  ];
  const lee = way > 1;
  const px = slopeX(climb, parcel.height_m, lee);
  const py = y(parcel.height_m) - LIFT_PX;
  const m = (z: number) => `${formatNumber(z, 0, locale)} m`;
  const label = lee
    ? { x: px + PARCEL_PX + 4, y: py + 3.5, anchor: "start" as const }
    : px - HILL.left > LABEL_ROOM_PX
      ? { x: px - PARCEL_PX - 4, y: py + 3.5, anchor: "end" as const }
      : { x: px, y: py - PARCEL_PX - 5, anchor: "middle" as const };
  return (
    <g>
      <polygon
        points={hill.map(([a, b]) => `${a.toFixed(1)},${b.toFixed(1)}`).join(" ")}
        fill={ROCK}
        fillOpacity={0.35}
      />
      <text x={HILL.left} y={valleyY + 14} fontSize={9} className="fill-current">
        {m(climb.valley_m)}
      </text>
      <text x={HILL.peak + 8} y={peakY + 3} fontSize={9} className="fill-current" {...HALO}>
        {m(climb.crest_m)}
      </text>
      <text x={HILL.left} y={SCENE.top - 12} fontSize={9} className="fill-current">
        {t("experiments.mountain.scene.wind")}
      </text>
      <text x={HILL.right} y={valleyY + 14} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.mountain.scene.lee")}
      </text>
      {f.cloudy && (
        <g>
          <line
            x1={HILL.left}
            y1={y(f.cloud_base_m)}
            x2={HILL.right}
            y2={y(f.cloud_base_m)}
            stroke="currentColor"
            strokeDasharray="3 3"
            strokeOpacity={0.6}
          />
          <text
            x={HILL.right}
            y={y(f.cloud_base_m) - 3}
            fontSize={9}
            textAnchor="end"
            className="fill-current"
            {...HALO}
          >
            {t("experiments.mountain.scene.base", { z: formatNumber(f.cloud_base_m, 0, locale) })}
          </text>
        </g>
      )}
      <CloudOnSlope climb={climb} base={f.cloud_base_m} y={y} />
      <circle cx={px} cy={py} r={PARCEL_PX} fill={warmth(parcel.temp_c)} stroke="currentColor" strokeWidth={1} />
      {/* The thermometer's reading on the open side: left of the parcel going up, right of it going down,
          above it at the valley's edge, where the left side has no room. */}
      <text
        x={label.x}
        y={label.y}
        fontSize={10}
        fontWeight={600}
        textAnchor={label.anchor}
        className="fill-current"
        {...HALO}
      >
        {`${formatNumber(parcel.temp_c, 1, locale)} °C`}
      </text>
    </g>
  );
}

/** The parcel's temperature over height, up and down, the dew point below the cloud, the standard's line. */
function Chart({ climb, profile, parcel }: { climb: Climb; profile: Profile; parcel: Parcel }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const y = heightScale(climb);
  const top = profile.height_m.length - 1;
  const standardTop = climb.temp_c - STANDARD_LAPSE_K_M * (climb.crest_m - climb.valley_m);
  const temps = [...profile.up_c, ...profile.down_c, ...profile.dew_up_c, standardTop];
  const lo = Math.floor(Math.min(...temps) / 5) * 5;
  const hi = Math.max(lo + 5, Math.ceil(Math.max(...temps) / 5) * 5);
  const x = (c: number) => CHART.left + ((c - lo) / (hi - lo)) * (CHART.right - CHART.left);
  const line = (values: number[]) =>
    profile.height_m.map((z, i) => `${x(values[i]).toFixed(1)},${y(z).toFixed(1)}`).join(" ");
  // The dew point up to the cloud base, where it meets the parcel's temperature.
  const clear = profile.height_m.flatMap((z, i) =>
    profile.dew_up_c[i] < profile.up_c[i] || i === 0 ? [`${x(profile.dew_up_c[i]).toFixed(1)},${y(z).toFixed(1)}`] : [],
  );
  return (
    <g>
      <line x1={CHART.left} y1={SCENE.foot} x2={CHART.right} y2={SCENE.foot} stroke="currentColor" />
      <line x1={CHART.left} y1={SCENE.top} x2={CHART.left} y2={SCENE.foot} stroke="currentColor" />
      {[lo, hi].map((c) => (
        <text key={c} x={x(c)} y={SCENE.foot + 13} fontSize={9} textAnchor="middle" className="fill-current">
          {formatNumber(c, 0, locale)}
        </text>
      ))}
      <text x={CHART.right} y={SCENE.height - 4} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.mountain.chart.axis_temp")}
      </text>
      <text x={CHART.left} y={SCENE.top - 12} fontSize={9} className="fill-current">
        {t("experiments.mountain.chart.axis_height")}
      </text>
      <line
        x1={x(climb.temp_c)}
        y1={y(climb.valley_m)}
        x2={x(standardTop)}
        y2={y(climb.crest_m)}
        stroke="currentColor"
        strokeOpacity={0.5}
        strokeDasharray="4 3"
      />
      {clear.length > 1 && (
        <polyline points={clear.join(" ")} fill="none" stroke={hue(0)} strokeOpacity={0.6} strokeDasharray="1 3" />
      )}
      <polyline points={line(profile.up_c)} fill="none" stroke={hue(0)} strokeWidth={2} />
      <polyline points={line(profile.down_c)} fill="none" stroke={hue(1)} strokeWidth={2} />
      <circle cx={x(profile.down_c[0])} cy={y(profile.height_m[0])} r={2.5} fill={hue(1)} />
      <circle cx={x(profile.up_c[top])} cy={y(profile.height_m[top])} r={2.5} fill={hue(0)} />
      <circle
        cx={x(parcel.temp_c)}
        cy={y(parcel.height_m)}
        r={4.5}
        fill={warmth(parcel.temp_c)}
        stroke="currentColor"
      />
    </g>
  );
}

/**
 * The parcel of air on its way over the mountain: up the windward slope,
 * clear and then in its cloud, the rain falling there, over the crest and down
 * the lee; the cloud base dashed. Beside it, on the same height scale, its
 * temperature: up (first colour), down (second), the dew point dotted below the
 * cloud, the standard atmosphere's 6.5 K/km dashed, the parcel now as a dot.
 */
export function SceneView({
  climb,
  f,
  profile,
  parcel,
  way,
}: {
  climb: Climb;
  f: MountainFigures;
  profile: Profile;
  parcel: Parcel;
  way: number;
}) {
  const { t } = useTranslation();
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.mountain.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <MountainSide climb={climb} f={f} parcel={parcel} way={way} />
      <Chart climb={climb} profile={profile} parcel={parcel} />
    </svg>
  );
}

/** The trick's frame in its own units, and its temperatures, °C, and rates, K/km. */
const TRICK = { width: 320, height: 220, left: 34, right: 304, top: 18, base: 186 };
const TRICK_C = [-30, 35] as const;
const TRICK_RATE = 10;

/**
 * The trick: how fast saturated air cools as it rises, over its temperature,
 * at the valley's pressure and at the crest's, under clear air's 9.8 K/km and
 * beside the standard atmosphere's 6.5 K/km; the reader's cloud base as a ring.
 */
export function TrickView({ climb }: { climb: Climb }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const f = figures(climb);
  const temps = Array.from({ length: 66 }, (_, i) => TRICK_C[0] + i);
  const x = (c: number) => TRICK.left + ((c - TRICK_C[0]) / (TRICK_C[1] - TRICK_C[0])) * (TRICK.right - TRICK.left);
  const y = (rate: number) => TRICK.base - (rate / TRICK_RATE) * (TRICK.base - TRICK.top);
  const curve = (p: number) =>
    temps.map((c) => `${x(c).toFixed(1)},${y(1000 * moistLapseKM(c, p)).toFixed(1)}`).join(" ");
  const dry = 1000 * dryLapseKM();
  const standard = 1000 * STANDARD_LAPSE_K_M;
  const baseC = Math.min(TRICK_C[1], Math.max(TRICK_C[0], f.base_c));
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.mountain.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={TRICK.left} y1={TRICK.base} x2={TRICK.right} y2={TRICK.base} stroke="currentColor" />
      <line x1={TRICK.left} y1={TRICK.top} x2={TRICK.left} y2={TRICK.base} stroke="currentColor" />
      {[-30, -15, 0, 15, 30].map((c) => (
        <text key={c} x={x(c)} y={TRICK.base + 13} fontSize={9} textAnchor="middle" className="fill-current">
          {formatNumber(c, 0, locale)}
        </text>
      ))}
      {[0, 5, 10].map((r) => (
        <text key={r} x={TRICK.left - 4} y={y(r) + 3} fontSize={9} textAnchor="end" className="fill-current">
          {formatNumber(r, 0, locale)}
        </text>
      ))}
      <text x={TRICK.right} y={TRICK.height - 3} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.mountain.trick.axis_temp")}
      </text>
      <text x={4} y={11} fontSize={9} className="fill-current">
        {t("experiments.mountain.trick.axis_rate")}
      </text>
      <line x1={TRICK.left} y1={y(dry)} x2={TRICK.right} y2={y(dry)} stroke="currentColor" strokeDasharray="4 3" />
      <text x={TRICK.right} y={y(dry) - 4} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.mountain.trick.dry", { rate: formatNumber(dry, 1, locale) })}
      </text>
      <line
        x1={TRICK.left}
        y1={y(standard)}
        x2={TRICK.right}
        y2={y(standard)}
        stroke="currentColor"
        strokeOpacity={0.5}
        strokeDasharray="1 3"
      />
      <text x={TRICK.right} y={y(standard) - 4} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.mountain.trick.standard", { rate: formatNumber(standard, 1, locale) })}
      </text>
      <polyline points={curve(f.valley_pa)} fill="none" stroke={hue(0)} strokeWidth={2} />
      <polyline points={curve(f.crest_pa)} fill="none" stroke={hue(1)} strokeWidth={2} />
      <circle cx={x(baseC)} cy={y(f.base_lapse_k_km)} r={5} fill="none" stroke={hue(2)} strokeWidth={2} />
    </svg>
  );
}
