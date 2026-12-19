/**
 * The text below the rings under the lens' play: `RingsModel`, `RingsComputed`, `RingsTrick`.
 *
 * Apart from `rings-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `rings-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./rings-views";
import type { Rings } from "./simulate/rings";

/** The gap under the lens and the two reflections, added up. */
function GapEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.rings.model.${key}`);
  const s = (key: string) => t(`experiments.rings.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`t = \frac{r^2}{2R}`}
        reads={m("gap")}
        symbols={[
          { tex: "t", meaning: s("t"), unit: "m" },
          { tex: "r", meaning: s("r"), unit: "m" },
          { tex: "R", meaning: s("R"), unit: "m" },
        ]}
      />
      <p>{m("gap_numbers")}</p>
      <p>{m("waves_intro")}</p>
      <Equation
        tex={String.raw`r_1 = \frac{n_L - n}{n_L + n}, \qquad r_2 = \frac{n - n_P}{n + n_P}`}
        reads={m("fresnel")}
        symbols={[
          { tex: "r_1, r_2", meaning: s("r12") },
          { tex: "n_L, n_P", meaning: s("nLP") },
          { tex: "n", meaning: s("n") },
        ]}
      />
      <Equation
        tex={String.raw`\mathcal{R} = \frac{r_1^2 + r_2^2 + 2 r_1 r_2 \cos\varphi}{1 + r_1^2 r_2^2 + 2 r_1 r_2 \cos\varphi}, \qquad \varphi = \frac{4\pi\, n\, t}{\lambda}, \qquad \mathcal{T} = 1 - \mathcal{R}`}
        reads={m("airy")}
        symbols={[
          { tex: String.raw`\mathcal{R}, \mathcal{T}`, meaning: s("RT") },
          { tex: String.raw`\varphi`, meaning: s("phi"), unit: "rad" },
          { tex: String.raw`\lambda`, meaning: s("lambda"), unit: "m" },
        ]}
      />
      <p>{m("airy_numbers")}</p>
    </>
  );
}

/** The dark rings, the sodium lamp's two lines and the flat's contour lines. */
function RingEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.rings.model.${key}`);
  const s = (key: string) => t(`experiments.rings.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`2\, n\, t_m = m\, \lambda \ \Rightarrow\ r_m = \sqrt{\frac{m\, \lambda\, R}{n}}`}
        reads={m("dark")}
        symbols={[
          { tex: "m", meaning: s("m") },
          { tex: "t_m, r_m", meaning: s("tm"), unit: "m" },
        ]}
      />
      <p>{m("dark_numbers")}</p>
      <Equation
        tex={String.raw`N = \frac{(\lambda_1 + \lambda_2)/2}{\lambda_2 - \lambda_1}, \qquad 2\, n\, t_\times = \frac{\lambda_1 \lambda_2}{2\,(\lambda_2 - \lambda_1)}`}
        reads={m("sodium")}
        symbols={[
          { tex: "N", meaning: s("N") },
          { tex: String.raw`\lambda_1, \lambda_2`, meaning: s("lambda12"), unit: "m" },
          { tex: String.raw`t_\times`, meaning: s("tx"), unit: "m" },
        ]}
      />
      <p>{m("sodium_numbers")}</p>
      <Equation
        tex={String.raw`t = \alpha\,(x + x_0) + h\, e^{-d^2/w^2}, \qquad \Delta x = \frac{\lambda}{2\, n\, \alpha}`}
        reads={m("flat")}
        symbols={[
          { tex: String.raw`\alpha`, meaning: s("alpha") },
          { tex: "x, x_0", meaning: s("x"), unit: "m" },
          { tex: "h", meaning: s("h"), unit: "m" },
          { tex: "d, w", meaning: s("dw"), unit: "m" },
          { tex: String.raw`\Delta x`, meaning: s("dx"), unit: "m" },
        ]}
      />
      <p>{m("flat_numbers")}</p>
    </>
  );
}

export function RingsModel() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.rings.model.intro")}</p>
      <GapEquations />
      <RingEquations />
    </>
  );
}

export function RingsComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.rings.computed.${key}`);
  const s = (key: string) => t(`experiments.rings.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`V(t) = \frac{\mathcal{R}_{\max} - \mathcal{R}_{\min}}{\mathcal{R}_{\max} + \mathcal{R}_{\min}} \cdot \frac{\left| \sum_j w_j\, \operatorname{sinc}\!\left(\tfrac{\Delta\varphi_j}{2}\right) e^{\,i\, 4\pi n t/\lambda_j} \right|}{\sum_j w_j}, \qquad \Delta\varphi_j = \frac{4\pi\, n\, t\, \Delta\lambda}{\lambda_j^2}`}
        reads={c("contrast")}
        symbols={[
          { tex: "V", meaning: s("V") },
          { tex: "w_j", meaning: s("w") },
          { tex: String.raw`\lambda_j, \Delta\lambda`, meaning: s("lambdaj"), unit: "m" },
          { tex: String.raw`\mathcal{R}_{\max}, \mathcal{R}_{\min}`, meaning: s("Rmaxmin") },
        ]}
      />
      <p>{c("colour_intro")}</p>
      <Equation
        tex={String.raw`X = \sum_\lambda S(\lambda)\, \frac{\mathcal{R}(\lambda, t)}{\mathcal{R}_{\max}}\, \bar{x}(\lambda)\, \Delta\lambda, \quad Y = \ldots\, \bar{y}(\lambda), \quad Z = \ldots\, \bar{z}(\lambda)`}
        reads={c("colour")}
        symbols={[
          { tex: "X, Y, Z", meaning: s("XYZ") },
          { tex: "S", meaning: s("S") },
          { tex: String.raw`\bar{x}, \bar{y}, \bar{z}`, meaning: s("xyz") },
        ]}
      />
      <p>{c("solved")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function RingsTrick({ air, young }: { air: Rings | null; young: Rings | null }) {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.rings.sweet.trick")}</p>
      <p>{t("experiments.rings.sweet.numbers")}</p>
      {air && young && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView air={air} young={young} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.rings.trick.caption")}
          </figcaption>
        </figure>
      )}
    </>
  );
}
