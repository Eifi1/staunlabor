/**
 * The text below the play of the two coins that made no agreement: `EntangledModel`,
 * `EntangledComputed`, `EntangledTrick`.
 *
 * Apart from `entangled-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `entangled-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { DialChart, LabsView, PlansView } from "./entangled-views";

/** The model's and the symbols' words. */
function useWords() {
  const { t } = useTranslation();
  return {
    m: (key: string) => t(`experiments.entangled.model.${key}`),
    s: (key: string) => t(`experiments.entangled.symbols.${key}`),
  };
}

/** The rule, and why no plan keeps it at all four pairs of cards. */
function PlanEquations() {
  const { m, s } = useWords();
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`a \oplus b = x \wedge y`}
        reads={m("rule")}
        symbols={[
          { tex: "a,\\,b", meaning: s("ab") },
          { tex: "x,\\,y", meaning: s("xy") },
          { tex: String.raw`\oplus`, meaning: s("xor") },
          { tex: String.raw`\wedge`, meaning: s("and") },
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} (a_0 \oplus b_0) \oplus (a_0 \oplus b_1) \oplus {} \\ (a_1 \oplus b_0) \oplus (a_1 \oplus b_1) = 0 \neq 1 \end{gathered}`}
        reads={m("parity")}
        symbols={[
          { tex: "a_0,\\,a_1", meaning: s("a01") },
          { tex: "b_0,\\,b_1", meaning: s("b01") },
          { tex: String.raw`\oplus`, meaning: s("xor") },
        ]}
      />
      <p>{m("plans")}</p>
    </>
  );
}

/** The pair: how often its coins are the same, the laboratories' sum, and noise. */
function PairEquations() {
  const { m, s } = useWords();
  return (
    <>
      <p>{m("pair_intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered} |\psi\rangle = \frac{|00\rangle + |11\rangle}{\sqrt 2} \\[1ex] P(a = b) = \cos^2(\alpha - \beta) \end{gathered}`}
        reads={m("pair")}
        symbols={[
          { tex: String.raw`|\psi\rangle`, meaning: s("psi") },
          { tex: String.raw`|00\rangle,\,|11\rangle`, meaning: s("kets") },
          { tex: "P(a = b)", meaning: s("Psame") },
          { tex: String.raw`\alpha,\,\beta`, meaning: s("angles"), unit: "rad" },
        ]}
      />
      <p>{m("pair_numbers")}</p>
      <Equation
        tex={String.raw`\begin{gathered} S = E_{00} + E_{01} + E_{10} - E_{11} \\[1ex] w = \frac{1}{2} + \frac{S}{8} \end{gathered}`}
        reads={m("sum")}
        symbols={[
          { tex: "S", meaning: s("S") },
          { tex: "E_{xy}", meaning: s("E") },
          { tex: "w", meaning: s("w") },
        ]}
      />
      <Equation
        tex={String.raw`w = \frac{1}{2} + \frac{V}{2\sqrt 2} > \frac{3}{4} \quad\Longleftrightarrow\quad V > \frac{1}{\sqrt 2}`}
        reads={m("noise")}
        symbols={[
          { tex: "V", meaning: s("V") },
          { tex: "w", meaning: s("w") },
        ]}
      />
    </>
  );
}

/** The real experiments, the best plan's luck against them, and what they do and do not say. */
function LabWords() {
  const { t } = useTranslation();
  const { m, s } = useWords();
  return (
    <>
      <p>{m("labs")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <LabsView />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.entangled.labs.caption")}
        </figcaption>
      </figure>
      <Equation
        tex={String.raw`p = \sum_{j=k}^{n} \binom{n}{j} \left(\frac{3}{4}\right)^{j} \left(\frac{1}{4}\right)^{n-j}`}
        reads={m("luck")}
        symbols={[
          { tex: "p", meaning: s("p") },
          { tex: "n", meaning: s("n") },
          { tex: "k", meaning: s("k") },
          { tex: "j", meaning: s("j") },
        ]}
      />
      <p>{m("silent")}</p>
      <p>{m("meaning")}</p>
    </>
  );
}

export function EntangledModel() {
  return (
    <>
      <PlanEquations />
      <PairEquations />
      <LabWords />
    </>
  );
}

export function EntangledComputed() {
  const { t } = useTranslation();
  const { s } = useWords();
  const c = (key: string) => t(`experiments.entangled.computed.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`P(a, b) = V\,\frac{(\vec u_a \cdot \vec v_b)^2}{2} + \frac{1 - V}{4}`}
        reads={c("outcomes")}
        symbols={[
          { tex: "P(a, b)", meaning: s("Pab") },
          { tex: String.raw`\vec u_a`, meaning: s("u") },
          { tex: String.raw`\vec v_b`, meaning: s("v") },
          { tex: "V", meaning: s("V") },
        ]}
      />
      <p>{c("draw")}</p>
      <Equation
        tex={String.raw`N = \frac{9 \cdot \frac{3}{4} \cdot \frac{1}{4}}{\left(w - \frac{3}{4}\right)^2}`}
        reads={c("tell")}
        symbols={[
          { tex: "N", meaning: s("N") },
          { tex: "w", meaning: s("w") },
        ]}
      />
      <p>{c("left_out")}</p>
    </>
  );
}

export function EntangledTrick() {
  const { t } = useTranslation();
  const e = (key: string) => t(`experiments.entangled.${key}`);
  return (
    <>
      <p>{e("sweet.circle")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <PlansView />
        <figcaption className="text-center text-caption text-muted">{e("plans.caption")}</figcaption>
      </figure>
      <p>{e("sweet.dial")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <DialChart />
        <figcaption className="text-center text-caption text-muted">{e("dial.caption")}</figcaption>
      </figure>
      <p>{e("sweet.no_message")}</p>
    </>
  );
}
