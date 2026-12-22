/**
 * The text below when to take it's play: `SecretaryModel`, `SecretaryComputed`, `SecretaryTrick`.
 *
 * Apart from `secretary-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `secretary-views.tsx` the
 * drawings.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { chanceCurve, TrickView } from "./secretary-views";

/** The chance of a rule for the best, the best threshold, and the limit for very many. */
function BestEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.secretary.model.${key}`);
  const s = (key: string) => t(`experiments.secretary.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`P(r) = \sum_{k=r}^{n} \frac{1}{n}\cdot\frac{r-1}{k-1} = \frac{r-1}{n} \sum_{k=r}^{n} \frac{1}{k-1}`}
        reads={m("chance")}
        symbols={[
          { tex: "P(r)", meaning: s("P") },
          { tex: "n", meaning: s("n") },
          { tex: "r", meaning: s("r") },
          { tex: "k", meaning: s("k") },
        ]}
      />
      <p>{m("numbers")}</p>
      <Equation
        tex={String.raw`r_1 = \min\left\{ r \ge 1 : \sum_{k=r+1}^{n} \frac{1}{k-1} \le 1 \right\}`}
        reads={m("threshold")}
        symbols={[{ tex: "r_1", meaning: s("r1") }]}
      />
      <p>{m("table")}</p>
      <Equation
        tex={String.raw`P(r) \to x \int_x^1 \frac{\mathrm{d}t}{t} = -x \ln x, \qquad \frac{\mathrm{d}}{\mathrm{d}x}(-x\ln x) = 0 \ \Rightarrow\ x = \frac{1}{e},\ P = \frac{1}{e}`}
        reads={m("limit")}
        symbols={[
          { tex: "x", meaning: s("x") },
          { tex: "t", meaning: s("t") },
          { tex: "e", meaning: s("e") },
        ]}
      />
      <p>{m("limit_numbers")}</p>
    </>
  );
}

/** One of the best two: what taking a best or a second best so far is worth, and the two thresholds. */
function TwoEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.secretary.model.${key}`);
  const s = (key: string) => t(`experiments.secretary.symbols.${key}`);
  return (
    <>
      <p>{m("two_intro")}</p>
      <Equation
        tex={String.raw`w_k(1) = \frac{k}{n} + \frac{k\,(n-k)}{n\,(n-1)}, \qquad w_k(2) = \frac{k\,(k-1)}{n\,(n-1)}`}
        reads={m("worth")}
        symbols={[
          { tex: String.raw`w_k(x)`, meaning: s("w") },
          { tex: "x", meaning: s("place") },
        ]}
      />
      <p>{m("two_numbers")}</p>
    </>
  );
}

export function SecretaryModel() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.secretary.model.intro")}</p>
      <BestEquations />
      <TwoEquations />
    </>
  );
}

export function SecretaryComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.secretary.computed.${key}`);
  const s = (key: string) => t(`experiments.secretary.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`P = \sum_{k=1}^{n} \Bigg[\prod_{j<k} \Big(1 - \frac{a_j}{j}\Big)\Bigg] \frac{1}{k} \sum_{x=1}^{a_k} w_k(x)`}
        reads={c("product")}
        symbols={[
          { tex: "P", meaning: s("Prule") },
          { tex: "a_k", meaning: s("a") },
          { tex: "j", meaning: s("j") },
          { tex: String.raw`w_k(x)`, meaning: s("w") },
        ]}
      />
      <Equation
        tex={String.raw`C_{n-1} = \frac{1}{n}\sum_{x=1}^{n} w_n(x), \qquad C_{k-1} = \frac{1}{k} \sum_{x=1}^{k} \max\big(w_k(x),\, C_k\big)`}
        reads={c("backward")}
        symbols={[{ tex: "C_k", meaning: s("C") }]}
      />
      <p>{c("solved")}</p>
      <p>{c("rounds")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function SecretaryTrick() {
  const { t } = useTranslation();
  const ten = useMemo(() => chanceCurve({ applicants: 10, look: 0, look_two: 10 }, "best"), []);
  const hundred = useMemo(() => chanceCurve({ applicants: 100, look: 0, look_two: 100 }, "best"), []);
  return (
    <>
      <p>{t("experiments.secretary.sweet.trick")}</p>
      <p>{t("experiments.secretary.sweet.numbers")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickView ten={ten} hundred={hundred} />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.secretary.trick.caption")}
        </figcaption>
      </figure>
    </>
  );
}
