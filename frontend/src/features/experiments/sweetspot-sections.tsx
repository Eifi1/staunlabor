/**
 * The text below the sweet spot's play: `SweetspotModel`, `SweetspotComputed`, `SweetspotTrick`.
 * The page holds the state and the play, `sweetspot-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import type { Rod } from "./simulate/sweetspot";
import { TrickView } from "./sweetspot-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.sweetspot.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.sweetspot.${key}`), symbol };
}

export function SweetspotModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`v = J \left( \frac{1}{M} - \frac{p\,b}{I} \right)`}
        reads={p("model.jolt")}
        symbols={[
          symbol("v", "v", "m/s"),
          symbol("J", "J", "N·s"),
          symbol("M", "M", "kg"),
          symbol("p", "p", "m"),
          symbol("b", "b", "m"),
          symbol("I", "I", "kg·m²"),
        ]}
      />
      <p>{p("model.jolt_numbers")}</p>
      <Equation
        tex={String.raw`b = \frac{I}{p\,M}`}
        reads={p("model.percussion")}
        symbols={[symbol("b", "b", "m"), symbol("I", "I", "kg·m²"), symbol("p", "p", "m"), symbol("M", "M", "kg")]}
      />
      <p>{p("model.percussion_numbers")}</p>
      <p>{p("model.buzz_intro")}</p>
      <Equation
        tex={String.raw`A = \frac{J}{M_S}\,\bigl|\varphi(x)\,\varphi(g)\bigr|`}
        reads={p("model.buzz")}
        symbols={[
          symbol("A", "A", "m/s"),
          symbol("J", "J", "N·s"),
          symbol("M_S", "MS", "kg"),
          symbol(String.raw`\varphi`, "phi"),
          symbol("x", "x", "m"),
          symbol("g", "grip", "m"),
        ]}
      />
      <p>{p("model.buzz_numbers")}</p>
      <p>{p("model.hand")}</p>
    </>
  );
}

export function SweetspotComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.intro")}</p>
      <Equation
        tex={String.raw`\varphi'''' = \lambda^4 \varphi, \qquad \cosh\lambda \,\cos\lambda = 1`}
        reads={p("computed.shape")}
        symbols={[symbol(String.raw`\varphi`, "phi"), symbol(String.raw`\lambda`, "lambda")]}
      />
      <p>{p("computed.weight")}</p>
      <Equation
        tex={String.raw`f = f_0 \left( \frac{\lambda}{\lambda_0} \right)^2`}
        reads={p("computed.pitch")}
        symbols={[
          symbol("f", "f", "Hz"),
          symbol("f_0", "f0", "Hz"),
          symbol(String.raw`\lambda`, "lambda"),
          symbol(String.raw`\lambda_0`, "lambda0"),
        ]}
      />
      <Equation
        tex={String.raw`S = -\frac{v}{\dfrac{1}{M} + \dfrac{p^2}{I}}`}
        reads={p("computed.axle")}
        symbols={[
          symbol("S", "S", "N·s"),
          symbol("v", "v", "m/s"),
          symbol("M", "M", "kg"),
          symbol("p", "p", "m"),
          symbol("I", "I", "kg·m²"),
        ]}
      />
      <Equation
        tex={String.raw`T = 2\pi \sqrt{\frac{p + b}{g_0}}`}
        reads={p("computed.swing")}
        symbols={[symbol("T", "T", "s"), symbol("p", "p", "m"), symbol("b", "b", "m"), symbol("g_0", "g0", "m/s²")]}
      />
      <p>{p("computed.sources")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function SweetspotTrick({ rod }: { rod: Rod | null }) {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      {rod && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView rod={rod} />
          <figcaption className="text-center text-caption text-muted">{p("trick.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.two")}</p>
      <p>{p("sweet.real")}</p>
      <p>{p("sweet.home")}</p>
    </>
  );
}
