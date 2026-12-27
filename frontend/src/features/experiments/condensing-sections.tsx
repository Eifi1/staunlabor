/**
 * The text below the play of the gas that turns liquid: `CondensingModel`, `CondensingComputed`, `CondensingTrick`.
 *
 * Apart from `condensing-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `condensing-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { VdwChart } from "./condensing-views";
import { exhibitEntry, type Exhibit } from "./exhibits";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.condensing.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.condensing.${key}`), symbol };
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

export function CondensingModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`V = 4\varepsilon\left[\left(\frac{\sigma}{r}\right)^{12} - \left(\frac{\sigma}{r}\right)^{6}\right]`}
        reads={p("model.pair")}
        symbols={[
          symbol("V", "V", "J"),
          symbol("r", "r", "m"),
          symbol(String.raw`\varepsilon`, "eps", "J"),
          symbol(String.raw`\sigma`, "sigma", "m"),
        ]}
      />
      <Equation
        tex={String.raw`\bar E = \tfrac{3}{2}\,k T`}
        reads={p("model.motion")}
        symbols={[symbol(String.raw`\bar E`, "E", "J"), symbol("k", "k", "J/K"), symbol("T", "T", "K")]}
      />
      <Equation
        tex={String.raw`p = \frac{N k T + W/3}{L^3}`}
        reads={p("model.pressure")}
        symbols={[
          symbol("p", "p", "Pa"),
          symbol("N", "N"),
          symbol("W", "W", "J"),
          symbol("L", "L", "m"),
          symbol("k", "k", "J/K"),
          symbol("T", "T", "K"),
        ]}
      />
      <p>{p("model.warm")}</p>
      <p>{p("model.cool")}</p>
      <p>{p("model.real")}</p>
      <Linked text={p("model.to_melting")} to="melting" />
      <Linked text={p("model.to_dryice")} to="dryice" />
    </>
  );
}

export function CondensingComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.steps")}</p>
      <p>{p("computed.box")}</p>
      <Equation
        tex={String.raw`\begin{aligned} v' &= \lambda\,v \\ \lambda^2 &= 1 + \frac{\Delta t}{\tau}\left(\frac{T_0}{T} - 1\right) \end{aligned}`}
        reads={p("computed.bath")}
        symbols={[
          symbol("v, v'", "v", "m/s"),
          symbol(String.raw`\lambda`, "lambda"),
          symbol(String.raw`\Delta t`, "dt", "s"),
          symbol(String.raw`\tau`, "tau", "s"),
          symbol("T_0", "T0", "K"),
          symbol("T", "T", "K"),
        ]}
      />
      <p>{p("computed.reading")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function CondensingTrick() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("sweet.contest")}</p>
      <p>{p("sweet.limit")}</p>
      <Equation
        tex={String.raw`\left(p + \frac{a}{v^2}\right)(v - b) = R T`}
        reads={p("sweet.vdw")}
        symbols={[
          symbol("p", "p", "Pa"),
          symbol("v", "vm", "m³/mol"),
          symbol("a", "a", "Pa·m⁶/mol²"),
          symbol("b", "b", "m³/mol"),
          symbol("R", "R", "J/(mol·K)"),
          symbol("T", "T", "K"),
        ]}
      />
      <Equation
        tex={String.raw`\begin{aligned} T_c &= \frac{8a}{27 R b} \\[6pt] p_c &= \frac{a}{27 b^2} \end{aligned}`}
        reads={p("sweet.critical")}
        symbols={[
          symbol("T_c", "Tc", "K"),
          symbol("p_c", "pc", "Pa"),
          symbol("a", "a", "Pa·m⁶/mol²"),
          symbol("b", "b", "m³/mol"),
          symbol("R", "R", "J/(mol·K)"),
        ]}
      />
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <VdwChart />
        <figcaption className="text-center text-caption text-muted">{p("vdw.caption")}</figcaption>
      </figure>
      <p>{p("sweet.loop")}</p>
      <p>{p("sweet.everyday")}</p>
      <Linked text={p("sweet.to_gasspeeds")} to="gasspeeds" />
    </>
  );
}
