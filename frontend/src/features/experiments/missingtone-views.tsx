/**
 * The drawings of the page of the tone nobody plays: `ToneView`, `MatchChart`, `ShiftChart`.
 *
 * Apart from `missingtone-page.tsx` (the size limits, Marcel, 2026-12-11): the
 * page holds the state and the play, `missingtone-sections.tsx` the text below
 * it. Every number drawn is the port's (`simulate/missingtone.ts`); the wave is
 * its frequencies added up.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  figures,
  frequency,
  LONGEST_S,
  match,
  PARTIALS,
  weight,
  type Repeat,
  type Tone,
  type ToneFigures,
} from "./simulate/missingtone";
import { STAGE, VIEW_FRAME } from "./stage";

const PITCH_HUE = 0;
const PARTIAL_HUE = 2;

const NUMBERS = Array.from({ length: PARTIALS }, (_, i) => i + 1);

const VIEW = { width: 420, height: 266, left: 14, right: 406 } as const;
/** The partials: `step` units to one note's frequency, so partial 12 moved up a whole note still fits. */
const BARS = { step: 29.5, bar: 13, top: 46, base: 120, numbers: 134, axis: 150 } as const;
const WAVE = { mid: 217, half: 32, bracket: 174, samples: 1500 } as const;

/** `points` of a polyline: `y(share)` at `samples` + 1 places from `left` to `right`. */
function line(y: (share: number) => number, left: number, right: number, samples: number): string {
  return Array.from({ length: samples + 1 }, (_, i) => {
    const share = i / samples;
    return `${(left + (right - left) * share).toFixed(1)},${y(share).toFixed(1)}`;
  }).join(" ");
}

/** The partials over their frequencies: full where one sounds, an outline where one is struck out or the loudspeaker
 *  plays none (the grey field), and an arrow at the pitch the model takes from them. */
function PartialBars({ tone, shown, onPartial }: { tone: Tone; shown: ToneFigures; onPartial?: (n: number) => void }) {
  const hue = useChartHue();
  const locale = useLocale();
  const at = (hz: number) => VIEW.left + (hz / tone.note_hz) * BARS.step;
  const pitch = shown.best && at(shown.best.pitch_hz);
  const mute = Math.min(VIEW.right, at(tone.speaker_hz));
  return (
    <g>
      <rect
        x={VIEW.left}
        y={BARS.top - 8}
        width={mute - VIEW.left}
        height={BARS.base - BARS.top + 8}
        fill="currentColor"
        fillOpacity={0.14}
      />
      <line x1={VIEW.left} y1={BARS.base} x2={VIEW.right} y2={BARS.base} stroke="currentColor" />
      {NUMBERS.map((n) => {
        const x = at(frequency(tone, n));
        const sounds = shown.sounding.includes(n);
        return (
          <g
            key={n}
            onClick={onPartial && (() => onPartial(n))}
            className={onPartial ? "cursor-pointer" : undefined}
            data-partial={n}
          >
            <rect x={x - BARS.step / 2} y={BARS.top - 8} width={BARS.step} height={102} fill="transparent" />
            <rect
              x={x - BARS.bar / 2}
              y={BARS.top}
              width={BARS.bar}
              height={BARS.base - BARS.top}
              fill={sounds ? hue(PARTIAL_HUE) : "none"}
              stroke={hue(PARTIAL_HUE)}
              strokeOpacity={sounds ? 1 : 0.6}
              strokeDasharray={sounds ? undefined : "3 3"}
            />
            <text x={x} y={BARS.numbers} fontSize={11} textAnchor="middle" className="fill-current">
              {n}
            </text>
          </g>
        );
      })}
      {pitch !== null && shown.best && (
        <g fill={hue(PITCH_HUE)}>
          <path d={`M${pitch - 5},24H${pitch + 5}L${pitch},36Z`} />
          <text x={Math.min(358, Math.max(VIEW.left, pitch - 14))} y={18} fontSize={12} fontWeight={600}>
            {`${formatNumber(shown.best.pitch_hz, 0, locale)} Hz`}
          </text>
        </g>
      )}
    </g>
  );
}

/** The wave the sounding partials add up to, and its best repeat measured off above it. */
function WavePanel({ tone, shown }: { tone: Tone; shown: ToneFigures }) {
  const hue = useChartHue();
  const locale = useLocale();
  const delay = shown.best?.delay_s ?? 0;
  // Three periods of the note; more only where the best repeat takes longer.
  const span = Math.max(3 / tone.note_hz, 1.2 * delay);
  const points = useMemo(() => {
    const swing = Array.from({ length: WAVE.samples + 1 }, (_, i) =>
      shown.frequencies.reduce((sum, f) => sum + Math.sin((2 * Math.PI * f * span * i) / WAVE.samples), 0),
    );
    const most = Math.max(1, ...swing.map(Math.abs));
    const y = (share: number) => WAVE.mid - (WAVE.half * swing[Math.round(share * WAVE.samples)]) / most;
    return line(y, VIEW.left, VIEW.right, WAVE.samples);
  }, [shown, span]);
  const end = VIEW.left + (delay / span) * (VIEW.right - VIEW.left);
  const y = WAVE.bracket;
  return (
    <g>
      <line x1={VIEW.left} y1={WAVE.mid} x2={VIEW.right} y2={WAVE.mid} stroke="currentColor" strokeOpacity={0.3} />
      <polyline points={points} fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinejoin="round" />
      {delay > 0 && (
        <g stroke={hue(PITCH_HUE)} fill={hue(PITCH_HUE)}>
          <path d={`M${VIEW.left},${y - 5}v10M${VIEW.left},${y}H${end}M${end},${y - 5}v10`} strokeWidth={1.5} />
          <text x={end + 6} y={y + 4} fontSize={11} stroke="none">
            {`${formatNumber(1000 * delay, 2, locale)} ms`}
          </text>
        </g>
      )}
      <text x={VIEW.right} y={VIEW.height - 5} fontSize={10} textAnchor="end" className="fill-current">
        {`${formatNumber(1000 * span, 1, locale)} ms`}
      </text>
    </g>
  );
}

/** The partials above, the wave they make below. Given `onPartial`, a tap on a partial strikes it out or brings it back. */
export function ToneView({
  tone,
  shown,
  onPartial,
}: {
  tone: Tone;
  shown: ToneFigures;
  onPartial?: (n: number) => void;
}) {
  const { t } = useTranslation();
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role={onPartial ? "group" : "img"}
      aria-label={t("experiments.missingtone.view_tone")}
      className={`${VIEW_FRAME} ${STAGE.wide} select-none`}
    >
      <PartialBars tone={tone} shown={shown} onPartial={onPartial} />
      <text x={VIEW.width / 2} y={BARS.axis} fontSize={10.5} textAnchor="middle" className="fill-current">
        {t("experiments.missingtone.play.partial_axis")}
      </text>
      <WavePanel tone={tone} shown={shown} />
    </svg>
  );
}

/** The match over the delay in its own units: `mid` naught, `half` a full match. */
const FIT = { width: 420, height: 206, left: 16, right: 404, mid: 108, half: 78, foot: 186, samples: 2400 } as const;
const FIT_TICKS_MS = [0, 10, 20, 30] as const;

const fitX = (delayS: number) => FIT.left + (delayS / LONGEST_S) * (FIT.right - FIT.left);
const fitY = (score: number) => FIT.mid - FIT.half * score;

/** Where a label ends or begins in the row over the curve. */
interface LabelAt {
  x: number;
  anchor: "start" | "end";
}

/** Two pitches lie close together: the earlier one's label ends at its dot, the later one's begins there. */
function labelsAt(best: Repeat, rival: Repeat | null): { best: LabelAt; rival: LabelAt } {
  if (!rival) return { best: { x: fitX(best.delay_s) - 4, anchor: "start" }, rival: { x: 0, anchor: "start" } };
  const earlier = Math.max(60, fitX(Math.min(best.delay_s, rival.delay_s)) - 4);
  const first: LabelAt = { x: earlier, anchor: "end" };
  const then: LabelAt = {
    x: Math.max(earlier + 8, fitX(Math.max(best.delay_s, rival.delay_s)) + 4),
    anchor: "start",
  };
  return best.delay_s < rival.delay_s ? { best: first, rival: then } : { best: then, rival: first };
}

/** A peak's dot, its pitch in the row over the curve. */
function PeakMark({ repeat, label, full }: { repeat: Repeat; label: LabelAt; full: boolean }) {
  const hue = useChartHue();
  const locale = useLocale();
  const [x, y] = [fitX(repeat.delay_s), fitY(repeat.score)];
  return (
    <g stroke={hue(PITCH_HUE)}>
      <line x1={x} y1={18} x2={x} y2={y - 4} strokeDasharray="2 3" />
      <circle cx={x} cy={y} r={4.5} fill={full ? hue(PITCH_HUE) : "var(--bg-surface-2)"} strokeWidth={1.8} />
      <text
        x={label.x}
        y={13}
        fontSize={11.5}
        fontWeight={full ? 600 : 400}
        textAnchor={label.anchor}
        stroke="none"
        fill={full ? hue(PITCH_HUE) : "currentColor"}
      >
        {`${formatNumber(repeat.pitch_hz, 0, locale)} Hz`}
      </text>
    </g>
  );
}

/** How well the wave fits itself after every delay, long ones counting for less: the highest peak is the pitch. */
export function MatchChart({ shown }: { shown: ToneFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { best, frequencies, wavers } = shown;
  const rival = wavers ? shown.rival : null;
  const curve = useMemo(() => {
    if (frequencies.length === 0) return "";
    const y = (share: number) => fitY(weight(share * LONGEST_S) * match(frequencies, share * LONGEST_S));
    return line(y, FIT.left, FIT.right, FIT.samples);
  }, [frequencies]);
  const labels = best && labelsAt(best, rival);
  return (
    <svg
      viewBox={`0 0 ${FIT.width} ${FIT.height}`}
      role="img"
      aria-label={t("experiments.missingtone.view_match")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {frequencies.length > 0 && (
        <rect
          x={FIT.left}
          y={24}
          width={fitX(1 / frequencies[0]) - FIT.left}
          height={FIT.foot - 24}
          fill="currentColor"
          fillOpacity={0.14}
        />
      )}
      <line x1={FIT.left} y1={FIT.mid} x2={FIT.right} y2={FIT.mid} stroke="currentColor" strokeOpacity={0.4} />
      <line
        x1={FIT.left}
        y1={fitY(1)}
        x2={FIT.right}
        y2={FIT.mid}
        stroke="currentColor"
        strokeOpacity={0.7}
        strokeDasharray="5 4"
      />
      <polyline points={curve} fill="none" stroke="currentColor" strokeWidth={1.4} strokeLinejoin="round" />
      {rival && labels && <PeakMark repeat={rival} label={labels.rival} full={false} />}
      {best && labels && <PeakMark repeat={best} label={labels.best} full />}
      {FIT_TICKS_MS.map((ms) => (
        <g key={ms}>
          <line x1={fitX(ms / 1000)} y1={FIT.foot} x2={fitX(ms / 1000)} y2={FIT.foot + 4} stroke="currentColor" />
          <text
            x={fitX(ms / 1000)}
            y={FIT.foot + 16}
            fontSize={10.5}
            textAnchor={ms === 0 ? "start" : "middle"}
            className="fill-current"
          >
            {ms === 0 ? "0" : `${formatNumber(ms, 0, locale)} ms`}
          </text>
        </g>
      ))}
      <line x1={FIT.left} y1={FIT.foot} x2={FIT.right} y2={FIT.foot} stroke="currentColor" />
    </svg>
  );
}

/** The trick: three partials 200 Hz apart, moved up together from naught to 200 Hz, and the pitch in the model. */
const SHIFT = { width: 420, height: 236, left: 42, right: 400, low: 206, high: 14, hz: [175, 235] } as const;
const NOTE = 200;
/** The shift and the pitch Cartwright, González and Piro report for this tone, Hz. */
const REPORTED = [90, 220] as const;

const shiftX = (hz: number) => SHIFT.left + (hz / NOTE) * (SHIFT.right - SHIFT.left);
const pitchY = (hz: number) =>
  SHIFT.low - ((hz - SHIFT.hz[0]) / (SHIFT.hz[1] - SHIFT.hz[0])) * (SHIFT.low - SHIFT.high);

/** The pitch at every shift, in stretches: a new one where it jumps. */
function pitchStretches(): string[] {
  const stretches: string[][] = [];
  let last = Infinity;
  for (let pct = 0; pct <= 100; pct++) {
    const { best } = figures({ note_hz: NOTE, partials: [4, 5, 6], speaker_hz: 0, shift_pct: pct });
    if (!best) continue;
    if (Math.abs(best.pitch_hz - last) > 5) stretches.push([]);
    last = best.pitch_hz;
    stretches[stretches.length - 1].push(`${shiftX(NOTE * (pct / 100)).toFixed(1)},${pitchY(last).toFixed(1)}`);
  }
  return stretches.map((points) => points.join(" "));
}

export function ShiftChart() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const stretches = useMemo(() => pitchStretches(), []);
  return (
    <svg
      viewBox={`0 0 ${SHIFT.width} ${SHIFT.height}`}
      role="img"
      aria-label={t("experiments.missingtone.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path
        d={`M${SHIFT.left},${SHIFT.high}V${SHIFT.low}H${SHIFT.right}`}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.6}
      />
      {[180, 200, 220].map((hz) => (
        <g key={hz}>
          <line x1={SHIFT.left - 4} y1={pitchY(hz)} x2={SHIFT.left} y2={pitchY(hz)} stroke="currentColor" />
          <text x={SHIFT.left - 7} y={pitchY(hz) + 4} fontSize={11} textAnchor="end" className="fill-current">
            {hz}
          </text>
        </g>
      ))}
      {[0, 50, 100, 150, 200].map((hz) => (
        <g key={hz}>
          <line x1={shiftX(hz)} y1={SHIFT.low} x2={shiftX(hz)} y2={SHIFT.low + 4} stroke="currentColor" />
          <text x={shiftX(hz)} y={SHIFT.low + 16} fontSize={11} textAnchor="middle" className="fill-current">
            {hz}
          </text>
        </g>
      ))}
      <line
        x1={SHIFT.left}
        y1={pitchY(NOTE)}
        x2={SHIFT.right}
        y2={pitchY(NOTE)}
        stroke="currentColor"
        strokeOpacity={0.7}
        strokeDasharray="5 4"
      />
      {stretches.map((points) => (
        <polyline key={points} points={points} fill="none" stroke={hue(PITCH_HUE)} strokeWidth={2.4} />
      ))}
      <circle
        cx={shiftX(REPORTED[0])}
        cy={pitchY(REPORTED[1])}
        r={5}
        fill="none"
        stroke={hue(PARTIAL_HUE)}
        strokeWidth={2}
      />
    </svg>
  );
}
