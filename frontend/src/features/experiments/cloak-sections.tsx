/**
 * The text below the glass that vanishes in oil's play: `CloakModel`, `CloakComputed`, `CloakTrick`.
 *
 * Apart from `cloak-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `cloak-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { ReflectanceChart } from "./cloak-views";
import type { Light, Tank } from "./simulate/cloak";

/** What a face throws back, head on and at an angle. */
function FaceEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.cloak.model.${key}`);
  const s = (key: string) => t(`experiments.cloak.symbols.${key}`);
  return (
    <>
      <p>{m("fresnel_intro")}</p>
      <Equation
        tex={String.raw`R_0 = \left(\frac{n_1 - n_2}{n_1 + n_2}\right)^{2}`}
        reads={m("r0")}
        symbols={[
          { tex: "R_0", meaning: s("R0") },
          { tex: "n_1, n_2", meaning: s("n12") },
        ]}
      />
      <Equation
        tex={String.raw`R_s = \left(\frac{n_1\cos\theta_i - n_2\cos\theta_t}{n_1\cos\theta_i + n_2\cos\theta_t}\right)^{2}, \quad R_p = \left(\frac{n_1\cos\theta_t - n_2\cos\theta_i}{n_1\cos\theta_t + n_2\cos\theta_i}\right)^{2}, \quad R = \tfrac{1}{2}(R_s + R_p), \quad n_1\sin\theta_i = n_2\sin\theta_t`}
        reads={m("angled")}
        symbols={[
          { tex: "R_s, R_p", meaning: s("Rsp") },
          { tex: "R", meaning: s("R") },
          { tex: String.raw`\theta_i, \theta_t`, meaning: s("theta"), unit: "rad" },
        ]}
      />
      <p>{m("r_numbers")}</p>
    </>
  );
}

/** A ray through the rod's circle to the wall, and the rod as a lens. */
function RayEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.cloak.model.${key}`);
  const s = (key: string) => t(`experiments.cloak.symbols.${key}`);
  return (
    <>
      <p>{m("ray_intro")}</p>
      <Equation
        tex={String.raw`\sin\theta_i = \frac{b}{r}, \qquad \sin\theta_t = \frac{\sin\theta_i}{m}, \qquad m = \frac{n_g}{n_l}, \qquad D = 2\,(\theta_i - \theta_t)`}
        reads={m("ray")}
        symbols={[
          { tex: "b", meaning: s("b"), unit: "mm" },
          { tex: "r", meaning: s("r"), unit: "mm" },
          { tex: "m", meaning: s("m") },
          { tex: "n_g, n_l", meaning: s("ngl") },
          { tex: "D", meaning: s("D"), unit: "rad" },
        ]}
      />
      <Equation
        tex={String.raw`\Delta y = r\sin(2\theta_t - \theta_i) - \big(d - r\cos(2\theta_t - \theta_i)\big)\tan D - b, \qquad |\Delta y| \ge (E + d)\tan\alpha`}
        reads={m("wall")}
        symbols={[
          { tex: String.raw`\Delta y`, meaning: s("dy"), unit: "mm" },
          { tex: "d", meaning: s("d"), unit: "mm" },
          { tex: "E", meaning: s("E"), unit: "mm" },
          { tex: String.raw`\alpha`, meaning: s("alpha"), unit: "′" },
        ]}
      />
      <p>{m("wall_numbers")}</p>
      <p>{m("lens_intro")}</p>
      <Equation
        tex={String.raw`f = \frac{m \cdot 2r}{4\,(m - 1)}, \qquad M = \frac{f}{f - d}`}
        reads={m("lens")}
        symbols={[
          { tex: "f", meaning: s("f"), unit: "mm" },
          { tex: "M", meaning: s("M") },
        ]}
      />
      <p>{m("lens_numbers")}</p>
    </>
  );
}

/** Every index as two of Cauchy's terms, and where glass and liquid agree. */
function ColourEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.cloak.model.${key}`);
  const s = (key: string) => t(`experiments.cloak.symbols.${key}`);
  return (
    <>
      <p>{m("colour_intro")}</p>
      <Equation
        tex={String.raw`n(\lambda) = A + \frac{B}{\lambda^2}, \quad B = \frac{n_F - n_C}{\lambda_F^{-2} - \lambda_C^{-2}}, \quad A = n_0 - \frac{B}{\lambda_0^2}, \quad V = \frac{n_d - 1}{n_F - n_C}`}
        reads={m("colour")}
        symbols={[
          { tex: String.raw`n(\lambda)`, meaning: s("n") },
          { tex: String.raw`\lambda`, meaning: s("lambda"), unit: "µm" },
          { tex: "A", meaning: s("A") },
          { tex: "B", meaning: s("B"), unit: "µm²" },
          { tex: "n_F, n_C", meaning: s("nFC") },
          { tex: String.raw`n_0, \lambda_0`, meaning: s("n0") },
          { tex: "V", meaning: s("V") },
        ]}
      />
      <Equation
        tex={String.raw`A_g + \frac{B_g}{\lambda_*^2} = A_l + \frac{B_l}{\lambda_*^2} \ \Rightarrow\ \lambda_* = \sqrt{\frac{B_g - B_l}{A_l - A_g}}`}
        reads={m("crossing")}
        symbols={[
          { tex: String.raw`\lambda_*`, meaning: s("lstar"), unit: "µm" },
          { tex: "A_g, B_g", meaning: s("ABg") },
          { tex: "A_l, B_l", meaning: s("ABl") },
        ]}
      />
      <p>{m("colour_numbers")}</p>
    </>
  );
}

export function CloakModel() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.cloak.model.intro")}</p>
      <FaceEquations />
      <RayEquations />
      <ColourEquations />
    </>
  );
}

export function CloakComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.cloak.computed.${key}`);
  const s = (key: string) => t(`experiments.cloak.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`|\Delta y(b_*)| = (E + d)\tan\alpha, \qquad s = 1 - \frac{b_*}{r}`}
        reads={c("share")}
        symbols={[
          { tex: "b_*", meaning: s("bstar"), unit: "mm" },
          { tex: "s", meaning: s("s") },
          { tex: "r", meaning: s("r"), unit: "mm" },
        ]}
      />
      <p>{c("numbers")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function CloakTrick({ tank, light }: { tank: Tank | null; light: Light }) {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.cloak.sweet.trick")}</p>
      <p>{t("experiments.cloak.sweet.numbers")}</p>
      {tank && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <ReflectanceChart tank={tank} light={light} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.cloak.trick.caption")}
          </figcaption>
        </figure>
      )}
    </>
  );
}
