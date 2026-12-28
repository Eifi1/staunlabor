/**
 * The text below the play of the columns nobody carved: `BasaltcolumnsModel`, `BasaltcolumnsComputed`, `BasaltcolumnsTrick`.
 *
 * Apart from `basaltcolumns-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `basaltcolumns-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.basaltcolumns.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.basaltcolumns.${key}`), symbol };
}

/** A paragraph that ends in a link to another exhibit. */
function Linked({ text, exhibit }: { text: string; exhibit: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  );
}

export function BasaltcolumnsModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.tension")}</p>
      <p>{p("model.tee")}</p>
      <Equation
        tex={String.raw`\begin{gathered} V - E + F = 0 \\ 3V = 2E \\ \bar n = \frac{2E}{F} = 6 \end{gathered}`}
        reads={p("model.euler")}
        symbols={[symbol("V", "V"), symbol("E", "E"), symbol("F", "F"), symbol(String.raw`\bar n`, "n")]}
      />
      <Equation
        tex={String.raw`\bar e = 2\,(3 - t)`}
        reads={p("model.corners")}
        symbols={[symbol(String.raw`\bar e`, "e"), symbol("t", "t")]}
      />
      <p>{p("model.climb")}</p>
      <p>{p("model.width")}</p>
      <Equation
        tex={String.raw`v = \frac{\mathrm{Pe}\,\kappa}{b/2}`}
        reads={p("model.speed")}
        symbols={[
          symbol("v", "v", "m/s"),
          symbol(String.raw`\mathrm{Pe}`, "Pe"),
          symbol(String.raw`\kappa`, "kappa", "m²/s"),
          symbol("b", "b", "m"),
        ]}
      />
      <p>{p("model.kilauea")}</p>
      <p>{p("model.starch")}</p>
      <Linked text={p("model.link_voronoi")} exhibit="voronoi" />
    </>
  );
}

export function BasaltcolumnsComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.start")}</p>
      <Equation
        tex={String.raw`\begin{aligned} \Delta x = 0.005\,\Bigl( & u_1 + u_2 + u_3 \\ & {} - \tfrac{1}{2}\sum_i (A_i - 1)\,\nabla A_i \Bigr) \end{aligned}`}
        reads={p("computed.drift")}
        symbols={[
          symbol(String.raw`\Delta x`, "dx"),
          symbol(String.raw`u_1,\,u_2,\,u_3`, "u"),
          symbol("A_i", "Ai"),
          symbol(String.raw`\nabla A_i`, "grad"),
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} h = 0.14\,w\,k \\ w = \frac{b}{2}\sqrt{\frac{2\pi}{3\sqrt3}} \end{gathered}`}
        reads={p("computed.height")}
        symbols={[symbol("h", "h", "m"), symbol("k", "k"), symbol("w", "w", "m"), symbol("b", "b", "m")]}
      />
      <p>{p("computed.ours")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function BasaltcolumnsTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <p>{p("sweet.count")}</p>
      <p>{p("sweet.real")}</p>
      <Linked text={p("sweet.link_honeycomb")} exhibit="honeycomb" />
    </>
  );
}
