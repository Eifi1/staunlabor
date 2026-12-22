/**
 * The text below the wheel's play: `CurieModel`, `CurieComputed`, `CurieTrick`.
 *
 * Apart from `curie-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `curie-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./curie-views";
import type { Wheel } from "./simulate/curie";

/** The mean field, the soft rim and the pull. */
function MagnetEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.curie.model.${key}`);
  const s = (key: string) => t(`experiments.curie.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`m = B_J(x), \qquad x = \frac{\mu\,B}{k_B\,T} + \frac{3J}{J+1}\,\frac{T_c}{T}\,m`}
        reads={m("mean_field")}
        symbols={[
          { tex: "m", meaning: s("m") },
          { tex: "B_J", meaning: s("BJ") },
          { tex: "J", meaning: s("J") },
          { tex: String.raw`\mu`, meaning: s("mu"), unit: "J/T" },
          { tex: "B", meaning: s("B"), unit: "T" },
          { tex: "k_B", meaning: s("kB"), unit: "J/K" },
          { tex: "T, T_c", meaning: s("T"), unit: "K" },
        ]}
      />
      <p>{m("mean_field_numbers")}</p>
      <Equation
        tex={String.raw`B_{\text{inside}} = B - \mu_0 N M \ge 0, \qquad M = \min\Bigl(\frac{B}{\mu_0 N},\ M_0\,m\Bigr)`}
        reads={m("soft")}
        symbols={[
          { tex: "M", meaning: s("M"), unit: "A/m" },
          { tex: "M_0", meaning: s("M0"), unit: "A/m" },
          { tex: "N", meaning: s("N") },
          { tex: String.raw`\mu_0`, meaning: s("mu0"), unit: "N/A²" },
        ]}
      />
      <p>{m("soft_numbers")}</p>
      <Equation
        tex={String.raw`\tau = A\,R \int M\,\frac{\mathrm{d}B}{\mathrm{d}s}\,\mathrm{d}s = \frac{V}{2\pi} \oint M\,\mathrm{d}B, \qquad B(s) = B_0\,e^{-s^2/(2\sigma^2)}`}
        reads={m("pull")}
        symbols={[
          { tex: String.raw`\tau`, meaning: s("tau"), unit: "N·m" },
          { tex: "A", meaning: s("A"), unit: "m²" },
          { tex: "R", meaning: s("R"), unit: "m" },
          { tex: "s", meaning: s("s"), unit: "m" },
          { tex: "V", meaning: s("V"), unit: "m³" },
          { tex: "B_0", meaning: s("B0"), unit: "T" },
          { tex: String.raw`\sigma`, meaning: s("sigma"), unit: "m" },
        ]}
      />
      <p>{m("pull_numbers")}</p>
    </>
  );
}

/** The rim's heat, the speed and the engine. */
function HeatEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.curie.model.${key}`);
  const s = (key: string) => t(`experiments.curie.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`\frac{\mathrm{d}T}{\mathrm{d}t} = \frac{T_h - T}{\tau_h}\ \text{or}\ \frac{T_a - T}{\tau_a}, \qquad \tau = \frac{\rho\,c\,(V/S)}{h}`}
        reads={m("heat")}
        symbols={[
          { tex: "T_h, T_a", meaning: s("Tha"), unit: "°C" },
          { tex: String.raw`\tau_h, \tau_a`, meaning: s("tauha"), unit: "s" },
          { tex: String.raw`\rho\,c`, meaning: s("rhoc"), unit: "J/(m³·K)" },
          { tex: "V/S", meaning: s("VS"), unit: "m" },
          { tex: "h", meaning: s("h"), unit: "W/(m²·K)" },
          { tex: "t", meaning: s("t"), unit: "s" },
        ]}
      />
      <p>{m("heat_numbers")}</p>
      <Equation
        tex={String.raw`\tau(\omega) = b\,\omega, \qquad \eta = \frac{\tau\,\omega}{\rho\,c\,A\,v\,(T_{out} - T_{in})}, \qquad \eta_C = 1 - \frac{T_a}{T_h}`}
        reads={m("speed")}
        symbols={[
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "rad/s" },
          { tex: "b", meaning: s("b"), unit: "N·m·s" },
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: "T_{in}, T_{out}", meaning: s("Tinout"), unit: "°C" },
          { tex: String.raw`\eta, \eta_C`, meaning: s("eta") },
        ]}
      />
      <p>{m("speed_numbers")}</p>
    </>
  );
}

export function CurieModel() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.curie.model.intro")}</p>
      <MagnetEquations />
      <HeatEquations />
    </>
  );
}

export function CurieComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.curie.computed.${key}`);
  const s = (key: string) => t(`experiments.curie.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`v\,\frac{\mathrm{d}T}{\mathrm{d}s} = \frac{T_h - T}{\tau_h}\ (0 \le s \le L), \qquad T_{out} = \frac{T_h\,(1 - e_h) + e_h\,T_a\,(1 - e_a)}{1 - e_h\,e_a}`}
        reads={c("loop")}
        symbols={[
          { tex: "L", meaning: s("L"), unit: "m" },
          { tex: "e_h, e_a", meaning: s("e") },
        ]}
      />
      <p>{c("solved")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function CurieTrick({ wheels }: { wheels: readonly Wheel[] }) {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.curie.sweet.trick")}</p>
      <p>{t("experiments.curie.sweet.numbers")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickView wheels={wheels} />
        <figcaption className="text-center text-caption text-muted">{t("experiments.curie.trick.caption")}</figcaption>
      </figure>
    </>
  );
}
