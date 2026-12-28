/**
 * The text below the play of the glass fibre's page: `GlassfibreModel`, `GlassfibreComputed`, `GlassfibreTrick`.
 *
 * Apart from `glassfibre-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `glassfibre-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.glassfibre.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.glassfibre.${key}`), symbol };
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

export function GlassfibreModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <Linked text={p("model.guided")} exhibit="jet" />
      <p>{p("model.share")}</p>
      <Equation
        tex={String.raw`P(L) = P_0 \cdot 10^{-\alpha L/10}`}
        reads={p("model.falls")}
        symbols={[
          symbol("P(L)", "PL", "W"),
          symbol("P_0", "P0", "W"),
          symbol(String.raw`\alpha`, "alpha", "dB/km"),
          symbol("L", "L", "km"),
        ]}
      />
      <p>{p("model.why")}</p>
      <Equation
        tex={String.raw`\alpha = \frac{A}{\lambda^4} + B + C\,e^{-D/\lambda}`}
        reads={p("model.window")}
        symbols={[
          symbol(String.raw`\alpha`, "alpha", "dB/km"),
          symbol(String.raw`\lambda`, "lambda", "µm"),
          symbol("A", "A", "dB·µm⁴/km"),
          symbol("B", "B", "dB/km"),
          symbol("C", "C", "dB/km"),
          symbol("D", "D", "µm"),
        ]}
      />
      <Linked text={p("model.link_sky")} exhibit="sky" />
      <p>{p("model.history")}</p>
    </>
  );
}

export function GlassfibreComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.pulse")}</p>
      <Equation
        tex={String.raw`N_0 = \frac{P_0\,\tau\,\lambda}{h\,c}`}
        reads={p("computed.photons")}
        symbols={[
          symbol("N_0", "N0"),
          symbol("P_0", "P0", "W"),
          symbol(String.raw`\tau`, "tau", "s"),
          symbol(String.raw`\lambda`, "lambda", "m"),
          symbol("h", "h", "J·s"),
          symbol("c", "c", "m/s"),
        ]}
      />
      <p>{p("computed.amplifier")}</p>
      <Equation
        tex={String.raw`\begin{aligned} G &= 10^{\alpha \ell/10} \\ R &= m\,(G - 1) \end{aligned}`}
        reads={p("computed.noise")}
        symbols={[
          symbol("G", "G"),
          symbol(String.raw`\alpha`, "alpha", "dB/km"),
          symbol(String.raw`\ell`, "ell", "km"),
          symbol("R", "R"),
          symbol("m", "m"),
        ]}
      />
      <Equation
        tex={String.raw`t = \frac{n\,L}{c}`}
        reads={p("computed.delay")}
        symbols={[symbol("t", "t", "s"), symbol("n", "n"), symbol("L", "L", "km"), symbol("c", "ckm", "km/s")]}
      />
      <p>{p("computed.assumed")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function GlassfibreTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <p>{p("sweet.trick")}</p>
      <p>{p("sweet.real")}</p>
      <Linked text={p("sweet.link_decibel")} exhibit="decibel" />
    </>
  );
}
