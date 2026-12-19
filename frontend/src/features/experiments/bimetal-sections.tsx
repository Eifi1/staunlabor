/**
 * The text below the strip of two metals' play: `BimetalModel`, `BimetalComputed`, `BimetalTrick`.
 *
 * Apart from `bimetal-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `bimetal-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./bimetal-views";
import type { Strip } from "./simulate/bimetal";

/** Each layer's own expansion, the one strain of the bonded strip, and the balance that sets it. */
function StrainEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.bimetal.model.${key}`);
  const s = (key: string) => t(`experiments.bimetal.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`\varepsilon_i = \alpha_i\,\Delta T, \qquad \Delta T = T - T_0`}
        reads={m("free")}
        symbols={[
          { tex: String.raw`\varepsilon_i`, meaning: s("eps_i") },
          { tex: String.raw`\alpha_i`, meaning: s("alpha"), unit: "1/K" },
          { tex: String.raw`\Delta T`, meaning: s("dT"), unit: "K" },
          { tex: "T_0", meaning: s("T0"), unit: "°C" },
        ]}
      />
      <p>{m("free_numbers")}</p>
      <Equation
        tex={String.raw`\varepsilon(z) = c - \kappa\,z`}
        reads={m("line")}
        symbols={[
          { tex: "c", meaning: s("c") },
          { tex: String.raw`\kappa`, meaning: s("kappa"), unit: "1/m" },
          { tex: "z", meaning: s("z"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`\int E(z)\,\big(\varepsilon(z) - \alpha(z)\,\Delta T\big)\,\mathrm{d}z = 0, \qquad \int E(z)\,\big(\varepsilon(z) - \alpha(z)\,\Delta T\big)\,z\,\mathrm{d}z = 0`}
        reads={m("balance")}
        symbols={[
          { tex: "E", meaning: s("E"), unit: "Pa" },
          { tex: String.raw`\alpha(z)`, meaning: s("alpha_z"), unit: "1/K" },
        ]}
      />
    </>
  );
}

/** Timoshenko's curvature, Villarceau's form and the best thicknesses. */
function CurvatureEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.bimetal.model.${key}`);
  const s = (key: string) => t(`experiments.bimetal.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`\kappa = \frac{6\,\Delta\varepsilon\,(1+m)^2}{h\,\big[3(1+m)^2 + (1+mn)\big(m^2 + \tfrac{1}{mn}\big)\big]}, \qquad m = \frac{h_1}{h_2},\ n = \frac{E_1}{E_2},\ \Delta\varepsilon = (\alpha_2 - \alpha_1)\,\Delta T`}
        reads={m("timoshenko")}
        symbols={[
          { tex: String.raw`\Delta\varepsilon`, meaning: s("deps") },
          { tex: "h", meaning: s("h"), unit: "m" },
          { tex: "h_1, h_2", meaning: s("h12"), unit: "m" },
          { tex: "E_1, E_2", meaning: s("E12"), unit: "Pa" },
          { tex: "m", meaning: s("m") },
          { tex: "n", meaning: s("n") },
        ]}
      />
      <Equation
        tex={String.raw`\kappa = \frac{3\,\Delta\varepsilon}{2\,a\,h}, \qquad a = 1 + \frac{(E_1 h_1^2 - E_2 h_2^2)^2}{4\,E_1 h_1\,E_2 h_2\,h^2} \ \ge 1`}
        reads={m("villarceau")}
        symbols={[{ tex: "a", meaning: s("a") }]}
      />
      <p>{m("best_numbers")}</p>
    </>
  );
}

/** The arc, its tip and the coil's turn, and the thermostat's contact. */
function TipEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.bimetal.model.${key}`);
  const s = (key: string) => t(`experiments.bimetal.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`x_L = \frac{\sin(\kappa L)}{\kappa}, \qquad y_L = \frac{1 - \cos(\kappa L)}{\kappa} \approx \frac{\kappa L^2}{2}, \qquad \varphi = \kappa L`}
        reads={m("tip")}
        symbols={[
          { tex: "x_L, y_L", meaning: s("xy"), unit: "m" },
          { tex: "L", meaning: s("L"), unit: "m" },
          { tex: String.raw`\varphi`, meaning: s("phi"), unit: "rad" },
        ]}
      />
      <p>{m("tip_numbers")}</p>
      <Equation
        tex={String.raw`\frac{1 - \cos(\kappa_s L)}{\kappa_s} = g, \qquad T_s = T_0 + \frac{\kappa_s}{\kappa_1}`}
        reads={m("contact")}
        symbols={[
          { tex: "g", meaning: s("g"), unit: "m" },
          { tex: String.raw`\kappa_s`, meaning: s("kappa_s"), unit: "1/m" },
          { tex: String.raw`\kappa_1`, meaning: s("kappa_1"), unit: "1/(m·K)" },
          { tex: "T_s", meaning: s("Ts"), unit: "°C" },
        ]}
      />
      <p>{m("contact_numbers")}</p>
    </>
  );
}

export function BimetalModel() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.bimetal.model.intro")}</p>
      <StrainEquations />
      <CurvatureEquations />
      <TipEquations />
    </>
  );
}

export function BimetalComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.bimetal.computed.${key}`);
  const s = (key: string) => t(`experiments.bimetal.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\begin{pmatrix} \sum E_i h_i & \tfrac12\,(E_2 h_2^2 - E_1 h_1^2) \\ \tfrac12\,(E_1 h_1^2 - E_2 h_2^2) & -\tfrac13 \sum E_i h_i^3 \end{pmatrix} \begin{pmatrix} c - \alpha_1 \Delta T \\ \kappa \end{pmatrix} = \Delta\varepsilon \begin{pmatrix} E_2 h_2 \\ -\tfrac12\,E_2 h_2^2 \end{pmatrix}`}
        reads={c("matrix")}
        symbols={[
          { tex: "E_i, h_i", meaning: s("Ehi") },
          { tex: "c", meaning: s("c") },
          { tex: String.raw`\kappa`, meaning: s("kappa"), unit: "1/m" },
        ]}
      />
      <p>{c("solved")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function BimetalTrick({ strip }: { strip: Strip | null }) {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.bimetal.sweet.trick")}</p>
      <p>{t("experiments.bimetal.sweet.numbers")}</p>
      {strip && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView strip={strip} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.bimetal.trick.caption")}
          </figcaption>
        </figure>
      )}
    </>
  );
}
