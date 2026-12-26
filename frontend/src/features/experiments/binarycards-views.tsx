/**
 * The drawings of the page of the cards that know your number: `CardsView`, `SumView`, `PatternView`.
 *
 * Apart from `binarycards-page.tsx` (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `binarycards-sections.tsx` the text below it. Every number on a card is the port's (`simulate/binarycards.ts`).
 */

import { Fragment, useState, type KeyboardEvent, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useChartHue } from "@/shared/state/palette-store";
import { card, firsts } from "./simulate/binarycards";
import { STAGE, VIEW_FRAME } from "./stage";

const TOLD_HUE = 0;
const NUMBER_HUE = 1;
const WRONG_HUE = 3;

/** Two cards side by side, eight numbers in a row: 32 numbers make four rows. */
const DECK = { width: 360, margin: 6, gap: 8, card: 170, head: 24, row: 18, foot: 5, columns: 8 } as const;
const CELL = (DECK.card - 10) / DECK.columns;

/** `:focus-visible`: the ring is for the keyboard, not for a tap. Where the browser does not know the word, it shows. */
function keyboardFocus(element: Element): boolean {
  try {
    return element.matches(":focus-visible");
  } catch {
    return true;
  }
}

interface Place {
  x: number;
  y: number;
  tall: number;
}

/** A card one can tap, or, with nothing to do on a tap, just a card. */
function Tappable({
  label,
  numbers,
  pressed,
  place,
  onTap,
  children,
}: {
  label: string;
  /** What stands on the card: a button hides its contents from a screen reader. */
  numbers: string;
  pressed: boolean;
  place: Place;
  onTap?: () => void;
  children: ReactNode;
}) {
  const [focused, setFocused] = useState(false);
  if (!onTap) return <g>{children}</g>;
  const keys = (e: KeyboardEvent) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault();
    onTap();
  };
  return (
    <g
      role="button"
      tabIndex={0}
      aria-pressed={pressed}
      aria-label={label}
      aria-description={numbers}
      className="cursor-pointer outline-none"
      onClick={onTap}
      onKeyDown={keys}
      onFocus={(e) => setFocused(keyboardFocus(e.currentTarget))}
      onBlur={() => setFocused(false)}
    >
      {children}
      {focused && (
        <rect
          x={place.x - 3}
          y={place.y - 3}
          width={DECK.card + 6}
          height={place.tall + 6}
          rx={9}
          fill="none"
          stroke="currentColor"
          strokeDasharray="4 3"
        />
      )}
    </g>
  );
}

/** One card: its name, what is said of it, and its numbers, the one looked for in a ring. */
function Card({ first, cards, told, wrong, number, place, says }: CardProps) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { x, y, tall } = place;
  const edge = wrong ? hue(WRONG_HUE) : told ? hue(TOLD_HUE) : "currentColor";
  return (
    <>
      <rect x={x} y={y} width={DECK.card} height={tall} rx={7} fill="var(--bg-surface)" />
      <rect
        x={x}
        y={y}
        width={DECK.card}
        height={tall}
        rx={7}
        fill={told ? hue(TOLD_HUE) : "none"}
        fillOpacity={0.18}
        stroke={edge}
        strokeOpacity={told || wrong ? 1 : 0.45}
        strokeWidth={told || wrong ? 2.5 : 1}
        strokeDasharray={wrong ? "6 4" : undefined}
      />
      <text x={x + 8} y={y + 16} fontSize={12}>
        {t("experiments.binarycards.view.card", { first: String(first) })}
      </text>
      <text x={x + DECK.card - 8} y={y + 16} fontSize={12} fontWeight={700} textAnchor="end">
        {says}
      </text>
      {card(first, cards).map((n, i) => {
        const cx = x + 5 + CELL * ((i % DECK.columns) + 0.5);
        const top = y + DECK.head + DECK.row * Math.floor(i / DECK.columns);
        return (
          <Fragment key={n}>
            {n === number && (
              <rect
                x={cx - CELL / 2 + 0.5}
                y={top}
                width={CELL - 1}
                height={DECK.row - 1}
                rx={4}
                fill="none"
                stroke={hue(NUMBER_HUE)}
                strokeWidth={2}
              />
            )}
            <text x={cx} y={top + 13} fontSize={13} fontWeight={n === number ? 700 : 400} textAnchor="middle">
              {n}
            </text>
          </Fragment>
        );
      })}
    </>
  );
}

interface CardProps {
  first: number;
  cards: number;
  told: boolean;
  wrong: boolean;
  number: number | null;
  place: Place;
  says: string;
}

/**
 * The cards, the smallest first number first. `told` are the first numbers of the cards said to hold the number, `number` is ringed on
 * every card it stands on, `slip` the card told wrongly (0: none). With `onTap` every card is a button.
 */
export function CardsView({
  cards,
  told,
  number,
  slip = 0,
  onTap,
}: {
  cards: number;
  told: readonly number[];
  number: number | null;
  slip?: number;
  onTap?: (first: number) => void;
}) {
  const { t } = useTranslation();
  const v = (key: string) => t(`experiments.binarycards.view.${key}`);
  const tall = DECK.head + DECK.row * Math.ceil(2 ** (cards - 1) / DECK.columns) + DECK.foot;
  const rows = Math.ceil(cards / 2);
  const height = 2 * DECK.margin + rows * tall + (rows - 1) * DECK.gap;
  return (
    <svg
      viewBox={`0 0 ${DECK.width} ${height}`}
      role={onTap ? "group" : "img"}
      aria-label={t("experiments.binarycards.view_cards")}
      className={`${VIEW_FRAME} ${STAGE.wide} select-none`}
    >
      <g className="fill-current">
        {firsts(cards).map((first, i) => {
          const yes = told.includes(first);
          const wrong = first === slip;
          const place = {
            x: DECK.margin + (i % 2) * (DECK.card + DECK.gap),
            y: DECK.margin + Math.floor(i / 2) * (tall + DECK.gap),
            tall,
          };
          // While the reader is still tapping, a card not tapped is not yet a no.
          const says = wrong ? v(yes ? "wrong_yes" : "wrong_no") : yes ? v("yes") : number === null ? "" : v("no");
          return (
            <Tappable
              key={first}
              label={t("experiments.binarycards.view.card", { first: String(first) })}
              numbers={card(first, cards).join(", ")}
              pressed={yes}
              place={place}
              onTap={onTap && (() => onTap(first))}
            >
              <Card first={first} cards={cards} told={yes} wrong={wrong} number={number} place={place} says={says} />
            </Tappable>
          );
        })}
      </g>
    </svg>
  );
}

/** The sum's frame: the line in words, the bar, its axis, and the row of ones and noughts under the first numbers. */
const SUM = {
  width: 360,
  height: 146,
  left: 16,
  right: 344,
  words: 24,
  bar: 38,
  tall: 20,
  axis: 74,
  table: 106,
} as const;

/**
 * The first numbers told, laid end to end from the largest down, and below them a one or a nought for every card. `told` is null while
 * the sum is still a secret; `number` marks the number thought of, where it is known.
 */
export function SumView({
  cards,
  told,
  number,
}: {
  cards: number;
  told: readonly number[] | null;
  number: number | null;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const falling = firsts(cards).reverse();
  const largest = 2 ** cards - 1;
  const x = (n: number) => SUM.left + ((SUM.right - SUM.left) * n) / largest;
  const parts = falling.filter((first) => told?.includes(first));
  const starts = parts.map((_, i) => parts.slice(0, i).reduce((total, n) => total + n, 0));
  const found = parts.reduce((total, n) => total + n, 0);
  const words = told === null ? "?" : parts.length > 1 ? `${parts.join(" + ")} = ${found}` : String(found);
  // An end's label gives way to the number's own where the two would touch.
  const ends = [0, largest].filter((n) => number === null || Math.abs(x(n) - x(number)) > 20);
  const column = (i: number) => SUM.width / 2 + (i - (cards - 1) / 2) * 44;
  return (
    <svg
      viewBox={`0 0 ${SUM.width} ${SUM.height}`}
      role="img"
      aria-label={t("experiments.binarycards.view_sum")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g className="fill-current" textAnchor="middle" fontSize={13}>
        <text x={SUM.width / 2} y={SUM.words} fontSize={17} fontWeight={700} data-testid="sum">
          {words}
        </text>
        {parts.map((first, i) => (
          <rect
            key={first}
            x={x(starts[i])}
            y={SUM.bar}
            width={x(first) - x(0)}
            height={SUM.tall}
            fill={hue(TOLD_HUE)}
            fillOpacity={0.45}
            stroke="currentColor"
          />
        ))}
        <line x1={x(0)} y1={SUM.bar + SUM.tall} x2={x(largest)} y2={SUM.bar + SUM.tall} stroke="currentColor" />
        {ends.map((n) => (
          <text key={n} x={x(n)} y={SUM.axis}>
            {n}
          </text>
        ))}
        {number !== null && (
          <g data-testid="true-number">
            <line
              x1={x(number)}
              y1={SUM.bar - 5}
              x2={x(number)}
              y2={SUM.bar + SUM.tall + 4}
              stroke={hue(NUMBER_HUE)}
              strokeWidth={3}
            />
            <text x={x(number)} y={SUM.axis} fontWeight={700}>
              {number}
            </text>
          </g>
        )}
        {falling.map((first, i) => (
          <Fragment key={first}>
            <text x={column(i)} y={SUM.table}>
              {first}
            </text>
            <text x={column(i)} y={SUM.table + 24} fontSize={19} fontWeight={700}>
              {told === null ? "?" : told.includes(first) ? 1 : 0}
            </text>
          </Fragment>
        ))}
        <line
          x1={column(0) - 16}
          y1={SUM.table + 5}
          x2={column(cards - 1) + 16}
          y2={SUM.table + 5}
          stroke="currentColor"
          strokeOpacity={0.4}
        />
      </g>
    </svg>
  );
}

/** The trick's frame: a row for every one of the six cards, a column for every number from 0 to 63. */
const PATTERN = { width: 360, height: 182, left: 32, top: 24, row: 22, column: 5, cards: 6, marked: 37 } as const;

/** Six cards as six rows: filled where the column's number stands on the card. No two columns are alike; one is framed. */
export function PatternView() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const x = (n: number) => PATTERN.left + n * PATTERN.column;
  const foot = PATTERN.top + PATTERN.cards * PATTERN.row;
  return (
    <svg
      viewBox={`0 0 ${PATTERN.width} ${PATTERN.height}`}
      role="img"
      aria-label={t("experiments.binarycards.view_pattern")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <g className="fill-current" fontSize={12}>
        {firsts(PATTERN.cards)
          .reverse()
          .map((first, row) => {
            const top = PATTERN.top + row * PATTERN.row;
            return (
              <Fragment key={first}>
                <text x={PATTERN.left - 7} y={top + 15} textAnchor="end">
                  {first}
                </text>
                <rect
                  x={x(0)}
                  y={top + 2}
                  width={x(64) - x(0)}
                  height={PATTERN.row - 4}
                  fill="currentColor"
                  fillOpacity={0.1}
                />
                {card(first, PATTERN.cards).map((n) => (
                  <rect
                    key={n}
                    x={x(n)}
                    y={top + 2}
                    width={PATTERN.column}
                    height={PATTERN.row - 4}
                    fill={hue(TOLD_HUE)}
                  />
                ))}
              </Fragment>
            );
          })}
        <rect
          x={x(PATTERN.marked) - 1}
          y={PATTERN.top - 2}
          width={PATTERN.column + 2}
          height={foot - PATTERN.top + 4}
          fill="none"
          stroke={hue(NUMBER_HUE)}
          strokeWidth={2}
        />
        <text x={x(PATTERN.marked + 0.5)} y={PATTERN.top - 7} fontSize={13} fontWeight={700} textAnchor="middle">
          {PATTERN.marked}
        </text>
        {[0, 16, 32, 48, 63].map((n) => (
          <text key={n} x={x(n + 0.5)} y={foot + 16} textAnchor="middle">
            {n}
          </text>
        ))}
      </g>
    </svg>
  );
}
