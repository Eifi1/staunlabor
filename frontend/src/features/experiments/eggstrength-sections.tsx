/**
 * The text below the play of the egg under load: `EggstrengthModel`, `EggstrengthComputed`, `EggstrengthTrick`.
 *
 * Apart from `eggstrength-page.tsx` (the size limits): the page holds the state and the play, `eggstrength-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { PullChart } from "./eggstrength-views";
import { exhibitEntry, type Exhibit } from "./exhibits";
import type { Egg } from "./simulate/eggstrength";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.eggstrength.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.eggstrength.${key}`), symbol };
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

export function EggstrengthModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`\sigma = c\,\frac{F}{t^2}`}
        reads={p("model.pull")}
        symbols={[
          symbol(String.raw`\sigma`, "sigma", "MPa"),
          symbol("c", "c"),
          symbol("F", "F", "N"),
          symbol("t", "t", "mm"),
        ]}
      />
      <p>{p("model.first")}</p>
      <Equation
        tex={String.raw`F_B = \frac{S\,t^2}{c}`}
        reads={p("model.breaks")}
        symbols={[symbol("F_B", "FB", "N"), symbol("S", "S", "MPa"), symbol("t", "t", "mm"), symbol("c", "c")]}
      />
      <p>{p("model.measured")}</p>
      <Equation
        tex={String.raw`F = \frac{m\,g}{n}`}
        reads={p("model.stand")}
        symbols={[symbol("F", "F", "N"), symbol("m", "m", "kg"), symbol("g", "g", "m/s²"), symbol("n", "n")]}
      />
      <p>{p("model.side")}</p>
      <Linked text={p("model.to_dome")} exhibit="dome" />
      <Linked text={p("model.to_arch")} exhibit="arch" />
      <Linked text={p("model.to_vinegar")} exhibit="vinegaregg" />
      <p>{p("model.left_out")}</p>
    </>
  );
}

export function EggstrengthComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.intro")}</p>
      <Equation
        tex={String.raw`D\,\nabla^4 w + \frac{E\,t}{R^2}\,w = p`}
        reads={p("computed.shell")}
        symbols={[
          symbol("D", "D", "N·mm"),
          symbol("w", "w", "mm"),
          symbol("E", "E", "MPa"),
          symbol("t", "t", "mm"),
          symbol("R", "R", "mm"),
          symbol("p", "p", "MPa"),
        ]}
      />
      <Equation
        tex={String.raw`l = \frac{\sqrt{R\,t}}{\sqrt[4]{12\,(1-\nu^2)}}`}
        reads={p("computed.length")}
        symbols={[
          symbol("l", "l", "mm"),
          symbol("R", "R", "mm"),
          symbol("t", "t", "mm"),
          symbol(String.raw`\nu`, "nu"),
        ]}
      />
      <Equation
        tex={String.raw`\sigma = \frac{N}{t} \pm \frac{6\,M}{t^2}`}
        reads={p("computed.faces")}
        symbols={[
          symbol(String.raw`\sigma`, "sigma", "MPa"),
          symbol("N", "N", "N/mm"),
          symbol("M", "M", "N"),
          symbol("t", "t", "mm"),
        ]}
      />
      <p>{p("computed.search")}</p>
    </>
  );
}

export function EggstrengthTrick({ egg }: { egg: Egg | null }) {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.inside")}</p>
      <p>{p("sweet.outside")}</p>
      {egg && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <PullChart egg={egg} />
          <figcaption className="text-center text-caption text-muted">{p("chart.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.chick")}</p>
    </>
  );
}
