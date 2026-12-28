/**
 * The drawings of the page of the string nobody plucks: `PianoView`, `TuningChart`.
 *
 * Apart from `pianoanswers-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `pianoanswers-sections.tsx` the text below it. Every level drawn is the port's (`simulate/pianoanswers.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { ANSWERS_DB, answers, besideDb, KEYS, voiceLevels, type Answer, type Song } from "./simulate/pianoanswers";
import { STAGE, VIEW_FRAME } from "./stage";

/** The notes' international names, the same in all seven languages. */
const NAMES = ["C", "C♯", "D", "D♯", "E", "F", "F♯", "G", "G♯", "A", "A♯", "B"] as const;
/** Key 1 is A0, nine half-steps above C0. */
const FROM_C0 = 8;
const BLACK = [1, 3, 6, 8, 10];
const HUE = { whole: 0, parts: 2, voice: 1 } as const;

/** A key's note by its name: key 49 is A4. */
export const noteName = (key: number) => `${NAMES[(key + FROM_C0) % 12]}${Math.floor((key + FROM_C0) / 12)}`;

/** The picture, in its own units: the voice's partials, the strings' levels over the keyboard, the legend. */
const VIEW = { width: 440, height: 322, left: 34, right: 436 } as const;
const VOICE = { words: 15, foot: 64, tall: 40, least: -40 } as const;
const LEVELS = { top: 90, foot: 240, most: 20, least: -40 } as const;
const BOARD = { top: 244, white: 36, black: 22, names: 294, legend: 314 } as const;
const WHITES = 52;
const WHITE = (VIEW.right - VIEW.left) / WHITES;
/** The loudest strings' names: at most so many, so far apart, above this level. */
const NAMED = { most: 4, apart: 28 } as const;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

interface Key {
  key: number;
  black: boolean;
  /** The key's middle. */
  x: number;
}

/** The 88 keys from the left: a white one as wide as the next, a black one over the gap between two. */
const BOARD_KEYS: readonly Key[] = (() => {
  let whites = 0;
  return Array.from({ length: KEYS[1] }, (_, i) => {
    const key = i + 1;
    const black = BLACK.includes((key + FROM_C0) % 12);
    const x = VIEW.left + WHITE * (black ? whites : whites + 0.5);
    if (!black) whites += 1;
    return { key, black, x };
  });
})();

/** Where a pitch between two keys lies, counted in keys. */
function pitchX(key: number): number {
  const at = clamp(key, KEYS[0], KEYS[1]);
  const below = Math.floor(at);
  const from = BOARD_KEYS[below - 1].x;
  const to = BOARD_KEYS[Math.min(below, KEYS[1] - 1)].x;
  return from + (to - from) * (at - below);
}

const levelY = (db: number) =>
  LEVELS.foot -
  ((LEVELS.foot - LEVELS.top) * (clamp(db, LEVELS.least, LEVELS.most) - LEVELS.least)) / (LEVELS.most - LEVELS.least);

/** The voice's partials over their places on the keyboard, paler once it is silent. */
function VoiceRow({ song, sounding, says }: { song: Song; sounding: boolean; says: string }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const levels = useMemo(() => voiceLevels(song), [song]);
  return (
    <g>
      <text x={VIEW.left} y={VOICE.words} fontSize={12.5} className="fill-current">
        {t("experiments.pianoanswers.view.voice")}
      </text>
      <text x={VIEW.right} y={VOICE.words} fontSize={12.5} textAnchor="end" className="fill-current">
        {says}
      </text>
      <line x1={VIEW.left} x2={VIEW.right} y1={VOICE.foot} y2={VOICE.foot} stroke="currentColor" strokeOpacity={0.4} />
      <g stroke={hue(HUE.voice)} strokeWidth={2.4} opacity={sounding ? 1 : 0.35}>
        {levels.map((level, i) => {
          const pitch = song.key + song.cents / 100 + 12 * Math.log2(i + 1);
          const share = 1 - (20 * Math.log10(level)) / VOICE.least;
          if (pitch > KEYS[1] || share <= 0) return null;
          const x = pitchX(pitch);
          return <line key={i} x1={x} x2={x} y1={VOICE.foot} y2={VOICE.foot - VOICE.tall * share} />;
        })}
      </g>
    </g>
  );
}

/** The levels' lines, the one from which a string counts as answering dashed. */
function LevelLines() {
  const locale = useLocale();
  return (
    <g>
      <text x={VIEW.left - 5} y={LEVELS.top - 9} fontSize={12} textAnchor="end" className="fill-current">
        dB
      </text>
      {[20, 0, -20, -40].map((db) => (
        <g key={db}>
          <line
            x1={VIEW.left}
            x2={VIEW.right}
            y1={levelY(db)}
            y2={levelY(db)}
            stroke="currentColor"
            strokeOpacity={db === ANSWERS_DB ? 0.8 : 0.22}
            strokeDasharray={db === ANSWERS_DB ? "5 4" : undefined}
          />
          <text x={VIEW.left - 5} y={levelY(db) + 4} fontSize={12} textAnchor="end" className="fill-current">
            {formatNumber(db, 0, locale)}
          </text>
        </g>
      ))}
    </g>
  );
}

/** The loudest few, none beside a louder one's name. */
function namedOf(found: readonly Answer[]): Answer[] {
  const chosen: Answer[] = [];
  for (const answer of [...found].sort((a, b) => b.db - a.db)) {
    if (chosen.length >= NAMED.most || answer.db < ANSWERS_DB) break;
    const x = pitchX(answer.key);
    if (chosen.every((other) => Math.abs(pitchX(other.key) - x) >= NAMED.apart)) chosen.push(answer);
  }
  return chosen;
}

/** Every string that swings as a bar over its key: in one colour as a whole, in another in parts. */
function StringBars({ found }: { found: readonly Answer[] }) {
  const hue = useChartHue();
  return (
    <g>
      {found
        .filter((answer) => answer.db > LEVELS.least)
        .map(({ key, db, string_partial }) => (
          <line
            key={key}
            x1={pitchX(key)}
            x2={pitchX(key)}
            y1={LEVELS.foot}
            y2={levelY(db)}
            stroke={hue(string_partial === 1 ? HUE.whole : HUE.parts)}
            strokeWidth={4}
          />
        ))}
      {namedOf(found).map(({ key, db }) => (
        <text
          key={key}
          x={clamp(pitchX(key), VIEW.left + 12, VIEW.right - 12)}
          y={levelY(db) - 5}
          fontSize={12.5}
          fontWeight={600}
          textAnchor="middle"
          className="fill-current"
          stroke="var(--bg-surface-2)"
          strokeWidth={3}
          paintOrder="stroke"
        >
          {noteName(key)}
        </text>
      ))}
    </g>
  );
}

/** The keys, the sung one and the one held down in colour; the C's by name. */
function Keyboard({ song }: { song: Song }) {
  const hue = useChartHue();
  const held = song.free === "one" ? song.held : null;
  const fill = (key: number, plain: string) =>
    key === held ? hue(HUE.whole) : key === song.key ? hue(HUE.voice) : plain;
  return (
    <g>
      {BOARD_KEYS.filter(({ black }) => !black).map(({ key, x }) => (
        <rect
          key={key}
          x={x - WHITE / 2}
          y={BOARD.top}
          width={WHITE}
          height={BOARD.white}
          fill={fill(key, "none")}
          stroke="currentColor"
          strokeWidth={0.7}
        />
      ))}
      {BOARD_KEYS.filter(({ black }) => black).map(({ key, x }) => (
        <rect
          key={key}
          x={x - WHITE * 0.32}
          y={BOARD.top}
          width={WHITE * 0.64}
          height={BOARD.black}
          fill={fill(key, "currentColor")}
        />
      ))}
      {BOARD_KEYS.filter(({ key }) => (key + FROM_C0) % 12 === 0).map(({ key, x }) => (
        <text
          key={key}
          x={Math.min(x, VIEW.right - 8)}
          y={BOARD.names}
          fontSize={12}
          textAnchor="middle"
          className="fill-current"
        >
          {noteName(key)}
        </text>
      ))}
    </g>
  );
}

/** What the bars' two colours mean. */
function Legend() {
  const { t } = useTranslation();
  const hue = useChartHue();
  return (
    <g>
      {(["whole", "parts"] as const).map((part, i) => {
        const x = VIEW.left + i * ((VIEW.right - VIEW.left) / 2);
        return (
          <g key={part}>
            <rect x={x} y={BOARD.legend - 10} width={11} height={11} fill={hue(HUE[part])} />
            <text x={x + 17} y={BOARD.legend} fontSize={12.5} className="fill-current">
              {t(`experiments.pianoanswers.view.${part}`)}
            </text>
          </g>
        );
      })}
    </g>
  );
}

/** The piano with its dampers up at one moment: the voice's partials on top, every string's swing over its key. */
export function PianoView({ song, clock }: { song: Song; clock: number | null }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const time = clock ?? song.sing_s;
  const found = useMemo(() => answers(song, time), [song, time]);
  const v = (key: string, seconds: number) =>
    t(`experiments.pianoanswers.view.${key}`, { seconds: formatNumber(seconds, 1, locale) });
  const sounding = time <= song.sing_s;
  const says =
    clock === null
      ? t("experiments.pianoanswers.view.stops")
      : sounding
        ? v("sings", time)
        : v("silent", time - song.sing_s);
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={t("experiments.pianoanswers.view.piano")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <VoiceRow song={song} sounding={sounding} says={says} />
      <LevelLines />
      <StringBars found={found} />
      <Keyboard song={song} />
      <Legend />
    </svg>
  );
}

const CHART = { width: 440, left: 34, right: 428, top: 14, foot: 160, ticks: 177, title: 196, legend: 218 } as const;
const REACH = { cents: 60, samples: 960, least: -40 } as const;
const chartX = (cents: number) => CHART.left + ((CHART.right - CHART.left) * (cents + REACH.cents)) / (2 * REACH.cents);
const chartY = (db: number) => CHART.top + ((CHART.foot - CHART.top) * clamp(db, REACH.least, 0)) / REACH.least;

function curveOf(song: Song): string {
  const points = Array.from({ length: REACH.samples + 1 }, (_, i) => {
    const cents = -REACH.cents + (2 * REACH.cents * i) / REACH.samples;
    return `${chartX(cents).toFixed(1)},${chartY(besideDb(song, cents)).toFixed(1)}`;
  });
  return `M${points.join("L")}`;
}

/** How much of its swing a string has left when the tone lies beside it: one curve a song, each named by how long its string
 *  rings; with `mark` the place where the voice is. */
export function TuningChart({ songs, mark }: { songs: readonly Song[]; mark?: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const curves = useMemo(() => songs.map(curveOf), [songs]);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${songs.length > 1 ? CHART.legend + 10 : CHART.title + 10}`}
      role="img"
      aria-label={t("experiments.pianoanswers.view.tuning")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[0, -10, -20, -30, -40].map((db) => (
        <g key={db}>
          <line
            x1={CHART.left}
            x2={CHART.right}
            y1={chartY(db)}
            y2={chartY(db)}
            stroke="currentColor"
            strokeOpacity={0.22}
          />
          <text x={CHART.left - 5} y={chartY(db) + 4} fontSize={12} textAnchor="end" className="fill-current">
            {formatNumber(db, 0, locale)}
          </text>
        </g>
      ))}
      {[-50, -25, 0, 25, 50].map((cents) => (
        <g key={cents}>
          <line x1={chartX(cents)} x2={chartX(cents)} y1={CHART.foot} y2={CHART.foot + 4} stroke="currentColor" />
          <text x={chartX(cents)} y={CHART.ticks} fontSize={12} textAnchor="middle" className="fill-current">
            {formatNumber(cents, 0, locale)}
          </text>
        </g>
      ))}
      <text
        x={(CHART.left + CHART.right) / 2}
        y={CHART.title}
        fontSize={12.5}
        textAnchor="middle"
        className="fill-current"
      >
        {t("experiments.pianoanswers.view.beside")}
      </text>
      {curves.map((path, i) => (
        <path key={songs[i].ring_s} d={path} fill="none" stroke={hue(i)} strokeWidth={2} strokeLinejoin="round" />
      ))}
      {mark !== undefined && (
        <g stroke={hue(HUE.voice)}>
          <line
            x1={chartX(mark)}
            x2={chartX(mark)}
            y1={CHART.top}
            y2={CHART.foot}
            strokeWidth={1.6}
            strokeDasharray="4 4"
          />
          <circle cx={chartX(mark)} cy={chartY(besideDb(songs[0], mark))} r={4.5} fill={hue(HUE.voice)} />
        </g>
      )}
      {songs.length > 1 &&
        songs.map(({ ring_s }, i) => (
          <g key={ring_s}>
            <rect x={CHART.left + i * 134} y={CHART.legend - 10} width={11} height={11} fill={hue(i)} />
            <text x={CHART.left + i * 134 + 17} y={CHART.legend} fontSize={12.5} className="fill-current">
              {`${formatNumber(ring_s, 1, locale)}\u00a0s`}
            </text>
          </g>
        ))}
    </svg>
  );
}
