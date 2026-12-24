/**
 * The drawings of the text nobody wrote: `PaperView`, the last lines written
 * with the odds the last letter was drawn from, and `TrickView`, how many words
 * the text has and how much is copied, by memory.
 *
 * Apart from `babble-page.tsx`, which holds the state and the play, for the
 * size limits (Marcel, 2026-12-11). Text, odds and passages are the port's
 * (`simulate/babble.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { copied, CURVES, placesOf, TEXTS, wordsOf, type Counts, type TextName } from "./simulate/babble";
import { STAGE, VIEW_FRAME } from "./stage";

/** The sheet in its own units: where the text begins, a sign's width and a line's height; then the bars. */
const SHEET = { width: 480, height: 330, left: 12, top: 24, sign: 10.35, line: 21, columns: 44, rows: 8 } as const;
const BARS = { rule: 184, head: 204, top: 226, base: 296, names: 313, widest: 40 } as const;
/** The letter drawn last, on the sheet and among the bars: dark on yellow in either appearance. */
const MARK = "#fbbf24";
const INK = "#111827";

/** A space, which would not be seen. */
export const shown = (signs: string): string => signs.replaceAll(" ", "␣");

type Span = readonly [from: number, to: number];

/** Where each line begins and ends: broken after a space, or where a line of letters alone is full. */
function linesOf(written: string): Span[] {
  const lines: Span[] = [];
  for (let from = 0; from < written.length;) {
    const full = from + SHEET.columns;
    const space = full < written.length ? written.lastIndexOf(" ", full) : -1;
    const to = Math.min(space > from ? space + 1 : full, written.length);
    lines.push([from, to]);
    from = to;
  }
  return lines;
}

/** Where a line and a stretch of the text overlap; empty where the two ends are the same. */
const within = ([from, to]: Span, [a, b]: Span): Span => [Math.max(from, a), Math.max(from, a, Math.min(to, b))];

/** The words of a line with where they stand; one still being written counts as known. */
const wordsIn = (written: string, [from, to]: Span, known: ReadonlySet<string>) =>
  [...written.slice(from, to).matchAll(/\S+/g)].map((match) => {
    const at = from + match.index;
    const begin = written.lastIndexOf(" ", at) + 1;
    const end = written.indexOf(" ", at);
    return { at, letters: match[0], strange: end >= 0 && !known.has(written.slice(begin, end)) };
  });

/** One line: copied passages on a ground, unknown words underlined, the letters looked at framed. */
function Line({ written, line, row, look, last, name, passages }: LineProps) {
  const hue = useChartHue();
  const { left, top, sign, line: height } = SHEET;
  const base = top + row * height;
  const box = (span: Span) => {
    const [a, b] = within(line, span);
    return b > a ? { x: left + (a - line[0]) * sign, y: base - 15.5, width: (b - a) * sign, height: 20 } : null;
  };
  const framed = box(look);
  const marked = last === null ? null : box([last, last + 1]);
  return (
    <>
      {passages.map((passage) => {
        const ground = box(passage);
        return ground && <rect key={passage[0]} {...ground} fill={hue(1)} fillOpacity={0.28} />;
      })}
      {marked && <rect {...marked} rx={2} fill={MARK} />}
      {wordsIn(written, line, wordsOf(name)).map(({ at, letters, strange }) => {
        const x = left + (at - line[0]) * sign;
        return (
          <g key={at}>
            <text
              x={[...letters].map((_, k) => (x + (k + 0.5) * sign).toFixed(1)).join(" ")}
              y={base}
              fontSize={17}
              textAnchor="middle"
              className="font-mono"
              fill="var(--text-primary)"
            >
              {letters}
            </text>
            {strange && (
              <path d={`M${x + 1} ${base + 4}h${letters.length * sign - 2}`} stroke={hue(0)} strokeWidth={2} />
            )}
          </g>
        );
      })}
      {marked && (
        <text
          x={marked.x + sign / 2}
          y={base}
          fontSize={17}
          fontWeight={700}
          textAnchor="middle"
          className="font-mono"
          fill={INK}
        >
          {shown(written[last!])}
        </text>
      )}
      {framed && <rect {...framed} rx={3} fill="none" stroke="currentColor" strokeWidth={1.8} />}
    </>
  );
}

interface LineProps {
  written: string;
  line: Span;
  row: number;
  /** The letters the die looked at, and the one it drew. */
  look: Span;
  last: number | null;
  name: TextName;
  passages: readonly Span[];
}

/** Every sign of the text in its own place, so that one sees how few are left as the memory grows. */
function Odds({ counts, name, drawn }: { counts: Counts; name: TextName; drawn: string | null }) {
  const hue = useChartHue();
  const locale = useLocale();
  const signs = [...new Set(TEXTS[name])].sort();
  const pitch = Math.min(BARS.widest, (SHEET.width - 2 * SHEET.left) / signs.length);
  const left = (SHEET.width - pitch * signs.length) / 2;
  const highest = Math.max(...counts.values());
  const percent = (count: number) => {
    const share = (100 * count) / placesOf(counts);
    return `${formatNumber(share, share < 1 ? 1 : 0, locale)} %`;
  };
  return signs.map((sign, k) => {
    const count = counts.get(sign) ?? 0;
    const height = (count / highest) * (BARS.base - BARS.top);
    const x = left + (k + 0.5) * pitch;
    const chosen = sign === drawn;
    return (
      <g key={sign} opacity={count ? undefined : 0.35}>
        <rect
          x={x - pitch * 0.36}
          y={BARS.base - height}
          width={pitch * 0.72}
          height={height}
          fill={chosen ? MARK : hue(0)}
          stroke={chosen ? "currentColor" : "none"}
        />
        {chosen && (
          <text x={x} y={BARS.base - height - 5} fontSize={13} fontWeight={600} textAnchor="middle" fill="currentColor">
            {percent(count)}
          </text>
        )}
        <text
          x={x}
          y={BARS.names}
          fontSize={15}
          fontWeight={chosen ? 700 : 400}
          textAnchor="middle"
          className="font-mono"
          fill={count ? "var(--text-primary)" : "currentColor"}
        >
          {shown(sign)}
        </text>
      </g>
    );
  });
}

/**
 * The sheet: the last eight lines written, the letters the die looked at framed
 * and the one it drew on yellow, and under them the odds it was drawn from.
 * Before the first throw the odds are those of the throw to come.
 */
export function PaperView({
  name,
  written,
  memory,
  drawn,
  counts,
  head,
}: {
  name: TextName;
  written: string;
  memory: number;
  /** Whether the last letter was drawn, not taken from the text as the beginning. */
  drawn: boolean;
  counts: Counts;
  /** What the bars show. */
  head: string;
}) {
  const { t } = useTranslation();
  const last = drawn ? written.length - 1 : null;
  const to = last ?? written.length;
  const passages = copied(name, written);
  const lines = linesOf(written).slice(-SHEET.rows);
  return (
    <svg
      viewBox={`0 0 ${SHEET.width} ${SHEET.height}`}
      role="img"
      aria-label={t("experiments.babble.view_paper")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <desc>{lines.length ? written.slice(lines[0][0]) : ""}</desc>
      {lines.map((line, row) => (
        <Line key={line[0]} {...{ written, line, row, last, name, passages }} look={[Math.max(0, to - memory), to]} />
      ))}
      <path d={`M0 ${BARS.rule}H${SHEET.width}`} stroke="currentColor" strokeOpacity={0.3} />
      <text x={SHEET.width / 2} y={BARS.head} fontSize={14} textAnchor="middle" className="fill-current">
        {head}
      </text>
      <Odds counts={counts} name={name} drawn={drawn ? written[written.length - 1] : null} />
      <path d={`M${SHEET.left} ${BARS.base}H${SHEET.width - SHEET.left}`} stroke="currentColor" />
    </svg>
  );
}

const TRICK = { width: 480, height: 290, left: 48, right: 466, top: 20, base: 236, most: 8 } as const;

/** By memory: the share of words the text has, and the share copied, for both languages' texts. */
export function TrickView() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const w = (key: string) => t(`experiments.babble.trick.${key}`);
  const x = (memory: number) => TRICK.left + (memory / TRICK.most) * (TRICK.right - TRICK.left);
  const y = (share: number) => TRICK.base - share * (TRICK.base - TRICK.top);
  const lines = (["known", "copied"] as const).map((key, k) => ({ key, colour: hue(k) }));
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.babble.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[0, 25, 50, 75, 100].map((percent) => (
        <g key={percent}>
          <path
            d={`M${TRICK.left} ${y(percent / 100)}H${TRICK.right}`}
            stroke="currentColor"
            strokeOpacity={percent ? 0.18 : 1}
          />
          <text x={TRICK.left - 6} y={y(percent / 100) + 4} fontSize={12} textAnchor="end" className="fill-current">
            {percent ? percent : "0 %"}
          </text>
        </g>
      ))}
      {[...CURVES.german.known.keys()].map((memory) => (
        <text key={memory} x={x(memory)} y={TRICK.base + 18} fontSize={13} textAnchor="middle" className="fill-current">
          {memory}
        </text>
      ))}
      {lines.map(({ key, colour }) =>
        (["german", "english"] as const).map((name) => (
          <g key={`${key}-${name}`}>
            <polyline
              points={CURVES[name][key].map((share, k) => `${x(k)},${y(share).toFixed(1)}`).join(" ")}
              fill="none"
              stroke={colour}
              strokeWidth={2.4}
              strokeDasharray={name === "english" ? "6 4" : undefined}
            />
            {CURVES[name][key].map((share, k) => (
              <circle key={k} cx={x(k)} cy={y(share)} r={3} fill={colour} />
            ))}
          </g>
        )),
      )}
      {/* Each beside its own curve: left of the rise of the one, under the rise of the other. */}
      <text x={x(1.9)} y={y(0.62)} fontSize={14} fontWeight={600} textAnchor="end" fill={lines[0].colour}>
        {w("known")}
      </text>
      <text x={x(5.35)} y={y(0.52)} fontSize={14} fontWeight={600} textAnchor="end" fill={lines[1].colour}>
        {w("copied")}
      </text>
      <text
        x={(TRICK.left + TRICK.right) / 2}
        y={TRICK.base + 42}
        fontSize={13}
        textAnchor="middle"
        className="fill-current"
      >
        {w("memory")}
      </text>
    </svg>
  );
}
