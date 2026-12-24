/**
 * The text below the play of the machine that learns from its mistakes:
 * `PerceptronModel`, `PerceptronComputed`, `PerceptronTrick`.
 *
 * Apart from `perceptron-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `perceptron-charts.tsx`
 * the charts, two of which stand here. The trick stays with the board the page
 * opens on, whose figures its words give.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import type { PerceptronRequest } from "@/shared/types/experiments";
import { CurveView, LengthView } from "./perceptron-charts";
import { board } from "./simulate/perceptron";

export function PerceptronModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.perceptron.model.${key}`);
  const s = (key: string) => t(`experiments.perceptron.symbols.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`s = w_1 x_1 + w_2 x_2 + b`}
        reads={m("sum")}
        symbols={[
          { tex: "s", meaning: s("s") },
          { tex: "x_1, x_2", meaning: s("x") },
          { tex: "w_1, w_2", meaning: s("w") },
          { tex: "b", meaning: s("b") },
        ]}
      />
      <Equation
        tex={String.raw`\begin{aligned} w_1 &\leftarrow w_1 + \eta\, y\, x_1 \\ w_2 &\leftarrow w_2 + \eta\, y\, x_2 \\ b &\leftarrow b + \eta\, y \end{aligned}`}
        reads={m("rule")}
        symbols={[
          { tex: String.raw`\eta`, meaning: s("eta") },
          { tex: "y", meaning: s("y") },
        ]}
      />
      <Equation
        tex={String.raw`y\, \Delta s = \eta \left( x_1^2 + x_2^2 + 1 \right)`}
        reads={m("push")}
        symbols={[{ tex: String.raw`\Delta s`, meaning: s("ds") }]}
      />
      <p>{m("order")}</p>
      <Equation
        tex={String.raw`k \le \left( \frac{R}{\gamma} \right)^{\!2}`}
        reads={m("limit")}
        symbols={[
          { tex: "k", meaning: s("k") },
          { tex: "R", meaning: s("R") },
          { tex: String.raw`\gamma`, meaning: s("gamma") },
        ]}
      />
      <p>{m("corners")}</p>
      <Equation
        tex={String.raw`\begin{aligned} b < 0, \quad w_1 + b &\ge 0, \quad w_2 + b \ge 0 \\ \Rightarrow \quad w_1 + w_2 + b &\ge -b > 0 \end{aligned}`}
        reads={m("xor")}
        symbols={[{ tex: "w_1, w_2, b", meaning: s("wb") }]}
      />
      <p>{m("layers")}</p>
      <p>{m("irises")}</p>
      <p>{m("history")}</p>
      <p>{m("today")}</p>
    </>
  );
}

export function PerceptronComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.perceptron.computed.${key}`);
  const s = (key: string) => t(`experiments.perceptron.symbols.${key}`);
  return (
    <>
      <p>{c("counting")}</p>
      <Equation
        tex={String.raw`\gamma = \min_{\lambda} \left| \sum_i \lambda_i\, y_i \begin{pmatrix} x_{1,i} \\ x_{2,i} \\ 1 \end{pmatrix} \right|, \qquad \lambda_i \ge 0, \quad \sum_i \lambda_i = 1`}
        reads={c("margin")}
        symbols={[
          { tex: String.raw`\gamma`, meaning: s("gamma") },
          { tex: String.raw`\lambda_i`, meaning: s("lambda") },
          { tex: "y_i", meaning: s("yi") },
          { tex: String.raw`x_{1,i}, x_{2,i}`, meaning: s("xi") },
        ]}
      />
      <p>{c("boards")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

/** The board both charts of the trick look at, as the page opens on it. */
function LengthOf({ start }: { start: PerceptronRequest }) {
  const at = useMemo(() => board(start.board, start.n, start.gap, start.seed), [start]);
  return <LengthView at={at} />;
}

export function PerceptronTrick({ start }: { start: PerceptronRequest | null }) {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.perceptron.sweet.${key}`);
  return (
    <>
      <p>{w("told")}</p>
      <p>{w("end")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        {start && <LengthOf start={start} />}
        <figcaption className="text-center text-caption text-muted">{w("caption_length")}</figcaption>
      </figure>
      <p>{w("fresh")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        {start && <CurveView gap={start.gap} />}
        <figcaption className="text-center text-caption text-muted">{w("caption_curve")}</figcaption>
      </figure>
      <p>{w("limits")}</p>
    </>
  );
}
