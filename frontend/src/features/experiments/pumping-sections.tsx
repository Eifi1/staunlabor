/**
 * The text below the pumped pendulum's play: `PumpingModel`, `PumpingComputed`, `PumpingTrick`.
 *
 * Apart from `pumping-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `pumping-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { TensionChart, TimingChart } from "./pumping-views";
import type { Rope } from "./simulate/pumping";

type Words = (key: string) => string;

/** The swing, the quick pull and what one pull does to the swing. */
function SwingEquations({ m, s }: { m: Words; s: Words }) {
  return (
    <>
      <Equation
        tex={String.raw`\ddot\theta = -\frac{g}{L}\,\sin\theta - c\,\dot\theta`}
        reads={m("motion")}
        symbols={[
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "rad" },
          { tex: "L", meaning: s("L"), unit: "m" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: "c", meaning: s("c"), unit: "1/s" },
        ]}
      />
      <p>{m("momentum_intro")}</p>
      <Equation
        tex={String.raw`M L_1^2\,\dot\theta_1 = M L_2^2\,\dot\theta_2 \ \Rightarrow\ \dot\theta_2 = \left(\frac{L_1}{L_2}\right)^{2}\dot\theta_1`}
        reads={m("momentum")}
        symbols={[
          { tex: "L_1, L_2", meaning: s("L12"), unit: "m" },
          { tex: String.raw`\dot\theta_1, \dot\theta_2`, meaning: s("omega12"), unit: "rad/s" },
          { tex: "M", meaning: s("M"), unit: "kg" },
        ]}
      />
      <p>{m("momentum_numbers")}</p>
      <p>{m("cubed_intro")}</p>
      <Equation
        tex={String.raw`1 - \cos A' = \left(\frac{L_1}{L_2}\right)^{3}(1 - \cos A)`}
        reads={m("cubed")}
        symbols={[
          { tex: "A, A'", meaning: s("A"), unit: "°" },
          { tex: "L_1, L_2", meaning: s("L12"), unit: "m" },
        ]}
      />
      <p>{m("cubed_numbers")}</p>
      <Equation
        tex={String.raw`\frac{\Delta E}{E} = \left(\frac{1 + m}{1 - m}\right)^{3} - 1 \approx 6m, \qquad m = \frac{L_1 - L_2}{L_1 + L_2}`}
        reads={m("small")}
        symbols={[
          { tex: "E", meaning: s("E"), unit: "J" },
          { tex: "m", meaning: s("m") },
        ]}
      />
    </>
  );
}

/** Why the bottom and the turning points: the rope's pull and the timing. */
function TensionEquations({ m, s }: { m: Words; s: Words }) {
  return (
    <>
      <p>{m("tension_intro")}</p>
      <Equation
        tex={String.raw`T = M g\cos\theta + M L\,\dot\theta^{2}, \qquad T(0) = M g\,(3 - 2\cos A), \quad T(\pm A) = M g\cos A`}
        reads={m("tension")}
        symbols={[
          { tex: "T", meaning: s("T"), unit: "N" },
          { tex: "M", meaning: s("M"), unit: "kg" },
          { tex: "A", meaning: s("A"), unit: "°" },
        ]}
      />
      <Equation
        tex={String.raw`W = (T - T')\,\Delta L`}
        reads={m("work")}
        symbols={[
          { tex: "W", meaning: s("W"), unit: "J" },
          { tex: "T, T'", meaning: s("T12"), unit: "N" },
          { tex: String.raw`\Delta L`, meaning: s("dL"), unit: "m" },
        ]}
      />
      <p>{m("timing_intro")}</p>
      <Equation
        tex={String.raw`G(\delta) \approx 1 + 3\,\frac{\Delta L}{L_1}\,\cos 2\delta`}
        reads={m("timing")}
        symbols={[
          { tex: String.raw`G`, meaning: s("G") },
          { tex: String.raw`\delta`, meaning: s("delta"), unit: "°" },
          { tex: String.raw`\Delta L`, meaning: s("dL"), unit: "m" },
          { tex: "L_1", meaning: s("L1"), unit: "m" },
        ]}
      />
      <p>{m("timing_numbers")}</p>
    </>
  );
}

/** Friction, its threshold, the pendulum at rest and the censer. */
function FrictionEquations({ m, s }: { m: Words; s: Words }) {
  return (
    <>
      <p>{m("damping_intro")}</p>
      <Equation
        tex={String.raw`m_{\min} = \frac{\pi}{6Q}, \qquad Q = \frac{\omega_0}{2\gamma} = \frac{\omega_0}{c}`}
        reads={m("damping")}
        symbols={[
          { tex: String.raw`m_{\min}`, meaning: s("mmin") },
          { tex: "Q", meaning: s("Q") },
          { tex: String.raw`\omega_0`, meaning: s("omega0"), unit: "1/s" },
          { tex: String.raw`\gamma`, meaning: s("gamma"), unit: "1/s" },
        ]}
      />
      <p>{m("damping_numbers")}</p>
      <p>{m("rest")}</p>
      <p>{m("censer")}</p>
    </>
  );
}

export function PumpingModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.pumping.model.${key}`);
  const s = (key: string) => t(`experiments.pumping.symbols.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <SwingEquations m={m} s={s} />
      <TensionEquations m={m} s={s} />
      <FrictionEquations m={m} s={s} />
    </>
  );
}

export function PumpingComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.pumping.computed.${key}`);
  const s = (key: string) => t(`experiments.pumping.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\dot\theta = \omega, \quad \dot\omega = -\frac{g}{L}\sin\theta - c\,\omega; \qquad L_1 \to L_2:\ \omega \to \left(\frac{L_1}{L_2}\right)^{2}\omega`}
        reads={c("equations")}
        symbols={[
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "rad/s" },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "rad" },
          { tex: "L, L_1, L_2", meaning: s("L12"), unit: "m" },
          { tex: "c", meaning: s("c"), unit: "1/s" },
        ]}
      />
      <p>{c("solved")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function PumpingTrick({ rope }: { rope: Rope | null }) {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.pumping.sweet.trick")}</p>
      <p>{t("experiments.pumping.sweet.numbers")}</p>
      {rope && (
        <figure className="space-y-1">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <TensionChart lengthM={rope.length_m} />
            <TimingChart rope={rope} />
          </div>
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.pumping.trick.caption")}
          </figcaption>
        </figure>
      )}
    </>
  );
}
