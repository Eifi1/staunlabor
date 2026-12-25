/**
 * The text below the knots' play: `KnotsModel`, `KnotsComputed`, `KnotsTrick`.
 *
 * Apart from `knots-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `knots-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { TwistsView } from "./knots-views";

/** The page's words, and a symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.knots.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.knots.${key}`), symbol };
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

export function KnotsModel() {
  const { p, symbol } = useWords();
  const mu = symbol(String.raw`\mu`, "mu");
  const wrap = symbol(String.raw`\Phi`, "Phi", "rad");
  const pulled = symbol("F_0", "F0", "N");
  return (
    <>
      <p>{p("model.friction")}</p>
      <Equation
        tex={String.raw`F = F_0\,e^{-\mu\Phi}`}
        reads={p("model.wrap")}
        symbols={[symbol("F", "F", "N"), pulled, mu, wrap]}
      />
      <p>{p("model.wrap_numbers")}</p>
      <Linked text={p("model.to_capstan")} exhibit="capstan" />
      <p>{p("model.squeeze")}</p>
      <Equation
        tex={String.raw`\begin{aligned} F_0 &= M\,(e^{\mu\Phi/2} + 2\mu) \\ F_4 &= M\,(e^{-\mu\Phi/2} - 2\mu) \end{aligned}`}
        reads={p("model.both_ends")}
        symbols={[pulled, symbol("F_4", "F4", "N"), symbol("M", "M", "N"), mu, wrap]}
      />
      <p>{p("model.scale")}</p>
      <Equation tex={String.raw`2\mu\,e^{\mu\Phi/2} \ge 1`} reads={p("model.hold")} symbols={[mu, wrap]} />
      <p>{p("model.hold_numbers")}</p>
      <p>{p("model.measured")}</p>
      <p>{p("model.spill")}</p>
      <p>{p("model.closed")}</p>
      <p>{p("model.proof")}</p>
      <Linked text={p("model.to_mobius")} exhibit="mobius" />
    </>
  );
}

export function KnotsComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.halving")}</p>
      <p>{p("computed.angles")}</p>
      <Equation
        tex={String.raw`a + b + c = 3k`}
        reads={p("computed.colours")}
        symbols={[symbol("a, b, c", "abc"), symbol("k", "k")]}
      />
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function KnotsTrick() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("sweet.bent")}</p>
      <p>{p("sweet.twist")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TwistsView />
        <figcaption className="text-center text-caption text-muted">{p("sweet.caption")}</figcaption>
      </figure>
      <Equation
        tex={String.raw`\tau = 1 - \left(\frac{q_1 + \dots + q_6}{6}\right)^{2}`}
        reads={p("sweet.tau")}
        symbols={[symbol(String.raw`\tau`, "tau"), symbol("q_1, …, q_6", "q")]}
      />
      <p>{p("sweet.measured")}</p>
    </>
  );
}
