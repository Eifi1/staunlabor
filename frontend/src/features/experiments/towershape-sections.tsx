/**
 * The text below the wind-drawn tower's play: `TowershapeModel`, `TowershapeComputed`, `TowershapeTrick`.
 *
 * Apart from `towershape-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `towershape-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { TrickView } from "./towershape-views";

const GAMMA = String.raw`\gamma`;

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.towershape.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.towershape.${key}`), symbol };
}

/** A sentence and the exhibit it leads to. */
function Linked({ text, exhibit }: { text: string; exhibit: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  );
}

export function TowershapeModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned} F &= \int_0^x 2\,p\,f(t)\,\mathrm{d}t \\ M &= \int_0^x (x - t)\,2\,p\,f(t)\,\mathrm{d}t \end{aligned}`}
        reads={p("model.wind")}
        symbols={[
          symbol("F", "F", "N"),
          symbol("M", "M", "N·m"),
          symbol("p", "p", "Pa"),
          symbol("f", "f", "m"),
          symbol("x", "x", "m"),
          symbol("t", "t", "m"),
        ]}
      />
      <p>{p("model.legs")}</p>
      <Equation
        tex={String.raw`D = F - M\,\frac{f'}{f}`}
        reads={p("model.trellis")}
        symbols={[
          symbol("D", "D", "N"),
          symbol("F", "F", "N"),
          symbol("M", "M", "N·m"),
          symbol("f", "f", "m"),
          symbol("f'", "slope"),
        ]}
      />
      <p>{p("model.straight")}</p>
      <Equation
        tex={String.raw`f(x) = A\,e^{\gamma x}, \qquad M = \frac{2\,p}{\gamma^2}\,f`}
        reads={p("model.curve")}
        symbols={[
          symbol("f", "f", "m"),
          symbol("A", "A", "m"),
          symbol(GAMMA, "gamma", "1/m"),
          symbol("x", "x", "m"),
          symbol("M", "M", "N·m"),
          symbol("p", "p", "Pa"),
        ]}
      />
      <p>{p("model.tip")}</p>
      <p>{p("model.real")}</p>
      <Linked text={p("model.truss")} exhibit="truss" />
    </>
  );
}

export function TowershapeComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.sums")}</p>
      <Equation
        tex={String.raw`f(x) = f_0 + (f_1 - f_0)\,\frac{e^{b x/H} - 1}{e^b - 1}`}
        reads={p("computed.own")}
        symbols={[
          symbol("f", "f", "m"),
          symbol("f_0", "f0", "m"),
          symbol("f_1", "f1", "m"),
          symbol("b", "b"),
          symbol("x", "x", "m"),
          symbol("H", "H", "m"),
        ]}
      />
      <p>{p("computed.table")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function TowershapeTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <p>{p("sweet.aim")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickView />
        <figcaption className="text-center text-caption text-muted">{p("trick.caption")}</figcaption>
      </figure>
      <p>{p("sweet.real")}</p>
      <p>{p("sweet.history")}</p>
      <Linked text={p("sweet.arch")} exhibit="arch" />
    </>
  );
}
