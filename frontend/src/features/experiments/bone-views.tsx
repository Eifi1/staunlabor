/**
 * The drawings of music through the bone's page: `SceneView`, `LevelChart`, `TrickView`.
 *
 * Apart from `bone-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `bone-sections.tsx` the
 * text below it, and this file the drawings. Each view's own comment says what
 * it shows. Every number drawn is the port's (`simulate/bone.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  HIGHEST_HZ,
  LOWEST_HZ,
  Z_AIR,
  Z_STEEL,
  Z_WATER,
  figures,
  transmission,
  type BoneFigures,
  type Path,
  type Rod,
} from "./simulate/bone";
import { STAGE, VIEW_FRAME } from "./stage";

/** The scene in its own units: the loudspeaker's box, the rod's height and its two ends. */
const SCENE = { width: 560, height: 270, rodY: 165, rodX0: 126, rodX1: 236 };
/** The head's mouth, ear and inner ear in its own units (the head faces left). */
const MOUTH = { x: -66, y: 38 };
const EAR = { x: 12, y: 8 };
/** The tip of the nose, where the rings of sound stop. */
const FACE = -76;
const AIR_HUE = 2;
const BONE_HUE = 4;
const PLUG_HUE = 1;
/** The paths' hues in the chart, in `PATHS`' order. */
const PATH_HUES: Record<Path, number> = { air: AIR_HUE, teeth: BONE_HUE, plugged: PLUG_HUE };

/** A head from the side, facing left, its origin in the middle of the skull. */
const HEAD =
  "M30,-70 C-20,-85 -62,-60 -62,-20 L-66,0 L-76,18 L-64,24 L-64,32 L-66,38 L-62,44 L-60,56 " +
  "C-50,72 -20,74 0,66 L10,92 L50,92 C48,60 70,30 66,-10 C64,-50 50,-66 30,-70 Z";

/** At the threshold to a tenth of a dB, as the figures print it: neither above nor
 *  below, whichever side the last bit of the sum falls on ("Just audible" sets it). */
export const atThreshold = (shown: BoneFigures) => Math.abs(shown.level_db) < 0.05;

/** Where the head stands: biting the rod's end, or upright with its ear at the rod's height,
 *  further off the further the ear (5 cm to 1 m, on a logarithmic scale). */
function headAt(path: Path, distanceM: number): { x: number; y: number } {
  if (path !== "air") return { x: SCENE.rodX1 + 2 - MOUTH.x, y: SCENE.rodY - MOUTH.y };
  const gap = 24 + (110 * Math.log(distanceM / 0.05)) / Math.log(20);
  return { x: SCENE.rodX1 + gap - FACE, y: SCENE.rodY - EAR.y };
}

/** The sound's rings round the rod's end, out to the ear: strong if it is heard there, faint if not. */
function Rings({ reach, heard, phase }: { reach: number; heard: boolean; phase: number }) {
  const hue = useChartHue();
  const radii = Array.from({ length: 8 }, (_, k) => 10 + 16 * (k + (phase % 1))).filter((r) => r < reach);
  return (
    <g fill="none" stroke={hue(AIR_HUE)} strokeWidth={1.6}>
      {radii.map((r) => (
        <path
          key={r.toFixed(2)}
          d={`M${SCENE.rodX1},${SCENE.rodY - r} A${r},${r} 0 0 1 ${SCENE.rodX1},${SCENE.rodY + r}`}
          strokeOpacity={(heard ? 0.8 : 0.25) * (1 - r / (reach + 20))}
        />
      ))}
    </g>
  );
}

/** The head, its ear and inner ear; through the teeth the way the vibration goes, and the plug. */
function Head({ path, heard }: { path: Path; heard: boolean }) {
  const hue = useChartHue();
  return (
    <g>
      <path d={HEAD} className="fill-current" fillOpacity={0.12} stroke="currentColor" strokeWidth={2} />
      <ellipse cx={EAR.x} cy={EAR.y} rx={7} ry={12} fill="none" stroke="currentColor" strokeWidth={1.6} />
      <path
        d="M19,4 a5,5 0 1,0 10,0 a3.5,3.5 0 1,0 -7,0 a2,2 0 1,0 4,0"
        fill="none"
        stroke={hue(BONE_HUE)}
        strokeWidth={1.6}
      />
      {path !== "air" && (
        <path
          d={`M${MOUTH.x + 4},${MOUTH.y} C-40,54 -6,46 20,8`}
          fill="none"
          stroke={hue(BONE_HUE)}
          strokeWidth={2.5}
          strokeDasharray="4 3"
          strokeOpacity={heard ? 0.9 : 0.35}
        />
      )}
      {path === "plugged" && <rect x={6} y={2} width={11} height={10} rx={3} fill={hue(PLUG_HUE)} />}
    </g>
  );
}

/**
 * The exhibit from the side: the loudspeaker's box, the steel rod sticking out
 * of it (as thick as set), and a head. Through the air the head stands off,
 * the ear at the rod's height, the distance marked under it, and rings of
 * sound go out from the rod's end, strong where they are heard, faint where
 * not; through the teeth it bites the rod, and a dashed line runs from the
 * teeth to the inner ear; plugged, a plug sits in the ear. Top right the
 * chosen way's level against the threshold of hearing.
 */
export function SceneView({
  rod,
  shown,
  path,
  phase = 0,
}: {
  rod: Rod;
  shown: BoneFigures;
  path: Path;
  phase?: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const head = headAt(path, rod.distance_m);
  const thick = 3 + 0.6 * rod.diameter_mm;
  const ear = head.x + EAR.x;
  const at = atThreshold(shown);
  const level = at ? 0 : shown.level_db;
  const db = `${level > 0 ? "+" : ""}${formatNumber(level, 1, locale)} dB`;
  const words = at ? "at" : shown.heard ? "above" : "below";
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.bone.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect x={16} y={125} width={110} height={90} rx={6} className="fill-current" fillOpacity={0.12} />
      <rect x={16} y={125} width={110} height={90} rx={6} fill="none" stroke="currentColor" strokeWidth={2} />
      <circle cx={64} cy={170} r={26} fill="none" stroke="currentColor" strokeWidth={1.6} />
      <circle cx={64} cy={170} r={8} className="fill-current" fillOpacity={0.4} />
      <text x={71} y={240} fontSize={14} textAnchor="middle" className="fill-current">
        {t("experiments.bone.scene.speaker")}
      </text>
      <rect
        x={SCENE.rodX0}
        y={SCENE.rodY - thick / 2}
        width={SCENE.rodX1 - SCENE.rodX0}
        height={thick}
        className="fill-current"
        fillOpacity={0.55}
        stroke="currentColor"
      />
      {path === "air" && (
        <>
          <Rings reach={head.x + FACE - SCENE.rodX1} heard={shown.heard} phase={phase} />
          <line x1={SCENE.rodX1} y1={260} x2={ear} y2={260} stroke="currentColor" strokeDasharray="3 3" />
          <text x={(SCENE.rodX1 + ear) / 2} y={254} fontSize={14} textAnchor="middle" className="fill-current">
            {`${formatNumber(rod.distance_m * 100, 0, locale)} cm`}
          </text>
        </>
      )}
      <g transform={`translate(${head.x.toFixed(1)},${head.y.toFixed(1)})`}>
        <Head path={path} heard={shown.heard} />
      </g>
      <text x={548} y={20} fontSize={14} textAnchor="end" className="fill-current">
        {t(`experiments.bone.play.paths.${path}`)}
      </text>
      <text
        x={548}
        y={46}
        fontSize={26}
        fontWeight={700}
        textAnchor="end"
        fill={shown.heard ? hue(PATH_HUES[path]) : "currentColor"}
      >
        {db}
      </text>
      <text x={548} y={64} fontSize={14} textAnchor="end" className="fill-current">
        {t(`experiments.bone.scene.${words}`)}
      </text>
    </svg>
  );
}

/** The chart's frame, in its own units. */
const CHART = { width: 360, height: 200, left: 40, right: 316, top: 22, base: 172 };
const OCTAVES = Math.log(HIGHEST_HZ / LOWEST_HZ);
const TONE_TICKS = [250, 500, 1000, 2000, 4000];

/**
 * The level above the threshold of hearing over every tone the page sets, for
 * the rod as set: through the air at the ear's distance, through the teeth,
 * and through the teeth with the ears plugged; the threshold dashed, the tone
 * set as a line with a dot on each way, the chosen one drawn heavier.
 */
export function LevelChart({ rod, path }: { rod: Rod; path: Path }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const tones = Array.from({ length: 61 }, (_, i) => LOWEST_HZ * Math.exp((i * OCTAVES) / 60));
  const at = tones.map((f) => figures({ ...rod, frequency_hz: f }, "air"));
  const levels: Record<Path, number[]> = {
    air: at.map((s) => s.air_db),
    teeth: at.map((s) => s.teeth_db),
    plugged: at.map((s) => s.plugged_db),
  };
  const all = [...levels.air, ...levels.teeth, ...levels.plugged];
  const lo = Math.min(-20, Math.floor(Math.min(...all) / 20) * 20);
  const hi = Math.max(60, Math.ceil(Math.max(...all) / 20) * 20);
  const x = (f: number) => CHART.left + (Math.log(f / LOWEST_HZ) / OCTAVES) * (CHART.right - CHART.left);
  const y = (db: number) => CHART.base - ((db - lo) / (hi - lo)) * (CHART.base - CHART.top);
  const now = figures(rod, path);
  const here: Record<Path, number> = { air: now.air_db, teeth: now.teeth_db, plugged: now.plugged_db };
  const ticks = Array.from({ length: Math.round((hi - lo) / 20) + 1 }, (_, k) => lo + 20 * k);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.bone.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      {ticks.map((db) => (
        <text key={db} x={CHART.left - 4} y={y(db) + 3} fontSize={9} textAnchor="end" className="fill-current">
          {formatNumber(db, 0, locale)}
        </text>
      ))}
      {TONE_TICKS.map((f) => (
        <text key={f} x={x(f)} y={CHART.base + 12} fontSize={9} textAnchor="middle" className="fill-current">
          {formatNumber(f, 0, locale)}
        </text>
      ))}
      <line x1={CHART.left} y1={y(0)} x2={CHART.right} y2={y(0)} stroke="currentColor" strokeDasharray="4 3" />
      <text x={CHART.right} y={y(0) - 4} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.bone.chart.threshold")}
      </text>
      {(["air", "teeth", "plugged"] as const).map((name) => (
        <g key={name}>
          <polyline
            points={tones.map((f, i) => `${x(f).toFixed(1)},${y(levels[name][i]).toFixed(1)}`).join(" ")}
            fill="none"
            stroke={hue(PATH_HUES[name])}
            strokeWidth={name === path ? 2.6 : 1.4}
          />
          <circle cx={x(rod.frequency_hz)} cy={y(here[name])} r={3.5} fill={hue(PATH_HUES[name])} />
          <text x={CHART.left + 4} y={y(levels[name][0]) - 5} fontSize={9} className="fill-current">
            {t(`experiments.bone.chart.${name}`)}
          </text>
        </g>
      ))}
      <line
        x1={x(rod.frequency_hz)}
        y1={CHART.top}
        x2={x(rod.frequency_hz)}
        y2={CHART.base}
        stroke="currentColor"
        strokeOpacity={0.5}
      />
      <text x={CHART.right} y={CHART.height - 4} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.bone.chart.axis_f")}
      </text>
      <text x={4} y={12} fontSize={9} className="fill-current">
        {t("experiments.bone.chart.axis_db")}
      </text>
    </svg>
  );
}

/** The trick's chart in its own units: six decades of impedance ratio, 0 to −60 dB. */
const TRICK = { width: 360, height: 196, left: 40, right: 340, top: 18, base: 160, decades: 6, floor: -60 };

/**
 * The share of a sound wave that crosses from one medium into another, in dB,
 * over how many times the one's impedance is the other's (the same either
 * way): everything at equal impedances, less and less as they part. Marked:
 * the rod's steel into water (as the soft head), air into water, and the
 * rod's steel into air. The shares are the port's.
 */
export function TrickView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const x = (ratio: number) => TRICK.left + (Math.log10(ratio) / TRICK.decades) * (TRICK.right - TRICK.left);
  const y = (db: number) => TRICK.top + (db / TRICK.floor) * (TRICK.base - TRICK.top);
  const db = (share: number) => 10 * Math.log10(share);
  const curve = Array.from({ length: 121 }, (_, i) => 10 ** ((i * TRICK.decades) / 120))
    .map((m) => `${x(m).toFixed(1)},${y(db(transmission(1, m))).toFixed(1)}`)
    .join(" ");
  // Each label on the curve's empty side: above and right of the first, under
  // and left of the other two, where the falling curve leaves room.
  const marks = [
    { key: "steel_water", big: Z_STEEL, small: Z_WATER, digits: 0, above: true },
    { key: "air_water", big: Z_WATER, small: Z_AIR, digits: 2, above: false },
    { key: "steel_air", big: Z_STEEL, small: Z_AIR, digits: 4, above: false },
  ];
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.bone.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={TRICK.left} y1={TRICK.base} x2={TRICK.right} y2={TRICK.base} stroke="currentColor" />
      <line x1={TRICK.left} y1={TRICK.top} x2={TRICK.left} y2={TRICK.base} stroke="currentColor" />
      {[0, -20, -40, -60].map((v) => (
        <text key={v} x={TRICK.left - 4} y={y(v) + 3} fontSize={9} textAnchor="end" className="fill-current">
          {formatNumber(v, 0, locale)}
        </text>
      ))}
      {[0, 2, 4, 6].map((d) => (
        <text key={d} x={x(10 ** d)} y={TRICK.base + 12} fontSize={9} textAnchor="middle" className="fill-current">
          {formatNumber(10 ** d, 0, locale)}
        </text>
      ))}
      <polyline points={curve} fill="none" stroke={hue(AIR_HUE)} strokeWidth={2} />
      {marks.map(({ key, big, small, digits, above }) => {
        const share = transmission(big, small);
        const [px, py] = [x(big / small), y(db(share))];
        return (
          <g key={key}>
            <circle cx={px} cy={py} r={4} fill={hue(BONE_HUE)} />
            <text
              x={above ? px + 6 : px - 6}
              y={above ? py - 6 : py + 12}
              fontSize={9}
              textAnchor={above ? "start" : "end"}
              className="fill-current"
            >
              {`${t(`experiments.bone.trick.${key}`)} ${formatNumber(100 * share, digits, locale)} %`}
            </text>
          </g>
        );
      })}
      <text x={TRICK.right} y={TRICK.height - 4} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.bone.trick.axis_ratio")}
      </text>
      <text x={4} y={11} fontSize={9} className="fill-current">
        {t("experiments.bone.trick.axis_db")}
      </text>
    </svg>
  );
}
