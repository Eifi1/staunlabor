/**
 * The text below the play of the screw that is a ramp: `ScrewthreadModel`, `ScrewthreadComputed`, `ScrewthreadTrick`.
 *
 * Apart from `screwthread-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `screwthread-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { BudgetView } from "./screwthread-views";
import type { ScrewFigures } from "./simulate/screwthread";

/** The page's words, and an equation's symbols with their meanings and units. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.screwthread.symbols.${key}`),
    unit,
  });
  return {
    p: (key: string) => t(`experiments.screwthread.${key}`),
    symbol,
    ramp: symbol(String.raw`\varphi`, "phi", "°"),
    rough: symbol(String.raw`\varrho`, "rho", "°"),
    lead: symbol("l", "l", "mm"),
    middle: symbol("d_2", "d2", "mm"),
    size: symbol("d", "d", "mm"),
    force: symbol("F", "F", "N"),
    friction: symbol(String.raw`\mu`, "mu"),
  };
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

export function ScrewthreadModel() {
  const { p, symbol, ramp, rough, lead, middle, size, force, friction } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`\tan\varphi = \frac{l}{\pi\,d_2}`}
        reads={p("model.slope")}
        symbols={[ramp, lead, middle]}
      />
      <Equation
        tex={String.raw`\begin{aligned} T = F\,\bigl(&\tfrac12\,d_2\tan(\varphi + \varrho) \\ &+ 0.625\,\mu\,d\bigr) \end{aligned}`}
        reads={p("model.tighten")}
        symbols={[symbol("T", "T", "N·mm"), force, middle, ramp, rough, friction, size]}
      />
      <p>{p("model.head")}</p>
      <Equation
        tex={String.raw`\begin{aligned} T' = F\,\bigl(&\tfrac12\,d_2\tan(\varrho - \varphi) \\ &+ 0.625\,\mu\,d\bigr) \end{aligned}`}
        reads={p("model.loosen")}
        symbols={[symbol("T'", "Tback", "N·mm"), force, middle, rough, ramp, friction, size]}
      />
      <p>{p("model.lower")}</p>
      <Linked text={p("model.link_avalanche")} exhibit="avalanche" />
      <Linked text={p("model.link_capstan")} exhibit="capstan" />
    </>
  );
}

export function ScrewthreadComputed() {
  const { p, symbol, rough, middle, size, friction } = useWords();
  return (
    <>
      <p>{p("computed.how")}</p>
      <Equation
        tex={String.raw`\tan\varrho = \frac{\mu}{\cos 30^\circ}`}
        reads={p("computed.flank")}
        symbols={[rough, friction]}
      />
      <Equation
        tex={String.raw`d_2 = d - \tfrac{3\sqrt3}{8}\,P`}
        reads={p("computed.middle")}
        symbols={[middle, size, symbol("P", "P", "mm")]}
      />
      <p>{p("computed.sources")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function ScrewthreadTrick({ f }: { f: ScrewFigures | null }) {
  const { p, symbol, ramp, rough, lead, force } = useWords();
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <Equation tex={String.raw`\varphi < \varrho`} reads={p("sweet.condition")} symbols={[ramp, rough]} />
      <p>{p("sweet.price")}</p>
      {f && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <BudgetView f={f} />
          <figcaption className="text-center text-caption text-muted">{p("sweet.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.steep")}</p>
      <p>{p("sweet.shake")}</p>
      <Equation
        tex={String.raw`T_R = \frac{F\,l}{2\pi}`}
        reads={p("sweet.back")}
        symbols={[symbol("T_R", "TR", "N·mm"), force, lead]}
      />
      <Linked text={p("sweet.link_phonebooks")} exhibit="phonebooks" />
    </>
  );
}
