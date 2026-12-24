/**
 * The text below the hanging rope's play: `SuspensionModel`, `SuspensionComputed`, `SuspensionTrick`.
 *
 * Apart from `suspension-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state
 * and the play, `suspension-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import type { Setup } from "./simulate/suspension";
import { GapChart } from "./suspension-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.suspension.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.suspension.${key}`), symbol };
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

export function SuspensionModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`y' = \frac{W(x)}{H}`}
        reads={p("model.slope")}
        symbols={[symbol("y'", "slope"), symbol("W(x)", "hanging", "N"), symbol("H", "H", "N")]}
      />
      <p>{p("model.chain_intro")}</p>
      <Equation
        tex={String.raw`y = a\left(\cosh\frac{x}{a} - 1\right), \quad a = \frac{H}{g_\text{s}}`}
        reads={p("model.chain")}
        symbols={[
          symbol("y", "y", "m"),
          symbol("x", "x", "m"),
          symbol(String.raw`\cosh`, "cosh"),
          symbol("a", "a", "m"),
          symbol("H", "H", "N"),
          symbol(String.raw`g_\text{s}`, "rope", "N/m"),
        ]}
      />
      <p>{p("model.road_intro")}</p>
      <Equation
        tex={String.raw`y = \frac{p\,x^2}{2H} = f\left(\frac{2x}{L}\right)^2`}
        reads={p("model.parabola")}
        symbols={[
          symbol("y", "y", "m"),
          symbol("x", "x", "m"),
          symbol("p", "p", "N/m"),
          symbol("H", "H", "N"),
          symbol("f", "f", "m"),
          symbol("L", "L", "m"),
        ]}
      />
      <p>{p("model.history")}</p>
      <Linked text={p("model.arch")} exhibit="arch" />
    </>
  );
}

export function SuspensionComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`H\,y'' = g_\text{s}\,\sqrt{1 + y'^2} + p`}
        reads={p("computed.both")}
        symbols={[
          symbol("H", "H", "N"),
          symbol("y''", "bend", "1/m"),
          symbol("y'", "slope"),
          symbol(String.raw`g_\text{s}`, "rope", "N/m"),
          symbol("p", "p", "N/m"),
        ]}
      />
      <p>{p("computed.solved")}</p>
      <p>{p("computed.bridge")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function SuspensionTrick({ setup }: { setup: Setup | null }) {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <p>{p("sweet.halfway")}</p>
      {setup && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <GapChart setup={setup} />
          <figcaption className="text-center text-caption text-muted">{p("chart.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.gate")}</p>
      <p>{p("sweet.straight")}</p>
      <Equation
        tex={String.raw`H = \frac{p\,L^2}{8f}`}
        reads={p("sweet.pull")}
        symbols={[symbol("H", "H", "N"), symbol("p", "p", "N/m"), symbol("L", "L", "m"), symbol("f", "f", "m")]}
      />
      <Linked text={p("sweet.capstan")} exhibit="capstan" />
    </>
  );
}
