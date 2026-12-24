/**
 * The text below the play of "It says red and it is blue": `StroopModel`, `StroopComputed`,
 * `StroopTrick`.
 *
 * Apart from `stroop-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `stroop-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { StroopView } from "./stroop-views";

/** The attention that moves from the word to the colour, and the lean it gives the walk. */
function LeanEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.stroop.model.${key}`);
  const s = (key: string) => t(`experiments.stroop.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`w(t) = w_0\,e^{-t/T}`}
        reads={m("share")}
        symbols={[
          { tex: "w", meaning: s("w") },
          { tex: "w_0", meaning: s("w0") },
          { tex: "t", meaning: s("t"), unit: "ms" },
          { tex: "T", meaning: s("T"), unit: "ms" },
        ]}
      />
      <Equation
        tex={String.raw`v(t) = \pm\,w(t)\,v_W + \bigl(1 - w(t)\bigr)\,v_F, \qquad p = \frac{1 + v}{2}`}
        reads={m("lean")}
        symbols={[
          { tex: "v", meaning: s("v") },
          { tex: "v_W", meaning: s("vW") },
          { tex: "v_F", meaning: s("vF") },
          { tex: "p", meaning: s("p") },
        ]}
      />
    </>
  );
}

/** What follows: the turn, the delay and the mistakes. */
function DelayEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.stroop.model.${key}`);
  const s = (key: string) => t(`experiments.stroop.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`t^* = T\,\ln\frac{w_0\,(v_W + v_F)}{v_F}`}
        reads={m("turn")}
        symbols={[{ tex: "t^*", meaning: s("turn"), unit: "ms" }]}
      />
      <Equation
        tex={String.raw`D \approx \frac{2\,w_0\,v_W\,T}{v_F}`}
        reads={m("delay")}
        symbols={[{ tex: "D", meaning: s("D"), unit: "ms" }]}
      />
      <p>{m("numbers")}</p>
      <Equation
        tex={String.raw`F = \frac{1}{1 + (p/q)^M}, \qquad q = 1 - p`}
        reads={m("wrong")}
        symbols={[
          { tex: "F", meaning: s("F") },
          { tex: "q", meaning: s("q") },
          { tex: "M", meaning: s("M") },
        ]}
      />
    </>
  );
}

export function StroopModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.stroop.model.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <LeanEquations />
      <DelayEquations />
      <p>{m("tail")}</p>
      <p>{m("assumed")}</p>
    </>
  );
}

export function StroopComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.stroop.computed.${key}`);
  const s = (key: string) => t(`experiments.stroop.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`P_{k+1}(i) = p_k\,P_k(i-1) + (1 - p_k)\,P_k(i+1)`}
        reads={c("recursion")}
        symbols={[
          { tex: "P_k(i)", meaning: s("P") },
          { tex: "p_k", meaning: s("pk") },
          { tex: "k", meaning: s("k") },
          { tex: "i", meaning: s("i") },
        ]}
      />
      <p>{c("sure")}</p>
      <p>{c("few")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function StroopTrick() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.stroop.sweet.trick")}</p>
      <p>{t("experiments.stroop.sweet.numbers")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <StroopView />
        <figcaption className="text-center text-caption text-muted">{t("experiments.stroop.trick.caption")}</figcaption>
      </figure>
    </>
  );
}
