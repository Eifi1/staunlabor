/**
 * The text below the tower of Hanoi's play: `HanoiModel`, `HanoiComputed`, `HanoiTrick`.
 *
 * Apart from `hanoi-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `hanoi-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./hanoi-views";

/** The fewest moves, and which disc moves when. */
function WayEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.hanoi.model.${key}`);
  const s = (key: string) => t(`experiments.hanoi.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`T(n) = 2\,T(n-1) + 1, \quad T(1) = 1 \ \Rightarrow\ T(n) = 2^n - 1`}
        reads={m("least")}
        symbols={[
          { tex: "T(n)", meaning: s("T") },
          { tex: "n", meaning: s("n") },
        ]}
      />
      <p>{m("least_numbers")}</p>
      <p>{m("disc_intro")}</p>
      <Equation
        tex={String.raw`k(m) = 1 + \nu_2(m), \qquad N_k = 2^{\,n-k}, \quad m = 2^{k-1},\ 2^{k-1} + 2^k,\ \dots`}
        reads={m("disc")}
        symbols={[
          { tex: "m", meaning: s("m") },
          { tex: "k", meaning: s("k") },
          { tex: String.raw`\nu_2(m)`, meaning: s("nu") },
          { tex: "N_k", meaning: s("Nk") },
        ]}
      />
      <Equation
        tex={String.raw`x = \big(m \mathbin{\&} (m-1)\big) \bmod 3, \qquad y = \big((m \mathbin{|} (m-1)) + 1\big) \bmod 3`}
        reads={m("pegs")}
        symbols={[
          { tex: "x", meaning: s("x") },
          { tex: "y", meaning: s("y") },
          { tex: String.raw`\&,\ |`, meaning: s("bits") },
        ]}
      />
      <Equation
        tex={String.raw`p_k(m) = \pm\left\lfloor \frac{m + 2^{k-1}}{2^k} \right\rfloor \bmod 3`}
        reads={m("position")}
        symbols={[
          { tex: "p_k(m)", meaning: s("pk") },
          { tex: String.raw`\lfloor\,\rfloor`, meaning: s("floor") },
        ]}
      />
      <p>{m("disc_numbers")}</p>
    </>
  );
}

/** The Gray code, the moves left from anywhere and the time it all takes. */
function CountEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.hanoi.model.${key}`);
  const s = (key: string) => t(`experiments.hanoi.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`g(m) = m \oplus \lfloor m/2 \rfloor`}
        reads={m("gray")}
        symbols={[
          { tex: "g(m)", meaning: s("g") },
          { tex: String.raw`\oplus`, meaning: s("xor") },
        ]}
      />
      <p>{m("anywhere_intro")}</p>
      <Equation
        tex={String.raw`L_k(z) = \begin{cases} L_{k-1}(z) & p_k = z \\ L_{k-1}(3 - p_k - z) + 2^{k-1} & p_k \ne z \end{cases}, \qquad L_0 = 0`}
        reads={m("anywhere")}
        symbols={[
          { tex: "L_k(z)", meaning: s("L") },
          { tex: "p_k", meaning: s("pk_now") },
          { tex: "z", meaning: s("z") },
        ]}
      />
      <p>{m("anywhere_numbers")}</p>
      <Equation
        tex={String.raw`t_n = (2^n - 1)\cdot 1\ \text{s}, \qquad 1\ \text{a} = 365.25 \cdot 86\,400\ \text{s}, \qquad A_U = 13.787 \cdot 10^9\ \text{a}`}
        reads={m("time")}
        symbols={[
          { tex: "t_n", meaning: s("tn"), unit: "s" },
          { tex: "a", meaning: s("a"), unit: "s" },
          { tex: "A_U", meaning: s("AU"), unit: "a" },
        ]}
      />
      <p>{m("time_numbers")}</p>
    </>
  );
}

export function HanoiModel() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.hanoi.model.intro")}</p>
      <WayEquations />
      <CountEquations />
    </>
  );
}

export function HanoiComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.hanoi.computed.${key}`);
  const s = (key: string) => t(`experiments.hanoi.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`p \in \{A, B, C\}^n, \qquad L(p, A) + L(p, Z) = 2^n - 1 \ \Rightarrow\ s(p) = L(p, A)`}
        reads={c("step")}
        symbols={[
          { tex: "p", meaning: s("p") },
          { tex: "s(p)", meaning: s("s") },
          { tex: "L(p, X)", meaning: s("Lp") },
          { tex: "Z", meaning: s("Z") },
        ]}
      />
      <p>{c("solved")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function HanoiTrick({ discs }: { discs: number }) {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.hanoi.sweet.trick")}</p>
      <p>{t("experiments.hanoi.sweet.numbers")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickView discs={discs} />
        <figcaption className="text-center text-caption text-muted">{t("experiments.hanoi.trick.caption")}</figcaption>
      </figure>
    </>
  );
}
