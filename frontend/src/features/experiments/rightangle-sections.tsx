/**
 * The text below the play of the pucks that part at a right angle: `RightangleModel`, `RightangleComputed`,
 * `RightangleTrick`.
 *
 * Apart from `rightangle-page.tsx` from the first line (the size limits): the page holds the state and the play,
 * `rightangle-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./rightangle-views";

const V = String.raw`\vec v`;
const V1 = String.raw`\vec v_1^{\,\prime}`;
const V2 = String.raw`\vec v_2^{\,\prime}`;

/** Equal pucks: momentum, energy, and what only a right angle allows. */
function EqualEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.rightangle.model.${key}`);
  const s = (key: string) => t(`experiments.rightangle.symbols.${key}`);
  return (
    <>
      <p>{m("momentum_intro")}</p>
      <Equation
        tex={`${V} = ${V1} + ${V2}`}
        reads={m("momentum")}
        symbols={[
          { tex: V, meaning: s("v"), unit: "m/s" },
          { tex: V1, meaning: s("v1"), unit: "m/s" },
          { tex: V2, meaning: s("v2"), unit: "m/s" },
        ]}
      />
      <Equation
        tex={String.raw`v^2 = v_1'^{\,2} + v_2'^{\,2}`}
        reads={m("energy")}
        symbols={[
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: "v_1'", meaning: s("v1"), unit: "m/s" },
          { tex: "v_2'", meaning: s("v2"), unit: "m/s" },
        ]}
      />
      <p>{m("right_intro")}</p>
      <Equation
        tex={String.raw`v_1'\,v_2'\,\cos\psi = 0`}
        reads={m("right")}
        symbols={[
          { tex: String.raw`\psi`, meaning: s("psi"), unit: "°" },
          { tex: "v_1',\\ v_2'", meaning: s("v12"), unit: "m/s" },
        ]}
      />
    </>
  );
}

/** Unequal pucks and a loss, and the masses read off the angles. */
function OtherEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.rightangle.model.${key}`);
  const s = (key: string) => t(`experiments.rightangle.symbols.${key}`);
  return (
    <>
      <p>{m("other_intro")}</p>
      <Equation
        tex={String.raw`\tan\psi = \frac{1 + \mu}{1 - e\,\mu}\,\tan\theta`}
        reads={m("other")}
        symbols={[
          { tex: String.raw`\psi`, meaning: s("psi"), unit: "°" },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "°" },
          { tex: String.raw`\mu`, meaning: s("mu") },
          { tex: "e", meaning: s("e") },
        ]}
      />
      <p>{m("weigh_intro")}</p>
      <Equation
        tex={String.raw`\frac{m_2}{m_1} = \frac{\sin\varphi}{\sin(2\theta + \varphi)}`}
        reads={m("weigh")}
        symbols={[
          { tex: "m_1", meaning: s("m1"), unit: "kg" },
          { tex: "m_2", meaning: s("m2"), unit: "kg" },
          { tex: String.raw`\varphi`, meaning: s("phi"), unit: "°" },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "°" },
        ]}
      />
      <p>{m("forks")}</p>
    </>
  );
}

export function RightangleModel() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.rightangle.model.intro")}</p>
      <EqualEquations />
      <OtherEquations />
    </>
  );
}

export function RightangleComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.rightangle.computed.${key}`);
  const s = (key: string) => t(`experiments.rightangle.symbols.${key}`);
  return (
    <>
      <p>{c("solved")}</p>
      <Equation
        tex={String.raw`\begin{aligned} \sin\theta &= b \\[2pt] v_2' &= \frac{1 + e}{1 + \mu}\,v\cos\theta \\[2pt] v_{1\parallel}' &= \frac{1 - e\,\mu}{1 + \mu}\,v\cos\theta \\[2pt] v_{1\perp}' &= v\sin\theta \end{aligned}`}
        reads={c("speeds")}
        symbols={[
          { tex: "b", meaning: s("b") },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "°" },
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: "v_2'", meaning: s("v2"), unit: "m/s" },
          { tex: String.raw`v_{1\parallel}'`, meaning: s("v1along"), unit: "m/s" },
          { tex: String.raw`v_{1\perp}'`, meaning: s("v1across"), unit: "m/s" },
          { tex: String.raw`\mu`, meaning: s("mu") },
          { tex: "e", meaning: s("e") },
        ]}
      />
      <p>{c("values")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function RightangleTrick() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.rightangle.sweet.trick")}</p>
      <figure className="mx-auto w-full max-w-xs space-y-1">
        <TrickView />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.rightangle.trick.caption")}
        </figcaption>
      </figure>
      <p>{t("experiments.rightangle.sweet.circle")}</p>
      <p>{t("experiments.rightangle.sweet.limits")}</p>
    </>
  );
}
