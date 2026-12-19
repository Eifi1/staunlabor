/**
 * The drawings of the bucket radio's page: `SceneView`, `LevelChart`, `TrickView`.
 *
 * Apart from `bucket-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `bucket-sections.tsx` the
 * text below it, and this file the drawings. Every number drawn is the port's
 * (`simulate/bucket.ts`); each view's own comment says what it shows.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  levelDb,
  pathM,
  pinResistance,
  powerW,
  shortCircuit,
  vesselResistance,
  wallResistance,
  type BucketFigures,
  type Radio,
} from "./simulate/bucket";
import { STAGE, VIEW_FRAME } from "./stage";

const PIN_HUE = 1;
const OPEN_HUE = 2;
const CLOSED_HUE = 4;

/** The scene in its own units: the driver's box, the pin's tip, a metre of the vessel in units. */
const SCENE = { width: 560, height: 300, cx: 280, boxTop: 252, ground: 292, tip: 214, scale: 400 };
/** How far the drawing shakes the pin and vessel (not to scale: the real swing is under a micrometre). */
const SHAKE = 1.6;
/** The sound's rings: how many, how fast they spread, units a second, and how far. */
const RINGS = { count: 4, speed: 60, span: 200, from: 14 };

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** How strongly the rings are drawn for a level at 1 m: faint at 0 dB and below, full at 70 dB. */
function ringStrength(db: number): number {
  return clamp((db + 10) / 80, 0.04, 0.9);
}

/** The vessel in section: its bottom on the pin's tip, its walls flared a little, its lid if on. */
function Vessel({ radio, y }: { radio: Radio; y: number }) {
  const half = (radio.bottom_d_m * SCENE.scale) / 2;
  const deep = radio.depth_m * SCENE.scale;
  const flare = deep * 0.12;
  const top = y - deep;
  const { cx } = SCENE;
  return (
    <g stroke="currentColor" fill="none" strokeLinecap="round">
      <line x1={cx - half} y1={y} x2={cx + half} y2={y} strokeWidth={4} />
      {deep > 0 && (
        <>
          <line x1={cx - half} y1={y} x2={cx - half - flare} y2={top} strokeWidth={2.5} />
          <line x1={cx + half} y1={y} x2={cx + half + flare} y2={top} strokeWidth={2.5} />
        </>
      )}
      {radio.lid && deep > 0 && (
        <line x1={cx - half - flare - 3} y1={top} x2={cx + half + flare + 3} y2={top} strokeWidth={4} />
      )}
    </g>
  );
}

/**
 * The exhibit from the side: the driver's box, the pin standing out of it,
 * and, when set on, the vessel in section with its bottom on the pin's tip.
 * Rings spread from the sounding face, as strong as its level at 1 m; the pin
 * and the vessel shake while the clock runs (drawn, not to scale).
 */
export function SceneView({
  radio,
  on,
  shown,
  clock,
}: {
  radio: Radio;
  on: boolean;
  shown: BucketFigures;
  clock: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const shake = SHAKE * Math.sin(2 * Math.PI * 6 * clock);
  const tip = SCENE.tip + shake;
  const db = on ? shown.vessel_db : shown.pin_db;
  const middle = on ? tip - (radio.depth_m * SCENE.scale) / 2 : tip;
  const strength = ringStrength(db);
  const rings = Array.from({ length: RINGS.count }, (_, i) => {
    const r = RINGS.from + ((clock * RINGS.speed + (i * RINGS.span) / RINGS.count) % RINGS.span);
    return { r, opacity: strength * (1 - (r - RINGS.from) / RINGS.span) };
  });
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.bucket.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {rings.map(({ r, opacity }) => (
        <circle
          key={r.toFixed(3)}
          cx={SCENE.cx}
          cy={middle}
          r={r}
          fill="none"
          stroke={hue(on ? OPEN_HUE : PIN_HUE)}
          strokeWidth={2}
          strokeOpacity={opacity}
        />
      ))}
      <line x1={20} y1={SCENE.ground} x2={SCENE.width - 20} y2={SCENE.ground} stroke="currentColor" />
      <rect
        x={SCENE.cx - 50}
        y={SCENE.boxTop}
        width={100}
        height={SCENE.ground - SCENE.boxTop}
        rx={4}
        className="fill-current"
        fillOpacity={0.25}
        stroke="currentColor"
      />
      <line x1={SCENE.cx} y1={SCENE.boxTop} x2={SCENE.cx} y2={tip} stroke="currentColor" strokeWidth={3} />
      {on && <Vessel radio={radio} y={tip - 2} />}
      <text x={SCENE.cx + 58} y={SCENE.boxTop + 6} fontSize={17} className="fill-current">
        {t("experiments.bucket.play.pin_short")}
      </text>
      <text x={16} y={30} fontSize={20} className="fill-current">
        {t("experiments.bucket.play.level_short", { db: formatNumber(db, 1, locale) })}
      </text>
    </svg>
  );
}

/** The chart's frame and its ranges: the tones from 50 Hz to 10 kHz, the levels from −40 to 80 dB. */
const CHART = { width: 320, height: 190, left: 34, right: 300, top: 14, base: 160 };
const HZ = { low: 50, high: 10_000 } as const;
const DB = { low: -40, high: 80 } as const;
const POINTS = 160;

const chartX = (hz: number) =>
  CHART.left + (Math.log(hz / HZ.low) / Math.log(HZ.high / HZ.low)) * (CHART.right - CHART.left);
const chartY = (db: number) =>
  CHART.base - ((clamp(db, DB.low, DB.high) - DB.low) / (DB.high - DB.low)) * (CHART.base - CHART.top);

/** The tones the chart's curves are drawn at, evenly on its log scale. */
const TONES = Array.from({ length: POINTS + 1 }, (_, i) => HZ.low * (HZ.high / HZ.low) ** (i / POINTS));

function curve(level: (hz: number) => number): string {
  return TONES.map((hz) => `${chartX(hz).toFixed(1)},${chartY(level(hz)).toFixed(1)}`).join(" ");
}

/**
 * The level at 1 m over the tone: the pin alone, and with the vessel set on
 * both open and with its lid, the one not chosen dashed; a dot at the tone now.
 * Without a vessel only the pin's curve, so the chart gives nothing away.
 */
export function LevelChart({ radio, hz, on }: { radio: Radio; hz: number; on: boolean }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.bucket.chart.${key}`);
  const pinDb = (f: number) => levelDb(powerW(radio.pin_d_m, radio.speed_m_s, pinResistance(radio, f)));
  const dbWith = (lid: boolean) => (f: number) => {
    const r = { ...radio, lid };
    return levelDb(powerW(r.bottom_d_m, r.speed_m_s, vesselResistance(r, f)));
  };
  const now = on ? dbWith(radio.lid)(hz) : pinDb(hz);
  const ticks = [100, 1000, 10_000];
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.bucket.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      <line
        x1={CHART.left}
        y1={chartY(0)}
        x2={CHART.right}
        y2={chartY(0)}
        stroke="currentColor"
        strokeOpacity={0.4}
        strokeDasharray="2 3"
      />
      <polyline points={curve(pinDb)} fill="none" stroke={hue(PIN_HUE)} strokeWidth={2} />
      {on && (
        <>
          <polyline
            points={curve(dbWith(false))}
            fill="none"
            stroke={hue(OPEN_HUE)}
            strokeWidth={2}
            strokeDasharray={radio.lid ? "4 3" : undefined}
          />
          <polyline
            points={curve(dbWith(true))}
            fill="none"
            stroke={hue(CLOSED_HUE)}
            strokeWidth={2}
            strokeDasharray={radio.lid ? undefined : "4 3"}
          />
          <text
            x={CHART.right}
            y={chartY(dbWith(false)(HZ.high)) - 4}
            fontSize={9}
            textAnchor="end"
            fill={hue(OPEN_HUE)}
          >
            {c("open_line")}
          </text>
          <text
            x={CHART.right}
            y={chartY(dbWith(true)(HZ.high)) + 11}
            fontSize={9}
            textAnchor="end"
            fill={hue(CLOSED_HUE)}
          >
            {c("closed_line")}
          </text>
        </>
      )}
      <text x={CHART.right} y={chartY(pinDb(HZ.high)) - 4} fontSize={9} textAnchor="end" fill={hue(PIN_HUE)}>
        {c("pin_line")}
      </text>
      <circle cx={chartX(hz)} cy={chartY(now)} r={4.5} fill={hue(on ? (radio.lid ? CLOSED_HUE : OPEN_HUE) : PIN_HUE)} />
      {ticks.map((f) => (
        <text key={f} x={chartX(f)} y={CHART.base + 12} fontSize={9} textAnchor="middle" className="fill-current">
          {f >= 1000 ? `${f / 1000}k` : f}
        </text>
      ))}
      {[DB.low, 0, 40, DB.high].map((d) => (
        <text key={d} x={CHART.left - 4} y={chartY(d) + 3} fontSize={9} textAnchor="end" className="fill-current">
          {d}
        </text>
      ))}
      <text x={CHART.right} y={CHART.height - 4} fontSize={9} textAnchor="end" className="fill-current">
        {c("axis_hz")}
      </text>
      <text x={4} y={10} fontSize={9} className="fill-current">
        {c("axis_db")}
      </text>
    </svg>
  );
}

/** A power of ten as the axes write it: 1 and 10 as they are, the rest as 10⁻ⁿ. */
function power(v: number): string {
  const n = Math.round(Math.log10(v));
  if (n >= 0) return String(10 ** n);
  const digits = "⁰¹²³⁴⁵⁶⁷⁸⁹";
  return `10⁻${String(-n)
    .split("")
    .map((c) => digits[Number(c)])
    .join("")}`;
}

/** The trick's frame: ka from 10⁻³ to 30, r from 10⁻⁷ to 2, both on log scales. */
const TRICK = { width: 320, height: 190, left: 40, right: 304, top: 12, base: 160 };
const KA = { low: 1e-3, high: 30 } as const;
const R = { low: 1e-7, high: 2 } as const;

const trickX = (ka: number) =>
  TRICK.left + (Math.log(ka / KA.low) / Math.log(KA.high / KA.low)) * (TRICK.right - TRICK.left);
const trickY = (r: number) =>
  TRICK.base - (Math.log(clamp(r, R.low, R.high) / R.low) / Math.log(R.high / R.low)) * (TRICK.base - TRICK.top);

/**
 * How well a face hands its motion to the air, `r` over `ka`: a piston in a
 * wall (dashed), a face in the open with its back closed (half of it), and an
 * open vessel shaped as `radio`, its short circuit at the bass; a dot for the
 * pin's tip and one for the vessel's bottom at `hz`.
 */
export function TrickView({ radio, shown }: { radio: Radio; shown: BucketFigures }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const k = (key: string) => t(`experiments.bucket.trick.${key}`);
  const ratio = pathM(radio) / (radio.bottom_d_m / 2);
  const kas = Array.from({ length: POINTS + 1 }, (_, i) => KA.low * (KA.high / KA.low) ** (i / POINTS));
  const line = (r: (ka: number) => number) =>
    kas.map((ka) => `${trickX(ka).toFixed(1)},${trickY(r(ka)).toFixed(1)}`).join(" ");
  const decades = [1e-3, 1e-2, 1e-1, 1, 10];
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.bucket.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={TRICK.left} y1={TRICK.base} x2={TRICK.right} y2={TRICK.base} stroke="currentColor" />
      <line x1={TRICK.left} y1={TRICK.top} x2={TRICK.left} y2={TRICK.base} stroke="currentColor" />
      <polyline points={line(wallResistance)} fill="none" stroke="currentColor" strokeDasharray="4 3" />
      <polyline points={line((ka) => wallResistance(ka) / 2)} fill="none" stroke={hue(PIN_HUE)} strokeWidth={2} />
      <polyline
        points={line((ka) => wallResistance(ka) * shortCircuit(ka * ratio))}
        fill="none"
        stroke={hue(OPEN_HUE)}
        strokeWidth={2}
      />
      <circle cx={trickX(shown.ka_pin)} cy={trickY(shown.pin_resistance)} r={4.5} fill={hue(PIN_HUE)} />
      <circle cx={trickX(shown.ka_bottom)} cy={trickY(shown.vessel_resistance)} r={4.5} fill={hue(OPEN_HUE)} />
      <text x={trickX(shown.ka_pin) + 7} y={trickY(shown.pin_resistance) + 12} fontSize={9} className="fill-current">
        {k("pin_dot")}
      </text>
      <text
        x={trickX(shown.ka_bottom) - 7}
        y={trickY(shown.vessel_resistance) - 6}
        fontSize={9}
        textAnchor="end"
        className="fill-current"
      >
        {k("bottom_dot")}
      </text>
      <text x={TRICK.right} y={trickY(1) - 4} fontSize={9} textAnchor="end" className="fill-current">
        {k("wall_line")}
      </text>
      {decades.map((d) => (
        <text key={d} x={trickX(d)} y={TRICK.base + 12} fontSize={9} textAnchor="middle" className="fill-current">
          {power(d)}
        </text>
      ))}
      {[1e-6, 1e-4, 1e-2, 1].map((r) => (
        <text key={r} x={TRICK.left - 4} y={trickY(r) + 3} fontSize={9} textAnchor="end" className="fill-current">
          {power(r)}
        </text>
      ))}
      <text x={TRICK.right} y={TRICK.height - 4} fontSize={9} textAnchor="end" className="fill-current">
        ka
      </text>
      <text x={4} y={10} fontSize={9} className="fill-current">
        r
      </text>
    </svg>
  );
}
