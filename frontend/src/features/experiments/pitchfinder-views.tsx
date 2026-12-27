/**
 * The drawings of the page of the tuner: `TunerView` (what it shows, the sound and its shifted copy), `MatchChart` (how well
 * they fit after every shift) and `TallyChart` (the trick).
 *
 * Apart from `pitchfinder-page.tsx` (the size limits, Marcel, 2026-12-11): the
 * page holds the state and the play, `pitchfinder-sections.tsx` the text below
 * it. Every number drawn is the port's (`simulate/pitchfinder.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { peaks, RATE_HZ, SNIPPETS, tally, WINDOW, type Figures, type Setup } from "./simulate/pitchfinder";
import { STAGE, VIEW_FRAME } from "./stage";

const COPY_HUE = 0;
const SIDE_HUES = { high: 1, right: 0, low: 2 } as const;
/** The whole width of the sound and of the shifts, ms. */
const SPAN_MS = (1000 * WINDOW) / RATE_HZ;

/** A piano key's name in the reader's language with its octave as counted internationally: key 49 is A4. */
export function useNoteName(): (key: number) => string {
  const { t } = useTranslation();
  const names = t("experiments.pitchfinder.notes").split(" ");
  return (key) => `${names[(((key - 4) % 12) + 12) % 12]}${Math.floor((key - 4) / 12) + 1}`;
}

/** A number of cents with its sign, naught without one. */
export function signed(cents: number, locale: string): string {
  const size = formatNumber(Math.abs(cents), 1, locale);
  if (Math.abs(cents) < 0.05) return size;
  return `${cents < 0 ? "−" : "+"}${size}`;
}

const VIEW = { width: 420, height: 254, left: 14, right: 406 } as const;
const DIAL = { left: 180, right: 380, y: 36 } as const;
const WAVE = { mid: 160, half: 66, bracket: 84 } as const;

const dialX = (cents: number) => DIAL.left + ((cents + 50) / 100) * (DIAL.right - DIAL.left);
const placeX = (ms: number) => VIEW.left + (ms / SPAN_MS) * (VIEW.right - VIEW.left);

/** The tuner's window: the note, its pitch and how far from the note it is. */
function Dial({ shown }: { shown: Figures }) {
  const hue = useChartHue();
  const locale = useLocale();
  const name = useNoteName();
  const x = dialX(Math.max(-50, Math.min(50, shown.cents)));
  return (
    <g>
      <text x={VIEW.left} y={30} fontSize={24} fontWeight={600} className="fill-current">
        {name(shown.key)}
      </text>
      <text x={VIEW.left} y={50} fontSize={12} className="fill-current">
        {`${formatNumber(shown.found_hz, 1, locale)} Hz`}
      </text>
      <line x1={DIAL.left} y1={DIAL.y} x2={DIAL.right} y2={DIAL.y} stroke="currentColor" />
      {[-50, -25, 0, 25, 50].map((cents) => (
        <g key={cents}>
          <line x1={dialX(cents)} y1={DIAL.y} x2={dialX(cents)} y2={DIAL.y + 5} stroke="currentColor" />
          {cents % 50 === 0 && (
            <text x={dialX(cents)} y={DIAL.y + 18} fontSize={12} textAnchor="middle" className="fill-current">
              {cents < 0 ? `−${-cents}` : cents > 0 ? `+${cents}` : "0"}
            </text>
          )}
        </g>
      ))}
      <path d={`M${x},${DIAL.y - 1}l-7,-18h14Z`} fill={hue(COPY_HUE)} />
    </g>
  );
}

/** The window's samples from `from` on, as a line's points. */
function trace(samples: readonly number[], from: number, most: number): string {
  return Array.from({ length: WINDOW }, (_, j) => {
    const x = VIEW.left + (j / WINDOW) * (VIEW.right - VIEW.left);
    return `${x.toFixed(1)},${(WAVE.mid - (WAVE.half * samples[from + j]) / most).toFixed(1)}`;
  }).join(" ");
}

/** The sound, its copy moved to the left by the reader's shift, and above them what the tuner says, once it is `told`. */
export function TunerView({
  samples,
  shiftMs,
  shown,
  told = true,
}: {
  samples: readonly number[];
  shiftMs: number;
  shown: Figures;
  told?: boolean;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const locale = useLocale();
  const most = useMemo(() => Math.max(...samples.map(Math.abs)), [samples]);
  const sound = useMemo(() => trace(samples, 0, most), [samples, most]);
  const copy = useMemo(() => trace(samples, Math.round((shiftMs * RATE_HZ) / 1000), most), [samples, shiftMs, most]);
  const end = placeX(shiftMs);
  const y = WAVE.bracket;
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={t("experiments.pitchfinder.view")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {told && <Dial shown={shown} />}
      <polyline points={sound} fill="none" stroke="currentColor" strokeWidth={3.4} strokeOpacity={0.45} />
      <polyline points={copy} fill="none" stroke={hue(COPY_HUE)} strokeWidth={1.7} strokeLinejoin="round" />
      <g stroke={hue(COPY_HUE)} strokeWidth={1.6}>
        <path d={`M${VIEW.left},${y - 5}v10M${VIEW.left},${y}H${end}M${end},${y - 5}v10`} fill="none" />
      </g>
      <text
        x={Math.max(48, (VIEW.left + end) / 2)}
        y={y - 9}
        fontSize={12}
        fontWeight={600}
        textAnchor="middle"
        fill={hue(COPY_HUE)}
      >
        {`${formatNumber(shiftMs, 2, locale)} ms`}
      </text>
      <text x={VIEW.left} y={VIEW.height - 6} fontSize={12} className="fill-current">
        0
      </text>
      <text x={VIEW.right} y={VIEW.height - 6} fontSize={12} textAnchor="end" className="fill-current">
        {`${formatNumber(SPAN_MS, 0, locale)} ms`}
      </text>
    </svg>
  );
}

const FIT = { width: 420, height: 214, left: 56, right: 406, high: 26, low: 184 } as const;
const fitX = (ms: number) => FIT.left + (ms / SPAN_MS) * (FIT.right - FIT.left);
const fitY = (match: number) => FIT.low - ((match + 1) / 2) * (FIT.low - FIT.high);
const msOf = (samples: number) => (1000 * samples) / RATE_HZ;

/** How well the copy fits after every shift: every hill's top, the line a top must reach, the one the tuner takes, and the
 *  reader's own shift. */
export function MatchChart({ curve, setup, shown }: { curve: readonly number[]; setup: Setup; shown: Figures }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const locale = useLocale();
  const points = useMemo(
    () => curve.map((fit, i) => `${fitX(msOf(i)).toFixed(1)},${fitY(fit).toFixed(1)}`).join(" "),
    [curve],
  );
  const tops = useMemo(() => peaks(curve), [curve]);
  const line = fitY((shown.highest * setup.enough_pct) / 100);
  const found = fitX(shown.found_ms);
  return (
    <svg
      viewBox={`0 0 ${FIT.width} ${FIT.height}`}
      role="img"
      aria-label={t("experiments.pitchfinder.view_match")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[1, 0, -1].map((fit) => (
        <g key={fit}>
          <line x1={FIT.left} y1={fitY(fit)} x2={FIT.right} y2={fitY(fit)} stroke="currentColor" strokeOpacity={0.35} />
          <text x={FIT.left - 6} y={fitY(fit) + 4} fontSize={12} textAnchor="end" className="fill-current">
            {fit === 0 ? "0" : `${fit < 0 ? "−" : ""}100\u00a0%`}
          </text>
        </g>
      ))}
      <line x1={FIT.left} y1={line} x2={FIT.right} y2={line} stroke={hue(1)} strokeWidth={1.6} strokeDasharray="6 4" />
      <polyline points={points} fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinejoin="round" />
      <line
        x1={fitX(setup.shift_ms)}
        y1={fitY(1)}
        x2={fitX(setup.shift_ms)}
        y2={FIT.low}
        stroke={hue(COPY_HUE)}
        strokeOpacity={0.7}
      />
      <circle cx={fitX(setup.shift_ms)} cy={fitY(shown.hand_match)} r={4} fill={hue(COPY_HUE)} />
      {tops.map((top) => (
        <circle
          key={top.sample}
          cx={fitX(msOf(top.lag))}
          cy={fitY(top.match)}
          r={4.5}
          fill="var(--bg-surface-2)"
          stroke="currentColor"
          strokeWidth={1.6}
        />
      ))}
      <circle cx={found} cy={fitY(shown.found_match)} r={7.5} fill="none" stroke={hue(COPY_HUE)} strokeWidth={2.4} />
      <text
        x={Math.max(FIT.left + 24, Math.min(FIT.right - 26, found))}
        y={14}
        fontSize={12}
        fontWeight={600}
        textAnchor="middle"
        fill={hue(COPY_HUE)}
      >
        {`${formatNumber(shown.found_ms, 2, locale)} ms`}
      </text>
      {[0, 5, 10, 15, 20, 25].map((ms) => (
        <g key={ms}>
          <line x1={fitX(ms)} y1={FIT.low} x2={fitX(ms)} y2={FIT.low + 4} stroke="currentColor" />
          <text
            x={fitX(ms)}
            y={FIT.low + 18}
            fontSize={12}
            textAnchor={ms === 25 ? "end" : "middle"}
            className="fill-current"
          >
            {ms === 25 ? "25 ms" : ms}
          </text>
        </g>
      ))}
    </svg>
  );
}

/** The trick's tone: an open A string whose octave is strong, under a hiss of a fifth. */
const TRICK: Setup = {
  key: 25,
  cents: 0,
  sound: "octave",
  hiss_pct: 20,
  seed: 0,
  enough_pct: 90,
  shift_ms: 0,
};
const ENOUGH = Array.from({ length: 26 }, (_, i) => 50 + 2 * i);
const BARS = { width: 420, height: 200, left: 44, right: 408, high: 14, low: 168, bar: 11 } as const;
const barX = (enough: number) => BARS.left + 8 + ((enough - 50) / 50) * (BARS.right - BARS.left - 16);
const barHeight = (count: number) => (count / SNIPPETS) * (BARS.low - BARS.high);

/** Of a hundred snippets, how many the tuner names rightly, too high and too low, for every share that is good enough. */
export function TallyChart() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const columns = useMemo(() => tally(TRICK, ENOUGH), []);
  return (
    <>
      <svg
        viewBox={`0 0 ${BARS.width} ${BARS.height}`}
        role="img"
        aria-label={t("experiments.pitchfinder.view_trick")}
        className={`${VIEW_FRAME} ${STAGE.wide}`}
      >
        {columns.map(([right, high, low], i) => {
          const x = barX(ENOUGH[i]) - BARS.bar / 2;
          const stack = [
            { kind: "right", count: right, under: 0 },
            { kind: "high", count: high, under: right },
            { kind: "low", count: low, under: right + high },
          ] as const;
          return stack.map(({ kind, count, under }) => (
            <rect
              key={`${ENOUGH[i]}-${kind}`}
              x={x}
              y={BARS.low - barHeight(under + count)}
              width={BARS.bar}
              height={barHeight(count)}
              fill={hue(SIDE_HUES[kind])}
            />
          ));
        })}
        <path
          d={`M${BARS.left},${BARS.high}V${BARS.low}H${BARS.right}`}
          fill="none"
          stroke="currentColor"
          strokeOpacity={0.6}
        />
        {[0, 50, 100].map((count) => (
          <text
            key={count}
            x={BARS.left - 7}
            y={BARS.low - barHeight(count) + 4}
            fontSize={12}
            textAnchor="end"
            className="fill-current"
          >
            {count}
          </text>
        ))}
        {[50, 60, 70, 80, 90, 100].map((enough) => (
          <text
            key={enough}
            x={barX(enough)}
            y={BARS.low + 18}
            fontSize={12}
            textAnchor={enough === 100 ? "end" : "middle"}
            className="fill-current"
          >
            {enough === 100 ? "100\u00a0%" : enough}
          </text>
        ))}
      </svg>
      <ul className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-caption text-muted">
        {(["high", "right", "low"] as const).map((kind) => (
          <li key={kind} className="flex items-center gap-1.5">
            <span
              className="inline-block size-3 rounded-sm"
              style={{ backgroundColor: hue(SIDE_HUES[kind]) }}
              aria-hidden
            />
            {t(`experiments.pitchfinder.sweet.${kind}`)}
          </li>
        ))}
      </ul>
    </>
  );
}
