/**
 * The text below the play of paper, sheet metal or lead: `ShieldingModel`,
 * `ShieldingComputed`, `ShieldingTrick`.
 *
 * Apart from `shielding-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `shielding-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { ReachChart } from "./shielding-views";

/** The model's and the symbols' words. */
function useWords() {
  const { t } = useTranslation();
  return {
    m: (key: string) => t(`experiments.shielding.model.${key}`),
    s: (key: string) => t(`experiments.shielding.symbols.${key}`),
  };
}

/** The two that have an end: the thickness as a mass, and the betas' range. */
function EndEquations() {
  const { m, s } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`\sigma = \varrho\,x`}
        reads={m("mass")}
        symbols={[
          { tex: String.raw`\sigma`, meaning: s("sigma"), unit: "g/cm²" },
          { tex: String.raw`\varrho`, meaning: s("rho"), unit: "g/cm³" },
          { tex: "x", meaning: s("x"), unit: "cm" },
        ]}
      />
      <p>{m("alpha")}</p>
      <Equation
        tex={String.raw`\begin{gathered} N(\sigma) = N_0\,e^{-k\sigma}\ \ (\sigma < R) \\ R = 0.412\,E^{\,1.265 - 0.0954\,\ln E} \end{gathered}`}
        reads={m("beta")}
        symbols={[
          { tex: String.raw`N(\sigma)`, meaning: s("N") },
          { tex: "N_0", meaning: s("N0") },
          { tex: "k", meaning: s("k") },
          { tex: String.raw`\sigma`, meaning: s("sigma"), unit: "g/cm²" },
          { tex: "R", meaning: s("R") },
          { tex: "E", meaning: s("E") },
        ]}
      />
      <p>{m("beta_numbers")}</p>
    </>
  );
}

export function ShieldingModel() {
  const { m, s } = useWords();
  return (
    <>
      <p>{m("intro")}</p>
      <EndEquations />
      <Equation
        tex={String.raw`N(x) = N_0\,e^{-\mu x}, \qquad x_{1/2} = \frac{\ln 2}{\mu}`}
        reads={m("gamma")}
        symbols={[
          { tex: "N(x)", meaning: s("Nx") },
          { tex: "N_0", meaning: s("N0") },
          { tex: String.raw`\mu`, meaning: s("mu"), unit: "1/cm" },
          { tex: "x", meaning: s("x"), unit: "cm" },
          { tex: "x_{1/2}", meaning: s("half"), unit: "cm" },
        ]}
      />
      <p>{m("gamma_numbers")}</p>
      <p>{m("weight")}</p>
      <Equation
        tex={String.raw`\frac{N(r)}{N(r_0)} = \left(\frac{r_0}{r}\right)^2`}
        reads={m("distance")}
        symbols={[
          { tex: "N(r)", meaning: s("Nr") },
          { tex: "r_0", meaning: s("r0"), unit: "m" },
          { tex: "r", meaning: s("r"), unit: "m" },
        ]}
      />
      <p>{m("distance_numbers")}</p>
    </>
  );
}

export function ShieldingComputed() {
  const { t } = useTranslation();
  const { s } = useWords();
  const c = (key: string) => t(`experiments.shielding.computed.${key}`);
  return (
    <>
      <p>{c("tables")}</p>
      <Equation
        tex={String.raw`x = -\frac{\ln(1-u)}{\mu}`}
        reads={c("random")}
        symbols={[
          { tex: "x", meaning: s("depth"), unit: "cm" },
          { tex: "u", meaning: s("u") },
          { tex: String.raw`\mu`, meaning: s("mu"), unit: "1/cm" },
        ]}
      />
      <p>{c("scatter")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function ShieldingTrick() {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.shielding.sweet.${key}`);
  return (
    <>
      <p>{w("trick")}</p>
      <p>{w("gamma")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <ReachChart />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.shielding.reach.caption")}
        </figcaption>
      </figure>
      <p>{w("detector")}</p>
    </>
  );
}
