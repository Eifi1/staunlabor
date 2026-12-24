/**
 * The drawings of the page of the clip on the finger: `ClipView`, `TraceChart`, `ReadingChart`,
 * `SpectrumChart`.
 *
 * Apart from `oximeter-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the
 * page holds the state and the play, `oximeter-sections.tsx` the text below it, and this file the
 * drawings. Every share of light and every reading is the port's (`simulate/oximeter.ts`); the
 * vessels are drawn far too thick, and the caption says so.
 */

import { useId } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  beat,
  byCalibration,
  byLaw,
  INFRARED_NM,
  INFRARED_THROUGH,
  LAYER_MM,
  light,
  RED_NM,
  RED_THROUGH,
  SPECTRUM,
  type Finger,
  type OximeterFigures,
} from "./simulate/oximeter";
import { STAGE, VIEW_FRAME } from "./stage";

const RED_HUE = 4;
const INFRARED_HUE = 3;
const VEIN_HUE = 2;

/** Which way the clip turns the ratio into a saturation. */
export type Reads = "calibration" | "law";

const LABEL = { stroke: "var(--bg-surface-2)", strokeWidth: 4, paintOrder: "stroke" } as const;
const round = (v: number) => v.toFixed(1);

/** The clip in units: the lamps in the upper jaw, the finger from the left, the display on the right. */
const SCENE = { width: 560, height: 300, lamps: 72, finger: 92, fingerEnd: 212, detector: 236 };
const RED_X = 130;
const INFRARED_X = 262;
const DISPLAY = { x: 356, y: 34, width: 192, height: 232 };

/** One lamp's light on its way down: full to the finger, fading in it, and what is left below. */
function Beam({ x, through, color, id }: { x: number; through: number; color: string; id: string }) {
  // Four powers of ten between a wide beam and a thread.
  const left = 3 + 18 * Math.max(0, 1 + Math.log10(through / RED_THROUGH[1]) / 3);
  return (
    <g>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={color} stopOpacity={0.75} />
          <stop offset="1" stopColor={color} stopOpacity={0.2} />
        </linearGradient>
      </defs>
      <rect x={x - 11} y={SCENE.lamps} width={22} height={SCENE.finger - SCENE.lamps} fill={color} fillOpacity={0.85} />
      <path
        d={`M${x - 11},${SCENE.finger}h22L${round(x + left / 2)},${SCENE.fingerEnd}h${round(-left)}Z`}
        fill={`url(#${id})`}
      />
      <rect
        x={x - left / 2}
        y={SCENE.fingerEnd}
        width={left}
        height={SCENE.detector - SCENE.fingerEnd}
        fill={color}
        fillOpacity={0.85}
      />
    </g>
  );
}

/** The finger from the side: its outline, the nail, the bone, and an artery and a vein, both far too thick. */
function FingerSide({ finger, filled }: { finger: Finger; filled: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const s = (key: string) => t(`experiments.oximeter.scene.${key}`);
  const beats = 0.35 + (0.65 * finger.layer_mm) / LAYER_MM[1];
  const label = { fontSize: 14, className: "fill-current" };
  return (
    <g>
      <path
        d="M0,92H268C310,92 334,118 334,152S310,212 268,212H0Z"
        fill="currentColor"
        fillOpacity={0.12}
        stroke="currentColor"
        strokeWidth={1.5}
      />
      <path
        d="M266,92C300,92 322,108 330,130"
        fill="none"
        stroke="currentColor"
        strokeWidth={5}
        strokeLinecap="round"
      />
      <rect x={-10} y={154} width={290} height={18} rx={9} fill="currentColor" fillOpacity={0.22} />
      <path
        d="M0,136H296"
        stroke={hue(RED_HUE)}
        strokeWidth={round(9 + 13 * beats * (1 - finger.veins) * filled)}
        strokeLinecap="round"
        data-part="artery"
      />
      <path
        d="M0,188H290"
        stroke={hue(VEIN_HUE)}
        strokeWidth={round(9 + 13 * beats * finger.veins * filled)}
        strokeLinecap="round"
        data-part="vein"
      />
      <text x={8} y={116} {...label}>
        {s("artery")}
      </text>
      <text x={8} y={208} {...label}>
        {s("vein")}
      </text>
    </g>
  );
}

/** What the clip shows, and under it what is really in the arteries, which only the page knows. */
function Display({ finger, shown, reads }: { finger: Finger; shown: OximeterFigures; reads: Reads }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string) => t(`experiments.oximeter.scene.${key}`);
  const percent = (v: number) => `${formatNumber(100 * v, 1, locale)} %`;
  const cx = DISPLAY.x + DISPLAY.width / 2;
  const rows = [
    { key: "arteries", value: finger.saturation, y: 162 },
    ...(finger.veins > 0 ? [{ key: "beating", value: shown.beating, y: 218 }] : []),
  ];
  return (
    <g textAnchor="middle" className="fill-current">
      <rect {...DISPLAY} rx={12} fill="var(--bg-surface)" stroke="currentColor" />
      <text x={cx} y={62} fontSize={15}>
        {s("shows")}
      </text>
      <text x={cx} y={108} fontSize={42} fontWeight={600} data-part="reading">
        {percent(reads === "law" ? shown.law : shown.calibrated)}
      </text>
      <path d={`M${DISPLAY.x + 16},130H${DISPLAY.x + DISPLAY.width - 16}`} stroke="currentColor" strokeOpacity={0.3} />
      {rows.map((row) => (
        <g key={row.key}>
          <text x={cx} y={row.y} fontSize={14}>
            {s(row.key)}
          </text>
          <text x={cx} y={row.y + 26} fontSize={21}>
            {percent(row.value)}
          </text>
        </g>
      ))}
    </g>
  );
}

/** The clip on the finger at one moment of the beat, with what it shows. */
export function ClipView({
  finger,
  shown,
  reads,
  clock,
}: {
  finger: Finger;
  shown: OximeterFigures;
  reads: Reads;
  clock: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const id = useId();
  const s = (key: string) => t(`experiments.oximeter.scene.${key}`);
  const lamps = [
    { key: "red", x: RED_X, through: finger.red_through, color: hue(RED_HUE) },
    { key: "infrared", x: INFRARED_X, through: INFRARED_THROUGH, color: hue(INFRARED_HUE) },
  ];
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.oximeter.view_clip")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <FingerSide finger={finger} filled={beat(clock)} />
      {lamps.map(({ key, ...lamp }) => (
        <Beam key={key} id={`${id}-${key}`} {...lamp} />
      ))}
      <g fill="var(--bg-surface)" stroke="currentColor" strokeWidth={1.5}>
        <rect x={76} y={40} width={250} height={SCENE.lamps - 40} rx={8} />
        <rect x={76} y={SCENE.detector} width={250} height={26} rx={8} />
      </g>
      {lamps.map((lamp) => (
        <g key={lamp.key} fontSize={14} textAnchor="middle" className="fill-current">
          <circle cx={lamp.x} cy={60} r={8} fill={lamp.color} />
          <text x={lamp.x} y={28}>
            {s(lamp.key)}
          </text>
          <text x={lamp.x} y={284}>
            {`${formatNumber(100 * lamp.through, lamp.through < 0.01 ? 2 : 1, locale)} %`}
          </text>
        </g>
      ))}
      <Display finger={finger} shown={shown} reads={reads} />
    </svg>
  );
}

/** How many beats the traces show; the moving dot runs through them. */
export const BEATS = 3;
const TRACE = { width: 560, height: 230, left: 62, right: 546, top: 40, bottom: 186 };
/** How deep the plot reaches below the brightest moment, per cent: the first that holds both dips. */
const DEPTHS = [1, 2, 5, 10, 25];
const PHASES = Array.from({ length: 40 * BEATS + 1 }, (_, i) => i / 40);

/** Both colours' light at the detector over three beats, each as a share of its own brightest moment. */
export function TraceChart({ finger, clock }: { finger: Finger; clock: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.oximeter.trace.${key}`);
  const share = (nm: number, phase: number) => (100 * light(finger, nm, beat(phase))) / light(finger, nm, 0);
  const lines = [
    { key: "red", nm: RED_NM, color: hue(RED_HUE), dash: undefined, legend: TRACE.left },
    { key: "infrared", nm: INFRARED_NM, color: hue(INFRARED_HUE), dash: "7 4", legend: 300 },
  ];
  const deepest = 100 - Math.min(...lines.map((line) => light(finger, line.nm, 1) / light(finger, line.nm, 0))) * 100;
  const depth = DEPTHS.find((d) => d >= deepest) ?? DEPTHS[DEPTHS.length - 1];
  const x = (phase: number) => TRACE.left + (phase / BEATS) * (TRACE.right - TRACE.left);
  const y = (percent: number) => TRACE.top + ((100 - percent) / depth) * (TRACE.bottom - TRACE.top);
  const now = clock % BEATS;
  return (
    <svg
      viewBox={`0 0 ${TRACE.width} ${TRACE.height}`}
      role="img"
      aria-label={t("experiments.oximeter.view_trace")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {[0, 0.5, 1].map((part) => (
        <g key={part}>
          <path
            d={`M${TRACE.left},${y(100 - part * depth)}H${TRACE.right}`}
            stroke="currentColor"
            strokeOpacity={0.25}
          />
          <text
            x={TRACE.left - 8}
            y={y(100 - part * depth) + 5}
            fontSize={14}
            textAnchor="end"
            className="fill-current"
          >
            {`${formatNumber(100 - part * depth, part === 0.5 && depth % 2 ? 1 : 0, locale)} %`}
          </text>
        </g>
      ))}
      {Array.from({ length: BEATS + 1 }, (_, i) => (
        <text
          key={i}
          x={i === BEATS ? x(i) - 6 : x(i)}
          y={TRACE.bottom + 18}
          fontSize={14}
          textAnchor="middle"
          className="fill-current"
        >
          {i}
        </text>
      ))}
      <text
        x={(TRACE.left + TRACE.right) / 2}
        y={TRACE.height - 7}
        fontSize={14}
        textAnchor="middle"
        className="fill-current"
      >
        {c("axis")}
      </text>
      {lines.map((line) => (
        <g key={line.key}>
          <path d={`M${line.legend},19h26`} stroke={line.color} strokeWidth={3} strokeDasharray={line.dash} />
          <text x={line.legend + 34} y={24} fontSize={14} className="fill-current">
            {t(`experiments.oximeter.scene.${line.key}`)}
          </text>
          <polyline
            points={PHASES.map((phase) => `${round(x(phase))},${round(y(share(line.nm, phase)))}`).join(" ")}
            fill="none"
            stroke={line.color}
            strokeWidth={2.5}
            strokeDasharray={line.dash}
          />
          <circle
            cx={x(now)}
            cy={y(share(line.nm, now))}
            r={5}
            fill={line.color}
            stroke="var(--bg-surface-2)"
            strokeWidth={1.5}
          />
        </g>
      ))}
    </svg>
  );
}

const READING = { width: 560, height: 260, left: 62, right: 546, top: 20, bottom: 210, low: 30, high: 106, most: 2.5 };
const RATIOS = Array.from({ length: 44 }, (_, i) => 0.35 + i / 20);

/** From the ratio to the reading: the calibration's straight line, the bare law's curve, and the clip on it. */
export function ReadingChart({ finger, shown, reads }: { finger: Finger; shown: OximeterFigures; reads: Reads }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.oximeter.reading.${key}`);
  const { left, right, top, bottom, low, high, most } = READING;
  const x = (r: number) => left + (r / most) * (right - left);
  const y = (s: number) => bottom - ((100 * s - low) / (high - low)) * (bottom - top);
  const line = (of: (r: number) => number) => RATIOS.map((r) => `${round(x(r))},${round(y(of(r)))}`).join(" ");
  const law = reads === "law";
  return (
    <svg
      viewBox={`0 0 ${READING.width} ${READING.height}`}
      role="img"
      aria-label={t("experiments.oximeter.view_reading")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {[0.4, 0.6, 0.8, 1].map((s) => (
        <g key={s}>
          <path d={`M${left},${y(s)}H${right}`} stroke="currentColor" strokeOpacity={0.25} />
          <text x={left - 8} y={y(s) + 5} fontSize={14} textAnchor="end" className="fill-current">
            {`${formatNumber(100 * s, 0, locale)} %`}
          </text>
        </g>
      ))}
      {[0, 0.5, 1, 1.5, 2, 2.5].map((r) => (
        <text
          key={r}
          x={Math.min(x(r), right - 8)}
          y={bottom + 18}
          fontSize={14}
          textAnchor="middle"
          className="fill-current"
        >
          {formatNumber(r, 1, locale)}
        </text>
      ))}
      <text x={(left + right) / 2} y={READING.height - 8} fontSize={14} textAnchor="middle" className="fill-current">
        {c("axis")}
      </text>
      <path
        d={`M${left},${y(finger.saturation)}H${right}`}
        stroke={hue(RED_HUE)}
        strokeWidth={1.5}
        strokeDasharray="3 4"
      />
      <polyline
        points={line(byLaw)}
        fill="none"
        stroke={hue(VEIN_HUE)}
        strokeWidth={law ? 3 : 2}
        strokeDasharray="7 4"
      />
      <polyline points={line(byCalibration)} fill="none" stroke="currentColor" strokeWidth={law ? 2 : 3} />
      <g fontSize={14} className="fill-current" {...LABEL}>
        <text x={left + 4} y={y(finger.saturation) - 5}>
          {c("arteries")}
        </text>
        <text x={x(1.62)} y={y(0.75)}>
          {c("calibration")}
        </text>
        <text x={x(1.05)} y={y(0.56)} textAnchor="end">
          {c("law")}
        </text>
      </g>
      <circle
        cx={x(shown.ratio)}
        cy={y(law ? shown.law : shown.calibrated)}
        r={6}
        fill={hue(RED_HUE)}
        stroke="var(--bg-surface-2)"
        strokeWidth={2}
        data-part="read"
      />
    </svg>
  );
}

const PLOT = { width: 560, height: 270, left: 62, right: 546, top: 16, bottom: 220, low: 150, high: 10_000 };

/** How strongly haemoglobin swallows light, with and without oxygen, over the wavelength, on a scale of powers. */
export function SpectrumChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.oximeter.spectrum.${key}`);
  const { left, right, top, bottom, low, high } = PLOT;
  const [from, to] = [SPECTRUM[0][0], SPECTRUM[SPECTRUM.length - 1][0]];
  const x = (nm: number) => left + ((nm - from) / (to - from)) * (right - left);
  const y = (e: number) => bottom - (Math.log(e / low) / Math.log(high / low)) * (bottom - top);
  const line = (column: 1 | 2) => SPECTRUM.map((row) => `${round(x(row[0]))},${round(y(row[column]))}`).join(" ");
  const lamps = [
    { nm: RED_NM, color: hue(RED_HUE) },
    { nm: INFRARED_NM, color: hue(INFRARED_HUE) },
  ];
  return (
    <svg
      viewBox={`0 0 ${PLOT.width} ${PLOT.height}`}
      role="img"
      aria-label={t("experiments.oximeter.view_spectrum")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {[200, 500, 1000, 2000, 5000].map((e) => (
        <g key={e}>
          <path d={`M${left},${y(e)}H${right}`} stroke="currentColor" strokeOpacity={0.25} />
          <text x={left - 8} y={y(e) + 5} fontSize={14} textAnchor="end" className="fill-current">
            {formatNumber(e, 0, locale)}
          </text>
        </g>
      ))}
      {[700, 800, 900].map((nm) => (
        <text key={nm} x={x(nm)} y={bottom + 18} fontSize={14} textAnchor="middle" className="fill-current">
          {nm}
        </text>
      ))}
      <text x={(left + right) / 2} y={PLOT.height - 8} fontSize={14} textAnchor="middle" className="fill-current">
        {c("axis")}
      </text>
      {lamps.map(({ nm, color }) => (
        <g key={nm}>
          <rect x={x(nm) - 5} y={top} width={10} height={bottom - top} fill={color} fillOpacity={0.35} />
          <text x={x(nm)} y={bottom + 18} fontSize={14} textAnchor="middle" className="fill-current">
            {nm}
          </text>
        </g>
      ))}
      <polyline points={line(1)} fill="none" stroke={hue(RED_HUE)} strokeWidth={2.75} />
      <polyline points={line(2)} fill="none" stroke={hue(VEIN_HUE)} strokeWidth={2.75} strokeDasharray="7 4" />
      <g fontSize={14} className="fill-current" {...LABEL}>
        <text x={x(702)} y={y(2300)}>
          {c("empty")}
        </text>
        <text x={x(706)} y={y(215)}>
          {c("loaded")}
        </text>
      </g>
    </svg>
  );
}
