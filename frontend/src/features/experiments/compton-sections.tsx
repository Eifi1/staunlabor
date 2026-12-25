/**
 * The text below the play of the light that bounces like a ball: `ComptonModel`, `ComptonComputed`, `ComptonTrick`.
 *
 * Apart from `compton-page.tsx` from the first line (the size limits): the page holds the state and the play,
 * `compton-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./compton-views";

const P = String.raw`\vec p`;
const P_AFTER = String.raw`\vec p^{\,\prime}`;
const P_E = String.raw`\vec p_e`;
const LAMBDA = String.raw`\lambda`;
const LAMBDA_AFTER = String.raw`\lambda'`;

/** The quantum's energy and momentum, and both balances. */
function BalanceEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.compton.model.${key}`);
  const s = (key: string) => t(`experiments.compton.symbols.${key}`);
  return (
    <>
      <p>{m("quantum_intro")}</p>
      <Equation
        tex={String.raw`E = \frac{h\,c}{\lambda}, \qquad p = \frac{h}{\lambda}`}
        reads={m("quantum")}
        symbols={[
          { tex: "E", meaning: s("E"), unit: "J" },
          { tex: "p", meaning: s("p"), unit: "kg·m/s" },
          { tex: LAMBDA, meaning: s("lambda"), unit: "m" },
          { tex: "h", meaning: s("h"), unit: "J·s" },
          { tex: "c", meaning: s("c"), unit: "m/s" },
        ]}
      />
      <p>{m("balance_intro")}</p>
      <Equation
        tex={`${P} = ${P_AFTER} + ${P_E}`}
        reads={m("momentum")}
        symbols={[
          { tex: P, meaning: s("p"), unit: "kg·m/s" },
          { tex: P_AFTER, meaning: s("p_after"), unit: "kg·m/s" },
          { tex: P_E, meaning: s("p_e"), unit: "kg·m/s" },
        ]}
      />
      <Equation
        tex={String.raw`\begin{aligned} &\frac{h\,c}{\lambda} + m\,c^2 \\[2pt] &\quad = \frac{h\,c}{\lambda'} + \sqrt{(p_e\,c)^2 + (m\,c^2)^2} \end{aligned}`}
        reads={m("energy")}
        symbols={[
          { tex: LAMBDA, meaning: s("lambda"), unit: "m" },
          { tex: LAMBDA_AFTER, meaning: s("lambda_after"), unit: "m" },
          { tex: "p_e", meaning: s("p_e"), unit: "kg·m/s" },
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: "h", meaning: s("h"), unit: "J·s" },
          { tex: "c", meaning: s("c"), unit: "m/s" },
        ]}
      />
    </>
  );
}

export function ComptonModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.compton.model.${key}`);
  const s = (key: string) => t(`experiments.compton.symbols.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <BalanceEquations />
      <p>{m("shift_intro")}</p>
      <Equation
        tex={String.raw`\lambda' - \lambda = \frac{h}{m\,c}\,(1 - \cos\theta)`}
        reads={m("shift")}
        symbols={[
          { tex: LAMBDA_AFTER, meaning: s("lambda_after"), unit: "m" },
          { tex: LAMBDA, meaning: s("lambda"), unit: "m" },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "°" },
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: "h", meaning: s("h"), unit: "J·s" },
          { tex: "c", meaning: s("c"), unit: "m/s" },
        ]}
      />
      <p>{m("measured")}</p>
      <p>{m("unshifted")}</p>
    </>
  );
}

export function ComptonComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.compton.computed.${key}`);
  const s = (key: string) => t(`experiments.compton.symbols.${key}`);
  return (
    <>
      <p>{c("solved")}</p>
      <Equation
        tex={String.raw`\begin{aligned} K &= \frac{h\,c}{\lambda} - \frac{h\,c}{\lambda'} \\[2pt] \cot\varphi &= \Bigl(1 + \frac{h}{m\,c\,\lambda}\Bigr)\tan\frac{\theta}{2} \\[2pt] \frac{v}{c} &= \frac{\sqrt{K\,(K + 2\,m\,c^2)}}{K + m\,c^2} \end{aligned}`}
        reads={c("electron")}
        symbols={[
          { tex: "K", meaning: s("K"), unit: "J" },
          { tex: String.raw`\varphi`, meaning: s("phi"), unit: "°" },
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: LAMBDA, meaning: s("lambda"), unit: "m" },
          { tex: LAMBDA_AFTER, meaning: s("lambda_after"), unit: "m" },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "°" },
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: "h", meaning: s("h"), unit: "J·s" },
          { tex: "c", meaning: s("c"), unit: "m/s" },
        ]}
      />
      <p>{c("values")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function ComptonTrick() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.compton.sweet.trick")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickView />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.compton.trick.caption")}
        </figcaption>
      </figure>
      <p>{t("experiments.compton.sweet.visible")}</p>
      <p>{t("experiments.compton.sweet.momentum")}</p>
    </>
  );
}
