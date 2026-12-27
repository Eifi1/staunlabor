/**
 * The drawings of the voice played faster: `PhraseView`, the recording and what is played of it on one scale of time, with
 * where each piece comes from; `SeamView`, a twentieth of a second of it, the pieces and their sum; and `LuckView`, the
 * trick's curve: what a blind seam leaves of the lowest tone, by the pieces' length.
 *
 * Every number drawn is the port's (`simulate/speedyvoice.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  PHRASE,
  PIECE_MS,
  RATE_HZ,
  SYLLABLES_S,
  seamLeft,
  weight,
  type Played,
  type Setup,
  type SpeedFigures,
} from "./simulate/speedyvoice";
import { STAGE, VIEW_FRAME } from "./stage";

/** Even and odd pieces, and the curve of the trick. */
const HUES = [4, 2] as const;

/** Two rows on one scale of time, `half` the height of a row's loudest sample, and the lines between them. */
const PHRASE_VIEW = { width: 340, height: 190, left: 10, right: 330, top: 46, bottom: 142, half: 22, gap: 6 } as const;
/** The loudest a sample gets, a little over the phrase's 0.38. */
const FULL = 0.4;
/** Lines from the recording to what is played, at most. */
const MOST_LINES = 60;

/** The outline of `samples` between their highest and lowest in every pixel, round the height `y`. */
function outline(samples: Float64Array, pxPerSample: number, y: number): string {
  const columns = Math.max(1, Math.floor(samples.length * pxPerSample));
  const high: string[] = [];
  const low: string[] = [];
  for (let c = 0; c < columns; c += 1) {
    let most = 0;
    let least = 0;
    for (let i = Math.floor(c / pxPerSample); i < Math.min(samples.length, (c + 1) / pxPerSample); i += 1) {
      most = Math.max(most, samples[i]);
      least = Math.min(least, samples[i]);
    }
    const x = (PHRASE_VIEW.left + c).toFixed(0);
    high.push(`${x},${(y - (most / FULL) * PHRASE_VIEW.half).toFixed(1)}`);
    low.push(`${x},${(y - (least / FULL) * PHRASE_VIEW.half).toFixed(1)}`);
  }
  return [...high, ...low.reverse()].join(" ");
}

/** Which moment of the recording (samples) is played when: each piece's middle, or without pieces each syllable's beginning. */
function origins(setup: Setup, result: Played): { from: number; to: number; k: number }[] {
  if (result.middles.length === 0) {
    const syllable = RATE_HZ / SYLLABLES_S;
    return Array.from({ length: PHRASE.length + 1 }, (_, k) => ({
      from: k * syllable,
      to: (k * syllable) / setup.speed,
      k,
    }));
  }
  const hop = (setup.piece_ms / 2000) * RATE_HZ;
  const each = Math.ceil(result.middles.length / MOST_LINES);
  return result.middles.map((from, k) => ({ from, to: k * hop, k })).filter(({ k }) => k % each === 0);
}

/** The recording above, what is played below, both on one scale of time; between them where each piece comes from. */
export function PhraseView({
  setup,
  recording,
  result,
  shown,
  mark,
}: {
  setup: Setup;
  recording: Float64Array;
  result: Played;
  shown: SpeedFigures;
  /** The row being played and how far, s; null in the pause. */
  mark: { row: "recording" | "played"; at: number } | null;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { width, height, left, right, top, bottom, half, gap } = PHRASE_VIEW;
  const scale = (right - left) / Math.max(recording.length, result.samples.length);
  const rows = useMemo(
    () => ({
      recording: outline(recording, scale, PHRASE_VIEW.top),
      played: outline(result.samples, scale, PHRASE_VIEW.bottom),
      lines: origins(setup, result),
    }),
    [recording, result, scale, setup],
  );
  const v = (key: string, values?: Record<string, string>) => t(`experiments.speedyvoice.phrase.${key}`, values);
  const x = (sample: number) => left + sample * scale;
  const inside = (sample: number, many: number) => sample >= 0 && sample <= many;
  const markX = mark ? x(mark.at * RATE_HZ) : 0;
  const markY = mark?.row === "recording" ? top : bottom;
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.speedyvoice.view_phrase")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {rows.lines.map(({ from, to, k }) =>
        inside(from, recording.length) && inside(to, result.samples.length) ? (
          <line
            key={k}
            x1={x(from)}
            y1={top + half + gap}
            x2={x(to)}
            y2={bottom - half - gap}
            stroke={hue(HUES[k % 2])}
            strokeWidth={0.8}
          />
        ) : null,
      )}
      <polygon points={rows.recording} className="fill-current" stroke="currentColor" strokeWidth={0.5} />
      <polygon points={rows.played} className="fill-current" stroke="currentColor" strokeWidth={0.5} />
      {mark && (
        <line
          x1={markX}
          y1={markY - half - 4}
          x2={markX}
          y2={markY + half + 4}
          stroke={hue(HUES[0])}
          strokeWidth={2.5}
        />
      )}
      <text x={left} y={15} fontSize={11} className="fill-current">
        {v("recording", {
          time: formatNumber(shown.recording_s, 2, locale),
          pitch: formatNumber(setup.pitch_hz, 0, locale),
        })}
      </text>
      <text x={left} y={height - 8} fontSize={11} className="fill-current">
        {v("played", { time: formatNumber(shown.played_s, 2, locale), pitch: formatNumber(shown.heard_hz, 0, locale) })}
      </text>
    </svg>
  );
}

/** A twentieth of a second, two rows and a bar as long as one of the voice's periods. */
const SEAM = {
  width: 340,
  height: 212,
  left: 10,
  right: 330,
  pieces: 54,
  sum: 134,
  half: 30,
  bar: 196,
  span_s: 0.05,
} as const;

const pxOf = (sample: number) => SEAM.left + ((sample / RATE_HZ) * (SEAM.right - SEAM.left)) / SEAM.span_s;

/** `value(i)` for the samples `from` to `to` of what is played, the view beginning at `start`. */
function curve(from: number, to: number, start: number, y: number, value: (i: number) => number): string {
  const points: string[] = [];
  for (let i = from; i <= to; i += 1) {
    points.push(`${pxOf(i - start).toFixed(1)},${(y - (value(i) / FULL) * SEAM.half).toFixed(1)}`);
  }
  return points.join(" ");
}

/** The middle of the first vowel, near: the pieces as they are laid down, below them their sum; without pieces the recording
 *  and what is played of it. */
export function SeamView({ setup, recording, result }: { setup: Setup; recording: Float64Array; result: Played }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const many = Math.round(SEAM.span_s * RATE_HZ);
  const middle = RATE_HZ / SYLLABLES_S / 2;
  const start = Math.round(middle / setup.speed - many / 2);
  const hop = Math.round((setup.piece_ms / 2000) * RATE_HZ);
  const drawn = useMemo(() => {
    const at = (samples: Float64Array, i: number) => (i >= 0 && i < samples.length ? samples[i] : 0);
    const sum = curve(start, start + many, start, SEAM.sum, (i) => at(result.samples, i));
    if (result.middles.length === 0) {
      const from = Math.round(middle - many / 2);
      return { sum, pieces: [{ k: 0, wave: curve(from, from + many, from, SEAM.pieces, (i) => at(recording, i)) }] };
    }
    const pieces = result.middles.flatMap((source, k) => {
      const first = Math.max(start, (k - 1) * hop);
      const last = Math.min(start + many, (k + 1) * hop);
      if (last <= first) return [];
      const piece = (i: number) => weight(i - k * hop, hop) * at(recording, source + i - k * hop);
      return [{ k, wave: curve(first, last, start, SEAM.pieces, piece) }];
    });
    return { sum, pieces };
  }, [recording, result, start, many, middle, hop]);
  const v = (key: string, values?: Record<string, string>) => t(`experiments.speedyvoice.seam.${key}`, values);
  const barEnd = pxOf(RATE_HZ / setup.pitch_hz);
  return (
    <svg
      viewBox={`0 0 ${SEAM.width} ${SEAM.height}`}
      role="img"
      aria-label={t("experiments.speedyvoice.view_seam")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={SEAM.left} y={15} fontSize={11} className="fill-current">
        {v(result.middles.length === 0 ? "recording" : "pieces")}
      </text>
      {drawn.pieces.map(({ k, wave }) => (
        <polyline key={k} points={wave} fill="none" stroke={hue(HUES[k % 2])} strokeWidth={1.5} />
      ))}
      <text x={SEAM.left} y={98} fontSize={11} className="fill-current">
        {v("played")}
      </text>
      <polyline points={drawn.sum} fill="none" stroke="currentColor" strokeWidth={1.5} />
      <path
        d={`M${SEAM.left} ${SEAM.bar - 5}v10M${SEAM.left} ${SEAM.bar}H${barEnd}M${barEnd} ${SEAM.bar - 5}v10`}
        stroke="currentColor"
        strokeWidth={1.5}
        fill="none"
      />
      <text x={barEnd + 6} y={SEAM.bar + 4} fontSize={10} className="fill-current">
        {v("period", { ms: formatNumber(1000 / setup.pitch_hz, 1, locale) })}
      </text>
    </svg>
  );
}

/** The trick's frame: the pieces' length across, what is left of the lowest tone up. */
const LUCK = { width: 340, height: 196, left: 40, right: 326, top: 34, base: 156 } as const;
const LUCK_POINTS = 280;

/** What blind seams leave of the lowest tone against the pieces' length, at the start's speed and pitch; the start as a dot. */
export function LuckView({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const [shortest, longest] = PIECE_MS;
  const x = (ms: number) => LUCK.left + ((ms - shortest) / (longest - shortest)) * (LUCK.right - LUCK.left);
  const y = (left: number) => LUCK.base - left * (LUCK.base - LUCK.top);
  const perMs = ((start.speed - 1) * start.pitch_hz) / 2000;
  const points = Array.from({ length: LUCK_POINTS + 1 }, (_, i) => shortest + (i / LUCK_POINTS) * (longest - shortest))
    .map((ms) => `${x(ms).toFixed(1)},${y(seamLeft(ms * perMs)).toFixed(1)}`)
    .join(" ");
  const whole = Array.from({ length: Math.floor(longest * Math.abs(perMs)) }, (_, i) => i + 1).filter(
    (n) => n / Math.abs(perMs) >= shortest,
  );
  return (
    <svg
      viewBox={`0 0 ${LUCK.width} ${LUCK.height}`}
      role="img"
      aria-label={t("experiments.speedyvoice.view_luck")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={LUCK.left} y1={LUCK.base} x2={LUCK.right} y2={LUCK.base} stroke="currentColor" />
      {[0, 0.5, 1].map((left) => (
        <text key={left} x={LUCK.left - 5} y={y(left) + 3} fontSize={10} textAnchor="end" className="fill-current">
          {`${formatNumber(100 * left, 0, locale)} %`}
        </text>
      ))}
      {[10, 20, 30, 40, 50, 60, 70, 80].map((ms) => (
        <text key={ms} x={x(ms)} y={LUCK.base + 14} fontSize={10} textAnchor="middle" className="fill-current">
          {ms}
        </text>
      ))}
      {whole.map((n) => (
        <text
          key={n}
          x={x(n / Math.abs(perMs))}
          y={LUCK.top - 6}
          fontSize={11}
          textAnchor="middle"
          className="fill-current"
        >
          {n}
        </text>
      ))}
      <polyline points={points} fill="none" stroke={hue(HUES[1])} strokeWidth={2} />
      <circle cx={x(start.piece_ms)} cy={y(seamLeft(start.piece_ms * perMs))} r={4.5} className="fill-current" />
      <text x={LUCK.left} y={13} fontSize={10} className="fill-current">
        {t("experiments.speedyvoice.luck.periods")}
      </text>
      <text x={LUCK.right} y={LUCK.height - 8} fontSize={10} textAnchor="end" className="fill-current">
        {t("experiments.speedyvoice.luck.axis")}
      </text>
    </svg>
  );
}
