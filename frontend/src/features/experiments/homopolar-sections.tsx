/**
 * The text below the simplest motor's play: `HomopolarModel`, `HomopolarComputed`,
 * `HomopolarTrick`.
 *
 * Apart from `homopolar-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `homopolar-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./homopolar-views";
import type { Motor } from "./simulate/homopolar";

/** The push and the magnet's flux. */
function PushEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.homopolar.model.${key}`);
  const s = (key: string) => t(`experiments.homopolar.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`\mathrm{d}\vec F = I\,\mathrm{d}\vec l \times \vec B, \qquad \tau = \frac{I\,\Phi}{2\pi}`}
        reads={m("push")}
        symbols={[
          { tex: String.raw`\vec F`, meaning: s("F"), unit: "N" },
          { tex: "I", meaning: s("I"), unit: "A" },
          { tex: String.raw`\mathrm{d}\vec l`, meaning: s("dl"), unit: "m" },
          { tex: String.raw`\vec B`, meaning: s("B"), unit: "T" },
          { tex: String.raw`\tau`, meaning: s("tau"), unit: "N·m" },
          { tex: String.raw`\Phi`, meaning: s("Phi"), unit: "Wb" },
        ]}
      />
      <p>{m("push_numbers")}</p>
      <Equation
        tex={String.raw`\Phi(\rho, z) = 2\pi\rho\,A_\varphi(\rho, z), \qquad B_0 = \frac{B_r\,l}{2\sqrt{(l/2)^2 + r^2}}`}
        reads={m("flux")}
        symbols={[
          { tex: String.raw`\rho, z`, meaning: s("rho_z"), unit: "m" },
          { tex: String.raw`A_\varphi`, meaning: s("A"), unit: "T·m" },
          { tex: "B_r", meaning: s("Br"), unit: "T" },
          { tex: "B_0", meaning: s("B0"), unit: "T" },
          { tex: "l, r", meaning: s("l_r"), unit: "m" },
        ]}
      />
      <p>{m("flux_numbers")}</p>
    </>
  );
}

/** The circuit, the friction and the air. */
function CircuitEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.homopolar.model.${key}`);
  const s = (key: string) => t(`experiments.homopolar.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`I = \frac{V - \varepsilon}{R}, \qquad \varepsilon = \frac{\Phi\,\omega}{2\pi}, \qquad R = r_i + R_m + R_w`}
        reads={m("circuit")}
        symbols={[
          { tex: "V", meaning: s("V"), unit: "V" },
          { tex: String.raw`\varepsilon`, meaning: s("emf"), unit: "V" },
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "rad/s" },
          { tex: "R", meaning: s("R"), unit: "Ω" },
          { tex: "r_i, R_m, R_w", meaning: s("Rparts"), unit: "Ω" },
        ]}
      />
      <p>{m("circuit_numbers")}</p>
      <Equation
        tex={String.raw`\tau_f = \mu\,(2 N r_c + m g\,r_p), \qquad \tau_L = \tfrac12 \rho_L C_d\,d\,\omega^2 \!\int\! r^3\,\mathrm{d}s = c\,\omega^2`}
        reads={m("drag")}
        symbols={[
          { tex: String.raw`\tau_f, \tau_L`, meaning: s("taufl"), unit: "N·m" },
          { tex: String.raw`\mu`, meaning: s("mu") },
          { tex: "N", meaning: s("N"), unit: "N" },
          { tex: "r_c, r_p", meaning: s("rc_rp"), unit: "m" },
          { tex: "m g", meaning: s("mg"), unit: "N" },
          { tex: String.raw`\rho_L`, meaning: s("rhoL"), unit: "kg/m³" },
          { tex: "C_d", meaning: s("Cd") },
          { tex: "d", meaning: s("d"), unit: "m" },
          { tex: "r, s", meaning: s("r_s"), unit: "m" },
          { tex: "c", meaning: s("c"), unit: "N·m·s²" },
        ]}
      />
      <p>{m("drag_numbers")}</p>
    </>
  );
}

export function HomopolarModel() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.homopolar.model.intro")}</p>
      <PushEquations />
      <CircuitEquations />
    </>
  );
}

export function HomopolarComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.homopolar.computed.${key}`);
  const s = (key: string) => t(`experiments.homopolar.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`J\,\frac{\mathrm{d}\omega}{\mathrm{d}t} = \frac{\Phi}{2\pi}\,\frac{V - \Phi\omega/2\pi}{R} - \tau_f - c\,\omega^2, \qquad \omega(t) = \omega_\infty\,\frac{1 - e^{-\lambda t}}{1 + q\,e^{-\lambda t}}`}
        reads={c("equation")}
        symbols={[
          { tex: "J", meaning: s("J"), unit: "kg·m²" },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: String.raw`\omega_\infty`, meaning: s("omega_inf"), unit: "rad/s" },
          { tex: String.raw`\lambda`, meaning: s("lambda"), unit: "1/s" },
          { tex: "q", meaning: s("q") },
        ]}
      />
      <p>{c("solved")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function HomopolarTrick({ motor }: { motor: Motor }) {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.homopolar.sweet.trick")}</p>
      <p>{t("experiments.homopolar.sweet.numbers")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickView motor={motor} />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.homopolar.trick.caption")}
        </figcaption>
      </figure>
    </>
  );
}
