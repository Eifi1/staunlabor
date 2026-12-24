/**
 * The text below the blood's play: `OxygenModel`, `OxygenComputed`, `OxygenTrick`.
 *
 * Apart from `oxygen-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `oxygen-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./oxygen-views";
import type { Blood } from "./simulate/oxygen";

/** The curve, and what acid does to it. */
function CurveEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.oxygen.model.${key}`);
  const s = (key: string) => t(`experiments.oxygen.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`S(p) = \frac{p^n}{p_{50}^{\,n} + p^n}, \quad \frac{S}{1 - S} = \left(\frac{p}{p_{50}}\right)^{n}`}
        reads={m("hill")}
        symbols={[
          { tex: "S", meaning: s("S") },
          { tex: "p", meaning: s("p"), unit: "mmHg" },
          { tex: "p_{50}", meaning: s("p50"), unit: "mmHg" },
          { tex: "n", meaning: s("n") },
        ]}
      />
      <p>{m("hill_numbers")}</p>
      <Equation
        tex={String.raw`p_{50}' = p_{50}\;e^{\,1.2\,(7.4 - \mathrm{pH})}`}
        reads={m("acid")}
        symbols={[
          { tex: "p_{50}'", meaning: s("p50s"), unit: "mmHg" },
          { tex: String.raw`\mathrm{pH}`, meaning: s("pH") },
        ]}
      />
      <p>{m("acid_numbers")}</p>
    </>
  );
}

/** The oxygen in the lung, what is handed over, and the carrier that would hand over most. */
function PlaceEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.oxygen.model.${key}`);
  const s = (key: string) => t(`experiments.oxygen.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`\begin{gathered} p_L = 0.21\,(p_0 - 47) - \frac{40}{a}\bigl(0.21 + \tfrac{0.79}{0.85}\bigr) \\[6pt] p_0 = e^{\,6.63268 - 0.1112\,h - 0.00149\,h^2} \end{gathered}`}
        reads={m("lung")}
        symbols={[
          { tex: "p_L", meaning: s("pL"), unit: "mmHg" },
          { tex: "p_0", meaning: s("p0"), unit: "mmHg" },
          { tex: "a", meaning: s("a") },
          { tex: "h", meaning: s("h"), unit: "km" },
        ]}
      />
      <p>{m("lung_numbers")}</p>
      <Equation
        tex={String.raw`\Delta C = 1.34 \cdot 150 \cdot \bigl(S(p_L) - S(p_G)\bigr)`}
        reads={m("given")}
        symbols={[
          { tex: String.raw`\Delta C`, meaning: s("dC"), unit: "ml/l" },
          { tex: "p_G", meaning: s("pG"), unit: "mmHg" },
        ]}
      />
      <p>{m("given_numbers")}</p>
      <Equation
        tex={String.raw`\begin{gathered} p_{50} = \sqrt{p_L\,p_G} \ \Rightarrow \\[6pt] \Delta C_{\max} = 1.34 \cdot 150 \cdot \tanh\!\left(\frac{n}{4}\,\ln\frac{p_L}{p_G}\right) \end{gathered}`}
        reads={m("best")}
        symbols={[{ tex: String.raw`\Delta C_{\max}`, meaning: s("dCmax"), unit: "ml/l" }]}
      />
      <p>{m("best_numbers")}</p>
    </>
  );
}

export function OxygenModel() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.oxygen.model.intro")}</p>
      <CurveEquations />
      <PlaceEquations />
      <p>{t("experiments.oxygen.model.others")}</p>
    </>
  );
}

export function OxygenComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.oxygen.computed.${key}`);
  const s = (key: string) => t(`experiments.oxygen.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`S_{79}(p) = \frac{p^3 + 150\,p}{p^3 + 150\,p + 23\,400}`}
        reads={c("standard")}
        symbols={[{ tex: "S_{79}", meaning: s("S79") }]}
      />
      <p>{c("standard_numbers")}</p>
      <Equation
        tex={String.raw`p = p_{50}'\left(\frac{S}{1 - S}\right)^{1/n}`}
        reads={c("inverse")}
        symbols={[
          { tex: "p", meaning: s("prest"), unit: "mmHg" },
          { tex: "S", meaning: s("Srest") },
        ]}
      />
      <p>{c("inverse_numbers")}</p>
      <p>{c("source")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function OxygenTrick({ b }: { b: Blood | null }) {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.oxygen.sweet.trick")}</p>
      <p>{t("experiments.oxygen.sweet.numbers")}</p>
      {b && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView b={b} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.oxygen.trick.caption")}
          </figcaption>
        </figure>
      )}
    </>
  );
}
