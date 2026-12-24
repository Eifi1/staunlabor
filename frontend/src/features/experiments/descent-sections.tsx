/**
 * The text below the play of the walk down in fog: `DescentModel`,
 * `DescentComputed`, `DescentTrick`.
 *
 * Apart from `descent-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `descent-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./descent-views";
import { exhibitEntry } from "./exhibits";

function useWords() {
  const { t } = useTranslation();
  return {
    p: (key: string) => t(`experiments.descent.${key}`),
    symbol: (key: string) => t(`experiments.descent.symbols.${key}`),
  };
}

/** The step against the slope, and why it must not be too long. */
function StepEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`p_{n+1} = p_n - \eta\,\nabla f(p_n)`}
        reads={p("model.step")}
        symbols={[
          { tex: "p_n", meaning: symbol("p") },
          { tex: "n", meaning: symbol("n") },
          { tex: String.raw`\eta`, meaning: symbol("eta") },
          { tex: "f", meaning: symbol("f") },
          { tex: String.raw`\nabla f`, meaning: symbol("grad") },
        ]}
      />
      <p>{p("model.parabola")}</p>
      <Equation
        tex={String.raw`\begin{gathered} x_{n+1} = x_n - \eta\lambda x_n = (1 - \eta\lambda)\,x_n, \\[4pt] |1 - \eta\lambda| < 1 \iff 0 < \eta < \frac{2}{\lambda} \end{gathered}`}
        reads={p("model.limit")}
        symbols={[
          { tex: "x_n", meaning: symbol("x") },
          { tex: String.raw`\lambda`, meaning: symbol("lambda") },
        ]}
      />
      <p>{p("model.limit_numbers")}</p>
    </>
  );
}

/** A share of the last step kept. */
function MomentumEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.momentum_intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered} v_{n+1} = \beta\,v_n + \nabla f(p_n), \\[4pt] p_{n+1} = p_n - \eta\,v_{n+1}, \\[4pt] 0 < \eta < \frac{2 + 2\beta}{\lambda} \end{gathered}`}
        reads={p("model.momentum")}
        symbols={[
          { tex: "v_n", meaning: symbol("v") },
          { tex: String.raw`\beta`, meaning: symbol("beta") },
        ]}
      />
      <p>{p("model.momentum_numbers")}</p>
    </>
  );
}

/** The error of a line as a land, and what it has to do with a machine that learns. */
function ErrorEquations() {
  const { t } = useTranslation();
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.line_intro")}</p>
      <Equation
        tex={String.raw`E(a, b) = \frac{1}{2N}\sum_{i=1}^{N} \left(a + b\,u_i - m_i\right)^2`}
        reads={p("model.error")}
        symbols={[
          { tex: "E", meaning: symbol("E"), unit: "kg²" },
          { tex: "a", meaning: symbol("a"), unit: "kg" },
          { tex: "b", meaning: symbol("b"), unit: "kg" },
          { tex: "u_i", meaning: symbol("u") },
          { tex: "m_i", meaning: symbol("m"), unit: "kg" },
          { tex: "N", meaning: symbol("N") },
        ]}
      />
      <p>{p("model.line_numbers")}</p>
      <p>{p("model.floor")}</p>
      <p>{p("model.many")}</p>
      <p>{p("model.history")}</p>
      <p>
        {p("model.perceptron")}{" "}
        <TextLink href={exhibitEntry("perceptron").path}>{t("experiments.exhibits.perceptron.title")}</TextLink>
      </p>
    </>
  );
}

export function DescentModel() {
  const { p } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <StepEquations />
      <MomentumEquations />
      <ErrorEquations />
    </>
  );
}

export function DescentComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.system")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \frac{\partial E}{\partial a} = \frac{1}{N}\sum_{i=1}^{N} r_i, \\[4pt] \frac{\partial E}{\partial b} = \frac{1}{N}\sum_{i=1}^{N} r_i\,u_i, \\[4pt] r_i = a + b\,u_i - m_i \end{gathered}`}
        reads={p("computed.slopes")}
        symbols={[
          { tex: "r_i", meaning: symbol("r"), unit: "kg" },
          { tex: "a, b", meaning: symbol("ab"), unit: "kg" },
          { tex: "u_i", meaning: symbol("u") },
          { tex: "m_i", meaning: symbol("m"), unit: "kg" },
          { tex: "N", meaning: symbol("N") },
        ]}
      />
      <Equation
        tex={String.raw`\begin{aligned} f(x, y) &= \frac{0.1}{2}\left(x^2 + y^2\right) \\[4pt] &\quad - \sum_{k=1}^{2} t_k\,e^{-\left((x - x_k)^2 + (y - y_k)^2\right)/(2 w_k^2)} \end{aligned}`}
        reads={p("computed.hills")}
        symbols={[
          { tex: "x, y", meaning: symbol("xy") },
          { tex: "t_k", meaning: symbol("t") },
          { tex: "x_k, y_k", meaning: symbol("xk") },
          { tex: "w_k", meaning: symbol("w") },
        ]}
      />
      <Equation
        tex={String.raw`\lambda = \frac{f_{xx} + f_{yy}}{2} \pm \sqrt{\left(\frac{f_{xx} - f_{yy}}{2}\right)^2 + f_{xy}^2}`}
        reads={p("computed.curvature")}
        symbols={[
          { tex: String.raw`\lambda`, meaning: symbol("lambda") },
          { tex: "f_{xx}, f_{yy}, f_{xy}", meaning: symbol("second") },
        ]}
      />
      <p>{p("computed.end")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function DescentTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      <figure className="mx-auto w-full max-w-2xl space-y-1">
        <TrickView />
        <figcaption className="text-center text-caption text-muted">{p("trick.caption")}</figcaption>
      </figure>
      <p>{p("sweet.length")}</p>
      <p>{p("sweet.hollow")}</p>
    </>
  );
}
