/**
 * The text below the play of the page on what makes a cake rise: `BakingpowderModel`, `BakingpowderComputed`,
 * `BakingpowderTrick`.
 *
 * Apart from `bakingpowder-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `bakingpowder-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { GasView } from "./bakingpowder-views";
import { exhibitEntry, type Exhibit } from "./exhibits";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.bakingpowder.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.bakingpowder.${key}`), symbol };
}

function ExhibitLink({ to }: { to: Exhibit }) {
  const { t } = useTranslation();
  return <TextLink href={exhibitEntry(to).path}>{t(`experiments.exhibits.${to}.title`)}</TextLink>;
}

export function BakingpowderModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \mathrm{NaHCO_3} + \mathrm{H^+} \rightarrow \\ \mathrm{Na^+} + \mathrm{CO_2} + \mathrm{H_2O} \end{gathered}`}
        reads={p("model.reaction")}
        symbols={[
          symbol(String.raw`\mathrm{NaHCO_3}`, "soda"),
          symbol(String.raw`\mathrm{H^+}`, "acid"),
          symbol(String.raw`\mathrm{Na^+}`, "sodium"),
          symbol(String.raw`\mathrm{CO_2}`, "co2"),
          symbol(String.raw`\mathrm{H_2O}`, "water"),
        ]}
      />
      <Equation
        tex={String.raw`n = \frac{w\,m}{M}`}
        reads={p("model.amount")}
        symbols={[symbol("n", "n", "mol"), symbol("w", "w"), symbol("m", "m", "g"), symbol("M", "M", "g/mol")]}
      />
      <p>{p("model.kinds")}</p>
      <Equation
        tex={String.raw`V = \frac{n\,R\,T}{p - p_\mathrm{w}(T)}`}
        reads={p("model.steam")}
        symbols={[
          symbol("V", "V", "m³"),
          symbol("n", "nall", "mol"),
          symbol("R", "R", "J/(mol·K)"),
          symbol("T", "T", "K"),
          symbol("p", "p", "Pa"),
          symbol(String.raw`p_\mathrm{w}`, "pw", "Pa"),
        ]}
      />
      <p>{p("model.numbers")}</p>
      <p>{p("model.sets")}</p>
      <Equation
        tex={String.raw`\frac{V_\mathrm{k}}{V_\mathrm{h}} = \frac{T_\mathrm{k}}{T_\mathrm{h}}\cdot\frac{p - p_\mathrm{w}(T_\mathrm{h})}{p - p_\mathrm{w}(T_\mathrm{k})}`}
        reads={p("model.falls")}
        symbols={[
          symbol(String.raw`V_\mathrm{h}`, "Vh", "m³"),
          symbol(String.raw`V_\mathrm{k}`, "Vk", "m³"),
          symbol(String.raw`T_\mathrm{h}`, "Th", "K"),
          symbol(String.raw`T_\mathrm{k}`, "Tk", "K"),
          symbol("p", "p", "Pa"),
          symbol(String.raw`p_\mathrm{w}`, "pw", "Pa"),
        ]}
      />
      <p>{p("model.real")}</p>
      <p>{p("model.history")}</p>
      <p>
        {p("model.more")} <ExhibitLink to="yeast" />, <ExhibitLink to="popcorn" />, <ExhibitLink to="soda" />
      </p>
    </>
  );
}

export function BakingpowderComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.source")}</p>
      <Equation
        tex={String.raw`\begin{gathered} n(T) = \frac{w\,m}{M}\,\bigl[k\,(1-e) + (1-k)\,s\bigr] \\[4pt] s = \frac{T - 60\,^\circ\mathrm{C}}{20\ \mathrm{K}}, \quad 0 \le s \le 1 \end{gathered}`}
        reads={p("computed.release")}
        symbols={[
          symbol("n(T)", "nT", "mol"),
          symbol("w", "w"),
          symbol("m", "m", "g"),
          symbol("M", "M", "g/mol"),
          symbol("k", "k"),
          symbol("e", "e"),
          symbol("s", "s"),
          symbol("T", "Thot", "°C"),
        ]}
      />
      <Equation
        tex={String.raw`\ln\frac{p_\mathrm{w}}{p_\mathrm{c}} = \frac{T_\mathrm{c}}{T}\sum_{i=1}^{6} a_i\Bigl(1 - \frac{T}{T_\mathrm{c}}\Bigr)^{n_i}`}
        reads={p("computed.curve")}
        symbols={[
          symbol(String.raw`p_\mathrm{w}`, "pw", "Pa"),
          symbol(String.raw`p_\mathrm{c}`, "pc", "Pa"),
          symbol("T", "T", "K"),
          symbol(String.raw`T_\mathrm{c}`, "Tc", "K"),
          symbol("a_i", "ai"),
          symbol("n_i", "ni"),
        ]}
      />
      <p>{p("computed.batter")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function BakingpowderTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.borrowed")}</p>
      <p>{p("sweet.numbers")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
        <GasView />
        <figcaption className="text-center text-caption text-muted">{p("gas.caption")}</figcaption>
      </figure>
      <p>{p("sweet.returned")}</p>
    </>
  );
}
