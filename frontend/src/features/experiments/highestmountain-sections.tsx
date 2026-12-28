/**
 * The text below the play of the highest possible mountain: `HighestmountainModel`, `HighestmountainComputed`, `HighestmountainTrick`.
 *
 * Apart from `highestmountain-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `highestmountain-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { RoundView } from "./highestmountain-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.highestmountain.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.highestmountain.${key}`), symbol };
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

export function HighestmountainModel() {
  const { p, symbol } = useWords();
  const rock = [symbol(String.raw`\varrho`, "rho", "kg/m³"), symbol("g", "g", "m/s²")];
  return (
    <>
      <p>{p("model.answer")}</p>
      <Equation
        tex={String.raw`\sigma = \tfrac12\,\varrho\,g\,h`}
        reads={p("model.stress")}
        symbols={[symbol(String.raw`\sigma`, "sigma", "Pa"), ...rock, symbol("h", "h", "m")]}
      />
      <Equation
        tex={String.raw`h_{\max} = \frac{2\,Y}{\varrho\,g}`}
        reads={p("model.limit")}
        symbols={[symbol(String.raw`h_{\max}`, "limit", "m"), symbol("Y", "Y", "Pa"), ...rock]}
      />
      <p>{p("model.worlds")}</p>
      <p>{p("model.real")}</p>
      <p>{p("model.sea")}</p>
      <Linked text={p("model.link_iceberg")} exhibit="iceberg" />
      <Linked text={p("model.link_scaling")} exhibit="scaling" />
    </>
  );
}

export function HighestmountainComputed() {
  const { p } = useWords();
  return (
    <>
      <p>{p("computed.numbers")}</p>
      <p>{p("computed.strength")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function HighestmountainTrick() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
        <RoundView />
        <figcaption className="text-center text-caption text-muted">{p("round.caption")}</figcaption>
      </figure>
      <Equation
        tex={String.raw`g = \tfrac43\,\pi\,G\,\varrho\,R`}
        reads={p("sweet.gravity")}
        symbols={[
          symbol("g", "g", "m/s²"),
          symbol("G", "G", "m³/(kg·s²)"),
          symbol(String.raw`\varrho`, "rho", "kg/m³"),
          symbol("R", "R", "m"),
        ]}
      />
      <Equation
        tex={String.raw`\frac{h_{\max}}{R} = \frac{3\,Y}{2\pi\,G\,\varrho^2 R^2}`}
        reads={p("sweet.share")}
        symbols={[
          symbol(String.raw`h_{\max}`, "limit", "m"),
          symbol("R", "R", "m"),
          symbol("Y", "Y", "Pa"),
          symbol("G", "G", "m³/(kg·s²)"),
          symbol(String.raw`\varrho`, "rho", "kg/m³"),
        ]}
      />
      <p>{p("sweet.catch")}</p>
    </>
  );
}
