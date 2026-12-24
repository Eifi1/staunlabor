/**
 * The text below the play of the five Lagrange points: `LagrangeModel`, `LagrangeComputed`,
 * `LagrangeTrick`.
 *
 * Apart from `lagrange-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `lagrange-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { DriftView, HillView } from "./lagrange-views";

/** The words of the model and of its symbols. */
function useModelWords() {
  const { t } = useTranslation();
  return {
    m: (key: string) => t(`experiments.lagrange.model.${key}`),
    s: (key: string) => t(`experiments.lagrange.symbols.${key}`),
  };
}

/** Where the points lie: the balance on the line, its short form, and the triangle. */
function PlaceEquations() {
  const { m, s } = useModelWords();
  return (
    <>
      <Equation
        tex={String.raw`\begin{aligned} &\frac{GM_1}{(R + r)^2} + \frac{GM_2}{r^2} \\ &\quad = \Omega^2\left(\frac{M_1}{M_1 + M_2}\,R + r\right) \end{aligned}`}
        reads={m("balance")}
        symbols={[
          { tex: "G", meaning: s("G"), unit: "m³/(kg·s²)" },
          { tex: "M_1", meaning: s("M1"), unit: "kg" },
          { tex: "M_2", meaning: s("M2"), unit: "kg" },
          { tex: "R", meaning: s("R"), unit: "m" },
          { tex: "r", meaning: s("r"), unit: "m" },
          { tex: String.raw`\Omega`, meaning: s("Omega"), unit: "1/s" },
        ]}
      />
      <Equation
        tex={String.raw`r \approx R\,\sqrt[3]{\frac{\mu}{3}}\,, \qquad \mu = \frac{M_2}{M_1 + M_2}`}
        reads={m("hill")}
        symbols={[
          { tex: "r", meaning: s("r"), unit: "m" },
          { tex: "R", meaning: s("R"), unit: "m" },
          { tex: String.raw`\mu`, meaning: s("mu") },
        ]}
      />
      <p>{m("triangle")}</p>
    </>
  );
}

/** Whether a probe stays: the roots at a point, the limit at L4 and L5, and the times they give. */
function StayEquations() {
  const { m, s } = useModelWords();
  return (
    <>
      <p>{m("beside")}</p>
      <Equation
        tex={String.raw`\begin{aligned} &\lambda^4 + (4 - W_{xx} - W_{yy})\,\lambda^2 \\ &\quad + W_{xx}W_{yy} - W_{xy}^2 = 0 \end{aligned}`}
        reads={m("roots")}
        symbols={[
          { tex: String.raw`\lambda`, meaning: s("lambda") },
          { tex: String.raw`W_{xx},\ W_{yy},\ W_{xy}`, meaning: s("Wxx") },
        ]}
      />
      <p>{m("times")}</p>
      <Equation
        tex={String.raw`\frac{M_1}{M_2} > \frac{25 + 3\sqrt{69}}{2} = 24.96`}
        reads={m("limit")}
        symbols={[
          { tex: "M_1", meaning: s("M1"), unit: "kg" },
          { tex: "M_2", meaning: s("M2"), unit: "kg" },
        ]}
      />
      <p>{m("limit_numbers")}</p>
    </>
  );
}

export function LagrangeModel() {
  const { m, s } = useModelWords();
  return (
    <>
      <p>{m("intro")}</p>
      <PlaceEquations />
      <StayEquations />
      <Equation
        tex={String.raw`h(\varphi) = \cos\varphi - \frac{1}{2\sin(\varphi/2)}`}
        reads={m("ground")}
        symbols={[
          { tex: "h", meaning: s("h") },
          { tex: String.raw`\varphi`, meaning: s("phi"), unit: "rad" },
        ]}
      />
      <p>{m("real")}</p>
    </>
  );
}

export function LagrangeComputed() {
  const { t } = useTranslation();
  const { s } = useModelWords();
  const c = (key: string) => t(`experiments.lagrange.computed.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\begin{aligned} \ddot x &= W_x + 2\dot y\,, \qquad \ddot y = W_y - 2\dot x\,, \\ W &= \frac{x^2 + y^2}{2} + \frac{1 - \mu}{r_1} + \frac{\mu}{r_2} \end{aligned}`}
        reads={c("motion")}
        symbols={[
          { tex: "x,\\ y", meaning: s("xy") },
          { tex: "W", meaning: s("W") },
          { tex: "W_x,\\ W_y", meaning: s("Wx") },
          { tex: String.raw`\mu`, meaning: s("mu") },
          { tex: "r_1,\\ r_2", meaning: s("r12") },
        ]}
      />
      <p>{c("solved")}</p>
      <p>{c("far_side")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function LagrangeTrick() {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.lagrange.sweet.${key}`);
  return (
    <>
      <p>{w("hill")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <HillView />
        <figcaption className="text-center text-caption text-muted">{w("hill_caption")}</figcaption>
      </figure>
      <p>{w("turn")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <DriftView />
        <figcaption className="text-center text-caption text-muted">{w("drift_caption")}</figcaption>
      </figure>
      <p>{w("answer")}</p>
    </>
  );
}
