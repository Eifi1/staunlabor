/**
 * The text below the tensegrity prism's play: `TensegrityModel`, `TensegrityComputed`, `TensegrityTrick`.
 *
 * Apart from `tensegrity-page.tsx` from the first line (the size limits,
 * Marcel, 2026-12-11): the page holds the state and the play,
 * `tensegrity-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import type { Prism } from "./simulate/tensegrity";
import { ModesChart, TrickView } from "./tensegrity-views";

const useText = () => {
  const { t } = useTranslation();
  return {
    m: (key: string) => t(`experiments.tensegrity.model.${key}`),
    c: (key: string) => t(`experiments.tensegrity.computed.${key}`),
    s: (key: string) => t(`experiments.tensegrity.symbols.${key}`),
  };
};

/** The shape: a chord on the cylinder, and the side string over the twist. */
function ShapeEquations() {
  const { m, s } = useText();
  return (
    <>
      <Equation
        tex={String.raw`l^2 = \Delta z^2 + 2r^2 - 2r^2\cos\Delta\theta`}
        reads={m("chord")}
        symbols={[
          { tex: "l", meaning: s("l"), unit: "m" },
          { tex: String.raw`\Delta z`, meaning: s("dz"), unit: "m" },
          { tex: "r", meaning: s("r"), unit: "m" },
          { tex: String.raw`\Delta\theta`, meaning: s("dtheta"), unit: "rad" },
        ]}
      />
      <p>{m("side_intro")}</p>
      <Equation
        tex={String.raw`t^2 = s^2 + 2r^2\cos\theta - 2r^2\cos\!\left(\tfrac{2\pi}{3} - \theta\right) = s^2 - 2\sqrt{3}\,r^2\sin\!\left(\theta - \tfrac{\pi}{3}\right)`}
        reads={m("side")}
        symbols={[
          { tex: "t", meaning: s("t"), unit: "m" },
          { tex: "s", meaning: s("s"), unit: "m" },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "rad" },
        ]}
      />
      <p>{m("side_numbers")}</p>
    </>
  );
}

/** The forces: the corners' balance in force densities, and where the pull comes from. */
function ForceEquations() {
  const { m, s } = useText();
  return (
    <>
      <p>{m("force_intro")}</p>
      <Equation
        tex={String.raw`\sum_j q_{ij}\,(\mathbf{x}_j - \mathbf{x}_i) = \mathbf{0}, \qquad q_s = -q_l, \qquad q_l^2 = 3\,q_b\,q_t`}
        reads={m("balance")}
        symbols={[
          { tex: String.raw`q_{ij}`, meaning: s("q"), unit: "N/m" },
          { tex: String.raw`\mathbf{x}_i`, meaning: s("x"), unit: "m" },
          { tex: "q_s, q_l", meaning: s("qsl"), unit: "N/m" },
          { tex: "q_b, q_t", meaning: s("qbt"), unit: "N/m" },
        ]}
      />
      <p>{m("force_numbers")}</p>
      <p>{m("stretch_intro")}</p>
      <Equation
        tex={String.raw`T = EA\,\frac{l - l_0}{l_0}\ \ (l > l_0), \qquad E = \sum \tfrac{1}{2}\,\frac{EA}{l_0}\,(l - l_0)^2, \qquad \frac{\partial E}{\partial r} = 0`}
        reads={m("stretch")}
        symbols={[
          { tex: "T", meaning: s("T"), unit: "N" },
          { tex: "EA", meaning: s("EA"), unit: "N" },
          { tex: "l_0", meaning: s("l0"), unit: "m" },
          { tex: "E", meaning: s("E"), unit: "J" },
        ]}
      />
      <p>{m("stretch_numbers")}</p>
    </>
  );
}

/** The hand: the torque it holds against, and its slope at 150°. */
function HandEquations() {
  const { m, s } = useText();
  return (
    <>
      <p>{m("hand_intro")}</p>
      <Equation
        tex={String.raw`M = \frac{\partial E}{\partial \theta} = -\frac{3\sqrt{3}\,T\,r^2\cos(\theta - \pi/3)}{t}, \qquad k = \left.\frac{\partial M}{\partial \theta}\right|_{\theta = 5\pi/6} = \frac{3\sqrt{3}\,r^2\,T}{t}`}
        reads={m("hand")}
        symbols={[
          { tex: "M", meaning: s("M"), unit: "N·m" },
          { tex: "k", meaning: s("k"), unit: "N·m/rad" },
        ]}
      />
      <p>{m("hand_numbers")}</p>
      <p>{m("loose")}</p>
    </>
  );
}

export function TensegrityModel() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.tensegrity.model.intro")}</p>
      <ShapeEquations />
      <ForceEquations />
      <HandEquations />
    </>
  );
}

export function TensegrityComputed({ prism }: { prism: Prism | null }) {
  const { t } = useTranslation();
  const { c, s } = useText();
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`K = \sum_e \mathbf{a}_e\,\hat g_e\,\mathbf{a}_e^{\mathsf T} + \sum_e S_e, \qquad \hat g = g - \frac{T}{l}, \qquad K\,\mathbf{v} = \lambda\,\mathbf{v}`}
        reads={c("matrix")}
        symbols={[
          { tex: "K", meaning: s("K"), unit: "N/m" },
          { tex: String.raw`\mathbf{a}_e`, meaning: s("a") },
          { tex: String.raw`g, \hat g`, meaning: s("g"), unit: "N/m" },
          { tex: "S_e", meaning: s("S"), unit: "N/m" },
          { tex: String.raw`\lambda`, meaning: s("lambda"), unit: "N/m" },
          { tex: String.raw`\mathbf{v}`, meaning: s("v") },
        ]}
      />
      <p>{c("maxwell_intro")}</p>
      <Equation
        tex={String.raw`3j - b - 6 = m - s_s: \qquad 3\cdot 6 - 12 - 6 = 0, \quad s_s = 1 \ \Rightarrow\ m = 1`}
        reads={c("maxwell")}
        symbols={[
          { tex: "j", meaning: s("j") },
          { tex: "b", meaning: s("b") },
          { tex: "m", meaning: s("m") },
          { tex: "s_s", meaning: s("ss") },
        ]}
      />
      <p>{c("solved")}</p>
      <p>{c("modes_numbers")}</p>
      {prism && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <ModesChart prism={prism} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.tensegrity.modes.caption")}
          </figcaption>
        </figure>
      )}
      <p>{c("left_out")}</p>
    </>
  );
}

export function TensegrityTrick({ prism }: { prism: Prism | null }) {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.tensegrity.sweet.trick")}</p>
      <p>{t("experiments.tensegrity.sweet.numbers")}</p>
      {prism && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView prism={prism} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.tensegrity.trick.caption")}
          </figcaption>
        </figure>
      )}
    </>
  );
}
