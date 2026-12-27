/**
 * The text below the dry ice's play: `DryiceModel`, `DryiceComputed`, `DryiceTrick`.
 *
 * Apart from `dryice-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `dryice-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { LadderView } from "./dryice-views";
import { exhibitEntry, type Exhibit } from "./exhibits";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.dryice.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.dryice.${key}`), symbol };
}

/** A sentence and the exhibit it leads to. */
function Linked({ text, to }: { text: string; to: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(to).path}>{t(`experiments.exhibits.${to}.title`)}</TextLink>
    </p>
  );
}

/** The three curves the diagram is made of. */
function CurveEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`\begin{gathered}\ln\frac{p_\mathrm{s}}{p_\mathrm{t}} = \frac{T_\mathrm{t}}{T}\sum_{i=1}^{3} a_i\,\theta^{n_i} \\ \theta = 1 - \frac{T}{T_\mathrm{t}}\end{gathered}`}
        reads={p("model.over_ice")}
        symbols={[
          symbol(String.raw`p_\mathrm{s}`, "ps", "Pa"),
          symbol("T", "T", "K"),
          symbol(String.raw`p_\mathrm{t}`, "pt", "Pa"),
          symbol(String.raw`T_\mathrm{t}`, "Tt", "K"),
          symbol(String.raw`\theta`, "theta"),
          symbol("a_i,\\ n_i", "ai"),
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered}\ln\frac{p_\mathrm{v}}{p_\mathrm{c}} = \frac{T_\mathrm{c}}{T}\sum_{i=1}^{4} b_i\,\vartheta^{m_i} \\ \vartheta = 1 - \frac{T}{T_\mathrm{c}}\end{gathered}`}
        reads={p("model.over_liquid")}
        symbols={[
          symbol(String.raw`p_\mathrm{v}`, "pv", "Pa"),
          symbol("T", "T", "K"),
          symbol(String.raw`p_\mathrm{c}`, "pc", "Pa"),
          symbol(String.raw`T_\mathrm{c}`, "Tc", "K"),
          symbol(String.raw`\vartheta`, "vartheta"),
          symbol("b_i,\\ m_i", "bi"),
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered}\frac{p_\mathrm{m}}{p_\mathrm{t}} = 1 + c_1 x + c_2 x^2 \\ x = \frac{T}{T_\mathrm{t}} - 1\end{gathered}`}
        reads={p("model.melting")}
        symbols={[
          symbol(String.raw`p_\mathrm{m}`, "pm", "Pa"),
          symbol(String.raw`p_\mathrm{t}`, "pt", "Pa"),
          symbol("T", "T", "K"),
          symbol(String.raw`T_\mathrm{t}`, "Tt", "K"),
          symbol("x", "x"),
          symbol("c_1,\\ c_2", "ci"),
        ]}
      />
    </>
  );
}

export function DryiceModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <CurveEquations />
      <p>{p("model.numbers")}</p>
      <p>{p("model.room_intro")}</p>
      <Equation
        tex={String.raw`V = \frac{m\,R\,T_\mathrm{r}}{M\,p_0}`}
        reads={p("model.volume")}
        symbols={[
          symbol("V", "V", "m³"),
          symbol("m", "m", "kg"),
          symbol("R", "R", "J/(mol·K)"),
          symbol(String.raw`T_\mathrm{r}`, "Tr", "K"),
          symbol("M", "M", "kg/mol"),
          symbol("p_0", "p0", "Pa"),
        ]}
      />
      <Equation
        tex={String.raw`c = 1 - \mathrm{e}^{-V/V_\mathrm{r}}`}
        reads={p("model.share")}
        symbols={[symbol("c", "c"), symbol("V", "V", "m³"), symbol(String.raw`V_\mathrm{r}`, "Vr", "m³")]}
      />
      <p>{p("model.health")}</p>
      <Linked text={p("model.to_carbondioxide")} to="carbondioxide" />
    </>
  );
}

export function DryiceComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.halving")}</p>
      <Equation
        tex={String.raw`\begin{gathered}T_\mathrm{m} = T_\mathrm{t}\,(1 + x) \\ x = \frac{\sqrt{c_1^2 + 4 c_2\,(p/p_\mathrm{t} - 1)} - c_1}{2 c_2}\end{gathered}`}
        reads={p("computed.solve")}
        symbols={[
          symbol(String.raw`T_\mathrm{m}`, "Tm", "K"),
          symbol("p", "p", "Pa"),
          symbol(String.raw`p_\mathrm{t}`, "pt", "Pa"),
          symbol(String.raw`T_\mathrm{t}`, "Tt", "K"),
          symbol("x", "x"),
          symbol("c_1,\\ c_2", "ci"),
        ]}
      />
      <p>{p("computed.halt")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function DryiceTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.own")}</p>
      <p>{p("sweet.press")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <LadderView />
        <figcaption className="text-center text-caption text-muted">{p("ladder.caption")}</figcaption>
      </figure>
      <p>{p("sweet.water")}</p>
      <Linked text={p("sweet.to_pressurecooker")} to="pressurecooker" />
      <Linked text={p("sweet.to_melting")} to="melting" />
    </>
  );
}
