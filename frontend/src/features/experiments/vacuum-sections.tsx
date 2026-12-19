/**
 * The text below the bell under the glass's play: `VacuumModel`, `VacuumComputed`, `VacuumTrick`.
 *
 * Apart from `vacuum-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `vacuum-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./vacuum-views";

/** The air's density, speed and impedance; the bell's share; the glass's; both together. */
function CouplingEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.vacuum.model.${key}`);
  const s = (key: string) => t(`experiments.vacuum.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`\rho = \frac{p}{R_s T}, \qquad c = \sqrt{\gamma R_s T}, \qquad z = \rho\,c \propto p`}
        reads={m("air")}
        symbols={[
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "kg/m³" },
          { tex: "p", meaning: s("p"), unit: "Pa" },
          { tex: "R_s", meaning: s("Rs"), unit: "J/(kg·K)" },
          { tex: "T", meaning: s("T"), unit: "K" },
          { tex: "c", meaning: s("c"), unit: "m/s" },
          { tex: String.raw`\gamma`, meaning: s("gamma") },
          { tex: "z", meaning: s("z"), unit: "Pa·s/m" },
        ]}
      />
      <p>{m("air_numbers")}</p>
      <Equation
        tex={String.raw`p_b = z\,v, \qquad P = \frac{A\,p_b^2}{z} = A\,z\,v^2 \ \Rightarrow\ \frac{P}{P_0} = \frac{z}{z_0}`}
        reads={m("bell")}
        symbols={[
          { tex: "p_b", meaning: s("pb"), unit: "Pa" },
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: "P", meaning: s("P"), unit: "W" },
          { tex: "A", meaning: s("A"), unit: "m²" },
          { tex: "P_0, z_0", meaning: s("full"), unit: "W, Pa·s/m" },
        ]}
      />
      <Equation
        tex={String.raw`\tau = \frac{4\,z\,z_0}{(z + z_0)^2 + (\omega M)^2} \approx \frac{4\,z\,z_0}{(\omega M)^2}`}
        reads={m("glass")}
        symbols={[
          { tex: String.raw`\tau`, meaning: s("tau") },
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "1/s" },
          { tex: "M", meaning: s("M"), unit: "kg/m²" },
        ]}
      />
      <p>{m("glass_numbers")}</p>
      <Equation
        tex={String.raw`L_\text{air} = 10\,\lg\!\left(\frac{z}{z_0}\cdot\frac{\tau}{\tau_0}\right) - 8.686\,(\alpha - \alpha_0)\,d \approx 20\,\lg\frac{p}{p_0}`}
        reads={m("together")}
        symbols={[
          { tex: String.raw`L_\text{air}`, meaning: s("Lair"), unit: "dB" },
          { tex: String.raw`\tau_0`, meaning: s("tau0") },
          { tex: String.raw`\alpha, \alpha_0`, meaning: s("alpha"), unit: "1/m" },
          { tex: "d", meaning: s("d"), unit: "m" },
          { tex: "p_0", meaning: s("p0"), unit: "Pa" },
        ]}
      />
      <p>{m("together_numbers")}</p>
    </>
  );
}

/** The air's own loss, where it stops being a continuum, and the mount. */
function LimitEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.vacuum.model.${key}`);
  const s = (key: string) => t(`experiments.vacuum.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`\alpha = 1.84\cdot 10^{-11}\,\frac{p_r}{p}\,\sqrt{\frac{T}{T_0}}\,f^2`}
        reads={m("loss")}
        symbols={[
          { tex: String.raw`\alpha`, meaning: s("alpha"), unit: "1/m" },
          { tex: "p_r, T_0", meaning: s("reference"), unit: "Pa, K" },
          { tex: "f", meaning: s("f"), unit: "Hz" },
        ]}
      />
      <p>{m("loss_numbers")}</p>
      <Equation
        tex={String.raw`R = \frac{p}{\mu\,\omega}, \qquad \ell = \frac{\mu}{p}\sqrt{\frac{\pi R_s T}{2}}`}
        reads={m("rarefied")}
        symbols={[
          { tex: "R", meaning: s("R") },
          { tex: String.raw`\mu`, meaning: s("mu"), unit: "Pa·s" },
          { tex: String.raw`\ell`, meaning: s("ell"), unit: "m" },
        ]}
      />
      <p>{m("rarefied_numbers")}</p>
      <Equation
        tex={String.raw`\alpha_4 = \sqrt{\frac{1 + 4D^2\eta^2}{(1 - \eta^2)^2 + 4D^2\eta^2}}, \qquad \eta = \frac{f}{f_n}`}
        reads={m("mount")}
        symbols={[
          { tex: String.raw`\alpha_4`, meaning: s("alpha4") },
          { tex: "D", meaning: s("D") },
          { tex: String.raw`\eta`, meaning: s("eta") },
          { tex: "f_n", meaning: s("fn"), unit: "Hz" },
        ]}
      />
      <p>{m("mount_numbers")}</p>
    </>
  );
}

export function VacuumModel() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.vacuum.model.intro")}</p>
      <CouplingEquations />
      <p>{t("experiments.vacuum.model.hauksbee")}</p>
      <LimitEquations />
    </>
  );
}

export function VacuumComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.vacuum.computed.${key}`);
  const s = (key: string) => t(`experiments.vacuum.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`L = 10\,\lg\frac{10^{L_\text{air}/10} + P_m}{1 + P_m}, \quad P_m \in \{1,\ \alpha_4^2\}, \qquad r = r_0\,10^{L/20}`}
        reads={c("whole")}
        symbols={[
          { tex: "L", meaning: s("L"), unit: "dB" },
          { tex: "P_m", meaning: s("Pm") },
          { tex: "r", meaning: s("r"), unit: "m" },
          { tex: "r_0", meaning: s("r0"), unit: "m" },
        ]}
      />
      <p>{c("solved")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function VacuumTrick() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.vacuum.sweet.trick")}</p>
      <p>{t("experiments.vacuum.sweet.numbers")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickView />
        <figcaption className="text-center text-caption text-muted">{t("experiments.vacuum.trick.caption")}</figcaption>
      </figure>
    </>
  );
}
