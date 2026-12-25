/**
 * The text below the play of "One voice in the crowd": `CocktailModel`, `CocktailComputed`, `CocktailTrick`.
 *
 * Apart from `cocktail-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `cocktail-views.tsx` the drawings.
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
    meaning: t(`experiments.cocktail.symbols.${key}`),
    unit,
  });
  return { t, p: (key: string) => t(`experiments.cocktail.${key}`), symbol };
}

const DELTA = String.raw`\delta`;
const PHASE = String.raw`\Delta\varphi`;
const RHO = String.raw`\rho`;

export function CocktailTrick() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("sweet.two")}</p>
      <Equation
        tex={String.raw`\begin{aligned} L &= n(t) + s(t) \\ R &= n(t) + s(t - ${DELTA}) \\ L - R &= s(t) - s(t - ${DELTA}) \end{aligned}`}
        reads={p("sweet.minus")}
        symbols={[
          symbol("L", "L"),
          symbol("R", "R"),
          symbol("n", "n"),
          symbol("s", "s"),
          symbol("t", "t", "s"),
          symbol(DELTA, "delta", "s"),
        ]}
      />
      <p>{p("sweet.where")}</p>
      <p>{p("sweet.voice")}</p>
    </>
  );
}

/** The way to a neighbour, a sentence and its title. */
function Near({ words, to }: { words: string; to: Exhibit }) {
  const { t, p } = useWords();
  return (
    <p>
      {p(words)} <TextLink href={exhibitEntry(to).path}>{t(`experiments.exhibits.${to}.title`)}</TextLink>
    </p>
  );
}

export function CocktailModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`${PHASE} = 360°\cdot f\,(\tau_\mathrm{s} - \tau_\mathrm{n})`}
        reads={p("model.phase")}
        symbols={[
          symbol(PHASE, "phase", "°"),
          symbol("f", "f", "Hz"),
          symbol(String.raw`\tau_\mathrm{s}`, "ts", "s"),
          symbol(String.raw`\tau_\mathrm{n}`, "tn", "s"),
        ]}
      />
      <Equation
        tex={String.raw`G = 10\,\lg\frac{k - \cos ${PHASE}}{k - ${RHO}}`}
        reads={p("model.gain")}
        symbols={[symbol("G", "G", "dB"), symbol("k", "k"), symbol(PHASE, "phase", "°"), symbol(RHO, "rho")]}
      />
      <p>{p("model.why_k")}</p>
      <Equation
        tex={String.raw`k = (1 + \sigma_\mathrm{a}^2)\,e^{(2\pi f\,\sigma_\mathrm{t})^2}`}
        reads={p("model.errors")}
        symbols={[
          symbol("k", "k"),
          symbol(String.raw`\sigma_\mathrm{a}`, "sa"),
          symbol("f", "f", "Hz"),
          symbol(String.raw`\sigma_\mathrm{t}`, "st", "s"),
        ]}
      />
      <p>{p("model.measured")}</p>
      <p>{p("model.speech")}</p>
      <Near words="model.to_locate" to="locate" />
      <Near words="model.to_masking" to="masking" />
      <Near words="model.to_silence" to="silence" />
    </>
  );
}

export function CocktailComputed() {
  const { p } = useWords();
  return (
    <>
      <p>{p("computed.steps")}</p>
      <p>{p("computed.level")}</p>
      <p>{p("computed.drawn")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}
