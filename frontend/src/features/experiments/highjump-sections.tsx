/**
 * The text below the high jumper's play: `HighjumpModel`, `HighjumpComputed`, `HighjumpTrick`.
 *
 * Apart from `highjump-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `highjump-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { BendChart } from "./highjump-views";
import type { Jump } from "./simulate/highjump";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.highjump.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.highjump.${key}`), symbol };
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

export function HighjumpModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`H = h_0 + \frac{v^2}{2\,g}`}
        reads={p("model.rise")}
        symbols={[symbol("H", "H", "m"), symbol("h_0", "h0", "m"), symbol("v", "v", "m/s"), symbol("g", "g", "m/s²")]}
      />
      <Equation
        tex={String.raw`\vec r_S = \sum_i \frac{m_i}{M}\,\vec r_i`}
        reads={p("model.centre")}
        symbols={[
          symbol(String.raw`\vec r_S`, "rS", "m"),
          symbol(String.raw`\vec r_i`, "ri", "m"),
          symbol(String.raw`\frac{m_i}{M}`, "share"),
        ]}
      />
      <p>{p("model.bent")}</p>
      <Equation
        tex={String.raw`h_L = \min_t\, z_R(t)`}
        reads={p("model.clear")}
        symbols={[symbol("h_L", "hL", "m"), symbol("z_R(t)", "zR", "m")]}
      />
      <p>{p("model.measured")}</p>
      <p>{p("model.straddle")}</p>
      <Linked text={p("model.to_somersault")} exhibit="somersault" />
      <Linked text={p("model.to_standup")} exhibit="standup" />
    </>
  );
}

export function HighjumpComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.body")}</p>
      <Equation
        tex={String.raw`\begin{gathered} x_S = u\,t + x_0 \\ z_S = H - \tfrac12\,g\,t^2 \end{gathered}`}
        reads={p("computed.path")}
        symbols={[
          symbol("x_S,\\ z_S", "place", "m"),
          symbol("u", "u", "m/s"),
          symbol("t", "t", "s"),
          symbol("x_0", "x0", "m"),
        ]}
      />
      <Equation
        tex={String.raw`L = I\,\omega + L_{\text{i}}`}
        reads={p("computed.momentum")}
        symbols={[
          symbol("L", "L", "kg·m²/s"),
          symbol("I", "I", "kg·m²"),
          symbol(String.raw`\omega`, "omega", "rad/s"),
          symbol(String.raw`L_{\text{i}}`, "Li", "kg·m²/s"),
        ]}
      />
      <Equation
        tex={String.raw`\bar\omega = 90^\circ\,\frac{g}{v}`}
        reads={p("computed.turn")}
        symbols={[symbol(String.raw`\bar\omega`, "omega_mean", "°/s")]}
      />
      <p>{p("computed.steps")}</p>
      <p>{p("computed.assumed")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function HighjumpTrick({ jump }: { jump: Jump | null }) {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      <p>{p("sweet.numbers")}</p>
      {jump && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <BendChart jump={jump} />
          <figcaption className="text-center text-caption text-muted">{p("bend.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.timing")}</p>
      <p>{p("sweet.why")}</p>
    </>
  );
}
