/**
 * The text below the welded rail's play: `LongrailModel`, `LongrailComputed`, `LongrailTrick`.
 *
 * Apart from `longrail-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `longrail-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { BowChart } from "./longrail-views";
import { figures, type Track } from "./simulate/longrail";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.longrail.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.longrail.${key}`), symbol };
}

const ALPHA = String.raw`\alpha`;
const RISE = String.raw`\Delta T`;
const HALF = String.raw`\ell`;

export function LongrailModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`\Delta L = \alpha\,L\,\Delta T`}
        reads={p("model.growth")}
        symbols={[
          symbol(String.raw`\Delta L`, "dL", "m"),
          symbol(ALPHA, "alpha", "1/K"),
          symbol("L", "L", "m"),
          symbol(RISE, "dT", "K"),
        ]}
      />
      <p>{p("model.held")}</p>
      <Equation
        tex={String.raw`N = E\,A\,\alpha\,\Delta T`}
        reads={p("model.force")}
        symbols={[
          symbol("N", "N", "N"),
          symbol("E", "E", "Pa"),
          symbol("A", "A", "m²"),
          symbol(ALPHA, "alpha", "1/K"),
          symbol(RISE, "dT", "K"),
        ]}
      />
      <p>{p("model.length")}</p>
      <Equation
        tex={String.raw`b = \frac{N}{r}, \quad u = \frac{N^2}{2\,r\,E\,A}`}
        reads={p("model.ends")}
        symbols={[
          symbol("b", "b", "m"),
          symbol("u", "u", "m"),
          symbol("N", "N", "N"),
          symbol("r", "r", "N/m"),
          symbol("E", "E", "Pa"),
          symbol("A", "A", "m²"),
        ]}
      />
      <p>{p("model.example")}</p>
    </>
  );
}

export function LongrailComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned} P &= \frac{4\pi^2\,E\,I}{\ell^2} \\ v &= 0.00553\,\frac{p\,\ell^4}{E\,I} \end{aligned}`}
        reads={p("computed.shape")}
        symbols={[
          symbol("P", "P", "N"),
          symbol("v", "v", "m"),
          symbol("E", "E", "Pa"),
          symbol("I", "I", "m⁴"),
          symbol(HALF, "half", "m"),
          symbol("p", "p", "N/m"),
        ]}
      />
      <p>{p("computed.length")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \frac{D\,\ell}{E\,A} + \frac{D^2}{2\,r\,E\,A} \\ = 8.72 \cdot 10^{-5} \left(\frac{p}{E\,I}\right)^2 \ell^7 \\ \Delta T = \frac{P + D}{E\,A\,\alpha} \end{gathered}`}
        reads={p("computed.balance")}
        symbols={[
          symbol("D", "D", "N"),
          symbol("P", "P", "N"),
          symbol(HALF, "half", "m"),
          symbol("r", "r", "N/m"),
          symbol("p", "p", "N/m"),
          symbol("E", "E", "Pa"),
          symbol("A", "A", "m²"),
          symbol("I", "I", "m⁴"),
          symbol(ALPHA, "alpha", "1/K"),
          symbol(RISE, "dT", "K"),
        ]}
      />
      <p>{p("computed.search")}</p>
      <p>{p("computed.compared")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function LongrailTrick({ track }: { track: Track | null }) {
  const { p } = useWords();
  const { t } = useTranslation();
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <p>{p("sweet.why")}</p>
      {track && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <BowChart track={track} shown={figures(track)} />
          <figcaption className="text-center text-caption text-muted">{p("sweet.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.tamped")}</p>
      <p>{p("sweet.cold")}</p>
      <p>{p("sweet.bound")}</p>
      <p>
        {p("sweet.ruler")}{" "}
        <TextLink href={exhibitEntry("buckling").path}>{t("experiments.exhibits.buckling.title")}</TextLink>
      </p>
    </>
  );
}
