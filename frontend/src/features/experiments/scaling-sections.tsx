/**
 * The text below the play of "Why the elephant has thick legs": `ScalingModel`,
 * `ScalingComputed`, `ScalingTrick`.
 *
 * Apart from `scaling-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `scaling-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { LoadView } from "./scaling-views";
import type { Animal } from "./simulate/scaling";

/** The square and the cube, the load, the four builds and the measured bones. */
function BoneEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.scaling.model.${key}`);
  const s = (key: string) => t(`experiments.scaling.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`A_2 = A_1\,k^2, \qquad V_2 = V_1\,k^3, \qquad k = \frac{\ell_2}{\ell_1} = \left(\frac{M}{m_0}\right)^{1/3}`}
        reads={m("square")}
        symbols={[
          { tex: "A_1, A_2", meaning: s("A"), unit: "m²" },
          { tex: "V_1, V_2", meaning: s("V"), unit: "m³" },
          { tex: String.raw`\ell_1, \ell_2`, meaning: s("l"), unit: "m" },
          { tex: "k", meaning: s("k") },
          { tex: "M", meaning: s("M"), unit: "kg" },
          { tex: "m_0", meaning: s("m0"), unit: "kg" },
        ]}
      />
      <p>{m("square_numbers")}</p>
      <Equation
        tex={String.raw`\sigma = \frac{F}{A}, \qquad \frac{\sigma}{\sigma_0} = \frac{k^3}{k^2} = k`}
        reads={m("load")}
        symbols={[
          { tex: String.raw`\sigma, \sigma_0`, meaning: s("sigma"), unit: "N/m²" },
          { tex: "F", meaning: s("F"), unit: "N" },
          { tex: "A", meaning: s("A_bone"), unit: "m²" },
        ]}
      />
      <p>{m("load_numbers")}</p>
      <Equation
        tex={String.raw`c_1 = r^{1/3}, \qquad c_2 = r^{1/2}, \qquad c_3 = r^{1/2.749}, \qquad r = \frac{M}{m_0}`}
        reads={m("builds")}
        symbols={[
          { tex: "c_1", meaning: s("c1") },
          { tex: "c_2", meaning: s("c2") },
          { tex: "c_3", meaning: s("c3") },
          { tex: "r", meaning: s("r") },
        ]}
      />
      <p>{m("builds_numbers")}</p>
      <Equation
        tex={String.raw`\log_{10} M = 2.749\,\log_{10} C - 1.104`}
        reads={m("measured")}
        symbols={[
          { tex: "M", meaning: s("BM") },
          { tex: "C", meaning: s("C") },
        ]}
      />
      <p>{m("measured_numbers")}</p>
    </>
  );
}

/** The posture, the safety, the fire and the pulse. */
function LifeEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.scaling.model.${key}`);
  const s = (key: string) => t(`experiments.scaling.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`s = \frac{r}{\mathrm{EMA}\cdot c^2}, \qquad \mathrm{EMA} = \left(\frac{\min(M, 300\ \mathrm{kg})}{m_0}\right)^{0.25}`}
        reads={m("posture")}
        symbols={[
          { tex: "s", meaning: s("s") },
          { tex: String.raw`\mathrm{EMA}`, meaning: s("EMA") },
        ]}
      />
      <p>{m("posture_numbers")}</p>
      <Equation
        tex={String.raw`S = \frac{S_0}{s} < 1`}
        reads={m("safety")}
        symbols={[
          { tex: "S", meaning: s("S") },
          { tex: "S_0", meaning: s("S0") },
        ]}
      />
      <p>{m("safety_numbers")}</p>
      <Equation
        tex={String.raw`B = 70\,M^{3/4}\ \mathrm{kcal/d} = 3.39\,M^{3/4}\ \mathrm{W}, \qquad \frac{B}{M} = 3.39\,M^{-1/4}\ \mathrm{W/kg}`}
        reads={m("kleiber")}
        symbols={[
          { tex: "B", meaning: s("B"), unit: "W" },
          { tex: "M", meaning: s("M"), unit: "kg" },
        ]}
      />
      <p>{m("kleiber_numbers")}</p>
      <Equation
        tex={String.raw`B_{2/3} = B(m_0)\left(\frac{M}{m_0}\right)^{2/3}`}
        reads={m("surface")}
        symbols={[{ tex: "B_{2/3}", meaning: s("B_surface"), unit: "W" }]}
      />
      <p>{m("surface_numbers")}</p>
      <Equation
        tex={String.raw`f = 186\,M^{-1/4}\ \mathrm{min^{-1}}, \qquad \frac{B}{M\,f} = \frac{70\ \mathrm{kcal}}{186 \cdot 1440\ \mathrm{kg}} = 1.09\ \mathrm{J/kg}`}
        reads={m("pulse")}
        symbols={[{ tex: "f", meaning: s("f"), unit: "1/min" }]}
      />
      <p>{m("pulse_numbers")}</p>
    </>
  );
}

export function ScalingModel() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.scaling.model.intro")}</p>
      <BoneEquations />
      <LifeEquations />
    </>
  );
}

export function ScalingComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.scaling.computed.${key}`);
  const s = (key: string) => t(`experiments.scaling.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`M^* = m_0\,S_0^{1/e}, \quad e = 1 - 2p - q; \qquad M^*_{300} = 300\ \mathrm{kg}\cdot\left(\frac{S_0}{s_{300}}\right)^{1/(1 - 2p)}`}
        reads={c("breaking")}
        symbols={[
          { tex: "M^*", meaning: s("Mstar"), unit: "kg" },
          { tex: "e", meaning: s("e") },
          { tex: "p", meaning: s("p") },
          { tex: "q", meaning: s("q") },
          { tex: "M^*_{300}", meaning: s("Mstar300"), unit: "kg" },
          { tex: "s_{300}", meaning: s("s300") },
        ]}
      />
      <Equation
        tex={String.raw`b = \frac{\sum_i (x_i - \bar{x})(y_i - \bar{y})}{\sum_i (x_i - \bar{x})^2}, \qquad a = \bar{y} - b\,\bar{x}, \qquad x = \log_{10} M, \; y = \log_{10} B`}
        reads={c("fit")}
        symbols={[
          { tex: "b", meaning: s("b") },
          { tex: "a", meaning: s("a") },
          { tex: String.raw`x_i, y_i`, meaning: s("xy") },
        ]}
      />
      <p>{c("fit_numbers")}</p>
      <p>{c("left_out")}</p>
      <p>{c("living")}</p>
    </>
  );
}

export function ScalingTrick({ animal }: { animal: Animal | null }) {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.scaling.sweet.trick")}</p>
      <p>{t("experiments.scaling.sweet.numbers")}</p>
      {animal && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <LoadView animal={animal} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.scaling.trick.caption")}
          </figcaption>
        </figure>
      )}
    </>
  );
}
