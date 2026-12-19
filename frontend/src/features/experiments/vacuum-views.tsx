/**
 * The drawings of the bell under the glass: `SceneView` (the jar, the bell on
 * its mount, the air left and the sound inside and out), `LevelChart` (the
 * sound outside over the pressure) and `TrickView` (the two steps that cost
 * 10 dB each, and the air's own loss).
 *
 * Apart from `vacuum-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `vacuum-sections.tsx` the
 * text below it, and this file the drawings. Each view's own comment says what
 * it shows. Every number drawn is the port's (`simulate/vacuum.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  FULL_PA,
  airDb,
  continuumPa,
  glassDb,
  levelDb,
  lossDb,
  mountDb,
  radiatedDb,
  type BellJar,
  type VacuumFigures,
} from "./simulate/vacuum";
import { STAGE, VIEW_FRAME } from "./stage";

/** The lowest pressure the page shows, Pa. */
export const PAGE_LOWEST_PA = 0.1;

const AIR_HUE = 2;
const MOUNT_HUE = 1;
const TOTAL_HUE = 4;
const LOSS_HUE = 3;

/** A pressure as the page writes it: kPa from 1 kPa up, else Pa with the digits it needs. */
export function pressureText(pa: number, locale: string): string {
  if (pa >= 1000) return `${formatNumber(pa / 1000, 1, locale)} kPa`;
  return `${formatNumber(pa, pa >= 10 ? 0 : pa >= 1 ? 1 : 2, locale)} Pa`;
}

/** A distance as the page writes it: m from a metre up, cm from a centimetre, else mm. */
export function distanceText(m: number, locale: string): string {
  if (m >= 1) return `${formatNumber(m, 1, locale)} m`;
  if (m >= 0.01) return `${formatNumber(100 * m, 1, locale)} cm`;
  return `${formatNumber(1000 * m, 1, locale)} mm`;
}

/** How strongly a sound `db` under full air is drawn: full at 0 dB, gone at −60 dB. */
const shade = (db: number) => Math.min(1, Math.max(0, 1 + db / 60));

/** The scene in its own units: the jar's walls and dome, the plate, the bell's middle and size. */
const SCENE = { width: 480, height: 270, left: 90, right: 290, shoulder: 110, plate: 232, cx: 190, cy: 160, r: 34 };
/** Dots of air in the full jar, scattered once by the golden angle over its inside. */
const DOTS = 90;
const DOT_PLACES = Array.from({ length: DOTS }, (_, k) => {
  const u = (k + 0.5) / DOTS;
  const a = k * 2.399963229728653;
  return [0.5 + 0.47 * Math.sqrt(u) * Math.cos(a), 0.5 + 0.47 * Math.sqrt(u) * Math.sin(a)] as const;
});
const DOT_ORDER = DOT_PLACES.map((_, k) => (k * 37) % DOTS);
const JAR = `M${SCENE.left},${SCENE.plate} L${SCENE.left},${SCENE.shoulder} A100,100 0 0 1 ${SCENE.right},${SCENE.shoulder} L${SCENE.right},${SCENE.plate} Z`;

/** The bell: its gong, the stem, the magnet and the hammer, drawn back by `swing` (0 at the strike). */
function Bell({ swing }: { swing: number }) {
  const { cx, cy, r } = SCENE;
  const ball = cx - r - 5 - 10 * swing;
  return (
    <g>
      <path
        d={`M${cx - r},${cy} A${r},${r} 0 0 1 ${cx + r},${cy} Z`}
        className="fill-current"
        fillOpacity={0.35}
        stroke="currentColor"
        strokeWidth={2}
      />
      <line x1={cx} y1={cy} x2={cx} y2={200} stroke="currentColor" strokeWidth={3} />
      <rect x={cx - 44} y={186} width={22} height={14} rx={2} className="fill-current" fillOpacity={0.6} />
      <line x1={cx - 33} y1={190} x2={ball} y2={cy + 2} stroke="currentColor" strokeWidth={2} />
      <circle cx={ball} cy={cy + 2} r={5} className="fill-current" />
    </g>
  );
}

/** What holds the bell: a soft pad on the plate, or a stick pressed against both sides of the glass. */
function Mount({ mount }: { mount: BellJar["mount"] }) {
  const hue = useChartHue();
  if (mount === "stick")
    return (
      <path
        d={`M${SCENE.left + 2},206 Q${SCENE.cx},196 ${SCENE.right - 2},206`}
        fill="none"
        stroke={hue(MOUNT_HUE)}
        strokeWidth={4}
        strokeLinecap="round"
      />
    );
  return (
    <g>
      <rect
        x={SCENE.cx - 42}
        y={200}
        width={84}
        height={SCENE.plate - 200}
        rx={6}
        fill={hue(MOUNT_HUE)}
        opacity={0.45}
      />
      {[0, 1, 2, 3, 4, 5].map((k) => (
        <circle key={k} cx={SCENE.cx - 32 + 13 * k} cy={210 + 9 * (k % 2)} r={2.2} className="fill-current" />
      ))}
    </g>
  );
}

/** Rings round the bell, `from` to `to` in radius, as strong as `db` says. */
function Rings({ radii, db, clip }: { radii: number[]; db: number; clip?: string }) {
  const hue = useChartHue();
  const o = shade(db);
  if (o <= 0) return null;
  return (
    <g clipPath={clip} fill="none" stroke={hue(AIR_HUE)} strokeWidth={2}>
      {radii.map((r, k) => (
        <circle key={r} cx={SCENE.cx} cy={SCENE.cy} r={r} strokeOpacity={o * (1 - 0.2 * k)} />
      ))}
    </g>
  );
}

/**
 * The exhibit in section: the glass jar on its plate with the hose to the
 * pump, the bell on its mount with the hammer drawn back by `swing`, the air
 * left inside as dots (one for each ninetieth of full air), the sound inside
 * as strong as its pressure there (`z/z₀`, the bell's push) and outside as
 * strong as the level the page computes; the pressure and how far off the bell
 * is heard written beside it.
 */
export function SceneView({ jar, shown, swing }: { jar: BellJar; shown: VacuumFigures; swing: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const dots = Math.round(DOTS * shown.share);
  const s = (key: string) => t(`experiments.vacuum.scene.${key}`);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.vacuum.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <clipPath id="vacuum-inside">
          <path d={JAR} />
        </clipPath>
        <clipPath id="vacuum-outside">
          <path d={`M0,0 H${SCENE.width} V${SCENE.plate} H0 Z ${JAR}`} clipRule="evenodd" />
        </clipPath>
      </defs>
      <Rings radii={[118, 138, 158]} db={shown.level_db} clip="url(#vacuum-outside)" />
      <g clipPath="url(#vacuum-inside)">
        {DOT_ORDER.slice(0, dots).map((k) => {
          const [u, v] = DOT_PLACES[k];
          const x = SCENE.left + u * (SCENE.right - SCENE.left);
          const y = 14 + v * (SCENE.plate - 18);
          return <circle key={k} cx={x} cy={y} r={1.8} fill={hue(AIR_HUE)} />;
        })}
      </g>
      <Rings radii={[46, 62, 78]} db={2 * shown.radiated_db} clip="url(#vacuum-inside)" />
      <path d={JAR} className="fill-current" fillOpacity={0.05} stroke="currentColor" strokeWidth={3} />
      <circle cx={SCENE.cx} cy={8} r={6} className="fill-current" fillOpacity={0.5} />
      <rect
        x={SCENE.left - 20}
        y={SCENE.plate}
        width={SCENE.right - SCENE.left + 40}
        height={10}
        className="fill-current"
      />
      <path d={`M${SCENE.right + 20},${SCENE.plate + 6} H360 V258`} fill="none" stroke="currentColor" strokeWidth={3} />
      <rect x={338} y={252} width={44} height={16} rx={3} className="fill-current" fillOpacity={0.5} />
      <text x={388} y={264} fontSize={11} className="fill-current">
        {s("pump")}
      </text>
      <Mount mount={jar.mount} />
      <Bell swing={swing} />
      <text x={8} y={20} fontSize={13} className="fill-current">
        {`${s("pressure")} ${pressureText(shown.pressure_pa, locale)}`}
      </text>
      <text x={SCENE.width - 8} y={20} fontSize={13} textAnchor="end" className="fill-current">
        {s("heard")}
      </text>
      <text x={SCENE.width - 8} y={38} fontSize={13} fontWeight={600} textAnchor="end" fill={hue(TOTAL_HUE)}>
        {distanceText(shown.heard_m, locale)}
      </text>
    </svg>
  );
}

/** A chart's frame, in its own units: the pressure across from full air (left) to the page's lowest. */
const CHART = { width: 320, height: 196, left: 40, right: 306, top: 20, base: 160, lowestDb: -120 };
const DECADES = Math.log10(FULL_PA / PAGE_LOWEST_PA);
const xOf = (p: number) => CHART.left + (Math.log10(FULL_PA / p) / DECADES) * (CHART.right - CHART.left);
const yOf = (db: number) =>
  CHART.top + (Math.min(0, Math.max(CHART.lowestDb, db)) / CHART.lowestDb) * (CHART.base - CHART.top);
/** The pressures every curve is drawn through, log-spaced from full air down. */
const PRESSURES = Array.from({ length: 151 }, (_, i) => FULL_PA * 10 ** ((-i / 150) * DECADES));
/** Each decade of pressure on the axis, Pa, and how it is written (the last as a decimal of the page's language). */
const DECADES_AT: readonly (readonly [number, string])[] = [
  [1e5, "10⁵"],
  [1e4, "10⁴"],
  [1e3, "10³"],
  [100, "10²"],
  [10, "10"],
  [1, "1"],
  [0.1, ""],
];
const LEVEL_TICKS = [0, -20, -40, -60, -80, -100, -120];

/** A curve of `db` over the pressures, as SVG points; `keep` picks the pressures it runs through. */
function curve(db: (p: number) => number, keep: (p: number) => boolean = () => true): string {
  const kept = PRESSURES.filter(keep);
  // A falling curve ends where it leaves the chart's foot, not along it.
  const out = kept.findIndex((p) => db(p) < CHART.lowestDb);
  return (out < 0 ? kept : kept.slice(0, out + 1))
    .map((p) => `${xOf(p).toFixed(1)},${yOf(db(p)).toFixed(1)}`)
    .join(" ");
}

/** The axes both charts share: decades of pressure along, levels down, and where the air stops being a continuum. */
function Axes({ label }: { label: string }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const c = (key: string) => t(`experiments.vacuum.chart.${key}`);
  const edge = xOf(continuumPa());
  return (
    <g fontSize={9} className="fill-current">
      <rect x={edge} y={CHART.top} width={CHART.right - edge} height={CHART.base - CHART.top} fillOpacity={0.08} />
      <text x={CHART.right - 2} y={CHART.top + 10} textAnchor="end">
        {c("rarefied")}
      </text>
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      {DECADES_AT.map(([p, d]) => (
        <text key={p} x={xOf(p)} y={CHART.base + 12} textAnchor="middle">
          {d || formatNumber(p, 1, locale)}
        </text>
      ))}
      {LEVEL_TICKS.map((db) => (
        <text key={db} x={CHART.left - 4} y={yOf(db) + 3} textAnchor="end">
          {formatNumber(db, 0, locale)}
        </text>
      ))}
      <text x={CHART.right} y={CHART.height - 6} textAnchor="end">
        {c("axis_pressure")}
      </text>
      <text x={4} y={11}>
        {label}
      </text>
    </g>
  );
}

/**
 * The sound outside over the pressure in the jar, from full air on the left
 * to 0.1 Pa: by the air alone (thin, dashed where the air is no continuum for
 * the ring), by the mount alone (a dashed line, its floor) and both together
 * (thick), the pressure now as a dot; shaded where `R = p/(μω)` is under 10.
 */
export function LevelChart({ jar, shown }: { jar: BellJar; shown: VacuumFigures }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.vacuum.chart.${key}`);
  const floor = mountDb(jar.mount);
  // The curves change only with the mount, not with each frame of the hammer.
  const air = useMemo(() => {
    const edge = continuumPa();
    return { whole: curve(airDb, (p) => p >= edge), thin: curve(airDb, (p) => p <= edge * 1.2) };
  }, []);
  const total = useMemo(() => curve((p) => levelDb(p, jar.mount)), [jar.mount]);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.vacuum.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes label={c("axis_level")} />
      <line
        x1={CHART.left}
        y1={yOf(floor)}
        x2={CHART.right}
        y2={yOf(floor)}
        stroke={hue(MOUNT_HUE)}
        strokeDasharray="4 3"
      />
      <polyline points={air.whole} fill="none" stroke={hue(AIR_HUE)} strokeWidth={1.4} />
      <polyline points={air.thin} fill="none" stroke={hue(AIR_HUE)} strokeWidth={1.4} strokeDasharray="3 3" />
      <polyline points={total} fill="none" stroke={hue(TOTAL_HUE)} strokeWidth={2.6} />
      <circle
        cx={xOf(Math.max(shown.pressure_pa, PAGE_LOWEST_PA))}
        cy={yOf(shown.level_db)}
        r={4.5}
        fill={hue(TOTAL_HUE)}
      />
      <text x={xOf(3000)} y={yOf(airDb(3000)) - 6} fontSize={9} fill={hue(AIR_HUE)}>
        {c("air_line")}
      </text>
      <text x={CHART.left + 4} y={yOf(floor) - 4} fontSize={9} fill={hue(MOUNT_HUE)}>
        {c("mount_line")}
      </text>
    </svg>
  );
}

/**
 * Why it falls 20 dB a decade: what the bell sends into the air (10 dB for
 * each tenfold drop), what the glass passes of it (10 more), the air's own loss
 * over the 10 cm to the glass, which counts only below a few pascals, and the
 * three together; shaded where the air is no continuum for the ring.
 */
export function TrickView() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.vacuum.trick.${key}`);
  // A line's name beside it: above and to the right, or below and to the left
  // (`end`), where a falling line leaves room for it.
  const label = (db: (p: number) => number, at: number, key: string, color: string, dy: number, end = false) => (
    <text x={xOf(at)} y={yOf(db(at)) + dy} fontSize={9} fill={color} textAnchor={end ? "end" : "start"}>
      {c(key)}
    </text>
  );
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.vacuum.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes label={t("experiments.vacuum.chart.axis_level")} />
      <polyline points={curve(radiatedDb)} fill="none" stroke={hue(AIR_HUE)} strokeWidth={1.6} />
      <polyline points={curve(glassDb)} fill="none" stroke={hue(MOUNT_HUE)} strokeWidth={1.6} strokeDasharray="5 3" />
      <polyline
        points={curve((p) => -(lossDb(p) - lossDb(FULL_PA)))}
        fill="none"
        stroke={hue(LOSS_HUE)}
        strokeWidth={1.6}
      />
      <polyline points={curve(airDb)} fill="none" stroke={hue(TOTAL_HUE)} strokeWidth={2.6} />
      {label(radiatedDb, 30, "bell", hue(AIR_HUE), 12, true)}
      {label(glassDb, 3000, "glass", hue(MOUNT_HUE), -6)}
      {label((p) => -(lossDb(p) - lossDb(FULL_PA)), 0.5, "loss", hue(LOSS_HUE), 14, true)}
      {label(airDb, 1000, "both", hue(TOTAL_HUE), 16, true)}
    </svg>
  );
}
