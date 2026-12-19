/**
 * The text below the tippe top's play: `TippeModel`, `TippeComputed`, `TippeTrick`.
 *
 * Apart from `tippe-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `tippe-views.tsx` the
 * drawings.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { figures, run, type Top } from "./simulate/tippe";
import { SpinChart } from "./tippe-views";

/** Newton and Euler with the table's push and friction, and the contact that fixes the push. */
function MotionEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.tippe.model.${key}`);
  const s = (key: string) => t(`experiments.tippe.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`M\,\ddot{\mathbf r}_G = (N - Mg)\,\hat{\mathbf z} + \mathbf F, \qquad \dot{\mathbf L} = \mathbf r \times (N\hat{\mathbf z} + \mathbf F), \qquad \mathbf L = A\,\boldsymbol\omega + (C - A)(\boldsymbol\omega\cdot\hat{\mathbf k})\,\hat{\mathbf k}, \qquad \mathbf r = a\,\hat{\mathbf k} - R\,\hat{\mathbf z}`}
        reads={m("newton")}
        symbols={[
          { tex: "M", meaning: s("M"), unit: "kg" },
          { tex: String.raw`\mathbf r_G`, meaning: s("rG"), unit: "m" },
          { tex: "N", meaning: s("N"), unit: "N" },
          { tex: String.raw`\mathbf F`, meaning: s("F"), unit: "N" },
          { tex: String.raw`\mathbf L`, meaning: s("L"), unit: "kg·m²/s" },
          { tex: String.raw`\boldsymbol\omega`, meaning: s("omega"), unit: "rad/s" },
          { tex: "A, C", meaning: s("AC"), unit: "kg·m²" },
          { tex: String.raw`\hat{\mathbf k}`, meaning: s("k") },
          { tex: String.raw`\mathbf r`, meaning: s("r"), unit: "m" },
          { tex: "a, R", meaning: s("aR"), unit: "m" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
        ]}
      />
      <Equation
        tex={String.raw`\mathbf F = -\mu N\,\frac{\mathbf v_P}{\sqrt{|\mathbf v_P|^2 + \Lambda^2}}, \qquad \mathbf v_P = \mathbf v_G + \boldsymbol\omega \times \mathbf r, \qquad \Lambda = 1\ \text{cm/s}`}
        reads={m("friction")}
        symbols={[
          { tex: String.raw`\mu`, meaning: s("mu") },
          { tex: String.raw`\mathbf v_P`, meaning: s("vP"), unit: "m/s" },
          { tex: String.raw`\mathbf v_G`, meaning: s("vG"), unit: "m/s" },
          { tex: String.raw`\Lambda`, meaning: s("Lambda"), unit: "m/s" },
        ]}
      />
      <Equation
        tex={String.raw`z_G = R - a\cos\theta \quad\Rightarrow\quad N = M\,(g + \ddot z_G)`}
        reads={m("contact")}
        symbols={[
          { tex: "z_G", meaning: s("zG"), unit: "m" },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "rad" },
        ]}
      />
    </>
  );
}

/** What holds whatever the friction: Jellett's integral and the energy. */
function KeptEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.tippe.model.${key}`);
  const s = (key: string) => t(`experiments.tippe.symbols.${key}`);
  return (
    <>
      <p>{m("jellett_intro")}</p>
      <Equation
        tex={String.raw`\lambda = -\mathbf L\cdot\mathbf r = \text{const.} \quad\Rightarrow\quad \Omega = n_0\,\frac{\cos\theta_0 - \alpha}{1 + \alpha}`}
        reads={m("jellett")}
        symbols={[
          { tex: String.raw`\lambda`, meaning: s("lambda"), unit: "kg·m³/s" },
          { tex: String.raw`\Omega`, meaning: s("Omega"), unit: "rad/s" },
          { tex: "n_0", meaning: s("n0"), unit: "rad/s" },
          { tex: String.raw`\theta_0`, meaning: s("theta0"), unit: "rad" },
          { tex: String.raw`\alpha = a/R`, meaning: s("alpha") },
        ]}
      />
      <Equation
        tex={String.raw`\dot E = \mathbf F\cdot\mathbf v_P \le 0, \qquad \tfrac12\,C\,n_0^2\,(1 - q^2) \ge M g a\,(1 + \cos\theta_0), \qquad q = \frac{\cos\theta_0 - \alpha}{1 + \alpha}`}
        reads={m("energy")}
        symbols={[
          { tex: "E", meaning: s("E"), unit: "J" },
          { tex: "q", meaning: s("q") },
        ]}
      />
    </>
  );
}

/** Which tops turn over, and how fast they must be spun. */
function KindEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.tippe.model.${key}`);
  const s = (key: string) => t(`experiments.tippe.symbols.${key}`);
  return (
    <>
      <p>{m("kinds_intro")}</p>
      <Equation
        tex={String.raw`1 - \alpha < \frac{A}{C} < 1 + \alpha, \qquad n_1 = (1 - \alpha)\sqrt{\frac{M g a}{C\,(A/C - 1 + \alpha)}}, \qquad n_4 = \frac{(1 + \alpha)^2}{1 - \alpha}\sqrt{\frac{M g a}{C\,(1 + \alpha - A/C)}}`}
        reads={m("kinds")}
        symbols={[
          { tex: "n_1", meaning: s("n1"), unit: "rad/s" },
          { tex: "n_4", meaning: s("n4"), unit: "rad/s" },
        ]}
      />
      <p>{m("numbers")}</p>
    </>
  );
}

export function TippeModel() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.tippe.model.intro")}</p>
      <MotionEquations />
      <KeptEquations />
      <KindEquations />
    </>
  );
}

export function TippeComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.tippe.computed.${key}`);
  const s = (key: string) => t(`experiments.tippe.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\mathbf y = (\hat{\mathbf k}, \boldsymbol\omega, \mathbf v_G, \hat{\mathbf e}, \mathbf x_G), \quad \dot{\mathbf y} = \mathbf f(\mathbf y), \quad \mathbf y_{n+1} = \mathbf y_n + \tfrac{h}{6}\,(\mathbf k_1 + 2\mathbf k_2 + 2\mathbf k_3 + \mathbf k_4), \quad h\,\kappa \le 2, \ \kappa = \frac{\mu g}{\Lambda}\left(1 + \frac{M\,(R + a)^2}{A}\right)`}
        reads={c("step")}
        symbols={[
          { tex: String.raw`\mathbf y`, meaning: s("y") },
          { tex: String.raw`\hat{\mathbf e}`, meaning: s("e") },
          { tex: String.raw`\mathbf x_G`, meaning: s("xG"), unit: "m" },
          { tex: "h", meaning: s("h"), unit: "s" },
          { tex: String.raw`\mathbf k_1 \ldots \mathbf k_4`, meaning: s("stages") },
          { tex: String.raw`\kappa`, meaning: s("kappa"), unit: "1/s" },
        ]}
      />
      <p>{c("solved")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function TippeTrick({ top }: { top: Top | null }) {
  const { t } = useTranslation();
  // The trick's top runs its twelve seconds once: 24 000 steps.
  const r = useMemo(() => (top ? run(top) : null), [top]);
  return (
    <>
      <p>{t("experiments.tippe.sweet.trick")}</p>
      <p>{t("experiments.tippe.sweet.numbers")}</p>
      {top && r && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <SpinChart run={r} shown={figures(top)} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.tippe.trick.caption")}
          </figcaption>
        </figure>
      )}
    </>
  );
}
