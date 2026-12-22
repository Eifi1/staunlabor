/**
 * The text below who sorts faster?'s race: `SortingModel`, `SortingComputed`, `SortingTrick`.
 *
 * Apart from `sorting-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the race, `sorting-views.tsx` the
 * drawings.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { bitsPerQuestion, METHODS } from "./simulate/sorting";
import { MethodKey, TRICK_CARDS, TrickView } from "./sorting-views";

/** The fewest questions: the orders, one bit a question, Stirling's count of the bits. */
function BoundEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.sorting.model.${key}`);
  const s = (key: string) => t(`experiments.sorting.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`2^{C} \ge n! \ \Rightarrow\ \bar C \ge \log_2 n!, \qquad C_{\max} \ge \lceil \log_2 n! \rceil`}
        reads={m("bound")}
        symbols={[
          { tex: "n", meaning: s("n") },
          { tex: "C", meaning: s("C") },
          { tex: String.raw`\bar C`, meaning: s("Cbar") },
          { tex: String.raw`C_{\max}`, meaning: s("Cmax") },
        ]}
      />
      <p>{m("bound_numbers")}</p>
      <Equation
        tex={String.raw`\log_2 n! \approx n \log_2 n - n \log_2 e + \tfrac{1}{2} \log_2 (2\pi n)`}
        reads={m("stirling")}
        symbols={[{ tex: "e", meaning: s("e") }]}
      />
      <p>{m("stirling_numbers")}</p>
    </>
  );
}

/** Swapping neighbours: bubble sort's worst and mean, insertion sort's questions. */
function NeighbourEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.sorting.model.${key}`);
  const s = (key: string) => t(`experiments.sorting.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`C_{\max} = \frac{n\,(n-1)}{2}, \qquad \bar S = \frac{n\,(n-1)}{4}`}
        reads={m("bubble")}
        symbols={[{ tex: String.raw`\bar S`, meaning: s("S") }]}
      />
      <Equation
        tex={String.raw`\bar C = \frac{n\,(n-1)}{2} - \sum_{d \ge 2} (d-1)\, P(D \ge d), \qquad P(D \ge d) = P(D \ge d-1) \left(1 - \frac{1}{n-d+1}\right)^{d}`}
        reads={m("bubble_mean")}
        symbols={[
          { tex: "D", meaning: s("D") },
          { tex: "d", meaning: s("d") },
          { tex: "P", meaning: s("P") },
        ]}
      />
      <p>{m("bubble_numbers")}</p>
      <Equation
        tex={String.raw`C = I + (n-1) - L, \qquad \bar C = \frac{n\,(n-1)}{4} + n - H_n`}
        reads={m("insertion")}
        symbols={[
          { tex: "I", meaning: s("I") },
          { tex: "L", meaning: s("L") },
          { tex: "H_n", meaning: s("H") },
        ]}
      />
      <p>{m("insertion_numbers")}</p>
    </>
  );
}

/** Splitting: merge sort's worst and its merges' mean, quicksort's recurrence. */
function SplitEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.sorting.model.${key}`);
  const s = (key: string) => t(`experiments.sorting.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`C_{\max} = n\,l - 2^{l} + 1, \quad l = \lceil \log_2 n \rceil, \qquad \bar M(a, b) = a + b - \frac{a}{b+1} - \frac{b}{a+1}`}
        reads={m("merge")}
        symbols={[
          { tex: "l", meaning: s("l") },
          { tex: String.raw`\bar M(a, b)`, meaning: s("M") },
          { tex: "a, b", meaning: s("ab") },
        ]}
      />
      <p>{m("merge_numbers")}</p>
      <Equation
        tex={String.raw`\bar C(n) = n - 1 + \frac{2}{n} \sum_{i=0}^{n-1} \bar C(i) = 2\,(n+1)\,H_n - 4n \approx 1.39\, n \log_2 n`}
        reads={m("quick")}
        symbols={[{ tex: "i", meaning: s("i") }]}
      />
      <p>{m("quick_numbers")}</p>
    </>
  );
}

export function SortingModel() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.sorting.model.intro")}</p>
      <BoundEquations />
      <NeighbourEquations />
      <SplitEquations />
    </>
  );
}

export function SortingComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.sorting.computed.${key}`);
  const s = (key: string) => t(`experiments.sorting.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`t = \frac{\bar C}{v}`}
        reads={c("time")}
        symbols={[
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: "v", meaning: s("v"), unit: "1/s" },
        ]}
      />
      <Equation
        tex={String.raw`b = \frac{\log_2 n!}{\bar C}`}
        reads={c("bits")}
        symbols={[{ tex: "b", meaning: s("b"), unit: "bit" }]}
      />
      <p>{c("solved")}</p>
      <p>{c("deck")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function SortingTrick() {
  const { t } = useTranslation();
  const bits = useMemo(() => METHODS.map((m) => TRICK_CARDS.map((n) => bitsPerQuestion(m, n))), []);
  return (
    <>
      <p>{t("experiments.sorting.sweet.trick")}</p>
      <p>{t("experiments.sorting.sweet.numbers")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickView bits={bits} />
        <MethodKey />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.sorting.trick.caption")}
        </figcaption>
      </figure>
    </>
  );
}
