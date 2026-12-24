/**
 * The drawings of the white ring's page: `TubeView`, `RingChart`, `TrickView`.
 *
 * Apart from `whitering-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `whitering-sections.tsx` the text below it, and this file the
 * drawings. Every place and pressure drawn is the port's (`simulate/whitering.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  CELLS,
  MEASURED,
  START_HCL_HPA,
  START_NH3_HPA,
  byRatio,
  firstRing,
  lastShare,
  type RingFigures,
  type Tube,
} from "./simulate/whitering";
import { STAGE, VIEW_FRAME } from "./stage";
import { useRingTime } from "./whitering-time";

/** The colours: ammonia, hydrogen chloride, the last ring's curve. */
const NH3_HUE = 1;
const HCL_HUE = 2;
const LAST_HUE = 4;

/** The scene: the tube with its plugs, and under it a line for each place to compare. */
const SCENE = { width: 560, height: 226, left: 60, right: 500, top: 50, bottom: 108, row: 142, apart: 33 } as const;
const WIDE = SCENE.right - SCENE.left;
const PLUG = 16;
/** Dots of each gas in a tube filled at the source's pressure. */
const DOTS = 220;

const part = (v: number) => v - Math.floor(v);

/** One gas: a dot is drawn where its own lot is under the gas's part of the pressure at its source. */
function Gas({
  parts,
  clock,
  hue,
  size,
  seed,
}: {
  parts: number[];
  clock: number;
  hue: string;
  size: number;
  seed: number;
}) {
  return (
    <g fill={hue}>
      {Array.from({ length: DOTS }, (_, i) => {
        const along = part(seed + i * 0.618034);
        if (parts[Math.round(along * CELLS)] <= part(seed + i * 0.56984)) return null;
        const x = SCENE.left + 5 + along * (WIDE - 10) + 2 * Math.sin(5 * clock + i * 2.4);
        const y =
          SCENE.top + 7 + part(seed + i * 0.754878) * (SCENE.bottom - SCENE.top - 14) + 2 * Math.cos(6 * clock + i);
        return <circle key={i} cx={x.toFixed(1)} cy={y.toFixed(1)} r={size} />;
      })}
    </g>
  );
}

/** A place on its own line under the tube, its words on the side with more room. */
function Place({ row, share, label, hollow = false }: { row: number; share: number; label: string; hollow?: boolean }) {
  const y = SCENE.row + row * SCENE.apart;
  const x = SCENE.left + share * WIDE;
  const right = share < 0.5;
  return (
    <g>
      <line x1={SCENE.left} y1={y} x2={SCENE.right} y2={y} stroke="currentColor" strokeOpacity={0.4} />
      <line x1={SCENE.left + WIDE / 2} y1={y} x2={SCENE.left + WIDE / 2} y2={y + 5} stroke="currentColor" />
      <circle
        cx={x}
        cy={y}
        r={5}
        fill={hollow ? "var(--bg-surface-2)" : "currentColor"}
        stroke="currentColor"
        strokeWidth={1.8}
      />
      <text
        x={right ? x + 10 : x - 10}
        y={y - 6}
        fontSize={12}
        textAnchor={right ? "start" : "end"}
        fill="currentColor"
      >
        {label}
      </text>
    </g>
  );
}

/** A plug of cotton wool with its gas's name and pressure above it. */
function Plug({ x, at, end, name, hpa }: { x: number; at: number; end: boolean; name: string; hpa: string }) {
  return (
    <g>
      <rect
        x={x}
        y={SCENE.top - 3}
        width={PLUG}
        height={SCENE.bottom - SCENE.top + 6}
        rx={6}
        className="fill-current"
        fillOpacity={0.35}
        stroke="currentColor"
      />
      <text x={at} y={18} fontSize={13} fontWeight={600} textAnchor={end ? "end" : "start"} fill="currentColor">
        {name}
      </text>
      <text x={at} y={35} fontSize={12} textAnchor={end ? "end" : "start"} fill="currentColor">
        {hpa}
      </text>
    </g>
  );
}

/**
 * The tube from the side: each gas as dots, as dense as its pressure beside its own source's; the white
 * ring once both gases have met, and on the glass what it left on its way; under the tube the first
 * ring's place, the last one's and the one the molecules' speeds alone would give.
 */
export function TubeView({
  tube,
  shown,
  profile,
  ring,
  seconds,
  clock,
}: {
  tube: Tube;
  shown: RingFigures;
  profile: number[];
  /** The ring's place, a part of the tube from the ammonia's end; `null` before it shows. */
  ring: number | null;
  seconds: number;
  clock: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const time = useRingTime();
  const s = (key: string, o?: Record<string, string>) => t(`experiments.whitering.scene.${key}`, o);
  const cm = (share: number) => formatNumber(share * tube.length_cm, 1, locale);
  const pressure = (hpa: number) => `${formatNumber(hpa, hpa < 10 ? 1 : 0, locale)} hPa`;
  const at = (share: number) => SCENE.left + share * WIDE;
  const left = Math.min(shown.first_share, ring ?? 1);
  const trail = ring === null ? 0 : Math.abs(ring - shown.first_share) * WIDE;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.whitering.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Plug x={SCENE.left - PLUG} at={12} end={false} name={s("nh3")} hpa={pressure(tube.nh3_hpa)} />
      <Plug x={SCENE.right} at={SCENE.width - 12} end name={s("hcl")} hpa={pressure(tube.hcl_hpa)} />
      <text x={SCENE.width / 2} y={30} fontSize={17} fontWeight={700} textAnchor="middle" fill="currentColor">
        {time(seconds)}
      </text>
      <Gas parts={profile.map((v) => -v / tube.nh3_hpa)} clock={clock} hue={hue(NH3_HUE)} size={2.1} seed={0.31} />
      <Gas parts={profile.map((v) => v / tube.hcl_hpa)} clock={clock} hue={hue(HCL_HUE)} size={3} seed={0.77} />
      {ring !== null && (
        <g fill="#ffffff" stroke="currentColor">
          <rect x={at(left)} y={SCENE.top + 1} width={trail} height={4} strokeWidth={0.4} />
          <rect x={at(left)} y={SCENE.bottom - 5} width={trail} height={4} strokeWidth={0.4} />
          <rect
            x={at(ring) - 6}
            y={SCENE.top + 1}
            width={12}
            height={SCENE.bottom - SCENE.top - 2}
            rx={5}
            strokeWidth={1.2}
          />
        </g>
      )}
      <rect
        x={SCENE.left}
        y={SCENE.top}
        width={WIDE}
        height={SCENE.bottom - SCENE.top}
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
      />
      <Place
        row={0}
        share={shown.first_share}
        label={s("first", { cm: cm(shown.first_share), time: time(shown.first_s) })}
      />
      <Place row={1} share={shown.last_share} label={s("last", { cm: cm(shown.last_share) })} />
      <Place row={2} share={textbookShare(shown)} label={s("textbook", { cm: cm(textbookShare(shown)) })} hollow />
    </svg>
  );
}

/** Where the ring would stand if the ways were to each other as the molecules' speeds. */
function textbookShare(shown: RingFigures): number {
  return shown.speed_ratio / (1 + shown.speed_ratio);
}

/** The chart: the sources' ratio on a logarithmic axis, the ring's place up. */
const CHART = { width: 320, height: 208, left: 32, right: 308, base: 168, top: 24, low: -2.8, high: 2 } as const;
const POINTS = 60;

/**
 * The first and the last ring's place over the ratio of the two sources: the model's curves, the place
 * by the speeds alone, seventeen measured first rings, and the reader's setting (a ring on each curve;
 * at the frame where his ratio lies beyond it).
 */
export function RingChart({ tube, shown }: { tube: Tube; shown: RingFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.whitering.chart.${key}`);
  const x = (ratio: number) => {
    const log = Math.min(CHART.high, Math.max(CHART.low, Math.log10(ratio)));
    return CHART.left + ((log - CHART.low) / (CHART.high - CHART.low)) * (CHART.right - CHART.left);
  };
  const y = (share: number) => CHART.base - share * (CHART.base - CHART.top);
  const curve = (place: (of: Tube) => number) =>
    Array.from({ length: POINTS + 1 }, (_, i) => 10 ** (CHART.low + (i / POINTS) * (CHART.high - CHART.low)))
      .map((ratio) => `${x(ratio).toFixed(1)},${y(place(byRatio(ratio))).toFixed(1)}`)
      .join(" ");
  const mine = x(tube.nh3_hpa / tube.hcl_hpa);
  const words = { fontSize: 9, fill: "currentColor" } as const;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.whitering.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={6} y={12} {...words}>
        {c("axis")}
      </text>
      {[0, 0.5, 1].map((share) => (
        <g key={share}>
          <line
            x1={CHART.left}
            y1={y(share)}
            x2={CHART.right}
            y2={y(share)}
            stroke="currentColor"
            strokeOpacity={share === 0 ? 1 : 0.2}
          />
          <text x={CHART.left - 4} y={y(share) + 3} textAnchor="end" {...words}>
            {formatNumber(100 * share, 0, locale)}
          </text>
        </g>
      ))}
      {[-2, -1, 0, 1, 2].map((log) => (
        <g key={log}>
          <line x1={x(10 ** log)} y1={CHART.base} x2={x(10 ** log)} y2={CHART.base + 4} stroke="currentColor" />
          <text x={x(10 ** log)} y={CHART.base + 14} textAnchor="middle" {...words}>
            {formatNumber(10 ** log, Math.max(0, -log), locale)}
          </text>
        </g>
      ))}
      <text x={(CHART.left + CHART.right) / 2} y={CHART.height - 8} textAnchor="middle" {...words}>
        {c("foot")}
      </text>
      <line
        x1={CHART.left}
        y1={y(textbookShare(shown))}
        x2={CHART.right}
        y2={y(textbookShare(shown))}
        stroke="currentColor"
        strokeDasharray="4 3"
      />
      <polyline points={curve(lastShare)} fill="none" stroke={hue(LAST_HUE)} strokeWidth={2} />
      <polyline points={curve((of) => firstRing(of).share)} fill="none" stroke={hue(NH3_HUE)} strokeWidth={2} />
      {MEASURED.map(([ratio, fromHcl]) => (
        <circle key={ratio} cx={x(ratio)} cy={y(1 - fromHcl)} r={2.6} fill="currentColor" />
      ))}
      {[shown.first_share, shown.last_share].map((share, i) => (
        <circle key={i} cx={mine} cy={y(share)} r={5.5} fill="none" stroke="currentColor" strokeWidth={1.8} />
      ))}
      <text x={CHART.left + 5} y={y(textbookShare(shown)) - 5} {...words}>
        {c("textbook")}
      </text>
      {/* Clear of the grid line at the middle, which ran through the words. */}
      <text x={CHART.right - 2} y={y(0.42)} textAnchor="end" {...words} fill={hue(NH3_HUE)}>
        {c("first")}
      </text>
      <text x={CHART.left + 5} y={y(0.1)} {...words} fill={hue(LAST_HUE)}>
        {c("last")}
      </text>
    </svg>
  );
}

/** The trick: three tubes, each twice as long as the one before. */
const TRICK = { width: 320, height: 150, left: 24, perCm: 2.72, high: 14, top: 12, apart: 46 } as const;
const LENGTHS_CM = [25, 50, 100] as const;

/** Twice the tube, four times the wait: three tubes with the page's first sources, the ring at the same part. */
export function TrickView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const time = useRingTime();
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.whitering.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {LENGTHS_CM.map((length_cm, i) => {
        const first = firstRing({ nh3_hpa: START_NH3_HPA, hcl_hpa: START_HCL_HPA, length_cm });
        const y = TRICK.top + i * TRICK.apart;
        const wide = length_cm * TRICK.perCm;
        return (
          <g key={length_cm}>
            <rect
              x={TRICK.left}
              y={y}
              width={wide}
              height={TRICK.high}
              fill="none"
              stroke="currentColor"
              strokeWidth={1.4}
            />
            <rect
              x={TRICK.left + first.share * wide - 3}
              y={y + 0.7}
              width={6}
              height={TRICK.high - 1.4}
              fill="#ffffff"
              stroke="currentColor"
              strokeWidth={0.8}
            />
            <text x={TRICK.left} y={y + TRICK.high + 13} fontSize={10.5} fill="currentColor">
              {t("experiments.whitering.trick.tube", {
                cm: formatNumber(length_cm, 0, locale),
                time: time(first.seconds),
              })}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
