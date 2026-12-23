/**
 * The text below the play of the colour that comes from the size: `QuantumdotModel`,
 * `QuantumdotComputed`, `QuantumdotTrick`.
 *
 * Apart from `quantumdot-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `quantumdot-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { SizesView } from "./quantumdot-views";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.quantumdot.${part}.${key}`);
}

/** The straight box, and the grain as a round one with two particles in it. */
function BoxEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`E_n = \frac{n^2\,h^2}{8\,m\,L^2}`}
        reads={m("levels")}
        symbols={[
          { tex: "E_n", meaning: s("En"), unit: "J" },
          { tex: "n", meaning: s("n") },
          { tex: "h", meaning: s("h"), unit: "J·s" },
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: "L", meaning: s("L"), unit: "m" },
        ]}
      />
      <p>{m("hole")}</p>
      <Equation
        tex={String.raw`E = E_g + \frac{h^2}{8 R^2}\left(\frac{1}{m_e} + \frac{1}{m_h}\right) - \frac{1.8\,e^2}{4\pi\varepsilon_0\,\varepsilon\,R}`}
        reads={m("grain")}
        symbols={[
          { tex: "E", meaning: s("E"), unit: "J" },
          { tex: "E_g", meaning: s("Eg"), unit: "J" },
          { tex: "h", meaning: s("h"), unit: "J·s" },
          { tex: "R", meaning: s("R"), unit: "m" },
          { tex: "m_e", meaning: s("me"), unit: "kg" },
          { tex: "m_h", meaning: s("mh"), unit: "kg" },
          { tex: "e", meaning: s("e"), unit: "C" },
          { tex: String.raw`\varepsilon_0`, meaning: s("eps0"), unit: "F/m" },
          { tex: String.raw`\varepsilon`, meaning: s("eps") },
        ]}
      />
    </>
  );
}

export function QuantumdotModel() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("intro")}</p>
      <BoxEquations />
      <Equation
        tex={String.raw`\lambda = \frac{h\,c}{E}`}
        reads={m("light")}
        symbols={[
          { tex: String.raw`\lambda`, meaning: s("lambda"), unit: "m" },
          { tex: "h", meaning: s("h"), unit: "J·s" },
          { tex: "c", meaning: s("c"), unit: "m/s" },
          { tex: "E", meaning: s("E"), unit: "J" },
        ]}
      />
      <p>{m("prize")}</p>
      <p>{m("screens")}</p>
      <p>{m("poison")}</p>
    </>
  );
}

export function QuantumdotComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`D = 1.6122\!\cdot\!10^{-9}\lambda^4 - 2.6575\!\cdot\!10^{-6}\lambda^3 + 1.6242\!\cdot\!10^{-3}\lambda^2 - 0.4277\,\lambda + 41.57`}
        reads={c("sizing")}
        symbols={[
          { tex: "D", meaning: s("D"), unit: "nm" },
          { tex: String.raw`\lambda`, meaning: s("lambda_abs"), unit: "nm" },
        ]}
      />
      <p>{c("shift")}</p>
      <Equation
        tex={String.raw`N = 2\,\frac{\pi D^3}{6}\,\frac{\varrho\,N_A}{M}`}
        reads={c("atoms")}
        symbols={[
          { tex: "N", meaning: s("N") },
          { tex: "D", meaning: s("D"), unit: "m" },
          { tex: String.raw`\varrho`, meaning: s("rho"), unit: "kg/m³" },
          { tex: "N_A", meaning: s("NA"), unit: "1/mol" },
          { tex: "M", meaning: s("M"), unit: "kg/mol" },
        ]}
      />
      <p>{c("constants")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function QuantumdotTrick() {
  const w = useWords("sweet");
  return (
    <>
      <p>{w("trick")}</p>
      <p>{w("numbers")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <SizesView />
        <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
      </figure>
      <p>{w("limits")}</p>
    </>
  );
}
