/**
 * The text below the play of the bird that sings with two voices: `BirdduetModel`, `BirdduetComputed`, `BirdduetTrick`.
 *
 * Apart from `birdduet-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `birdduet-views.tsx` the drawing.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.birdduet.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.birdduet.${key}`), symbol };
}

export function BirdduetModel() {
  const { p, symbol } = useWords();
  const [left, right] = [symbol("n_L", "nL"), symbol("n_R", "nR")];
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`f(t) = f_0 \cdot 2^{\,g\,t/(12\,T)}`}
        reads={p("model.glide")}
        symbols={[
          symbol("f", "f", "Hz"),
          symbol("f_0", "f0", "Hz"),
          symbol("g", "g"),
          symbol("t", "t", "s"),
          symbol("T", "T", "s"),
        ]}
      />
      <Equation
        tex={String.raw`\begin{aligned} p &= \sin 2\pi n_L + \sin 2\pi n_R \\ &= 2\cos\pi(n_R - n_L) \\ &\quad\cdot \sin\pi(n_R + n_L) \end{aligned}`}
        reads={p("model.sum")}
        symbols={[symbol("p", "p"), left, right]}
      />
      <p>{p("model.swell")}</p>
      <Equation
        tex={String.raw`I = 12\,\log_2\frac{f_R}{f_L}`}
        reads={p("model.interval")}
        symbols={[symbol("I", "I"), symbol("f_R", "fR", "Hz"), symbol("f_L", "fL", "Hz")]}
      />
      <p>{p("model.overtones")}</p>
      <p>{p("model.left_out")}</p>
    </>
  );
}

export function BirdduetComputed() {
  const { p, symbol } = useWords();
  const whole = symbol("T", "T", "s");
  return (
    <>
      <p>{p("computed.no_steps")}</p>
      <Equation
        tex={String.raw`\begin{aligned} n(t) &= \int_0^t f(t')\,\mathrm{d}t' \\ &= \frac{12\,T}{g\,\ln 2}\,\bigl(f(t) - f_0\bigr) \end{aligned}`}
        reads={p("computed.turns")}
        symbols={[
          symbol("n", "n"),
          symbol("t", "t", "s"),
          symbol("f", "f", "Hz"),
          symbol("f_0", "f0", "Hz"),
          symbol("g", "g"),
          whole,
        ]}
      />
      <Equation
        tex={String.raw`\frac{t_w}{T} = \frac{\ln(f_h/f_w)}{\ln(f_h/f_l)}`}
        reads={p("computed.change")}
        symbols={[
          symbol("t_w", "tw", "s"),
          whole,
          symbol("f_h", "fh", "Hz"),
          symbol("f_w", "fw", "Hz"),
          symbol("f_l", "fl", "Hz"),
        ]}
      />
      <p>{p("computed.sound")}</p>
    </>
  );
}

export function BirdduetTrick() {
  const { p } = useWords();
  const { t } = useTranslation();
  const link = (exhibit: "beats" | "vowels" | "consonance") => (
    <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
  );
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <p>{p("sweet.human")}</p>
      <p>{p("sweet.relay")}</p>
      <p>{p("sweet.canary")}</p>
      <p>{p("sweet.caution")}</p>
      <p>
        {p("sweet.links")} {link("beats")}, {link("consonance")}, {link("vowels")}
      </p>
    </>
  );
}
