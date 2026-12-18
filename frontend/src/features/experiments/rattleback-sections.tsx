/**
 * The text below the rattleback's play: `RattlebackModel`, `RattlebackComputed`,
 * `RattlebackTrick`.
 *
 * Apart from `rattleback-page.tsx` from the first line (the size limits,
 * Marcel, 2026-12-11): the page holds the state and the play,
 * `rattleback-views.tsx` the drawing, `rattleback-charts.tsx` the charts.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickChart } from "./rattleback-charts";
import type { Stone } from "./simulate/rattleback";

const vec = (name: string) => String.raw`\mathbf{${name}}`;
const OMEGA = String.raw`\boldsymbol\omega`;

export function RattlebackModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.rattleback.model.${key}`);
  const s = (key: string) => t(`experiments.rattleback.symbols.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`z = a - \frac{1}{2a}\,${vec("p")}^{\mathsf T} Q\,${vec("p")}, \qquad Q = R(\xi)\begin{pmatrix}\theta & 0\\ 0 & \varphi\end{pmatrix}R(\xi)^{-1}, \qquad ${vec("r")}_\perp = \frac{a}{u_z}\,Q^{-1}\,${vec("u")}_\perp`}
        reads={m("surface")}
        symbols={[
          { tex: "z", meaning: s("z"), unit: "m" },
          { tex: "a", meaning: s("a"), unit: "m" },
          { tex: vec("p"), meaning: s("p"), unit: "m" },
          { tex: "Q", meaning: s("Q") },
          { tex: String.raw`\theta`, meaning: s("theta") },
          { tex: String.raw`\varphi`, meaning: s("phi") },
          { tex: String.raw`R(\xi)`, meaning: s("R") },
          { tex: String.raw`\xi`, meaning: s("xi"), unit: "°" },
          { tex: `${vec("r")}_\\perp`, meaning: s("r_perp"), unit: "m" },
          { tex: vec("u"), meaning: s("u") },
        ]}
      />
      <p>{m("motion_intro")}</p>
      <Equation
        tex={String.raw`\dot{${vec("u")}} = -${OMEGA}\times${vec("u")}, \qquad \hat I\dot{${OMEGA}} - M\,${vec("r")}\times(${vec("r")}\times\dot{${OMEGA}}) = -${OMEGA}\times(\hat I${OMEGA}) + M\,${vec("r")}\times\bigl(\dot{${vec("r")}}\times${OMEGA} + ${OMEGA}\times(${vec("r")}\times${OMEGA})\bigr) + M g\,${vec("r")}\times${vec("u")}`}
        reads={m("motion")}
        symbols={[
          { tex: OMEGA, meaning: s("omega"), unit: "rad/s" },
          { tex: String.raw`\hat I`, meaning: s("I"), unit: "kg·m²" },
          { tex: "M", meaning: s("M"), unit: "kg" },
          { tex: vec("r"), meaning: s("r"), unit: "m" },
          { tex: String.raw`\dot{${vec("r")}}`, meaning: s("r_dot"), unit: "m/s" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
        ]}
      />
      <p>{m("modes_intro")}</p>
      <Equation
        tex={String.raw`J\,\ddot{${OMEGA}}_\perp = -\frac{g}{a}\,(\Gamma - 1)\,${OMEGA}_\perp, \qquad J = \begin{pmatrix}\alpha & 0\\ 0 & \beta\end{pmatrix}, \qquad \omega_{p,r}^2 = \tfrac12\Bigl[H_{11} + H_{22} \pm \sqrt{(H_{11} - H_{22})^2 + 4H_{12}^2}\Bigr]`}
        reads={m("modes")}
        symbols={[
          { tex: `${OMEGA}_\\perp`, meaning: s("omega_perp"), unit: "rad/s" },
          { tex: String.raw`\alpha, \beta`, meaning: s("alpha_beta") },
          { tex: String.raw`\Gamma`, meaning: s("Gamma") },
          { tex: "H", meaning: s("H"), unit: "1/s²" },
          { tex: String.raw`\omega_p, \omega_r`, meaning: s("omega_pr"), unit: "rad/s" },
        ]}
      />
      <p>{m("torque_intro")}</p>
      <Equation
        tex={String.raw`K_{p,r} = -\tfrac12\sin 2\xi\,\Bigl(\frac1\beta - \frac1\alpha\Bigr)\Bigl(\frac1\varphi - \frac1\theta\Bigr)\frac{\omega_{p,r}^2}{\omega_p^2 - \omega_r^2}, \qquad \frac{K_p}{K_r} = \frac{\omega_p^2}{\omega_r^2}`}
        reads={m("torque")}
        symbols={[{ tex: String.raw`K_p, K_r`, meaning: s("K") }]}
      />
      <Equation
        tex={String.raw`I_\text{eff}\,\dot n = -K_p E_p + K_r E_r, \qquad \dot E_p = K_p\,n\,E_p, \qquad \dot E_r = -K_r\,n\,E_r`}
        reads={m("averaged")}
        symbols={[
          { tex: "n", meaning: s("n"), unit: "rad/s" },
          { tex: String.raw`I_\text{eff}`, meaning: s("I_eff"), unit: "kg·m²" },
          { tex: "E_p, E_r", meaning: s("E_pr"), unit: "J" },
        ]}
      />
      <p>{m("gh_intro")}</p>
      <Equation
        tex={String.raw`n(t) = n_0\,\frac{(n_0 + n_i)\,e^{-n_0 K t} - (n_0 - n_i)}{(n_0 + n_i)\,e^{-n_0 K t} + (n_0 - n_i)}, \qquad t_r = \frac{1}{n_0 K}\ln\frac{n_0 + n_i}{n_0 - n_i}, \qquad N = \frac{1}{2\pi K}\ln\frac{n_0^2}{n_0^2 - n_i^2}`}
        reads={m("gh")}
        symbols={[
          { tex: "n_i", meaning: s("n_i"), unit: "rad/s" },
          { tex: "n_0", meaning: s("n_0"), unit: "rad/s" },
          { tex: "K", meaning: s("K_fed") },
          { tex: "t_r", meaning: s("t_r"), unit: "s" },
          { tex: "N", meaning: s("N") },
        ]}
      />
      <p>{m("numbers")}</p>
    </>
  );
}

export function RattlebackComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.rattleback.computed.${key}`);
  const s = (key: string) => t(`experiments.rattleback.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`A\,\dot{${OMEGA}} = ${vec("b")}, \quad A = \frac{\hat I}{M} + |${vec("r")}|^2\,\mathbf{1} - ${vec("r")}\,${vec("r")}^{\mathsf T}, \qquad ${vec("y")}_{k+1} = ${vec("y")}_k + \frac h6\,(${vec("k")}_1 + 2${vec("k")}_2 + 2${vec("k")}_3 + ${vec("k")}_4)`}
        reads={c("steps")}
        symbols={[
          { tex: "A", meaning: s("A"), unit: "m²" },
          { tex: vec("b"), meaning: s("b"), unit: "m²/s²" },
          { tex: String.raw`\mathbf{1}`, meaning: s("one") },
          { tex: vec("y"), meaning: s("y") },
          { tex: "h", meaning: s("h"), unit: "s" },
          { tex: String.raw`${vec("k")}_1 \ldots ${vec("k")}_4`, meaning: s("k") },
        ]}
      />
      <p>{c("checked")}</p>
      <p>{c("linear")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function RattlebackTrick({ stone }: { stone: Stone }) {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.rattleback.sweet.trick")}</p>
      <p>{t("experiments.rattleback.sweet.numbers")}</p>
      <figure className="space-y-1">
        <TrickChart stone={stone} />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.rattleback.trick.caption")}
        </figcaption>
      </figure>
    </>
  );
}
