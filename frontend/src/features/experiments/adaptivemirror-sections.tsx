/**
 * The text below the play of the mirror that wobbles: `AdaptivemirrorModel`, `AdaptivemirrorComputed`,
 * `AdaptivemirrorTrick`.
 *
 * Apart from `adaptivemirror-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state
 * and the play, `adaptivemirror-views.tsx` the drawings.
 */

import { Fragment } from "react";
import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { PatchesView } from "./adaptivemirror-views";
import { exhibitEntry } from "./exhibits";
import type { Setup } from "./simulate/adaptivemirror";

/** The exhibits that tell the neighbouring stories: the twinkling, a telescope's two lenses, one as wide as the earth. */
const NEIGHBOURS = ["twinkle", "telescope", "radiodish"] as const;

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.adaptivemirror.symbols.${key}`),
    unit,
  });
  return { t, p: (key: string) => t(`experiments.adaptivemirror.${key}`), symbol };
}

/** What the mirror cannot take away: what is too fine, and what is too late. */
function LeftEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`\begin{gathered} \sigma_d^2 = 0.28\left(\frac{d}{r_0}\right)^{5/3} \\ d = \frac{D}{N-1} \end{gathered}`}
        reads={p("model.fine")}
        symbols={[
          symbol(String.raw`\sigma_d^2`, "sigma_d", "rad²"),
          symbol("d", "d", "m"),
          symbol("r_0", "r0", "m"),
          symbol("D", "D", "m"),
          symbol("N", "N"),
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} \sigma_\tau^2 = 6.88\left(\frac{v\,\tau}{r_0}\right)^{5/3} \\ \tau = \frac{2}{f_R} \end{gathered}`}
        reads={p("model.lag")}
        symbols={[
          symbol(String.raw`\sigma_\tau^2`, "sigma_tau", "rad²"),
          symbol("v", "v", "m/s"),
          symbol(String.raw`\tau`, "tau", "s"),
          symbol("f_R", "fR", "Hz"),
          symbol("r_0", "r0", "m"),
        ]}
      />
      <Equation
        tex={String.raw`S \approx e^{-(\sigma_d^2 + \sigma_\tau^2)}`}
        reads={p("model.strehl")}
        symbols={[
          symbol("S", "S"),
          symbol(String.raw`\sigma_d^2`, "sigma_d", "rad²"),
          symbol(String.raw`\sigma_\tau^2`, "sigma_tau", "rad²"),
        ]}
      />
    </>
  );
}

export function AdaptivemirrorModel() {
  const { t, p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`r_0(\lambda) = r_0\left(\frac{\lambda}{0.5\ \text{µm}}\right)^{6/5}`}
        reads={p("model.calm")}
        symbols={[symbol("r_0", "r0", "m"), symbol(String.raw`\lambda`, "lambda", "m")]}
      />
      <p>{p("model.sensor")}</p>
      <LeftEquations />
      <p>{p("model.numbers")}</p>
      <p>{p("model.laser")}</p>
      <p>{p("model.real")}</p>
      <p>
        {p("model.see_also")}{" "}
        {NEIGHBOURS.map((exhibit, k) => (
          <Fragment key={exhibit}>
            {k > 0 && ", "}
            <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
          </Fragment>
        ))}
      </p>
    </>
  );
}

export function AdaptivemirrorComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.air")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \Phi(f) = 0.023\;r_0^{-5/3} f^{-11/3} \\ \varphi_{\text{r}} = \varphi\,\bigl(1 - e^{2\pi i\,\vec f\cdot\vec v\,\tau}\bigr) \\ f \le \frac{1}{2d} \end{gathered}`}
        reads={p("computed.waves")}
        symbols={[
          symbol(String.raw`\Phi`, "Phi", "m²"),
          symbol("f", "f", "1/m"),
          symbol("r_0", "r0", "m"),
          symbol(String.raw`\varphi`, "phi", "rad"),
          symbol(String.raw`\varphi_{\text{r}}`, "phi_r", "rad"),
          symbol(String.raw`\vec v`, "v", "m/s"),
          symbol(String.raw`\tau`, "tau", "s"),
          symbol("d", "d", "m"),
        ]}
      />
      <Equation
        tex={String.raw`B(\vec\alpha) = \left|\,\overline{e^{\,i\varphi(\vec x)\,-\,2\pi i\,\vec\alpha\cdot\vec x/\lambda}}\,\right|^2`}
        reads={p("computed.star")}
        symbols={[
          symbol("B", "B"),
          symbol(String.raw`\vec\alpha`, "alpha", "rad"),
          symbol(String.raw`\varphi`, "phi", "rad"),
          symbol(String.raw`\vec x`, "x", "m"),
          symbol(String.raw`\lambda`, "lambda", "m"),
        ]}
      />
      <p>{p("computed.steps")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function AdaptivemirrorTrick({ start }: { start: Setup | null }) {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <p>{p("sweet.half")}</p>
      <p>{p("sweet.infrared")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <PatchesView start={start} />
          <figcaption className="text-center text-caption text-muted">{p("trick.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.time")}</p>
    </>
  );
}
