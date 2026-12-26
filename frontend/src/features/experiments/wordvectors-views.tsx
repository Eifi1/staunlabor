/**
 * The drawings of the page "King minus man plus woman": `WordMap`, the sheet through the question's three words with the step from b
 * to a drawn a second time from c; `LikenessView`, every word's likeness to the result; `CountTable`, the counts the reckoning is
 * made of; `ScoreView`, how many of the 72 questions each rule answers.
 *
 * Apart from `wordvectors-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `wordvectors-sections.tsx` the text below it, `wordvectors-map.ts` where the map's names stand.
 */

import { useId } from "react";
import { useTranslation } from "react-i18next";
import { Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  NEIGHBOURS,
  QUESTIONS,
  RULES,
  WORDS,
  points,
  score,
  type Reckoning,
  type Setup,
  type Word,
} from "./simulate/wordvectors";
import { STAGE, VIEW_FRAME } from "./stage";
import { MAP, labels, layOut, type Spot } from "./wordvectors-map";

/** The hues: the step and the result, the answer. */
const STEP_HUE = 0;
const ANSWER_HUE = 1;

/** A minus as wide as a digit, for whole numbers and for likenesses. */
const signed = (value: number, digits: number, locale: string) => {
  const text = formatNumber(Math.abs(value), digits, locale);
  return Number(value.toFixed(digits)) < 0 ? `−${text}` : text;
};

/** The words' names, and "a − b + c" with them; without any arithmetic only a. */
export function useWordNames() {
  const { t } = useTranslation();
  const word = (key: Word) => t(`experiments.wordvectors.words.${key}`);
  const question = ({ a, b, c, rule }: Setup) => (rule === "alone" ? word(a) : `${word(a)} − ${word(b)} + ${word(c)}`);
  return { word, question };
}

/** The step from one dot to another, short of both. */
function Step({ from, to, hue, tip }: { from: Spot; to: Spot; hue: string; tip: string }) {
  const long = Math.hypot(to.x - from.x, to.y - from.y);
  const [dx, dy] = [(to.x - from.x) / long, (to.y - from.y) / long];
  return (
    <line
      x1={from.x + 8 * dx}
      y1={from.y + 8 * dy}
      x2={to.x - 11 * dx}
      y2={to.y - 11 * dy}
      stroke={hue}
      strokeWidth={2.5}
      markerEnd={`url(#${tip})`}
    />
  );
}

/** The further a word lies from the sheet, the paler its dot; from seven and a half counts on it stays as pale as it is. */
const paleness = (off: number) => Math.max(0.25, 1 - off / 10);

/** The sheet through a, b and c: the step from b to a, the same step from c, and where it ends. */
export function WordMap({ setup, found }: { setup: Setup; found: Reckoning }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { word, question } = useWordNames();
  const tip = `wordvectors-tip-${useId().replaceAll(":", "")}`;
  const { dots, result } = layOut(found);
  const reckoned = setup.rule !== "alone";
  const at = (key: Word) => dots[WORDS.indexOf(key)];
  const spots = reckoned ? [...dots, result] : dots;
  const names = [...WORDS.map(word), ...(reckoned ? [t("experiments.wordvectors.result")] : [])];
  const places = labels(spots, names);
  const answer = at(found.answer);
  return (
    <svg
      viewBox={`0 0 ${MAP.width} ${MAP.height}`}
      role="img"
      aria-label={t("experiments.wordvectors.view", { question: question(setup), answer: word(found.answer) })}
      className={`select-none ${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <marker
          id={tip}
          viewBox="0 0 8 8"
          refX="5"
          refY="4"
          markerWidth="5"
          markerHeight="5"
          orient="auto-start-reverse"
        >
          <path d="M0 0L8 4L0 8Z" fill={hue(STEP_HUE)} />
        </marker>
      </defs>
      {reckoned && (
        <>
          <Step from={at(setup.b)} to={at(setup.a)} hue={hue(STEP_HUE)} tip={tip} />
          <Step from={at(setup.c)} to={result} hue={hue(STEP_HUE)} tip={tip} />
          <rect
            x={result.x - 6}
            y={result.y - 6}
            width={12}
            height={12}
            transform={`rotate(45 ${result.x} ${result.y})`}
            fill="var(--bg-surface-2)"
            stroke={hue(STEP_HUE)}
            strokeWidth={2.5}
          />
        </>
      )}
      <circle cx={answer.x} cy={answer.y} r={9} fill="none" stroke={hue(ANSWER_HUE)} strokeWidth={2.5} />
      {WORDS.map((key, i) => (
        <circle
          key={key}
          cx={dots[i].x}
          cy={dots[i].y}
          r={4.5}
          fill="var(--text-primary)"
          fillOpacity={paleness(found.sheet[i][2])}
        />
      ))}
      {places.map(({ x, y, anchor, far }, i) => (
        <g key={i < WORDS.length ? WORDS[i] : "result"}>
          {far && (
            <line
              x1={spots[i].x}
              y1={spots[i].y}
              x2={x}
              y2={y > spots[i].y ? y - MAP.font * 0.8 : y + 3}
              stroke="currentColor"
              strokeOpacity={0.6}
            />
          )}
          <text
            x={x}
            y={y}
            textAnchor={anchor}
            fontSize={MAP.font}
            fill="var(--text-primary)"
            stroke="var(--bg-surface-2)"
            strokeWidth={3}
            paintOrder="stroke"
            className={spots[i] === answer || i === WORDS.length ? "font-semibold" : undefined}
          >
            {names[i]}
          </text>
        </g>
      ))}
    </svg>
  );
}

/** The likenesses' measures: the names' edge, the bars' ends, where the numbers end, a row's height. */
const BARS = { width: 420, name: 10, left: 112, right: 362, value: 410, top: 10, row: 25 } as const;

/** Every word's likeness to what is sought, the most alike on top; the words that do not count as an answer pale. */
export function LikenessView({ setup, found }: { setup: Setup; found: Reckoning }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { word, question } = useWordNames();
  const rows = WORDS.map((key, i) => ({ key, value: found.likeness[i] })).sort((p, q) => q.value - p.value);
  const low = Math.min(0, ...rows.map(({ value }) => value));
  const across = (value: number) => BARS.left + ((BARS.right - BARS.left) * (value - low)) / (1 - low);
  const barred = (key: Word) => setup.rule !== "open" && [setup.a, setup.b, setup.c].includes(key);
  const foot = BARS.top + BARS.row * rows.length;
  return (
    <svg
      viewBox={`0 0 ${BARS.width} ${foot + 8}`}
      role="img"
      aria-label={t("experiments.wordvectors.view_likeness", { question: question(setup) })}
      className={`select-none ${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {rows.map(({ key, value }, i) => {
        const y = BARS.top + BARS.row * i;
        const won = key === found.answer;
        return (
          <g key={key} opacity={barred(key) ? 0.45 : 1} className={won ? "font-semibold" : undefined}>
            <text x={BARS.name} y={y + 17} fontSize={MAP.font} fill="var(--text-primary)">
              {word(key)}
            </text>
            <rect
              x={across(Math.min(0, value))}
              y={y + 5}
              width={Math.abs(across(value) - across(0))}
              height={BARS.row - 10}
              fill={won ? hue(ANSWER_HUE) : "currentColor"}
            />
            <text
              x={BARS.value}
              y={y + 17}
              textAnchor="end"
              fontSize={MAP.font}
              fill="var(--text-primary)"
              className="tabular-nums"
            >
              {signed(value, 2, locale)}
            </text>
          </g>
        );
      })}
      <line x1={across(0)} x2={across(0)} y1={BARS.top} y2={foot} stroke="currentColor" />
    </svg>
  );
}

/** Close cells on a phone, or five long words side by side make the table scroll. */
const CELL = "px-1 sm:px-2";

/** The reckoning in whole numbers: a row for each neighbour that occurs, a column for each word, the result and the answer. */
export function CountTable({ setup, found }: { setup: Setup; found: Reckoning }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { word } = useWordNames();
  const w = (key: string) => t(`experiments.wordvectors.${key}`);
  const rows = points(setup.chess);
  const { a, b, c } = setup;
  const reckoned = setup.rule !== "alone";
  const columns = [
    { key: "a", head: word(a), counts: rows[a] },
    ...(reckoned
      ? [
          { key: "b", head: `− ${word(b)}`, counts: rows[b] },
          { key: "c", head: `+ ${word(c)}`, counts: rows[c] },
          { key: "result", head: `= ${w("result")}`, counts: found.target },
        ]
      : []),
    { key: "answer", head: `≈ ${word(found.answer)}`, counts: rows[found.answer] },
  ];
  const shown = NEIGHBOURS.map((near, i) => ({ near, i })).filter(({ i }) => columns.some(({ counts }) => counts[i]));
  return (
    <Table density="compact" aria-label={w("text.table")}>
      <TableHead>
        <TableRow>
          <TableHeaderCell className={CELL}>{w("text.neighbour")}</TableHeaderCell>
          {columns.map(({ key, head }) => (
            <TableHeaderCell key={key} align="end" className={CELL}>
              {head}
            </TableHeaderCell>
          ))}
        </TableRow>
      </TableHead>
      <TableBody>
        {shown.map(({ near, i }) => (
          <TableRow key={near}>
            <TableHeaderCell scope="row" size="sm" className={CELL}>
              {w(`near.${near}`)}
            </TableHeaderCell>
            {columns.map(({ key, counts }) => (
              <TableCell key={key} align="end" className={`${CELL} tabular-nums`}>
                {signed(counts[i], 0, locale)}
              </TableCell>
            ))}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

/** How many of the questions each rule answers rightly, with so many lines of chess in the text. */
export function ScoreView({ chess }: { chess: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const right = score(chess);
  return (
    <ul className="space-y-3">
      {RULES.map((rule, i) => (
        <li key={rule} className="space-y-1">
          <div className="flex justify-between gap-4 text-sm">
            <span>{t(`experiments.wordvectors.score.${rule}`)}</span>
            <span className="shrink-0 tabular-nums">
              {t("experiments.wordvectors.score.of", {
                right: formatNumber(right[i], 0, locale),
                all: formatNumber(QUESTIONS, 0, locale),
              })}
            </span>
          </div>
          <div className="h-3 w-full rounded-sm bg-surface-2">
            <div
              className="h-3 rounded-sm"
              style={{ width: `${(100 * right[i]) / QUESTIONS}%`, backgroundColor: hue(STEP_HUE) }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}
