/**
 * The text below the glasses' play: `NoglareModel`, `NoglareComputed`, `NoglareTrick`.
 *
 * Apart from `noglare-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `noglare-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { ThicknessChart } from "./noglare-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.noglare.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.noglare.${key}`), symbol };
}

export function NoglareModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`r = \frac{n_1 - n_2}{n_1 + n_2}, \qquad R = r^2`}
        reads={p("model.boundary")}
        symbols={[symbol("r", "r"), symbol("n_1", "n1"), symbol("n_2", "n2"), symbol("R", "R")]}
      />
      <p>{p("model.layer_intro")}</p>
      <Equation
        tex={String.raw`2\,n\,d = \frac{\lambda}{2} \ \Rightarrow\ d = \frac{\lambda}{4n}`}
        reads={p("model.quarter")}
        symbols={[symbol("n", "n"), symbol("d", "d", "nm"), symbol(String.raw`\lambda`, "lambda", "nm")]}
      />
      <Equation
        tex={String.raw`R_{1/4} = \left(\frac{n_\text{g} - n^2}{n_\text{g} + n^2}\right)^2`}
        reads={p("model.left")}
        symbols={[symbol(String.raw`R_{1/4}`, "Rq"), symbol(String.raw`n_\text{g}`, "ng"), symbol("n", "n")]}
      />
      <Equation
        tex={String.raw`n_\text{b} = \sqrt{n_\text{g}}`}
        reads={p("model.ideal")}
        symbols={[symbol(String.raw`n_\text{b}`, "nb"), symbol(String.raw`n_\text{g}`, "ng")]}
      />
      <p>{p("model.dense")}</p>
      <p>{p("model.colour")}</p>
    </>
  );
}

export function NoglareComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered} r = \frac{a + b\,e^{2i\delta}}{1 + a\,b\,e^{2i\delta}} \\[4pt] \delta = \frac{2\pi\,n\,d}{\lambda} \end{gathered}`}
        reads={p("computed.sum")}
        symbols={[
          symbol("r", "rall"),
          symbol("a", "a"),
          symbol("b", "b"),
          symbol(String.raw`\delta`, "delta", "rad"),
          symbol("n", "n"),
          symbol("d", "d", "nm"),
          symbol(String.raw`\lambda`, "lambda", "nm"),
        ]}
      />
      <Equation
        tex={String.raw`R_\text{day} = \frac{\sum_\lambda S\,\bar y\,|r|^2}{\sum_\lambda S\,\bar y}`}
        reads={p("computed.day")}
        symbols={[
          symbol(String.raw`R_\text{day}`, "Rday"),
          symbol("S", "S"),
          symbol(String.raw`\bar y`, "ybar"),
          symbol("r", "rall"),
          symbol(String.raw`\lambda`, "lambda", "nm"),
        ]}
      />
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function NoglareTrick() {
  const { p } = useWords();
  const { t } = useTranslation();
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-2">
        <ThicknessChart />
        <figcaption className="text-center text-caption text-muted">{p("sweet.caption")}</figcaption>
      </figure>
      <p>{p("sweet.energy")}</p>
      <p>{p("sweet.today")}</p>
      <p>{p("sweet.history")}</p>
      <ul className="list-disc space-y-1 pl-5">
        {(["rings", "silence", "polarizer"] as const).map((exhibit) => (
          <li key={exhibit}>
            {p(`links.${exhibit}`)}{" "}
            <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
          </li>
        ))}
      </ul>
    </>
  );
}
