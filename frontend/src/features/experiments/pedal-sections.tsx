/**
 * The text below power from the legs' play: `PedalModel`, `PedalComputed`, `PedalTrick`.
 *
 * Apart from `pedal-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `pedal-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { BoilChart } from "./pedal-views";
import { cadenceFor, figures, type Cup } from "./simulate/pedal";

/** The pedals, the generator, its power's balance and the loads. */
function DriveEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.pedal.model.${key}`);
  const s = (key: string) => t(`experiments.pedal.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`P = \tau_c\,\omega_c, \qquad \omega_c = \frac{2\pi n}{60\ \text{s}}, \qquad F = \frac{\tau_c}{L}`}
        reads={m("rider")}
        symbols={[
          { tex: "P", meaning: s("P"), unit: "W" },
          { tex: String.raw`\tau_c`, meaning: s("tau_c"), unit: "N·m" },
          { tex: String.raw`\omega_c`, meaning: s("omega_c"), unit: "rad/s" },
          { tex: "n", meaning: s("n"), unit: "1/min" },
          { tex: "F", meaning: s("F"), unit: "N" },
          { tex: "L", meaning: s("L"), unit: "m" },
        ]}
      />
      <p>{m("rider_numbers")}</p>
      <p>{m("generator_intro")}</p>
      <Equation
        tex={String.raw`E = k\,\omega, \quad \omega = G\,\omega_c, \qquad I = \frac{E}{R + R_L}, \qquad V = E - I R, \qquad \tau = k\,I + \tau_f`}
        reads={m("generator")}
        symbols={[
          { tex: "E", meaning: s("E"), unit: "V" },
          { tex: "k", meaning: s("k"), unit: "V·s" },
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "rad/s" },
          { tex: "G", meaning: s("G") },
          { tex: "I", meaning: s("I"), unit: "A" },
          { tex: "R", meaning: s("R"), unit: "Ω" },
          { tex: "R_L", meaning: s("RL"), unit: "Ω" },
          { tex: "V", meaning: s("V"), unit: "V" },
          { tex: String.raw`\tau`, meaning: s("tau"), unit: "N·m" },
          { tex: String.raw`\tau_f`, meaning: s("tau_f"), unit: "N·m" },
        ]}
      />
      <Equation
        tex={String.raw`\eta_d\,P = \tau\,\omega = V I + I^2 R + \tau_f\,\omega`}
        reads={m("balance")}
        symbols={[{ tex: String.raw`\eta_d`, meaning: s("eta_d") }]}
      />
      <Equation
        tex={String.raw`\frac{1}{R_L} = \sum_i \frac{1}{R_i}, \qquad P_i = \frac{V^2}{R_i}, \qquad R_{\text{lamp}} = \frac{(12\ \text{V})^2}{P_N}`}
        reads={m("loads")}
        symbols={[
          { tex: "R_i", meaning: s("Ri"), unit: "Ω" },
          { tex: "P_i", meaning: s("Pi"), unit: "W" },
          { tex: "P_N", meaning: s("PN"), unit: "W" },
        ]}
      />
      <p>{m("loads_numbers")}</p>
    </>
  );
}

/** The cup's heat and its heating, and the food and the money. */
function CupEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.pedal.model.${key}`);
  const s = (key: string) => t(`experiments.pedal.symbols.${key}`);
  return (
    <>
      <p>{m("cup_intro")}</p>
      <Equation
        tex={String.raw`Q = m\,c\,(T_b - T_0)`}
        reads={m("heat")}
        symbols={[
          { tex: "Q", meaning: s("Q"), unit: "J" },
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: "c", meaning: s("c"), unit: "J/(kg·K)" },
          { tex: "T_b", meaning: s("Tb"), unit: "°C" },
          { tex: "T_0", meaning: s("T0"), unit: "°C" },
        ]}
      />
      <Equation
        tex={String.raw`m\,c\,\frac{\mathrm{d}T}{\mathrm{d}t} = P_h - hA\,(T - T_R)`}
        reads={m("newton")}
        symbols={[
          { tex: "T", meaning: s("T"), unit: "°C" },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: "P_h", meaning: s("Ph"), unit: "W" },
          { tex: "hA", meaning: s("hA"), unit: "W/K" },
          { tex: "T_R", meaning: s("TR"), unit: "°C" },
        ]}
      />
      <p>{m("cup_numbers")}</p>
      <p>{m("money_intro")}</p>
      <Equation
        tex={String.raw`E_f = \frac{P\,t}{\eta_m}, \qquad K = W \cdot 26.5\ \text{Rp./kWh}, \qquad 1\ \text{kWh} = 3.6\ \text{MJ}`}
        reads={m("money")}
        symbols={[
          { tex: "E_f", meaning: s("Ef"), unit: "kcal" },
          { tex: String.raw`\eta_m`, meaning: s("eta_m") },
          { tex: "K", meaning: s("K"), unit: "Rp." },
          { tex: "W", meaning: s("W"), unit: "kWh" },
        ]}
      />
    </>
  );
}

export function PedalModel() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.pedal.model.intro")}</p>
      <DriveEquations />
      <CupEquations />
    </>
  );
}

export function PedalComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.pedal.computed.${key}`);
  const s = (key: string) => t(`experiments.pedal.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\omega = \frac{2 P_s}{\tau_f + \sqrt{\tau_f^2 + 4 a P_s}}, \qquad a = \frac{k^2}{R + R_L}, \qquad P_s = \eta_d\,P`}
        reads={c("cadence")}
        symbols={[
          { tex: "P_s", meaning: s("Ps"), unit: "W" },
          { tex: "a", meaning: s("a"), unit: "W·s²" },
        ]}
      />
      <Equation
        tex={String.raw`T(t) = T_\infty + (T_0 - T_\infty)\,e^{-t/\tau_b}, \quad T_\infty = T_R + \frac{P_h}{hA}, \quad \tau_b = \frac{m c}{hA}, \qquad t_b = \tau_b \ln\frac{T_\infty - T_0}{T_\infty - T_b}`}
        reads={c("cup")}
        symbols={[
          { tex: String.raw`T_\infty`, meaning: s("Tinf"), unit: "°C" },
          { tex: String.raw`\tau_b`, meaning: s("tau_b"), unit: "s" },
          { tex: "t_b", meaning: s("tb"), unit: "s" },
        ]}
      />
      <p>{c("solved")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function PedalTrick({ cup }: { cup: Cup | null }) {
  const { t } = useTranslation();
  const heater = { heater: true, bulb: false, led: false };
  return (
    <>
      <p>{t("experiments.pedal.sweet.trick")}</p>
      <p>{t("experiments.pedal.sweet.numbers")}</p>
      {cup && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <BoilChart shown={figures(cup, heater, cadenceFor(heater, 100))} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.pedal.trick.caption")}
          </figcaption>
        </figure>
      )}
    </>
  );
}
