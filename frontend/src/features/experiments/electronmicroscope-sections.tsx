/**
 * The text below the two microscopes' play: `ElectronmicroscopeModel`, `ElectronmicroscopeComputed`,
 * `ElectronmicroscopeTrick`.
 *
 * Apart from `electronmicroscope-page.tsx` from the first line (the size limits, Marcel, 2026-12-11):
 * the page holds the state and the play, `electronmicroscope-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { OpeningView } from "./electronmicroscope-views";
import { exhibitEntry, type Exhibit } from "./exhibits";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.electronmicroscope.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.electronmicroscope.${key}`), symbol };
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

export function ElectronmicroscopeModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`d_\lambda = \frac{0.61\,\lambda}{n \sin\alpha}`}
        reads={p("model.limit")}
        symbols={[
          symbol(String.raw`d_\lambda`, "d_wave", "nm"),
          symbol(String.raw`\lambda`, "lambda", "nm"),
          symbol("n", "n"),
          symbol(String.raw`\alpha`, "alpha", "rad"),
        ]}
      />
      <p>{p("model.virus")}</p>
      <Equation
        tex={String.raw`\lambda = \frac{h}{\sqrt{2\,m\,e\,U\left(1 + \dfrac{e\,U}{2\,m\,c^2}\right)}}`}
        reads={p("model.wave")}
        symbols={[
          symbol(String.raw`\lambda`, "lambda", "m"),
          symbol("h", "h", "J·s"),
          symbol("m", "m", "kg"),
          symbol("e", "e", "C"),
          symbol("U", "U", "V"),
          symbol("c", "c", "m/s"),
        ]}
      />
      <p>{p("model.lens")}</p>
      <Equation
        tex={String.raw`d_s = C_s\,\alpha^3`}
        reads={p("model.error")}
        symbols={[symbol("d_s", "d_lens", "m"), symbol("C_s", "Cs", "m"), symbol(String.raw`\alpha`, "alpha", "rad")]}
      />
      <Equation
        tex={String.raw`\begin{aligned} \alpha^{*} &= \left(\frac{0.61\,\lambda}{C_s}\right)^{1/4} \\ d^{*} &= 0.69\,\left(C_s\,\lambda^3\right)^{1/4} \end{aligned}`}
        reads={p("model.best")}
        symbols={[
          symbol(String.raw`\alpha^{*}`, "alpha_best", "rad"),
          symbol("d^{*}", "d_best", "m"),
          symbol("C_s", "Cs", "m"),
          symbol(String.raw`\lambda`, "lambda", "m"),
        ]}
      />
      <p>{p("model.thin")}</p>
    </>
  );
}

export function ElectronmicroscopeComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.larger")}</p>
      <Equation
        tex={String.raw`\begin{aligned} d &= \max(d_\lambda,\ d_s) \\ \sigma &= 0.35\,d \end{aligned}`}
        reads={p("computed.smear")}
        symbols={[
          symbol("d", "d", "nm"),
          symbol(String.raw`d_\lambda`, "d_wave", "nm"),
          symbol("d_s", "d_lens", "nm"),
          symbol(String.raw`\sigma`, "sigma", "nm"),
        ]}
      />
      <p>{p("computed.seen")}</p>
      <p>{p("computed.chosen")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function ElectronmicroscopeTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <p>{p("sweet.lens")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <OpeningView />
        <figcaption className="text-center text-caption text-muted">{p("chart.caption")}</figcaption>
      </figure>
      <p>{p("sweet.corrector")}</p>
      <p>{p("sweet.history")}</p>
      <Linked text={p("sweet.electrons")} exhibit="electrons" />
      <Linked text={p("sweet.bragg")} exhibit="bragg" />
      <Linked text={p("sweet.telescope")} exhibit="telescope" />
      <Linked text={p("sweet.stm")} exhibit="stm" />
    </>
  );
}
