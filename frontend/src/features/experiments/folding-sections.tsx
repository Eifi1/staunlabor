/**
 * The text below the play of the thread that folds itself: `FoldingModel`, `FoldingComputed`, `FoldingTrick`.
 *
 * Apart from `folding-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `folding-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { WarmthChart } from "./folding-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.folding.symbols.${key}`),
    unit,
  });
  return { t, p: (key: string) => t(`experiments.folding.${key}`), symbol };
}

export function FoldingModel() {
  const { t, p, symbol } = useWords();
  const links = [
    ["codon", "to_codon"],
    ["polymer", "to_polymer"],
    ["salesman", "to_salesman"],
    ["descent", "to_descent"],
  ] as const;
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation tex="E = -K" reads={p("model.energy")} symbols={[symbol("E", "E"), symbol("K", "K")]} />
      <Equation
        tex={String.raw`p = \begin{cases} 1 & \Delta K \ge 0 \\ e^{\Delta K/T} & \Delta K < 0 \end{cases}`}
        reads={p("model.metropolis")}
        symbols={[symbol("p", "p"), symbol(String.raw`\Delta K`, "dK"), symbol("T", "T")]}
      />
      <p>{p("model.warm")}</p>
      <Equation
        tex={String.raw`P = \frac{W_m\,e^{m/T}}{\sum_{K=0}^{m} W_K\,e^{K/T}}`}
        reads={p("model.boltzmann")}
        symbols={[symbol("P", "P"), symbol("W_K", "W"), symbol("m", "m"), symbol("T", "T")]}
      />
      <Equation
        tex={String.raw`\begin{gathered} N = 3^{2n} \\ t = N\,\tau \end{gathered}`}
        reads={p("model.levinthal")}
        symbols={[symbol("N", "N"), symbol("n", "n"), symbol("t", "t", "s"), symbol(String.raw`\tau`, "tau", "s")]}
      />
      <p>{p("model.history")}</p>
      {links.map(([exhibit, key]) => (
        <p key={exhibit}>
          {p(`model.${key}`)}{" "}
          <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
        </p>
      ))}
    </>
  );
}

export function FoldingComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.steps")}</p>
      <p>{p("computed.count")}</p>
      <Equation
        tex={String.raw`N_\mathrm{F} = \frac{c - 4}{8} + 1`}
        reads={p("computed.walks")}
        symbols={[symbol(String.raw`N_\mathrm{F}`, "NF"), symbol("c", "c")]}
      />
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function FoldingTrick({ temperature }: { temperature: number }) {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.pull")}</p>
      <p>{p("sweet.numbers")}</p>
      <p>{p("sweet.warm")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <WarmthChart temperature={temperature} />
        <figcaption className="text-center text-caption text-muted">{p("warmth.caption")}</figcaption>
      </figure>
      <p>{p("sweet.real")}</p>
    </>
  );
}
