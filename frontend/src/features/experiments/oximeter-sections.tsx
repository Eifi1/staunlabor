/**
 * The text below the play of the clip on the finger: `OximeterModel`, `OximeterComputed`,
 * `OximeterTrick`.
 *
 * Apart from `oximeter-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the
 * page holds the state and the play, `oximeter-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { SpectrumChart } from "./oximeter-views";

/** What a layer of blood takes from the light, and how that hangs on its oxygen. */
function LightEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.oximeter.model.${key}`);
  const s = (key: string) => t(`experiments.oximeter.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`I = I_0 \cdot 10^{-\varepsilon\,c\,d}`}
        reads={m("beer")}
        symbols={[
          { tex: "I", meaning: s("I") },
          { tex: "I_0", meaning: s("I0") },
          { tex: String.raw`\varepsilon`, meaning: s("eps"), unit: "l/(mol·cm)" },
          { tex: "c", meaning: s("c"), unit: "mol/l" },
          { tex: "d", meaning: s("d"), unit: "cm" },
        ]}
      />
      <Equation
        tex={String.raw`\varepsilon(S) = S\,\varepsilon_{\mathrm{O_2}} + (1 - S)\,\varepsilon_{0}`}
        reads={m("colour")}
        symbols={[
          { tex: "S", meaning: s("S") },
          { tex: String.raw`\varepsilon_{\mathrm{O_2}}`, meaning: s("epsO2"), unit: "l/(mol·cm)" },
          { tex: String.raw`\varepsilon_{0}`, meaning: s("eps0"), unit: "l/(mol·cm)" },
        ]}
      />
    </>
  );
}

/** The ratio in which all but the blood's colour cancels, and the line that turns it into a reading. */
function ReadingEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.oximeter.model.${key}`);
  const s = (key: string) => t(`experiments.oximeter.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`R = \frac{\ln(I_0/I)_{660}}{\ln(I_0/I)_{940}} = \frac{\varepsilon_{660}(S)}{\ell\,\varepsilon_{940}(S)}`}
        reads={m("ratio")}
        symbols={[
          { tex: "R", meaning: s("R") },
          { tex: "I_0", meaning: s("I0") },
          { tex: "I", meaning: s("I") },
          { tex: String.raw`\varepsilon_{660},\ \varepsilon_{940}`, meaning: s("eps2"), unit: "l/(mol·cm)" },
          { tex: String.raw`\ell`, meaning: s("l") },
          { tex: "S", meaning: s("S") },
        ]}
      />
      <p>{m("ratio_numbers")}</p>
      <Equation
        tex={String.raw`S_p = 1.10 - 0.25\,R`}
        reads={m("calibration")}
        symbols={[
          { tex: "S_p", meaning: s("Sp") },
          { tex: "R", meaning: s("R") },
        ]}
      />
    </>
  );
}

export function OximeterModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.oximeter.model.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <LightEquations />
      <ReadingEquations />
      <p>{m("volunteers")}</p>
      <p>{m("skin")}</p>
      <p>{m("monoxide")}</p>
    </>
  );
}

export function OximeterComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.oximeter.computed.${key}`);
  const s = (key: string) => t(`experiments.oximeter.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`S = \frac{\varepsilon_{0,660} - \ell R\,\varepsilon_{0,940}}{\varepsilon_{0,660} - \varepsilon_{\mathrm{O_2},660} + \ell R\,(\varepsilon_{\mathrm{O_2},940} - \varepsilon_{0,940})}`}
        reads={c("law")}
        symbols={[
          { tex: "S", meaning: s("S") },
          { tex: "R", meaning: s("R") },
          { tex: String.raw`\ell`, meaning: s("l") },
          { tex: String.raw`\varepsilon_{\mathrm{O_2}}`, meaning: s("epsO2"), unit: "l/(mol·cm)" },
          { tex: String.raw`\varepsilon_{0}`, meaning: s("eps0"), unit: "l/(mol·cm)" },
        ]}
      />
      <p>{c("solved")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function OximeterTrick() {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.oximeter.sweet.${key}`);
  return (
    <>
      <p>{w("beat")}</p>
      <p>{w("colours")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <SpectrumChart />
        <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
      </figure>
      <p>{w("aoyagi")}</p>
    </>
  );
}
