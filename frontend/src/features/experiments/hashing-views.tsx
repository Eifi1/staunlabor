/**
 * The drawings of the page about a text's fingerprint: `PrintsView`, both fingerprints bit by bit and where they differ; `HexPrint`, one of
 * them as it is written; `CourseView`, how many bits differ round after round; `TrailView`, the avalanche in the rounds' new words; and
 * `SearchView`, how long one searches for a second text.
 *
 * Apart from `hashing-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `hashing-sections.tsx` the text below it. Every number drawn is the port's (`simulate/hashing.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { BITS, LEAST_SHORT, MOST_SHORT, ROUNDS, twinsMean, type Look, type Luck } from "./simulate/hashing";
import { STAGE, VIEW_FRAME } from "./stage";

const PRINT_HUE = 0;
const APART_HUE = 3;

/** One path for all bits of `words` that are one, so many a row, each a cell of the size given. */
function bitsPath(words: readonly number[], perRow: number, cell: { width: number; height: number }): string {
  let path = "";
  words.forEach((word, w) => {
    for (let bit = 0; bit < 32; bit += 1) {
      if (((word >>> (31 - bit)) & 1) === 0) continue;
      const at = 32 * w + bit;
      const x = (at % perRow) * cell.width;
      const y = Math.floor(at / perRow) * cell.height;
      path += `M${x.toFixed(2)},${y.toFixed(2)}h${cell.width}v${cell.height}h-${cell.width}z`;
    }
  });
  return path;
}

const PRINTS = { width: 364, height: 144, top: 28, side: 108, across: 16, lefts: [8, 128, 248] } as const;

/** Both fingerprints as squares of 16 by 16 bits, a filled cell for a one; on the right a filled cell where they differ. */
export function PrintsView({ look }: { look: Look }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const cell = { width: PRINTS.side / PRINTS.across, height: PRINTS.side / PRINTS.across };
  const panels = [
    { key: "first", words: look.first, fill: hue(PRINT_HUE) },
    { key: "second", words: look.second, fill: hue(PRINT_HUE) },
    { key: "apart", words: look.first.map((word, i) => word ^ look.second[i]), fill: hue(APART_HUE) },
  ];
  return (
    <svg
      viewBox={`0 0 ${PRINTS.width} ${PRINTS.height}`}
      role="img"
      aria-label={t("experiments.hashing.view_prints")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {panels.map(({ key, words, fill }, i) => (
        <g key={key} transform={`translate(${PRINTS.lefts[i]} ${PRINTS.top})`}>
          <text x={PRINTS.side / 2} y={-9} fontSize={13} textAnchor="middle" className="fill-current">
            {t(`experiments.hashing.chart.${key}`)}
          </text>
          <path d={bitsPath(words, PRINTS.across, cell)} fill={fill} data-testid={`bits-${key}`} />
          <rect width={PRINTS.side} height={PRINTS.side} fill="none" stroke="currentColor" strokeOpacity={0.5} />
        </g>
      ))}
    </svg>
  );
}

/** A fingerprint as it is written, 64 characters in groups of eight; those that differ from `other`'s stand out. */
export function HexPrint({
  label,
  words,
  other,
}: {
  label: string;
  words: readonly number[];
  other: readonly number[];
}) {
  const hex = (word: number) => word.toString(16).padStart(8, "0");
  return (
    <div>
      <p className="text-caption text-muted">{label}</p>
      <p className="flex flex-wrap gap-x-2 font-mono text-sm" data-testid="hex-print">
        {words.map((word, w) => (
          <span key={w}>
            {[...hex(word)].map((digit, d) => (
              <span key={d} className={digit === hex(other[w])[d] ? "text-muted" : "font-bold text-danger"}>
                {digit}
              </span>
            ))}
          </span>
        ))}
      </p>
    </div>
  );
}

const COURSE = { width: 364, height: 232, left: 42, right: 350, top: 34, foot: 186 } as const;
const ROUND_TICKS = [0, 16, 32, 48, 64] as const;
const BIT_TICKS = [0, 64, 128, 192, 256] as const;

/** In how many bits the two fingerprints differ, round after round up to the one chosen; dashed, half of all bits. */
export function CourseView({ course, rounds }: { course: readonly number[]; rounds: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const x = (round: number) => COURSE.left + ((COURSE.right - COURSE.left) * round) / ROUNDS;
  const y = (bits: number) => COURSE.foot - ((COURSE.foot - COURSE.top) * bits) / BITS;
  return (
    <svg
      viewBox={`0 0 ${COURSE.width} ${COURSE.height}`}
      role="img"
      aria-label={t("experiments.hashing.view_course")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={8} y={20} fontSize={13} className="fill-current">
        {t("experiments.hashing.chart.bits")}
      </text>
      {BIT_TICKS.map((bits) => (
        <g key={bits}>
          <line
            x1={COURSE.left}
            y1={y(bits)}
            x2={COURSE.right}
            y2={y(bits)}
            stroke="currentColor"
            strokeOpacity={bits === BITS / 2 ? 0.9 : 0.2}
            strokeDasharray={bits === BITS / 2 ? "5 4" : undefined}
          />
          <text x={COURSE.left - 6} y={y(bits) + 4} fontSize={13} textAnchor="end" className="fill-current">
            {bits}
          </text>
        </g>
      ))}
      <path d={`M${COURSE.left},${COURSE.top} V${COURSE.foot} H${COURSE.right}`} fill="none" stroke="currentColor" />
      <polyline
        points={course
          .slice(0, rounds + 1)
          .map((bits, round) => `${x(round).toFixed(1)},${y(bits).toFixed(1)}`)
          .join(" ")}
        fill="none"
        stroke={hue(APART_HUE)}
        strokeWidth={2}
      />
      <circle cx={x(rounds)} cy={y(course[rounds])} r={4.5} fill={hue(APART_HUE)} />
      {ROUND_TICKS.map((round) => (
        <text key={round} x={x(round)} y={COURSE.foot + 17} fontSize={13} textAnchor="middle" className="fill-current">
          {round}
        </text>
      ))}
      <text
        x={(COURSE.left + COURSE.right) / 2}
        y={COURSE.foot + 37}
        fontSize={13}
        textAnchor="middle"
        className="fill-current"
      >
        {t("experiments.hashing.chart.rounds")}
      </text>
    </svg>
  );
}

const TRAIL = { width: 364, height: 296, top: 28, lefts: [36, 204], cell: { width: 4.75, height: 4 } } as const;

/** The avalanche: a row for every round, top to bottom, with the 32 bits of each of the round's two new words; filled where the texts differ. */
export function TrailView({ trail, rounds }: { trail: Look["trail"]; rounds: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const width = 32 * TRAIL.cell.width;
  const height = ROUNDS * TRAIL.cell.height;
  const seen = trail.slice(0, rounds);
  return (
    <svg
      viewBox={`0 0 ${TRAIL.width} ${TRAIL.height}`}
      role="img"
      aria-label={t("experiments.hashing.view_trail")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {ROUND_TICKS.map((round) => (
        <text
          key={round}
          x={30}
          y={TRAIL.top + round * TRAIL.cell.height + 4}
          fontSize={13}
          textAnchor="end"
          className="fill-current"
        >
          {round}
        </text>
      ))}
      {TRAIL.lefts.map((left, word) => (
        <g key={left} transform={`translate(${left} ${TRAIL.top})`}>
          <text x={width / 2} y={-9} fontSize={13} textAnchor="middle" className="fill-current">
            {t(`experiments.hashing.chart.${word === 0 ? "word_a" : "word_e"}`)}
          </text>
          <path
            d={bitsPath(
              seen.map((words) => words[word]),
              32,
              TRAIL.cell,
            )}
            fill={hue(APART_HUE)}
          />
          <rect width={width} height={height} fill="none" stroke="currentColor" strokeOpacity={0.5} />
        </g>
      ))}
    </svg>
  );
}

const SEARCH = { width: 364, height: 244, left: 62, right: 350, top: 34, foot: 198, decades: 5 } as const;
const SHORTS = Array.from({ length: MOST_SHORT - LEAST_SHORT + 1 }, (_, i) => LEAST_SHORT + i);

/** The tries it takes on average until a number has the text's short fingerprint, and until any two numbers agree, over its length; as dots,
 *  what the search on the page took. The upright scale goes in steps of ten. */
export function SearchView({ bits, luck }: { bits: number; luck: Luck }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const x = (short: number) =>
    SEARCH.left + 10 + ((SEARCH.right - SEARCH.left - 20) * (short - LEAST_SHORT)) / (MOST_SHORT - LEAST_SHORT);
  const y = (tries: number) =>
    SEARCH.foot - ((SEARCH.foot - SEARCH.top) * Math.min(SEARCH.decades, Math.log10(tries))) / SEARCH.decades;
  const lines = [
    { key: "match", hue: PRINT_HUE, mean: (short: number) => 2 ** short, tries: luck.match },
    { key: "twins", hue: APART_HUE, mean: (short: number) => twinsMean(2 ** short), tries: luck.twins },
  ];
  return (
    <svg
      viewBox={`0 0 ${SEARCH.width} ${SEARCH.height}`}
      role="img"
      aria-label={t("experiments.hashing.view_search")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={8} y={20} fontSize={13} className="fill-current">
        {t("experiments.hashing.chart.tries")}
      </text>
      {Array.from({ length: SEARCH.decades + 1 }, (_, k) => 10 ** k).map((tries) => (
        <g key={tries}>
          <line
            x1={SEARCH.left}
            y1={y(tries)}
            x2={SEARCH.right}
            y2={y(tries)}
            stroke="currentColor"
            strokeOpacity={0.2}
          />
          <text x={SEARCH.left - 6} y={y(tries) + 4} fontSize={13} textAnchor="end" className="fill-current">
            {formatNumber(tries, 0, locale)}
          </text>
        </g>
      ))}
      <path d={`M${SEARCH.left},${SEARCH.top} V${SEARCH.foot} H${SEARCH.right}`} fill="none" stroke="currentColor" />
      {/* A ground for the legend, so that no scale line runs through its words. */}
      <rect x={SEARCH.left + 4} y={SEARCH.top + 2} width={150} height={36} fill="var(--bg-surface-2)" />
      {lines.map((line, i) => (
        <g key={line.key}>
          <polyline
            points={SHORTS.map((short) => `${x(short).toFixed(1)},${y(line.mean(short)).toFixed(1)}`).join(" ")}
            fill="none"
            stroke={hue(line.hue)}
            strokeWidth={2}
          />
          <circle
            cx={x(bits)}
            cy={y(line.tries)}
            r={5}
            fill={hue(line.hue)}
            stroke="var(--bg-surface-2)"
            strokeWidth={1.5}
          />
          {/* The legend in the upper left, where a short fingerprint is found long before. */}
          <line
            x1={SEARCH.left + 8}
            y1={SEARCH.top + 12 + 18 * i}
            x2={SEARCH.left + 26}
            y2={SEARCH.top + 12 + 18 * i}
            stroke={hue(line.hue)}
            strokeWidth={2}
          />
          <text x={SEARCH.left + 32} y={SEARCH.top + 16 + 18 * i} fontSize={13} className="fill-current">
            {t(`experiments.hashing.chart.${line.key}`)}
          </text>
        </g>
      ))}
      {SHORTS.filter((short) => short % 2 === 0).map((short) => (
        <text key={short} x={x(short)} y={SEARCH.foot + 17} fontSize={13} textAnchor="middle" className="fill-current">
          {short}
        </text>
      ))}
      <text
        x={(SEARCH.left + SEARCH.right) / 2}
        y={SEARCH.foot + 37}
        fontSize={13}
        textAnchor="middle"
        className="fill-current"
      >
        {t("experiments.hashing.chart.short")}
      </text>
    </svg>
  );
}
