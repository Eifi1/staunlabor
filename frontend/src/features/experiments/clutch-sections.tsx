/**
 * The text below the pendulum with a free disc's play: `ClutchModel`, `ClutchComputed`, `ClutchTrick`.
 *
 * Apart from `clutch-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `clutch-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { DriftChart, PeriodChart } from "./clutch-views";
import type { Rig } from "./simulate/clutch";

type Words = (key: string) => string;

/** The moments of inertia, the swing and its period. */
function SwingEquations({ m, s }: { m: Words; s: Words }) {
  return (
    <>
      <Equation
        tex={String.raw`I_f = \tfrac{1}{3}\,m\,\ell^2 + M d^2, \qquad I_k = I_f + \kappa\,M R^2`}
        reads={m("inertia")}
        symbols={[
          { tex: String.raw`I_f, I_k`, meaning: s("I"), unit: "kg·m²" },
          { tex: String.raw`m, \ell`, meaning: s("rod"), unit: "kg, m" },
          { tex: "M, R", meaning: s("disc"), unit: "kg, m" },
          { tex: "d", meaning: s("d"), unit: "m" },
          { tex: String.raw`\kappa`, meaning: s("kappa") },
        ]}
      />
      <p>{m("inertia_numbers")}</p>
      <Equation
        tex={String.raw`I\,\ddot\theta = -S\,g\,\sin\theta, \qquad S = m\,\frac{\ell}{2} + M d`}
        reads={m("motion")}
        symbols={[
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "rad" },
          { tex: "I", meaning: s("I_now"), unit: "kg·m²" },
          { tex: "S", meaning: s("S"), unit: "kg·m" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
        ]}
      />
      <Equation
        tex={String.raw`T = \frac{4K\!\left(\sin^2\frac{A}{2}\right)}{2\pi}\,T_0, \qquad T_0 = 2\pi\sqrt{\frac{\ell_r}{g}}, \quad \ell_r = \frac{I}{S}`}
        reads={m("period")}
        symbols={[
          { tex: String.raw`T, T_0`, meaning: s("T"), unit: "s" },
          { tex: "A", meaning: s("A"), unit: "°" },
          { tex: "K", meaning: s("K") },
          { tex: String.raw`\ell_r`, meaning: s("lr"), unit: "m" },
        ]}
      />
      <p>{m("period_numbers")}</p>
      <p>{m("point")}</p>
    </>
  );
}

/** The free disc's spin, the clutch thrown at any moment and at the bottom. */
function ClutchEquations({ m, s }: { m: Words; s: Words }) {
  return (
    <>
      <p>{m("free_intro")}</p>
      <Equation
        tex={String.raw`I_s\,\dot\Omega = 0, \qquad I_s = \kappa\,M R^2`}
        reads={m("free")}
        symbols={[
          { tex: String.raw`\Omega`, meaning: s("Omega"), unit: "rad/s" },
          { tex: "I_s", meaning: s("Is"), unit: "kg·m²" },
        ]}
      />
      <p>{m("clutch_intro")}</p>
      <Equation
        tex={String.raw`I_f\,\dot\theta + I_s\,\Omega = I_k\,\dot\theta', \qquad Q = \frac{1}{2}\,\frac{I_f I_s}{I_k}\,(\dot\theta - \Omega)^2`}
        reads={m("clutch")}
        symbols={[
          { tex: String.raw`\dot\theta, \dot\theta'`, meaning: s("omega12"), unit: "rad/s" },
          { tex: String.raw`\Omega`, meaning: s("Omega"), unit: "rad/s" },
          { tex: "Q", meaning: s("Q"), unit: "J" },
        ]}
      />
      <Equation
        tex={String.raw`1 - \cos A' = \frac{I_f}{I_k}\,(1 - \cos A)`}
        reads={m("bottom")}
        symbols={[
          { tex: "A, A'", meaning: s("A12"), unit: "°" },
          { tex: String.raw`I_f, I_k`, meaning: s("I"), unit: "kg·m²" },
        ]}
      />
      <p>{m("bottom_numbers")}</p>
      <p>{m("fastest_intro")}</p>
      <Equation
        tex={String.raw`M d^2 + m\,\ell\,d - \left(\tfrac{1}{3}\,m\,\ell^2 + I_s\right) = 0`}
        reads={m("fastest")}
        symbols={[
          { tex: "d", meaning: s("d"), unit: "m" },
          { tex: String.raw`m, \ell`, meaning: s("rod"), unit: "kg, m" },
          { tex: "M", meaning: s("disc"), unit: "kg, m" },
        ]}
      />
      <p>{m("fastest_numbers")}</p>
    </>
  );
}

export function ClutchModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.clutch.model.${key}`);
  const s = (key: string) => t(`experiments.clutch.symbols.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <SwingEquations m={m} s={s} />
      <ClutchEquations m={m} s={s} />
      <p>{m("measured")}</p>
    </>
  );
}

export function ClutchComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.clutch.computed.${key}`);
  const s = (key: string) => t(`experiments.clutch.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\dot\theta = \omega, \quad \dot\omega = -\frac{S g}{I}\sin\theta, \quad \dot\varphi_k = \omega, \quad \dot\varphi_f = \Omega`}
        reads={c("equations")}
        symbols={[
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "rad/s" },
          { tex: String.raw`\varphi_k, \varphi_f`, meaning: s("phi"), unit: "rad" },
          { tex: String.raw`\Omega`, meaning: s("Omega"), unit: "rad/s" },
          { tex: "I, S", meaning: s("IS"), unit: "kg·m², kg·m" },
        ]}
      />
      <p>{c("solved")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function ClutchTrick({ rig }: { rig: Rig | null }) {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.clutch.sweet.trick")}</p>
      <p>{t("experiments.clutch.sweet.numbers")}</p>
      {rig && (
        <figure className="space-y-1">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <PeriodChart rig={rig} />
            <DriftChart rig={rig} />
          </div>
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.clutch.trick.caption")}
          </figcaption>
        </figure>
      )}
    </>
  );
}
