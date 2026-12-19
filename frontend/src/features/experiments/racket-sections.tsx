/**
 * The text below the racket that turns over's play: `RacketModel`,
 * `RacketComputed`, `RacketTrick`.
 *
 * Apart from `racket-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `racket-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./racket-views";
import type { Throw } from "./simulate/racket";

const OMEGA = String.raw`\boldsymbol\omega`;

/** The body's moments, Euler's equations and what they keep. */
function BodyEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.racket.model.${key}`);
  const s = (key: string) => t(`experiments.racket.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`I_1 = \frac{m\,(w^2 + d^2)}{12}, \quad I_2 = \frac{m\,(l^2 + d^2)}{12}, \quad I_3 = \frac{m\,(l^2 + w^2)}{12}`}
        reads={m("moments")}
        symbols={[
          { tex: "I_1, I_2, I_3", meaning: s("I"), unit: "kg·m²" },
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: "l, w, d", meaning: s("lwd"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`I_1\,\dot\omega_1 = (I_2 - I_3)\,\omega_2\,\omega_3, \quad I_2\,\dot\omega_2 = (I_3 - I_1)\,\omega_3\,\omega_1, \quad I_3\,\dot\omega_3 = (I_1 - I_2)\,\omega_1\,\omega_2`}
        reads={m("euler")}
        symbols={[
          { tex: String.raw`\omega_1, \omega_2, \omega_3`, meaning: s("omega"), unit: "rad/s" },
          { tex: String.raw`\dot\omega`, meaning: s("omega_dot"), unit: "rad/s²" },
        ]}
      />
      <Equation
        tex={String.raw`2E = I_1\omega_1^2 + I_2\omega_2^2 + I_3\omega_3^2, \qquad L^2 = I_1^2\omega_1^2 + I_2^2\omega_2^2 + I_3^2\omega_3^2`}
        reads={m("kept")}
        symbols={[
          { tex: "E", meaning: s("E"), unit: "J" },
          { tex: "L", meaning: s("L"), unit: "kg·m²/s" },
        ]}
      />
    </>
  );
}

/** The first instants, the whole period, the turns between flips and the ideal flip. */
function FlipEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.racket.model.${key}`);
  const s = (key: string) => t(`experiments.racket.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`\ddot\omega_1 = \lambda^2\,\omega_1, \qquad \lambda = \Omega\,\sqrt{\frac{(I_2 - I_1)(I_3 - I_2)}{I_1\,I_3}} \ \Rightarrow\ \omega_1 \propto e^{\lambda t}`}
        reads={m("linear")}
        symbols={[
          { tex: String.raw`\lambda`, meaning: s("lambda"), unit: "1/s" },
          { tex: String.raw`\Omega`, meaning: s("Omega"), unit: "rad/s" },
          { tex: "t", meaning: s("t"), unit: "s" },
        ]}
      />
      <p>{m("linear_numbers")}</p>
      <Equation
        tex={String.raw`T = \frac{4K(k)}{a}, \quad K(k) = \int_0^{\pi/2} \frac{\mathrm{d}\theta}{\sqrt{1 - k^2 \sin^2\theta}}, \quad a = \sqrt{\frac{(I_2 - I_1)(2I_3E - L^2)}{I_1 I_2 I_3}}, \quad k^2 = \frac{(I_3 - I_2)(L^2 - 2I_1E)}{(I_2 - I_1)(2I_3E - L^2)}`}
        reads={m("elliptic")}
        symbols={[
          { tex: "T", meaning: s("T"), unit: "s" },
          { tex: "K", meaning: s("K") },
          { tex: "k", meaning: s("k") },
          { tex: "a", meaning: s("a_rate"), unit: "1/s" },
        ]}
      />
      <p>{m("elliptic_numbers")}</p>
      <Equation
        tex={String.raw`\Delta\varphi = \int_{-\pi/2}^{\pi/2} \frac{1 - b\cos^2\psi}{\sqrt{(a + b\cos^2\psi)(c + b\cos^2\psi)}}\,\mathrm{d}\psi \approx \frac{1}{\sqrt{ab}}\left[\ln\frac{4b}{c} + 2\ln 2\right], \quad a = \frac{I_2}{I_1} - 1,\ b = 1 - \frac{I_2}{I_3},\ c = \frac{2I_2E}{L^2} - 1`}
        reads={m("turns")}
        symbols={[
          { tex: String.raw`\Delta\varphi`, meaning: s("phi"), unit: "rad" },
          { tex: String.raw`\psi`, meaning: s("psi"), unit: "rad" },
          { tex: "a, b", meaning: s("ab") },
          { tex: "c", meaning: s("c") },
        ]}
      />
      <p>{m("turns_numbers")}</p>
      <Equation
        tex={String.raw`\Delta\psi = \pi - 2\varepsilon_0, \qquad \frac{\sqrt{1 + \frac{b}{a}\sin^2\varepsilon_0} - \cos\varepsilon_0}{\sqrt{1 + \frac{b}{a}\sin^2\varepsilon_0} + \cos\varepsilon_0} = e^{-2\sqrt{ab}\left[\pi + \arcsin\left(\sqrt{\frac{b}{a + b}}\cos\varepsilon_0\right)\right]}`}
        reads={m("ideal")}
        symbols={[
          { tex: String.raw`\Delta\psi`, meaning: s("dpsi"), unit: "rad" },
          { tex: String.raw`\varepsilon_0`, meaning: s("eps"), unit: "rad" },
        ]}
      />
      <p>{m("ideal_numbers")}</p>
    </>
  );
}

export function RacketModel() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.racket.model.intro")}</p>
      <BodyEquations />
      <p>{t("experiments.racket.model.axes")}</p>
      <FlipEquations />
    </>
  );
}

export function RacketComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.racket.computed.${key}`);
  const s = (key: string) => t(`experiments.racket.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\dot{${OMEGA}} = I^{-1}\bigl(I${OMEGA} \times ${OMEGA}\bigr), \qquad \dot q = \tfrac12\, q \otimes (0, ${OMEGA}), \qquad \dot\varphi = L\,\frac{2E - I_1\omega_1^2}{L^2 - I_1^2\omega_1^2}`}
        reads={c("system_reads")}
        symbols={[
          { tex: OMEGA, meaning: s("omega"), unit: "rad/s" },
          { tex: "I", meaning: s("I_matrix"), unit: "kg·m²" },
          { tex: "q", meaning: s("q") },
          { tex: String.raw`\varphi`, meaning: s("phi"), unit: "rad" },
        ]}
      />
      <p>{c("solved")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function RacketTrick({ first }: { first: Throw | null }) {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.racket.sweet.trick")}</p>
      <p>{t("experiments.racket.sweet.numbers")}</p>
      {first && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView t={first} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.racket.trick.caption")}
          </figcaption>
        </figure>
      )}
    </>
  );
}
