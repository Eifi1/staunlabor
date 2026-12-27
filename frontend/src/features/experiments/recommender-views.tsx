/**
 * The drawings of the page "Who likes what you like": `TableView`, everybody's stars, the reader's row on top, and beside each
 * row how like the reader that viewer judges; `PushView`, how the viewers push the guess from the reader's mean to its place.
 *
 * Apart from `recommender-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `recommender-sections.tsx` the text below it.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { EIGHT, PAPER, RATED, type Guess, type Table, type Voice } from "./simulate/recommender";
import { STAGE, VIEW_FRAME } from "./stage";

/** The films by kind, in the table's order; their words are `experiments.recommender.films`. */
export const FILMS = ["space", "love", "heist", "horror", "animals", "western"] as const;

/** The viewers of the two tables: invented names, and those of the paper. */
export const NAMES: Record<Table, readonly string[]> = {
  eight: ["Ada", "Ben", "Cleo", "Dan", "Eva", "Finn", "Gina", "Hugo"],
  paper: ["Lee", "Meg", "Nan"],
};

/** The hues: one who judges alike, one who judges the other way round, the guess. */
const ALIKE_HUE = 0;
const OPPOSITE_HUE = 1;
const GUESS_HUE = 2;

const WIDTH = 360;
/** A minus as wide as its plus, so that the sign is always written. */
const signed = (value: number, digits: number, locale: string) => {
  const text = formatNumber(Math.abs(value), digits, locale);
  if (Number(Math.abs(value).toFixed(digits)) === 0) return text;
  return `${value > 0 ? "+" : "−"}${text}`;
};

/** The table's measures: the names' edge, the first column, the columns' pitch, the likeness's middle and reach. */
const COL = { name: 8, first: 48, pitch: 40, axis: 322, reach: 28 } as const;
const HEAD = 30;
const ROW = 25;

/** One film's stars as a tinted cell; "–" for a film not seen, a framed cell for the guess. */
function Cell({ film, y, star, text }: { film: number; y: number; star: number; text?: string }) {
  const hue = useChartHue();
  const x = COL.first + COL.pitch * film;
  const guessed = text !== undefined;
  return (
    <g>
      <rect
        x={x + 2}
        y={y + 2}
        width={COL.pitch - 4}
        height={ROW - 4}
        rx={3}
        fill={guessed ? hue(GUESS_HUE) : star === 0 ? "none" : "currentColor"}
        fillOpacity={guessed ? 0.25 : 0.06 * star}
        stroke={guessed ? hue(GUESS_HUE) : "none"}
        strokeWidth={2}
      />
      <text
        x={x + COL.pitch / 2}
        y={y + ROW / 2 + 4.5}
        textAnchor="middle"
        fontSize={13}
        fill="var(--text-primary)"
        className={guessed ? "font-semibold tabular-nums" : "tabular-nums"}
      >
        {text ?? (star === 0 ? "–" : String(star))}
      </text>
    </g>
  );
}

/** How like the reader one viewer judges: a bar from the middle, to the right for alike, and its number under it. */
function Likeness({ voice, seen, y }: { voice: Voice; seen: boolean; y: number }) {
  const hue = useChartHue();
  const locale = useLocale();
  const wide = COL.reach * Math.abs(voice.likeness);
  return (
    <g>
      <line x1={COL.axis} x2={COL.axis} y1={y + 2} y2={y + 11} stroke="currentColor" />
      <rect
        x={voice.likeness < 0 ? COL.axis - wide : COL.axis}
        y={y + 3}
        width={wide}
        height={7}
        fill={hue(voice.likeness < 0 ? OPPOSITE_HUE : ALIKE_HUE)}
      />
      <text
        x={COL.axis}
        y={y + 21}
        textAnchor="middle"
        fontSize={10}
        fill="var(--text-primary)"
        className="tabular-nums"
      >
        {seen ? signed(voice.likeness, 2, locale) : "–"}
      </text>
    </g>
  );
}

/** Everybody's stars: the reader's row with the guess on top, the others under it, each with its likeness. */
export function TableView({ stars, table, said }: { stars: readonly number[]; table: Table; said: Guess | null }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const w = (key: string, values?: Record<string, string>) => t(`experiments.recommender.${key}`, values);
  const rows = table === "eight" ? EIGHT : PAPER;
  const top = (i: number) => HEAD + (i === 0 ? 0 : ROW * i + 8);
  const guess = said?.stars == null ? "?" : formatNumber(said.stars, 1, locale);
  return (
    <svg
      viewBox={`0 0 ${WIDTH} ${top(rows.length + 1) + 6}`}
      role="img"
      aria-label={w("view", { others: String(rows.length), guess })}
      className={`select-none ${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g fontSize={10} textAnchor="middle" className="fill-current">
        {FILMS.map((film, i) => (
          <text key={film} x={COL.first + COL.pitch * (i + 0.5)} y={20}>
            {w(`films.${film}`)}
          </text>
        ))}
        <text x={COL.axis} y={20}>
          {w("alike")}
        </text>
      </g>
      <text x={COL.name} y={top(0) + 17} fontSize={12} fill="var(--text-primary)" className="font-semibold">
        {w("you")}
      </text>
      {stars.map((star, film) => (
        <Cell key={FILMS[film]} film={film} y={top(0)} star={star} />
      ))}
      <Cell film={RATED} y={top(0)} star={0} text={guess} />
      <line x1={COL.name} x2={WIDTH - 8} y1={top(1) - 4} y2={top(1) - 4} stroke="currentColor" strokeOpacity={0.4} />
      {rows.map((row, i) => (
        <g key={NAMES[table][i]}>
          <text x={COL.name} y={top(i + 1) + 17} fontSize={12} fill="var(--text-primary)">
            {NAMES[table][i]}
          </text>
          {row.map((star, film) => (
            <Cell key={FILMS[film]} film={film} y={top(i + 1)} star={star} />
          ))}
          {said && <Likeness voice={said.voices[i]} seen={row[RATED] > 0} y={top(i + 1)} />}
        </g>
      ))}
    </svg>
  );
}

/** The pushes' measures: where the two columns of numbers end, the scale's ends, a row's height. */
const PUSH = { alike: 94, above: 142, left: 158, right: 348, head: 28, row: 21 } as const;

/** The scale's ends round the pushes, on half stars, and its step. */
function scaleOf(places: readonly number[]): { low: number; high: number; step: number } {
  const low = Math.floor(2 * (Math.min(...places) - 0.1)) / 2;
  const high = Math.ceil(2 * (Math.max(...places) + 0.1)) / 2;
  return { low, high, step: high - low > 2 ? 1 : 0.5 };
}

/** From the reader's mean to the guess: each viewer's push as a bar that begins where the one before it ended. */
export function PushView({ table, said }: { table: Table; said: Guess }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const w = (key: string) => t(`experiments.recommender.${key}`);
  const n = (value: number, digits: number) => formatNumber(value, digits, locale);
  const places = said.voices.reduce((so, voice) => [...so, so[so.length - 1] + voice.push], [said.mean]);
  const { low, high, step } = scaleOf(places);
  const across = (value: number) => PUSH.left + ((PUSH.right - PUSH.left) * (value - low)) / (high - low);
  const top = (i: number) => PUSH.head + PUSH.row * i;
  const last = said.voices.length + 1;
  const foot = top(last + 1) + 2;
  const ticks = Array.from({ length: Math.floor((high - low) / step + 0.001) + 1 }, (_, i) => low + step * i);
  const end = places[places.length - 1];
  return (
    <svg
      viewBox={`0 0 ${WIDTH} ${foot + 22}`}
      role="img"
      aria-label={t("experiments.recommender.view_pushes", { mean: n(said.mean, 1), guess: n(end, 1) })}
      className={`select-none ${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {ticks.map((tick) => (
        <g key={tick}>
          <line x1={across(tick)} x2={across(tick)} y1={18} y2={foot} stroke="currentColor" strokeOpacity={0.2} />
          <text x={across(tick)} y={foot + 14} textAnchor="middle" fontSize={10} className="fill-current tabular-nums">
            {n(tick, step === 1 && Number.isInteger(low) ? 0 : 1)}
          </text>
        </g>
      ))}
      <g fontSize={10} textAnchor="end" className="fill-current">
        <text x={PUSH.alike} y={18}>
          {w("alike")}
        </text>
        <text x={PUSH.above} y={18}>
          {w("films.western")}
        </text>
      </g>
      <g fontSize={11.5} fill="var(--text-primary)" className="tabular-nums">
        <text x={COL.name} y={top(0) + 14}>
          {w("pushes.mean")}
        </text>
        <text x={PUSH.above} y={top(0) + 14} textAnchor="end">
          {n(said.mean, 2)}
        </text>
        {said.voices.map((voice, i) => (
          <g key={NAMES[table][i]}>
            <text x={COL.name} y={top(i + 1) + 14}>
              {NAMES[table][i]}
            </text>
            <text x={PUSH.alike} y={top(i + 1) + 14} textAnchor="end">
              {signed(voice.likeness, 2, locale)}
            </text>
            <text x={PUSH.above} y={top(i + 1) + 14} textAnchor="end">
              {signed(voice.above, 1, locale)}
            </text>
          </g>
        ))}
        <text x={COL.name} y={top(last) + 14} className="font-semibold">
          {w("pushes.guess")}
        </text>
        <text x={PUSH.above} y={top(last) + 14} textAnchor="end" className="font-semibold">
          {n(end, 2)}
        </text>
      </g>
      <circle cx={across(said.mean)} cy={top(0) + 10} r={4.5} fill="var(--text-primary)" />
      {said.voices.map((voice, i) => (
        <g key={NAMES[table][i]}>
          <line
            x1={across(places[i])}
            x2={across(places[i])}
            y1={top(i) + 10}
            y2={top(i + 1) + 10}
            stroke="currentColor"
            strokeOpacity={0.6}
          />
          <rect
            x={across(Math.min(places[i], places[i + 1]))}
            y={top(i + 1) + 6}
            width={Math.abs(across(places[i + 1]) - across(places[i]))}
            height={8}
            fill={hue(voice.likeness < 0 ? OPPOSITE_HUE : ALIKE_HUE)}
          />
        </g>
      ))}
      <line
        x1={across(end)}
        x2={across(end)}
        y1={top(last - 1) + 10}
        y2={top(last) + 10}
        stroke="currentColor"
        strokeOpacity={0.6}
      />
      <circle cx={across(end)} cy={top(last) + 10} r={4.5} fill={hue(GUESS_HUE)} />
    </svg>
  );
}
