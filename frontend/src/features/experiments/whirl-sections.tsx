/**
 * The text below the whirling string's play: `WhirlModel`, `WhirlComputed`, `WhirlTrick`.
 *
 * Apart from `whirl-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `whirl-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { criticalSpeeds, modes, rpmOf, type Balls } from "./simulate/whirl";
import { ModesView } from "./whirl-views";

/** How a steady whirl hangs: the pieces' balance, the air, the pass up to the crank. */
function WhirlEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.whirl.model.${key}`);
  const s = (key: string) => t(`experiments.whirl.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`V_i = g\sum_{j \ge i} m_j, \qquad w_i = -\frac{1}{V_i}\sum_{j \ge i}\left(m_j\,\omega^2 z_j + F_j\right)`}
        reads={m("balance")}
        symbols={[
          { tex: "V_i", meaning: s("V"), unit: "N" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: "m_j", meaning: s("m"), unit: "kg" },
          { tex: "w_i", meaning: s("w") },
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "rad/s" },
          { tex: "z_j", meaning: s("z"), unit: "m" },
          { tex: "F_j", meaning: s("F"), unit: "N" },
        ]}
      />
      <Equation
        tex={String.raw`F_j = -\mathrm{i}\,k\,\omega^2\,|z_j|\,z_j, \qquad k = \tfrac12\,\rho\,c_w\,\frac{\pi d^2}{4}`}
        reads={m("drag")}
        symbols={[
          { tex: "k", meaning: s("k"), unit: "kg/m" },
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "kg/m³" },
          { tex: "c_w", meaning: s("cw") },
          { tex: "d", meaning: s("d"), unit: "m" },
        ]}
      />
      <p>{m("drag_numbers")}</p>
      <Equation
        tex={String.raw`h_i = \frac{\ell}{\sqrt{1 + |w_i|^2}}, \qquad z_{i-1} = z_i + h_i\,w_i, \qquad |z_0| = a`}
        reads={m("pass")}
        symbols={[
          { tex: "h_i", meaning: s("h"), unit: "m" },
          { tex: String.raw`\ell`, meaning: s("ell"), unit: "m" },
          { tex: "z_0", meaning: s("z0"), unit: "m" },
          { tex: "a", meaning: s("a"), unit: "m" },
        ]}
      />
      <p>{m("pass_numbers")}</p>
    </>
  );
}

/** Where the straight string gives way: the chain's own swings, and Kolodner's chain. */
function SpeedEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.whirl.model.${key}`);
  const s = (key: string) => t(`experiments.whirl.symbols.${key}`);
  return (
    <>
      <p>{m("linear_intro")}</p>
      <Equation
        tex={String.raw`\omega_k^2 = x_k\,\frac{g}{\ell}, \qquad L_n(x_k) = 0, \qquad L_3(x) = 1 - 3x + \tfrac32 x^2 - \tfrac16 x^3`}
        reads={m("linear")}
        symbols={[
          { tex: String.raw`\omega_k`, meaning: s("omega_k"), unit: "rad/s" },
          { tex: "x_k", meaning: s("x") },
          { tex: "L_n", meaning: s("L") },
          { tex: "n", meaning: s("n") },
        ]}
      />
      <p>{m("linear_numbers")}</p>
      <Equation
        tex={String.raw`q_j = L_{n-j}(x_k), \qquad L_0 = 1, \quad L_1(x) = 1 - x, \quad L_2(x) = 1 - 2x + \tfrac12 x^2`}
        reads={m("modes")}
        symbols={[{ tex: "q_j", meaning: s("q") }]}
      />
      <p>{m("modes_numbers")}</p>
      <Equation
        tex={String.raw`\omega_k^2\,\frac{L}{g} = \frac{\sigma_k^2}{4}, \qquad J_0(\sigma_k) = 0, \qquad n\,x_1 > \frac{n\,\sigma_1^2}{4n + 2}`}
        reads={m("chain")}
        symbols={[
          { tex: "L", meaning: s("Lc"), unit: "m" },
          { tex: String.raw`\sigma_k`, meaning: s("sigma") },
          { tex: "J_0", meaning: s("J0") },
        ]}
      />
      <p>{m("chain_numbers")}</p>
    </>
  );
}

export function WhirlModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.whirl.model.${key}`);
  const s = (key: string) => t(`experiments.whirl.symbols.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <WhirlEquations />
      <SpeedEquations />
      <p>{m("follow")}</p>
      <p>{m("follow_numbers")}</p>
      <Equation
        tex={String.raw`T = \frac{n\,m\,g\,\ell}{h_1}, \qquad P = \sum_j k\,\omega^3\,r_j^3`}
        reads={m("power")}
        symbols={[
          { tex: "T", meaning: s("T"), unit: "N" },
          { tex: "P", meaning: s("P"), unit: "W" },
          { tex: "r_j", meaning: s("r"), unit: "m" },
        ]}
      />
      <p>{m("power_numbers")}</p>
    </>
  );
}

export function WhirlComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.whirl.computed.${key}`);
  const s = (key: string) => t(`experiments.whirl.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\rho_j = (a + L)\left(\frac{j}{600}\right)^2, \quad j = 0, \dots, 600, \qquad f(\rho) = |z_0(\rho)| - a`}
        reads={c("scan")}
        symbols={[
          { tex: String.raw`\rho_j`, meaning: s("rho_j"), unit: "m" },
          { tex: "f", meaning: s("f"), unit: "m" },
        ]}
      />
      <p>{c("cost")}</p>
      <p>{c("follow")}</p>
      <p>{c("checked")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function WhirlTrick({ balls }: { balls: Balls | null }) {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.whirl.sweet.trick")}</p>
      <p>{t("experiments.whirl.sweet.numbers")}</p>
      {balls && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <ModesView shapes={modes(balls)} speeds={criticalSpeeds(balls).map(rpmOf)} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.whirl.trick.caption")}
          </figcaption>
        </figure>
      )}
    </>
  );
}
