/**
 * The text below the warm rock's play: `WarmrockModel`, `WarmrockComputed`, `WarmrockTrick`.
 *
 * Apart from `warmrock-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `warmrock-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import type { Setup } from "./simulate/warmrock";
import { DepthChart } from "./warmrock-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.warmrock.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.warmrock.${key}`), symbol };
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

export function WarmrockModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`G = \frac{q}{K}`}
        reads={p("model.flow")}
        symbols={[symbol("G", "G", "K/m"), symbol("q", "q", "W/m²"), symbol("K", "K", "W/(m·K)")]}
      />
      <Equation
        tex={String.raw`T = T_\text{B} + G\,D`}
        reads={p("model.flat")}
        symbols={[
          symbol("T", "T", "°C"),
          symbol(String.raw`T_\text{B}`, "TB", "°C"),
          symbol("G", "G", "K/m"),
          symbol("D", "D", "m"),
        ]}
      />
      <p>{p("model.sides")}</p>
      <Equation
        tex={String.raw`\frac{\partial^2 T}{\partial x^2} + \frac{\partial^2 T}{\partial z^2} = 0`}
        reads={p("model.laplace")}
        symbols={[symbol("T", "T", "°C"), symbol("x", "x", "m"), symbol("z", "z", "m")]}
      />
      <Equation
        tex={String.raw`\begin{aligned} T ={}& T_0 - G\,z \\ &+ (G - \beta)\,C\,e^{kz}\cos kx \end{aligned}`}
        reads={p("model.wave")}
        symbols={[
          symbol("T", "T", "°C"),
          symbol("T_0", "T0", "°C"),
          symbol("G", "G", "K/m"),
          symbol(String.raw`\beta`, "beta", "K/m"),
          symbol("C", "C", "m"),
          symbol("k", "k", "1/m"),
          symbol("x", "x", "m"),
          symbol("z", "z", "m"),
        ]}
      />
      <p>{p("model.numbers")}</p>
      <p>{p("model.real")}</p>
      <p>{p("model.left_out")}</p>
      <Linked text={p("model.link_cellar")} exhibit="cellar" />
      <Linked text={p("model.link_core")} exhibit="core" />
    </>
  );
}

export function WarmrockComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.how")}</p>
      <Equation
        tex={String.raw`\begin{aligned} z &= C\,e^{kz}\cos kx \\ C &= u\,e^{-ku} \\ u &= \frac{H}{1 + e^{-kH}} \end{aligned}`}
        reads={p("computed.mountain")}
        symbols={[
          symbol("z", "z", "m"),
          symbol("x", "x", "m"),
          symbol("k", "k", "1/m"),
          symbol("C", "C", "m"),
          symbol("u", "u", "m"),
          symbol("H", "H", "m"),
        ]}
      />
      <p>{p("computed.sources")}</p>
    </>
  );
}

export function WarmrockTrick({ setup }: { setup: Setup | null }) {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.answer")}</p>
      {setup && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <DepthChart setup={setup} />
          <figcaption className="text-center text-caption text-muted">{p("sweet.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.rock")}</p>
      <p>{p("sweet.shape")}</p>
      <p>{p("sweet.energy")}</p>
      <Linked text={p("sweet.link_permafrost")} exhibit="permafrost" />
    </>
  );
}
