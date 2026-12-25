/**
 * The text below the play of the light in slices: `DimmerModel`, `DimmerComputed`, `DimmerTrick`.
 *
 * Apart from `dimmer-page.tsx` from the first line (the size limits): the page holds the state and the play,
 * `dimmer-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { SliceView } from "./dimmer-views";
import { exhibitEntry, type Exhibit } from "./exhibits";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  return {
    p: (key: string) => t(`experiments.dimmer.${key}`),
    symbol: (tex: string, key: string, unit?: string) => ({
      tex,
      meaning: t(`experiments.dimmer.symbols.${key}`),
      unit,
    }),
  };
}

/** A paragraph that ends in the name of another exhibit, a link to it. */
function Linked({ text, exhibit }: { text: string; exhibit: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  );
}

export function DimmerModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`p = \begin{cases} 0 & \varphi < \alpha \\ 2\sin^2\varphi & \varphi \ge \alpha \end{cases}`}
        reads={p("model.moment")}
        symbols={[
          symbol("p", "p"),
          symbol(String.raw`\varphi`, "phi", "rad"),
          symbol(String.raw`\alpha`, "alpha", "rad"),
        ]}
      />
      <Equation
        tex={String.raw`s = 1 - \frac{\alpha}{\pi} + \frac{\sin 2\alpha}{2\pi}`}
        reads={p("model.share")}
        symbols={[symbol("s", "s"), symbol(String.raw`\alpha`, "alpha", "rad")]}
      />
      <Equation
        tex={String.raw`\tau\,\frac{\mathrm{d}L}{\mathrm{d}t} = p - L`}
        reads={p("model.lag")}
        symbols={[symbol("L", "L"), symbol(String.raw`\tau`, "tau", "s"), symbol("t", "t", "s"), symbol("p", "p")]}
      />
      <p>{p("model.ripple")}</p>
      <Linked text={p("model.eye")} exhibit="flicker" />
      <p>{p("model.led")}</p>
      <p>{p("model.buzz")}</p>
    </>
  );
}

export function DimmerComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.how")}</p>
      <Equation
        tex={String.raw`U_\text{eff} = U\sqrt{s}`}
        reads={p("computed.effective")}
        symbols={[symbol(String.raw`U_\text{eff}`, "Ueff", "V"), symbol("U", "U", "V"), symbol("s", "s")]}
      />
      <Equation
        tex={String.raw`\frac{\Phi}{\Phi_0} = \left(\frac{U_\text{eff}}{U}\right)^{3.4}`}
        reads={p("computed.light")}
        symbols={[
          symbol(String.raw`\Phi`, "Phi", "lm"),
          symbol(String.raw`\Phi_0`, "Phi0", "lm"),
          symbol(String.raw`U_\text{eff}`, "Ueff", "V"),
          symbol("U", "U", "V"),
        ]}
      />
      <p>{p("computed.measured")}</p>
      <Equation
        tex={String.raw`P_R = P\sqrt{s}\,\bigl(1 - \sqrt{s}\bigr)`}
        reads={p("computed.resistor")}
        symbols={[symbol("P_R", "PR", "W"), symbol("P", "P", "W"), symbol("s", "s")]}
      />
      <p>{p("computed.lag")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function DimmerTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <SliceView />
        <figcaption className="text-center text-caption text-muted">{p("slices.caption")}</figcaption>
      </figure>
      <p>{p("sweet.dial")}</p>
      <p>{p("sweet.resistor")}</p>
      <Linked text={p("sweet.mains")} exhibit="mains" />
    </>
  );
}
