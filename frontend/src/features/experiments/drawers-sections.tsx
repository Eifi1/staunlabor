/**
 * The text below the play of one drawer too many: `DrawersModel`, `DrawersComputed`, `DrawersTrick`.
 *
 * Apart from `drawers-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `drawers-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { LadderChart } from "./drawers-views";
import type { Setup } from "./simulate/drawers";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.drawers.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.drawers.${key}`), symbol };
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

export function DrawersModel() {
  const { p, symbol } = useWords();
  const turn = symbol("M", "M", "N·m");
  const gravity = symbol("g", "g", "m/s²");
  const reach = symbol("x", "x", "m");
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned} M = g\,\bigl(&\tfrac12\,B\,D + \tfrac12\,(n-k)\,m\,D \\ &- k\,m\,(x - \tfrac12 D)\bigr) \end{aligned}`}
        reads={p("model.balance")}
        symbols={[
          turn,
          gravity,
          symbol("B", "B", "kg"),
          symbol("D", "D", "m"),
          symbol("n", "n"),
          symbol("k", "k"),
          symbol("m", "m", "kg"),
          reach,
        ]}
      />
      <p>{p("model.which")}</p>
      <Equation
        tex={String.raw`\begin{aligned} M_K &= g\,c\,x \\ M_K &= g\,c\,(1.08\,x + a) \end{aligned}`}
        reads={p("model.child")}
        symbols={[symbol("M_K", "MK", "N·m"), gravity, symbol("c", "c", "kg"), reach, symbol("a", "a", "m")]}
      />
      <p>{p("model.measured")}</p>
      <Linked text={p("model.link_overhang")} exhibit="overhang" />
      <Linked text={p("model.link_crane")} exhibit="crane" />
    </>
  );
}

export function DrawersComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.how")}</p>
      <Equation
        tex={String.raw`F = \frac{M_K - M}{h}`}
        reads={p("computed.strap")}
        symbols={[symbol("F", "F", "N"), symbol("M_K", "MK", "N·m"), symbol("M", "M", "N·m"), symbol("h", "h", "m")]}
      />
      <p>{p("computed.sources")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function DrawersTrick({ setup }: { setup: Setup | null }) {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <p>{p("sweet.count")}</p>
      {setup && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <LadderChart setup={setup} />
          <figcaption className="text-center text-caption text-muted">{p("sweet.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.clothes")}</p>
      <Equation
        tex={String.raw`k^* = \frac{n\,D}{2\,x}`}
        reads={p("sweet.even")}
        symbols={[symbol("k^*", "kstar"), symbol("n", "n"), symbol("D", "D", "m"), symbol("x", "x", "m")]}
      />
      <p>{p("sweet.child")}</p>
      <p>{p("sweet.strap")}</p>
      <Linked text={p("sweet.link_pisa")} exhibit="pisa" />
    </>
  );
}
