/**
 * The text below the dice exhibit's play: `DiceModel`, `DiceComputed`, `DiceTrick`.
 *
 * Apart from `dice-page.tsx` since the size limits (Marcel, 2026-12-11): the page
 * holds the state and the play, `dice-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { useChartHue } from "@/shared/state/palette-store";
import { Figures } from "@/shared/ui/widget";
import { THEM_HUE, YOU_HUE } from "./dice-views";
import { FACES, NAMES, average, odds, type Die } from "./simulate/dice";
import { VIEW_FRAME } from "./stage";

/** The 6 × 6 grid of the trick: a cell's size and the headers' room. */
const GRID = { cell: 26, head: 24 } as const;

export function DiceModel() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.dice.symbols.${key}`);
  const chanceSymbol = { tex: "P(X > Y)", meaning: s("chance"), unit: "1" };
  const diceSymbol = { tex: "A, B, C, D", meaning: s("dice") };
  return (
    <>
      <p>{t("experiments.dice.model.intro")}</p>
      <Equation
        tex={String.raw`P(X > Y) = \frac{1}{36} \sum_{i=1}^{6} \sum_{j=1}^{6} \bigl[\, x_i > y_j \,\bigr]`}
        reads={t("experiments.dice.model.count")}
        symbols={[
          chanceSymbol,
          { tex: "x_i", meaning: s("x"), unit: "1" },
          { tex: "y_j", meaning: s("y"), unit: "1" },
          { tex: String.raw`[\,\cdot\,]`, meaning: s("bracket"), unit: "1" },
        ]}
      />
      <Equation
        tex={String.raw`\begin{aligned} P(A > B) &= \tfrac{4}{6} \cdot 1 = \tfrac{2}{3} \\ P(B > C) &= 1 \cdot \tfrac{4}{6} = \tfrac{2}{3} \\ P(C > D) &= \tfrac{2}{6} + \tfrac{4}{6} \cdot \tfrac{3}{6} = \tfrac{2}{3} \\ P(D > A) &= \tfrac{3}{6} + \tfrac{3}{6} \cdot \tfrac{2}{6} = \tfrac{2}{3} \end{aligned}`}
        reads={t("experiments.dice.model.circle")}
        symbols={[chanceSymbol, diceSymbol]}
      />
      <Equation
        tex={String.raw`\begin{aligned} P(C > A) &= \tfrac{2}{6} + \tfrac{4}{6} \cdot \tfrac{2}{6} = \tfrac{5}{9} \\ P(B > D) &= \tfrac{3}{6} = \tfrac{1}{2} \end{aligned}`}
        reads={t("experiments.dice.model.across")}
        symbols={[chanceSymbol, diceSymbol]}
      />
      <p>{t("experiments.dice.model.level")}</p>
      <Equation
        tex={String.raw`\hat p_N = \frac{w_N}{N}, \qquad \sigma_N = \sqrt{\frac{p\,(1-p)}{N}}`}
        reads={t("experiments.dice.model.tally")}
        symbols={[
          { tex: String.raw`\hat p_N`, meaning: s("share"), unit: "1" },
          { tex: "w_N", meaning: s("wins"), unit: "1" },
          { tex: "N", meaning: s("games"), unit: "1" },
          { tex: "p", meaning: s("p"), unit: "1" },
          { tex: String.raw`\sigma_N`, meaning: s("sigma"), unit: "1" },
        ]}
      />
    </>
  );
}

export function DiceComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.dice.computed.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <p>{c("random")}</p>
      <Equation
        tex={String.raw`a = x_{\lfloor 6u \rfloor + 1}`}
        reads={c("face")}
        symbols={[
          { tex: "a", meaning: c("a"), unit: "1" },
          { tex: "u", meaning: c("u"), unit: "1" },
          { tex: "x_k", meaning: c("x"), unit: "1" },
        ]}
      />
      <p>{c("check")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

/** The 36 pairs of faces of the two dice, the reader's across the top and the
 *  opponent's down the side, each cell the colour of the pair's winner. */
function PairsGrid({ die, against }: { die: Die; against: Die }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const size = GRID.head + 6 * GRID.cell;
  return (
    <svg
      viewBox={`0 0 ${size + 4} ${size + 4}`}
      role="img"
      aria-label={t("experiments.dice.sweet.grid", { die, against })}
      className={`mx-auto max-w-xs select-none ${VIEW_FRAME}`}
    >
      {FACES[die].map((face, j) => (
        <text
          key={`c${j}`}
          x={GRID.head + (j + 0.5) * GRID.cell}
          y={GRID.head / 2 + 2}
          textAnchor="middle"
          dominantBaseline="central"
          fontSize={12}
          fill={hue(YOU_HUE)}
        >
          {face}
        </text>
      ))}
      {FACES[against].map((face, i) => (
        <g key={`r${i}`}>
          <text
            x={GRID.head / 2}
            y={GRID.head + (i + 0.5) * GRID.cell}
            textAnchor="middle"
            dominantBaseline="central"
            fontSize={12}
            fill={hue(THEM_HUE)}
          >
            {face}
          </text>
          {FACES[die].map((mine, j) => {
            const theirs = face > mine;
            return (
              <rect
                key={j}
                x={GRID.head + j * GRID.cell + 1.5}
                y={GRID.head + i * GRID.cell + 1.5}
                width={GRID.cell - 3}
                height={GRID.cell - 3}
                rx={3}
                fill={theirs ? hue(THEM_HUE) : "var(--bg-surface)"}
                fillOpacity={theirs ? 0.7 : 1}
                stroke={theirs ? hue(THEM_HUE) : hue(YOU_HUE)}
                strokeWidth={1}
                vectorEffect="non-scaling-stroke"
              />
            );
          })}
        </g>
      ))}
    </svg>
  );
}

export function DiceTrick({ die, against }: { die: Die; against: Die }) {
  const { t } = useTranslation();
  const o = odds(against, die);
  return (
    <>
      <p>{t("experiments.dice.sweet.circle")}</p>
      <p className="text-sm text-secondary">{t("experiments.dice.sweet.grid_hint")}</p>
      <PairsGrid die={die} against={against} />
      <p className="text-sm text-secondary">
        {t("experiments.dice.sweet.grid_count", { die, against, wins: o.wins, losses: o.losses })}
      </p>
      <Figures
        tiles={NAMES.map((name) => ({
          key: name,
          label: t("experiments.dice.sweet.average", { die: name }),
          value: average(name),
          digits: 2,
        }))}
      />
      <p>{t("experiments.dice.sweet.averages")}</p>
      <p>{t("experiments.dice.sweet.two")}</p>
    </>
  );
}
