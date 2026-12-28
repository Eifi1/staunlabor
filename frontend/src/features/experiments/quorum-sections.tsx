/**
 * The text below the bacteria's play: `QuorumModel`, `QuorumComputed`, `QuorumTrick`.
 *
 * Apart from `quorum-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `quorum-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { TrickView } from "./quorum-views";

/** The page's words, an equation's symbol with its meaning and unit, and a link to another exhibit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.quorum.symbols.${key}`),
    unit,
  });
  const link = (exhibit: "firefly" | "laser") => (
    <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
  );
  return { p: (key: string) => t(`experiments.quorum.${key}`), symbol, link };
}

export function QuorumModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`\frac{\mathrm{d}x}{\mathrm{d}t} = a\,N\,\bigl(1 + b\,h(x)\bigr) - \gamma\,x`}
        reads={p("model.balance")}
        symbols={[
          symbol("x", "x", "nmol/l"),
          symbol("t", "t", "h"),
          symbol("a", "a", "nmol/(l·h)"),
          symbol("N", "N"),
          symbol("b", "b"),
          symbol("h", "h"),
          symbol(String.raw`\gamma`, "g", "1/h"),
        ]}
      />
      <Equation
        tex={String.raw`h(x) = \frac{x^n}{K^n + x^n}`}
        reads={p("model.switch")}
        symbols={[symbol("h", "h"), symbol("x", "x", "nmol/l"), symbol("K", "K", "nmol/l"), symbol("n", "n")]}
      />
      <p>{p("model.loop")}</p>
      <p>{p("model.memory")}</p>
      <p>{p("model.source")}</p>
    </>
  );
}

export function QuorumComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.steps")}</p>
      <Equation
        tex={String.raw`\begin{gathered} u = \left(\frac{x}{K}\right)^{n} \\ (1 + b)\,u^2 + (2 + b - b\,n)\,u + 1 = 0 \end{gathered}`}
        reads={p("computed.folds")}
        symbols={[
          symbol("u", "u"),
          symbol("x", "x", "nmol/l"),
          symbol("K", "K", "nmol/l"),
          symbol("n", "n"),
          symbol("b", "b"),
        ]}
      />
      <p>{p("computed.jump")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

/** Nobody counts: what is measured is how much signal piles up, and that hangs on the water as much as on the number. */
export function QuorumTrick() {
  const { p, symbol, link } = useWords();
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickView />
        <figcaption className="text-center text-caption text-muted">{p("trick.caption")}</figcaption>
      </figure>
      <Equation
        tex={String.raw`N_\text{on} = 12.3\,\text{h}\cdot\gamma`}
        reads={p("sweet.rule")}
        symbols={[symbol(String.raw`N_\text{on}`, "Non"), symbol(String.raw`\gamma`, "g", "1/h")]}
      />
      <p>{p("sweet.single")}</p>
      <p>{p("sweet.squid")}</p>
      <p>
        {p("sweet.links")} {link("firefly")}, {link("laser")}
      </p>
    </>
  );
}
