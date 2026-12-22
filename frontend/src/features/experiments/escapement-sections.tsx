/**
 * The text below the clock's escapement's play: `EscapementModel`,
 * `EscapementComputed`, `EscapementTrick`.
 *
 * Apart from `escapement-page.tsx` from the first line (the size limits,
 * Marcel, 2026-12-11): the page holds the state and the play,
 * `escapement-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { PhaseView, PlaceChart } from "./escapement-views";
import type { Clock } from "./simulate/escapement";

type Words = (key: string) => string;

/** The pendulum, its Q and the weight's power. */
function PendulumEquations({ m, s }: { m: Words; s: Words }) {
  return (
    <>
      <Equation
        tex={String.raw`\ddot\theta = -\omega_0^2\,\sin\theta - \frac{\omega_0}{Q}\,\dot\theta + \frac{\tau}{I}, \qquad \omega_0 = \sqrt{\frac{g}{L}}`}
        reads={m("motion")}
        symbols={[
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "rad" },
          { tex: String.raw`\omega_0`, meaning: s("omega0"), unit: "1/s" },
          { tex: "Q", meaning: s("Q") },
          { tex: String.raw`\tau`, meaning: s("tau"), unit: "N·m" },
          { tex: "I", meaning: s("I"), unit: "kg·m²" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: "L", meaning: s("L"), unit: "m" },
        ]}
      />
      <p>{m("motion_numbers")}</p>
      <p>{m("q_intro")}</p>
      <Equation
        tex={String.raw`Q = 2\pi\,\frac{E}{\Delta E} = \pi\,N_{1/e}`}
        reads={m("q")}
        symbols={[
          { tex: "Q", meaning: s("Q") },
          { tex: "E", meaning: s("E"), unit: "J" },
          { tex: String.raw`\Delta E`, meaning: s("dE"), unit: "J" },
          { tex: String.raw`N_{1/e}`, meaning: s("N") },
        ]}
      />
      <p>{m("q_numbers")}</p>
      <p>{m("power_intro")}</p>
      <Equation
        tex={String.raw`P = \frac{m\,g\,h}{t}, \qquad E_b = \eta\,\frac{m\,g\,h}{N_b}`}
        reads={m("power")}
        symbols={[
          { tex: "P", meaning: s("P"), unit: "W" },
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: "h", meaning: s("h"), unit: "m" },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: "E_b", meaning: s("Eb"), unit: "J" },
          { tex: String.raw`\eta`, meaning: s("eta") },
          { tex: "N_b", meaning: s("Nb") },
        ]}
      />
      <p>{m("power_numbers")}</p>
    </>
  );
}

/** The steady swing, the circular error, the push's place and the anchor. */
function RateEquations({ m, s }: { m: Words; s: Words }) {
  return (
    <>
      <p>{m("balance_intro")}</p>
      <Equation
        tex={String.raw`2E_b = \frac{2\pi E}{Q}, \quad E \approx \tfrac12\,M g L\,\lambda^2 \ \Rightarrow\ \lambda = \sqrt{\frac{2\,Q\,E_b}{\pi\,M g L}}`}
        reads={m("balance")}
        symbols={[
          { tex: String.raw`\lambda`, meaning: s("lambda"), unit: "rad" },
          { tex: "E_b", meaning: s("Eb"), unit: "J" },
          { tex: "E", meaning: s("E"), unit: "J" },
          { tex: "M", meaning: s("M"), unit: "kg" },
          { tex: "Q", meaning: s("Q") },
        ]}
      />
      <p>{m("balance_numbers")}</p>
      <p>{m("circular_intro")}</p>
      <Equation
        tex={String.raw`T = T_0\left(1 + \frac{\lambda^2}{16} + \frac{11\,\lambda^4}{3072} + \cdots\right), \qquad T_0 = 2\pi\sqrt{\frac{L}{g}} = 2\ \text{s}`}
        reads={m("circular")}
        symbols={[
          { tex: "T", meaning: s("T"), unit: "s" },
          { tex: "T_0", meaning: s("T0"), unit: "s" },
          { tex: String.raw`\lambda`, meaning: s("lambda"), unit: "rad" },
        ]}
      />
      <p>{m("circular_numbers")}</p>
      <p>{m("airy_intro")}</p>
      <Equation
        tex={String.raw`\frac{\Delta T}{T_0} = \varepsilon\,\tan\psi_1, \qquad \sin\psi_1 = \frac{a}{\lambda}, \qquad \varepsilon = \frac{1}{2Q}`}
        reads={m("airy")}
        symbols={[
          { tex: String.raw`\Delta T`, meaning: s("dT"), unit: "s" },
          { tex: String.raw`\varepsilon`, meaning: s("eps") },
          { tex: String.raw`\psi_1`, meaning: s("psi1"), unit: "rad" },
          { tex: "a", meaning: s("a"), unit: "rad" },
          { tex: String.raw`\lambda`, meaning: s("lambda"), unit: "rad" },
        ]}
      />
      <p>{m("airy_numbers")}</p>
      <p>{m("anchor_intro")}</p>
      <Equation
        tex={String.raw`\frac{\Delta T}{T_0} = -\varepsilon\,\sqrt{\frac{\lambda^2}{\varphi_0^2} - 1}, \qquad \tau = \pm\frac{E_b}{2\varphi_0}`}
        reads={m("anchor")}
        symbols={[
          { tex: String.raw`\Delta T`, meaning: s("dT"), unit: "s" },
          { tex: String.raw`\varphi_0`, meaning: s("phi0"), unit: "rad" },
          { tex: String.raw`\tau`, meaning: s("tau"), unit: "N·m" },
          { tex: String.raw`\varepsilon`, meaning: s("eps") },
        ]}
      />
      <p>{m("anchor_numbers")}</p>
    </>
  );
}

export function EscapementModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.escapement.model.${key}`);
  const s = (key: string) => t(`experiments.escapement.symbols.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <PendulumEquations m={m} s={s} />
      <RateEquations m={m} s={s} />
    </>
  );
}

export function EscapementComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.escapement.computed.${key}`);
  const s = (key: string) => t(`experiments.escapement.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\dot\theta = \omega, \quad \dot\omega = -\omega_0^2\sin\theta - \frac{\omega_0}{Q}\,\omega + \frac{\tau}{I}; \qquad \theta = \pm a:\ \ \omega \to \pm\sqrt{\omega^2 + \frac{2E_b}{I}}`}
        reads={c("equations")}
        symbols={[
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "rad/s" },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "rad" },
          { tex: String.raw`\tau`, meaning: s("tau"), unit: "N·m" },
          { tex: "E_b", meaning: s("Eb"), unit: "J" },
          { tex: "a", meaning: s("a"), unit: "rad" },
        ]}
      />
      <p>{c("events")}</p>
      <Equation
        tex={String.raw`F(\omega) = B(\omega) - \omega = 0, \qquad \omega_{k+1} = \omega_k - F(\omega_k)\,\frac{\omega_k - \omega_{k-1}}{F(\omega_k) - F(\omega_{k-1})}`}
        reads={c("secant")}
        symbols={[
          { tex: String.raw`\omega_k`, meaning: s("omegak"), unit: "rad/s" },
          { tex: "B", meaning: s("B") },
          { tex: "F", meaning: s("F"), unit: "rad/s" },
        ]}
      />
      <p>{c("solved")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function EscapementTrick({ clock }: { clock: Clock | null }) {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.escapement.sweet.trick")}</p>
      <p>{t("experiments.escapement.sweet.numbers")}</p>
      {clock && (
        <figure className="space-y-1">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <PhaseView />
            <PlaceChart clock={clock} />
          </div>
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.escapement.trick.caption")}
          </figcaption>
        </figure>
      )}
    </>
  );
}
