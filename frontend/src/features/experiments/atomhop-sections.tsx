/**
 * The text below the play of the atoms that wander through solid metal: `AtomhopModel`, `AtomhopComputed`, `AtomhopTrick`.
 *
 * Apart from `atomhop-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `atomhop-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { SlicesView } from "./atomhop-views";
import { exhibitEntry, type Exhibit } from "./exhibits";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.atomhop.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.atomhop.${key}`), symbol };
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

export function AtomhopModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.answer")}</p>
      <p>{p("model.gold")}</p>
      <Equation
        tex={String.raw`D = D_0\,e^{-\frac{Q}{R\,T}}`}
        reads={p("model.heat")}
        symbols={[
          symbol("D", "D", "cm²/s"),
          symbol("D_0", "D0", "cm²/s"),
          symbol("Q", "Q", "cal/mol"),
          symbol("R", "R", "cal/(mol·K)"),
          symbol("T", "T", "K"),
        ]}
      />
      <p>{p("model.warmer")}</p>
      <Equation
        tex={String.raw`\ell = 2\sqrt{D\,t}`}
        reads={p("model.depth")}
        symbols={[symbol(String.raw`\ell`, "l", "cm"), symbol("D", "D", "cm²/s"), symbol("t", "t", "s")]}
      />
      <p>{p("model.root")}</p>
      <Linked text={p("model.link_wander")} exhibit="wander" />
      <Linked text={p("model.link_glowstick")} exhibit="glowstick" />
    </>
  );
}

export function AtomhopComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.numbers")}</p>
      <Equation
        tex={String.raw`\frac{c}{c_0} = \operatorname{erfc}\frac{x}{\ell}`}
        reads={p("computed.profile")}
        symbols={[
          symbol("c", "c"),
          symbol("c_0", "c0"),
          symbol("x", "x", "mm"),
          symbol(String.raw`\ell`, "l", "mm"),
          symbol(String.raw`\operatorname{erfc}`, "erfc"),
        ]}
      />
      <Equation
        tex={String.raw`\tau = \frac{f\,d^2}{6\,D}`}
        reads={p("computed.wait")}
        symbols={[
          symbol(String.raw`\tau`, "tau", "s"),
          symbol("f", "f"),
          symbol("d", "d", "cm"),
          symbol("D", "D", "cm²/s"),
        ]}
      />
      <p>{p("computed.picture")}</p>
      <p>{p("computed.measured")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function AtomhopTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      <p>{p("sweet.story")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
        <SlicesView />
        <figcaption className="text-center text-caption text-muted">{p("slices.caption")}</figcaption>
      </figure>
      <p>{p("sweet.fast")}</p>
    </>
  );
}
