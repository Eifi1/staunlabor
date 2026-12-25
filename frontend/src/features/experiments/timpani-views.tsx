/**
 * The drawings of the page of the drum with a note: `SceneView`, `SeriesChart`, `AirChart`.
 *
 * `timpani-page.tsx` holds the state and the play, `timpani-sections.tsx` the text below it. Each view's own comment
 * says what it shows.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { besselJ, besselZero } from "./simulate/drum";
import {
  AIR_KG_M3,
  DENSITY_KG_M2,
  MODES,
  RADIUS_M,
  SURROUNDS,
  figures,
  type Drum,
  type DrumheadFigures,
} from "./simulate/timpani";
import { STAGE, VIEW_FRAME } from "./stage";

const UP_HUE = 4;
const DOWN_HUE = 2;
const AIR_HUE = 1;

/** Words on a line stay readable: the ground behind them, drawn first. */
const HALO = { paintOrder: "stroke", stroke: "var(--bg-surface-2)", strokeWidth: 3 } as const;

/** The scene in its own units: the drum from the side, `scale` units a centimetre, and the six discs under it. */
const SCENE = { width: 320, height: 236, cx: 160, head: 46, scale: 1.3, lift: 9 };
const DISC = { left: 30, step: 52, y: 186, r: 21 };
/** A sound this far below the strongest at the blow is no longer drawn, dB. */
const FLOOR_DB = 60;

/** The head's edge from rim to rim in a swing with `m` nodal diameters, its widest place `rise` units high. */
function headLine(m: number, rise: number): string {
  const half = RADIUS_M * 100 * SCENE.scale;
  const j = besselZero(m, 1);
  const across = Array.from({ length: 41 }, (_, i) => -1 + i / 20);
  const swing = across.map((x) => besselJ(m, j * Math.abs(x)) * (x < 0 && m % 2 ? -1 : 1));
  const most = Math.max(...swing.map(Math.abs));
  return across
    .map((x, i) => `${(SCENE.cx + half * x).toFixed(1)},${(SCENE.head - (rise * swing[i]) / most).toFixed(1)}`)
    .join(" ");
}

/** What the head has around it: a kettle as deep as set, or a wall with a hole. */
function Surround({ drum, half }: { drum: Drum; half: number }) {
  const { cx, head, scale } = SCENE;
  if (drum.surround === "wall") {
    return (
      <g stroke="currentColor" strokeWidth={6}>
        <line x1={12} y1={head} x2={cx - half - 1} y2={head} />
        <line x1={cx + half + 1} y1={head} x2={SCENE.width - 12} y2={head} />
      </g>
    );
  }
  if (drum.surround === "none") return null;
  const floor = head + drum.depth_cm * scale;
  const round = Math.min(12, drum.depth_cm * scale);
  return (
    <path
      d={`M${cx - half},${head} V${floor - round} q0,${round} ${round},${round} H${cx + half - round} q${round},0 ${round},${-round} V${head}`}
      fill="none"
      stroke="currentColor"
      strokeWidth={3}
    />
  );
}

/** One swing from above: its sectors up and down in two colours, as strong as it sounds; dashed what stands still. */
function Disc({ m, level, strongest, hz }: { m: number; level: number | null; strongest: boolean; hz: string }) {
  const hue = useChartHue();
  const x = DISC.left + DISC.step * m;
  const { y, r } = DISC;
  const at = (angle: number) => `${(x + r * Math.cos(angle)).toFixed(2)},${(y - r * Math.sin(angle)).toFixed(2)}`;
  const strength = level === null ? 0 : Math.max(0, 1 + level / FLOOR_DB);
  const sectors = Array.from({ length: 2 * m }, (_, i) => ((i - 0.5) * Math.PI) / m);
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill={m === 0 ? hue(UP_HUE) : "none"} fillOpacity={0.9 * strength} />
      {sectors.map((from, i) => (
        <path
          key={i}
          d={`M${x},${y} L${at(from)} A${r},${r} 0 0 0 ${at(from + Math.PI / m)} Z`}
          fill={hue(i % 2 ? DOWN_HUE : UP_HUE)}
          fillOpacity={0.9 * strength}
        />
      ))}
      {sectors.slice(0, m).map((angle) => {
        const [x1, y1] = at(angle).split(",");
        const [x2, y2] = at(angle + Math.PI).split(",");
        return <line key={angle} x1={x1} y1={y1} x2={x2} y2={y2} stroke="currentColor" strokeDasharray="3 2" />;
      })}
      <circle cx={x} cy={y} r={r} fill="none" stroke="currentColor" strokeWidth={strongest ? 3 : 1} />
      <text x={x} y={y + r + 16} fontSize={11} textAnchor="middle" className="fill-current">
        {hz}
      </text>
    </g>
  );
}

/** The drum from the side with the air its head moves, and its six swings from above. `phase` is where in its slowed
 *  swing the head stands, 1 at its widest. */
export function SceneView({ drum, shown, phase }: { drum: Drum; shown: DrumheadFigures; phase: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { cx, head, scale } = SCENE;
  const half = RADIUS_M * 100 * scale;
  // Struck in the middle, the swing without a still line is the only one there is.
  const m = drum.strike_cm === 0 ? 0 : 1;
  const ring = shown.ring_s[m];
  const rise = SCENE.lift * phase * (ring === null ? 1 : 10 ** ((-3 * drum.time_s) / ring));
  const airCm = Math.max(0, (100 * shown.air_kg_m2[m]) / AIR_KG_M3);
  const layer = (airCm / 2) * scale;
  const mallet = cx + drum.strike_cm * scale;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.timpani.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {airCm > 0 && (
        <>
          <rect x={cx - half} y={head - layer} width={2 * half} height={2 * layer} fill={hue(AIR_HUE)} opacity={0.3} />
          <text x={cx - half - 8} y={head - 14} fontSize={11} textAnchor="end" className="fill-current">
            {t("experiments.timpani.view_air", { cm: formatNumber(airCm, 0, locale) })}
          </text>
        </>
      )}
      <Surround drum={drum} half={half} />
      <polyline points={headLine(m, rise)} fill="none" stroke={hue(UP_HUE)} strokeWidth={2.5} />
      <g stroke="currentColor" strokeWidth={2}>
        <line x1={mallet} y1={head - 19} x2={mallet + 34} y2={8} />
        <circle cx={mallet} cy={head - 19} r={5} className="fill-current" stroke="none" />
      </g>
      {MODES.map((mode) => (
        <Disc
          key={mode}
          m={mode}
          level={shown.level_db[mode]}
          strongest={shown.loudest === mode}
          hz={formatNumber(shown.tones_hz[mode], 0, locale)}
        />
      ))}
    </svg>
  );
}

/** The chart of the tones, in its own units: a row for each surround. */
const SERIES = { width: 320, height: 158, left: 18, right: 306, first: 46, row: 38, from: 0.8, to: 7 };
const xOf = (part: number) =>
  SERIES.left + ((part - SERIES.from) / (SERIES.to - SERIES.from)) * (SERIES.right - SERIES.left);

/** The tones of the head without air, in a wall and over the kettle, counted so that the lowest of the five is 2: a
 *  harmonic series would stand on the ticks. Hollow: the swing without a still line. */
export function SeriesChart({ drum }: { drum: Drum }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { tension_n_m, depth_cm } = drum;
  // Kept while the sound dies away: the tones stay, and three heads are too much work for every frame.
  const rows = useMemo(
    () =>
      SURROUNDS.map((surround) => {
        const { parts } = figures({ surround, tension_n_m, depth_cm, strike_cm: 0, time_s: 0 });
        return { surround, parts };
      }),
    [tension_n_m, depth_cm],
  );
  return (
    <svg
      viewBox={`0 0 ${SERIES.width} ${SERIES.height}`}
      role="img"
      aria-label={t("experiments.timpani.view_series")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[2, 3, 4, 5, 6].map((whole) => (
        <text key={whole} x={xOf(whole)} y={14} fontSize={11} textAnchor="middle" className="fill-current">
          {whole}
        </text>
      ))}
      {rows.map(({ surround, parts }, i) => {
        const y = SERIES.first + SERIES.row * i;
        const own = surround === drum.surround;
        return (
          <g key={surround}>
            <text x={SERIES.left} y={y - 11} fontSize={10} fontWeight={own ? 700 : 400} className="fill-current">
              {t(`experiments.timpani.play.surrounds.${surround}`)}
            </text>
            <line x1={SERIES.left} y1={y} x2={SERIES.right} y2={y} stroke="currentColor" strokeOpacity={0.5} />
            {[2, 3, 4, 5, 6].map((whole) => (
              <line key={whole} x1={xOf(whole)} y1={y - 7} x2={xOf(whole)} y2={y + 7} stroke="currentColor" />
            ))}
            {MODES.map((m) => (
              <circle
                key={m}
                cx={xOf(parts[m])}
                cy={y}
                r={own ? 4.5 : 3.5}
                fill={m === 0 ? "var(--bg-surface-2)" : hue(own ? UP_HUE : DOWN_HUE)}
                stroke={hue(own ? UP_HUE : DOWN_HUE)}
                strokeWidth={1.5}
              />
            ))}
          </g>
        );
      })}
      <text x={SERIES.right} y={SERIES.height - 6} fontSize={10} textAnchor="end" className="fill-current">
        {t("experiments.timpani.series_axis")}
      </text>
    </svg>
  );
}

const AIR = { width: 320, height: 150, left: 18, right: 306, base: 122, perKg: 250 };

/** The trick: the air each of the five swings has to move, against the head's own weight (dashed). */
export function AirChart({ drum }: { drum: Drum }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const shown = figures(drum);
  const own = AIR.base - DENSITY_KG_M2 * AIR.perKg;
  return (
    <svg
      viewBox={`0 0 ${AIR.width} ${AIR.height}`}
      role="img"
      aria-label={t("experiments.timpani.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {/* The head's own weight under the bars and their figures, one of which stands right on it. */}
      <line x1={AIR.left} y1={own} x2={AIR.right} y2={own} stroke="currentColor" strokeDasharray="5 3" />
      {MODES.slice(1).map((m, i) => {
        const x = 50 + 55 * i;
        const top = AIR.base - shown.air_kg_m2[m] * AIR.perKg;
        return (
          <g key={m}>
            <rect x={x - 14} y={top} width={28} height={AIR.base - top} fill={hue(AIR_HUE)} />
            <text x={x} y={top - 4} fontSize={10} textAnchor="middle" className="fill-current" {...HALO}>
              {formatNumber(shown.air_kg_m2[m], 2, locale)}
            </text>
            <text x={x} y={AIR.base + 14} fontSize={11} textAnchor="middle" className="fill-current">
              {m}
            </text>
          </g>
        );
      })}
      <line x1={AIR.left} y1={AIR.base} x2={AIR.right} y2={AIR.base} stroke="currentColor" />
      <text x={AIR.right} y={own - 6} fontSize={10} textAnchor="end" className="fill-current">
        {t("experiments.timpani.trick_head", { kg: formatNumber(DENSITY_KG_M2, 2, locale) })}
      </text>
    </svg>
  );
}
