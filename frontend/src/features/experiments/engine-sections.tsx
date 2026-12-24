/**
 * The text below the petrol engine's play: `EngineModel`, `EngineComputed`, `EngineTrick`.
 *
 * The page (`engine-page.tsx`) holds the state and the play,
 * `engine-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./engine-views";

/** The words of a group of keys, and of the symbols. */
function useWords(group: "model" | "computed") {
  const { t } = useTranslation();
  return {
    m: (key: string) => t(`experiments.engine.${group}.${key}`),
    s: (key: string) => t(`experiments.engine.symbols.${key}`),
  };
}

/** The gas: squeezed without heat, heated at the top, let expand; and what is left of the heat. */
function GasEquations() {
  const { m, s } = useWords("model");
  return (
    <>
      <Equation
        tex={String.raw`T_2 = T_1\,r^{\gamma-1}, \qquad T_3 = T_2 + \frac{q}{c_v}, \qquad T_4 = T_3\,r^{1-\gamma}`}
        reads={m("gas")}
        symbols={[
          { tex: "T_1", meaning: s("T1"), unit: "K" },
          { tex: "T_2", meaning: s("T2"), unit: "K" },
          { tex: "T_3", meaning: s("T3"), unit: "K" },
          { tex: "T_4", meaning: s("T4"), unit: "K" },
          { tex: "r", meaning: s("r") },
          { tex: String.raw`\gamma`, meaning: s("gamma") },
          { tex: "q", meaning: s("q"), unit: "kJ/kg" },
          { tex: "c_v", meaning: s("cv"), unit: "kJ/(kg·K)" },
        ]}
      />
      <p>{m("gas_numbers")}</p>
      <Equation
        tex={String.raw`\eta = 1 - \frac{T_4 - T_1}{T_3 - T_2} = 1 - r^{1-\gamma}`}
        reads={m("share")}
        symbols={[
          { tex: String.raw`\eta`, meaning: s("eta") },
          { tex: "T_1, T_2, T_3, T_4", meaning: s("Tall"), unit: "K" },
          { tex: "r", meaning: s("r") },
          { tex: String.raw`\gamma`, meaning: s("gamma") },
        ]}
      />
      <p>{m("share_numbers")}</p>
      <p>{m("carnot")}</p>
    </>
  );
}

/** The crank and the torque on it. */
function CrankEquations() {
  const { m, s } = useWords("model");
  return (
    <>
      <p>{m("crank_intro")}</p>
      <Equation
        tex={String.raw`x = R\,(1 - \cos\theta) + l - \sqrt{l^2 - R^2 \sin^2\theta}`}
        reads={m("crank")}
        symbols={[
          { tex: "x", meaning: s("x"), unit: "m" },
          { tex: "R", meaning: s("R"), unit: "m" },
          { tex: "l", meaning: s("l"), unit: "m" },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "rad" },
        ]}
      />
      <Equation
        tex={String.raw`M = (p - p_0)\,A\,\frac{\mathrm{d}x}{\mathrm{d}\theta}`}
        reads={m("torque")}
        symbols={[
          { tex: "M", meaning: s("M"), unit: "N·m" },
          { tex: "p", meaning: s("p"), unit: "Pa" },
          { tex: "p_0", meaning: s("p0"), unit: "Pa" },
          { tex: "A", meaning: s("A"), unit: "m²" },
          { tex: "x", meaning: s("x"), unit: "m" },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "rad" },
        ]}
      />
      <p>{m("torque_numbers")}</p>
    </>
  );
}

export function EngineModel() {
  const { m, s } = useWords("model");
  return (
    <>
      <p>{m("intro")}</p>
      <GasEquations />
      <CrankEquations />
      <p>{m("wheel_intro")}</p>
      <Equation
        tex={String.raw`\omega_{\max} - \omega_{\min} = \frac{\Delta E}{J\,\bar\omega}`}
        reads={m("wheel")}
        symbols={[
          { tex: String.raw`\omega_{\max}, \omega_{\min}`, meaning: s("ends"), unit: "rad/s" },
          { tex: String.raw`\bar\omega`, meaning: s("mean"), unit: "rad/s" },
          { tex: String.raw`\Delta E`, meaning: s("dE"), unit: "J" },
          { tex: "J", meaning: s("J"), unit: "kg·m²" },
        ]}
      />
      <p>{m("wheel_numbers")}</p>
      <p>{m("knock")}</p>
    </>
  );
}

export function EngineComputed() {
  const { m, s } = useWords("computed");
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`\tfrac12 J\,\omega(\theta)^2 = \tfrac12 J\,\omega_{\min}^2 + E(\theta) - E_{\min}, \qquad E(\theta) = \int_0^{\theta} \bigl(M_n - \bar M\bigr)\,\mathrm{d}\theta'`}
        reads={m("speed")}
        symbols={[
          { tex: "J", meaning: s("J"), unit: "kg·m²" },
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "rad/s" },
          { tex: String.raw`\omega_{\min}`, meaning: s("slowest"), unit: "rad/s" },
          { tex: "E", meaning: s("E"), unit: "J" },
          { tex: String.raw`E_{\min}`, meaning: s("Emin"), unit: "J" },
          { tex: "M_n", meaning: s("Mn"), unit: "N·m" },
          { tex: String.raw`\bar M`, meaning: s("Mmean"), unit: "N·m" },
          { tex: String.raw`\theta, \theta'`, meaning: s("theta"), unit: "rad" },
        ]}
      />
      <p>{m("steps")}</p>
      <p>{m("assumed")}</p>
      <p>{m("left_out")}</p>
    </>
  );
}

export function EngineTrick() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.engine.sweet.trick")}</p>
      <p>{t("experiments.engine.sweet.squeeze")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickView />
        <figcaption className="text-center text-caption text-muted">{t("experiments.engine.trick.caption")}</figcaption>
      </figure>
      <p>{t("experiments.engine.sweet.real")}</p>
    </>
  );
}
