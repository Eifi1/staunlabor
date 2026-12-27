/**
 * The text below the play of a bag full of gas: `GasgeneratorModel`, `GasgeneratorComputed`, `GasgeneratorTrick`.
 *
 * Apart from `gasgenerator-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `gasgenerator-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { SizeChart } from "./gasgenerator-views";
import type { Generator } from "./simulate/gasgenerator";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.gasgenerator.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.gasgenerator.${key}`), symbol };
}

/** A sentence and the exhibit it leads to. */
function Linked({ text, to }: { text: string; to: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(to).path}>{t(`experiments.exhibits.${to}.title`)}</TextLink>
    </p>
  );
}

export function GasgeneratorTrick({ start }: { start: Generator | null }) {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.solid")}</p>
      <p>{p("sweet.small")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <SizeChart start={start} />
          <figcaption className="text-center text-caption text-muted">{p("chart.size_caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.today")}</p>
    </>
  );
}

export function GasgeneratorModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`2\,\mathrm{NaN_3} \to 2\,\mathrm{Na} + 3\,\mathrm{N_2}`}
        reads={p("model.reaction")}
        symbols={[
          symbol(String.raw`\mathrm{NaN_3}`, "NaN3"),
          symbol(String.raw`\mathrm{Na}`, "Na"),
          symbol(String.raw`\mathrm{N_2}`, "N2"),
        ]}
      />
      <p>{p("model.sodium")}</p>
      <Equation
        tex={String.raw`V = \nu\,\frac{m}{M}\,\frac{R\,T}{p_0}`}
        reads={p("model.volume")}
        symbols={[
          symbol("V", "V", "m³"),
          symbol(String.raw`\nu`, "nu"),
          symbol("m", "m", "g"),
          symbol("M", "M", "g/mol"),
          symbol("R", "R", "J/(mol·K)"),
          symbol("T", "T", "K"),
          symbol("p_0", "p0", "Pa"),
        ]}
      />
      <p>{p("model.warm")}</p>
      <Linked text={p("model.to_warm")} to="gasthermometer" />
      <Equation
        tex={String.raw`s = 1 - \left(1 - \frac{2\,r\,t}{d}\right)^{3}`}
        reads={p("model.burns")}
        symbols={[symbol("s", "s"), symbol("r", "r", "mm/s"), symbol("t", "t", "s"), symbol("d", "d", "mm")]}
      />
      <p>{p("model.pressure")}</p>
      <Linked text={p("model.to_airbag")} to="airbag" />
      <Equation
        tex={String.raw`\begin{aligned} \mathrm{CH_6N_4O_3} \to{}& 3\,\mathrm{H_2O} \\ &+ 2\,\mathrm{N_2} + \mathrm{C} \end{aligned}`}
        reads={p("model.later")}
        symbols={[
          symbol(String.raw`\mathrm{CH_6N_4O_3}`, "guanidine"),
          symbol(String.raw`\mathrm{H_2O}`, "H2O"),
          symbol(String.raw`\mathrm{N_2}`, "N2"),
          symbol(String.raw`\mathrm{C}`, "C"),
        ]}
      />
      <p>{p("model.toxic")}</p>
      <Linked text={p("model.to_powder")} to="bakingpowder" />
    </>
  );
}

export function GasgeneratorComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`t_\mathrm{v} = \frac{d}{2r}\left(1 - \sqrt[3]{1 - \frac{V_\mathrm{b}}{V}}\right)`}
        reads={p("computed.full")}
        symbols={[
          symbol(String.raw`t_\mathrm{v}`, "tv", "s"),
          symbol("d", "d", "mm"),
          symbol("r", "r", "mm/s"),
          symbol(String.raw`V_\mathrm{b}`, "Vb", "L"),
          symbol("V", "V", "L"),
        ]}
      />
      <p>{p("computed.clock")}</p>
      <p>{p("computed.short")}</p>
      <p>{p("computed.tank")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}
