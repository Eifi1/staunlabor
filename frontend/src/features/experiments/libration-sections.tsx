/**
 * The text below the shaking moon's play: `LibrationModel`, `LibrationComputed`, `LibrationTrick`.
 *
 * Apart from `libration-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the
 * page holds the state and the play, `libration-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { FocusView } from "./libration-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.libration.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.libration.${key}`), symbol };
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

/** Sideways: the ellipse, and what the sun adds. */
function SidewaysEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`\lambda = \nu - M \approx 2e\,\sin M`}
        reads={p("model.ellipse")}
        symbols={[
          symbol(String.raw`\lambda`, "lambda", "rad"),
          symbol(String.raw`\nu`, "nu", "rad"),
          symbol("M", "M", "rad"),
          symbol("e", "e"),
        ]}
      />
      <p>{p("model.ellipse_numbers")}</p>
      <Equation
        tex={String.raw`\begin{aligned} \Delta\lambda ={}& 1.27^\circ \sin(2D - M) \\ &+ 0.66^\circ \sin 2D \end{aligned}`}
        reads={p("model.sun")}
        symbols={[symbol(String.raw`\Delta\lambda`, "dlambda", "°"), symbol("D", "D", "rad"), symbol("M", "M", "rad")]}
      />
      <p>{p("model.sun_numbers")}</p>
    </>
  );
}

/** Up and down, and how much of the surface it all brings into view. */
function NodAndShareEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`\sin\beta = -\sin J\,\sin u`}
        reads={p("model.tilt")}
        symbols={[symbol(String.raw`\beta`, "beta", "rad"), symbol("J", "J", "rad"), symbol("u", "u", "rad")]}
      />
      <p>{p("model.tilt_numbers")}</p>
      <Equation
        tex={String.raw`\frac{A}{4\pi R^2} = \frac{1}{2\pi}\int_0^{2\pi} \frac{1 - \cos\theta(\varphi)}{2}\,d\varphi`}
        reads={p("model.share")}
        symbols={[
          symbol("A", "A", "km²"),
          symbol("R", "R", "km"),
          symbol(String.raw`\theta`, "theta", "rad"),
          symbol(String.raw`\varphi`, "phi", "rad"),
        ]}
      />
      <p>{p("model.share_numbers")}</p>
    </>
  );
}

export function LibrationModel() {
  const { p } = useWords();
  return (
    <>
      <SidewaysEquations />
      <NodAndShareEquations />
      <p>{p("model.published")}</p>
      <Linked text={p("model.why_locked")} exhibit="moonbrake" />
    </>
  );
}

export function LibrationComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`M = E - e\,\sin E`}
        reads={p("computed.kepler")}
        symbols={[symbol("M", "M", "rad"), symbol("E", "E", "rad"), symbol("e", "e")]}
      />
      <Equation
        tex={String.raw`\begin{aligned}\theta(\varphi) &= 90^\circ + 0.7^\circ \\ &\;\; + \max_t\,\arctan\frac{y\cos\varphi + z\sin\varphi}{x}\end{aligned}`}
        reads={p("computed.edge")}
        symbols={[
          symbol(String.raw`\theta`, "theta", "°"),
          symbol(String.raw`\varphi`, "phi", "rad"),
          symbol("t", "t", "d"),
          symbol("x,\\ y,\\ z", "xyz"),
        ]}
      />
      <p>{p("computed.horizon")}</p>
      <p>{p("computed.start")}</p>
      <p>{p("computed.left_out")}</p>
      <Linked text={p("computed.phases")} exhibit="phases" />
    </>
  );
}

export function LibrationTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <FocusView />
        <figcaption className="text-center text-caption text-muted">{p("focus.caption")}</figcaption>
      </figure>
      <p>{p("sweet.nod")}</p>
      <p>{p("sweet.look")}</p>
    </>
  );
}
