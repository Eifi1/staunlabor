/**
 * The text below the twinkling star's play: `TwinkleModel`, `TwinkleComputed`, `TwinkleTrick`.
 *
 * Apart from `twinkle-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `twinkle-views.tsx` the drawings.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { figures, type Setup } from "./simulate/twinkle";
import { SizeChart } from "./twinkle-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.twinkle.symbols.${key}`),
    unit,
  });
  return { t, p: (key: string) => t(`experiments.twinkle.${key}`), symbol };
}

/** The way through the air, the patches' size and the disc's width up there. */
function WidthEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`r_F = \sqrt{\lambda z}, \qquad z = \frac{h}{\cos\gamma}`}
        reads={p("model.patch")}
        symbols={[
          symbol("r_F", "rF", "m"),
          symbol(String.raw`\lambda`, "lambda", "m"),
          symbol("z", "z", "m"),
          symbol("h", "h", "m"),
          symbol(String.raw`\gamma`, "gamma", "rad"),
        ]}
      />
      <Equation
        tex={String.raw`w = \theta z`}
        reads={p("model.width")}
        symbols={[symbol("w", "w", "m"), symbol(String.raw`\theta`, "theta", "rad"), symbol("z", "z", "m")]}
      />
      <p>{p("model.width_numbers")}</p>
    </>
  );
}

/** How strongly the light fluctuates: the pattern's waves, and what a disc and an opening leave of them. */
function IndexEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`\begin{aligned} s^2 &= \frac{9.61\,J}{\cos\gamma} \int_0^\infty f^{-8/3}\,\frac{\sin^2(\pi\lambda z f^2)}{\lambda^2} \\ &\qquad\quad \cdot A(wf)\,A(Df)\ \mathrm{d}f \end{aligned}`}
        reads={p("model.index")}
        symbols={[
          symbol("s", "s"),
          symbol("J", "J", "m^(1/3)"),
          symbol("f", "f", "1/m"),
          symbol("A", "A"),
          symbol("w", "w", "m"),
          symbol("D", "D", "m"),
          symbol(String.raw`\lambda`, "lambda", "m"),
          symbol("z", "z", "m"),
          symbol(String.raw`\gamma`, "gamma", "rad"),
        ]}
      />
      <Equation
        tex={String.raw`A(q) = \left(\frac{2 J_1(\pi q)}{\pi q}\right)^2`}
        reads={p("model.filter")}
        symbols={[symbol("A", "A"), symbol("q", "q"), symbol("J_1", "J1")]}
      />
      <Equation
        tex={String.raw`r_0 = \left(0.423\,k^2 J\right)^{-3/5}, \qquad k = \frac{2\pi}{\lambda}`}
        reads={p("model.fried")}
        symbols={[
          symbol("r_0", "r0", "m"),
          symbol("J", "J", "m^(1/3)"),
          symbol("k", "k", "1/m"),
          symbol(String.raw`\lambda`, "lambda", "m"),
        ]}
      />
      <p>{p("model.weak")}</p>
    </>
  );
}

export function TwinkleModel() {
  const { t, p } = useWords();
  return (
    <>
      <p>
        {p("model.intro")}{" "}
        <TextLink href={exhibitEntry("caustic").path}>{t("experiments.exhibits.caustic.title")}</TextLink>
      </p>
      <WidthEquations />
      <IndexEquations />
    </>
  );
}

export function TwinkleComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.integral")}</p>
      <Equation
        tex={String.raw`\begin{aligned} I(x, t) &= \exp\!\Big(\sum_{n=1}^{96} g_n - \tfrac14 \sum_{n=1}^{96} a_n^2\Big) \\ g_n &= a_n \cos\!\big(2\pi f_n(x - vt) + \varphi_n\big) \end{aligned}`}
        reads={p("computed.waves")}
        symbols={[
          symbol("I", "I"),
          symbol("g_n", "gn"),
          symbol("a_n", "an"),
          symbol("f_n", "fn", "1/m"),
          symbol(String.raw`\varphi_n`, "phin", "rad"),
          symbol("x", "x", "m"),
          symbol("v", "v", "m/s"),
          symbol("t", "t", "s"),
        ]}
      />
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function TwinkleTrick({ start }: { start: Setup | null }) {
  const { p } = useWords();
  const shown = useMemo(() => (start ? figures(start) : null), [start]);
  return (
    <>
      <p>{p("sweet.trick")}</p>
      {start && shown && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <SizeChart setup={start} shown={shown} />
          <figcaption className="text-center text-caption text-muted">{p("size.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.numbers")}</p>
      <p>{p("sweet.mirror")}</p>
    </>
  );
}
