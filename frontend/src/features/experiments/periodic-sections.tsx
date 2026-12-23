/**
 * The text below the play about the table's gaps: `PeriodicModel`, `PeriodicComputed`,
 * `PeriodicTrick`.
 *
 * Apart from `periodic-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the
 * page holds the state and the play, `periodic-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./periodic-views";

/** The words of a part of the page and of the symbols. */
function useWords(part: "model" | "computed" | "sweet") {
  const { t } = useTranslation();
  return {
    m: (key: string) => t(`experiments.periodic.${part}.${key}`),
    s: (key: string) => t(`experiments.periodic.symbols.${key}`),
  };
}

/** The rooms' seats, the order they fill in, and the rows that come of it. */
function SeatEquations() {
  const { m, s } = useWords("model");
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`N_l = 2\,(2l + 1), \qquad N_n = \sum_{l=0}^{n-1} 2\,(2l + 1) = 2n^2`}
        reads={m("seats")}
        symbols={[
          { tex: "N_l", meaning: s("Nl") },
          { tex: "N_n", meaning: s("Nn") },
          { tex: "n", meaning: s("n") },
          { tex: "l", meaning: s("l") },
        ]}
      />
      <p>{m("order_intro")}</p>
      <Equation
        tex={String.raw`(n, l) \prec (n', l') \iff \begin{cases} n + l < n' + l' \\ n + l = n' + l' \ \land\ n < n' \end{cases}`}
        reads={m("order")}
        symbols={[
          { tex: "(n, l)", meaning: s("one") },
          { tex: "(n', l')", meaning: s("other") },
          { tex: String.raw`\prec`, meaning: s("before") },
        ]}
      />
      <p>{m("rows")}</p>
      <p>{m("exceptions")}</p>
    </>
  );
}

/** How much of the nucleus the outermost electron feels, and what follows for its energy. */
function ChargeEquations() {
  const { m, s } = useWords("model");
  return (
    <>
      <p>{m("charge_intro")}</p>
      <Equation
        tex={String.raw`Z^* = Z - 0.35\,a - 0.85\,b - c`}
        reads={m("charge")}
        symbols={[
          { tex: "Z^*", meaning: s("Zstar") },
          { tex: "Z", meaning: s("Z") },
          { tex: "a", meaning: s("a") },
          { tex: "b", meaning: s("b") },
          { tex: "c", meaning: s("c") },
        ]}
      />
      <p>{m("numbers")}</p>
      <p>{m("measured")}</p>
    </>
  );
}

export function PeriodicModel() {
  return (
    <>
      <SeatEquations />
      <ChargeEquations />
    </>
  );
}

export function PeriodicComputed() {
  const { m: c, s } = useWords("computed");
  return (
    <>
      <p>{c("fill")}</p>
      <Equation
        tex={String.raw`E_1 = R\,(W_0 - W_+), \qquad W = \sum \left(\frac{Z^*}{n^*}\right)^{2}`}
        reads={c("energy")}
        symbols={[
          { tex: "E_1", meaning: s("E1"), unit: "eV" },
          { tex: "R", meaning: s("R") },
          { tex: "W_0", meaning: s("W0") },
          { tex: "W_+", meaning: s("Wplus") },
          { tex: "Z^*", meaning: s("Zstar") },
          { tex: "n^*", meaning: s("nstar") },
        ]}
      />
      <p>{c("rough")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function PeriodicTrick() {
  const { t } = useTranslation();
  const { m } = useWords("sweet");
  return (
    <>
      <p>{m("riddle")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickView />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.periodic.trick.caption")}
        </figcaption>
      </figure>
      <p>{m("wild")}</p>
      <p>{m("idle")}</p>
      <p>{m("gaps")}</p>
    </>
  );
}
