/**
 * The text below the crystal's play: `SparModel`, `SparComputed`, `SparTrick`.
 *
 * Apart from `spar-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `spar-views.tsx` and
 * `spar-trick.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { figures, type Crystal } from "./simulate/spar";
import { HuygensView, WalkChart } from "./spar-trick";

/** The two indices, and where the rhomb's axis stands. */
function CrystalEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.spar.model.${key}`);
  const s = (key: string) => t(`experiments.spar.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`n^2 - 1 = C_1 + \frac{C_2\,\lambda^2}{\lambda^2 - C_3} + \frac{C_4\,\lambda^2}{\lambda^2 - C_5}`}
        reads={m("sellmeier")}
        symbols={[
          { tex: "n", meaning: s("n") },
          { tex: String.raw`\lambda`, meaning: s("lambda"), unit: "µm" },
          { tex: String.raw`C_1 \ldots C_5`, meaning: s("C") },
        ]}
      />
      <p>{m("indices_numbers")}</p>
      <p>{m("axis_intro")}</p>
      <Equation
        tex={String.raw`\cos^2\theta = \frac{1 + 2\cos\delta}{3}, \qquad \delta = 74^\circ 55'`}
        reads={m("axis")}
        symbols={[
          { tex: String.raw`\theta`, meaning: s("theta_axis"), unit: "°" },
          { tex: String.raw`\delta`, meaning: s("delta"), unit: "°" },
        ]}
      />
      <p>{m("axis_numbers")}</p>
    </>
  );
}

/** The extraordinary wave, its ray and the second image. */
function RayEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.spar.model.${key}`);
  const s = (key: string) => t(`experiments.spar.symbols.${key}`);
  return (
    <>
      <p>{m("wave_intro")}</p>
      <Equation
        tex={String.raw`\frac{1}{n(\theta)^2} = \frac{\cos^2\theta}{n_o^2} + \frac{\sin^2\theta}{n_e^2}`}
        reads={m("wave")}
        symbols={[
          { tex: String.raw`n(\theta)`, meaning: s("n_theta") },
          { tex: "n_o", meaning: s("n_o") },
          { tex: "n_e", meaning: s("n_e") },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "°" },
        ]}
      />
      <Equation
        tex={String.raw`\tan(\theta + \rho) = \left(\frac{n_o}{n_e}\right)^{\!2} \tan\theta`}
        reads={m("ray")}
        symbols={[
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "°" },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "°" },
        ]}
      />
      <Equation
        tex={String.raw`s = d\,\tan\rho`}
        reads={m("shift")}
        symbols={[
          { tex: "s", meaning: s("s"), unit: "mm" },
          { tex: "d", meaning: s("d"), unit: "mm" },
        ]}
      />
      <p>{m("ray_numbers")}</p>
    </>
  );
}

/** The two images' light, behind a filter or a second crystal. */
function LightEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.spar.model.${key}`);
  const s = (key: string) => t(`experiments.spar.symbols.${key}`);
  return (
    <>
      <p>{m("light_intro")}</p>
      <Equation
        tex={String.raw`I = I_0\,\cos^2(\alpha - \psi), \qquad I_0 = \tfrac{1}{2}`}
        reads={m("malus")}
        symbols={[
          { tex: "I", meaning: s("I") },
          { tex: "I_0", meaning: s("I0") },
          { tex: String.raw`\alpha`, meaning: s("alpha"), unit: "°" },
          { tex: String.raw`\psi`, meaning: s("psi"), unit: "°" },
        ]}
      />
      <p>{m("light_numbers")}</p>
    </>
  );
}

export function SparModel() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.spar.model.intro")}</p>
      <CrystalEquations />
      <RayEquations />
      <LightEquations />
    </>
  );
}

export function SparComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.spar.computed.${key}`);
  const s = (key: string) => t(`experiments.spar.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`F(\mathbf{k}) = \frac{k_x^2 + k_y^2}{n_e^2} + \frac{k_z^2}{n_o^2} = \frac{\omega^2}{c^2}, \qquad \mathbf{S} \parallel \nabla_{\mathbf{k}} F = 2\left(\frac{k_x}{n_e^2}, \frac{k_y}{n_e^2}, \frac{k_z}{n_o^2}\right)`}
        reads={c("surface")}
        symbols={[
          { tex: String.raw`\mathbf{k}`, meaning: s("k"), unit: "1/m" },
          { tex: "z", meaning: s("z") },
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "1/s" },
          { tex: "c", meaning: s("c"), unit: "m/s" },
          { tex: String.raw`\mathbf{S}`, meaning: s("S") },
        ]}
      />
      <p>{c("solved")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function SparTrick({ crystal }: { crystal: Crystal | null }) {
  const { t } = useTranslation();
  const shown = crystal ? figures(crystal) : null;
  return (
    <>
      <p>{t("experiments.spar.sweet.trick")}</p>
      <p>{t("experiments.spar.sweet.numbers")}</p>
      {shown && (
        <>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <HuygensView shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.spar.trick.caption")}
            </figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <WalkChart shown={shown} plateDeg={crystal?.cut === "plate" ? crystal.plate_axis_deg : null} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.spar.chart.caption")}
            </figcaption>
          </figure>
        </>
      )}
    </>
  );
}
