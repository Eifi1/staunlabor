/**
 * The text below two losing games that win: `ParrondoModel`, `ParrondoComputed`, `ParrondoTrick`.
 *
 * Apart from `parrondo-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `parrondo-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./parrondo-views";

/** The two games, the chain on the remainders, and game B alone. */
function GameEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.parrondo.model.${key}`);
  const s = (key: string) => t(`experiments.parrondo.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`p_A = \tfrac{1}{2} - \varepsilon, \qquad p_B(X) = \begin{cases} p_1 = \tfrac{1}{10} - \varepsilon, & X \equiv 0 \pmod 3 \\ p_2 = \tfrac{3}{4} - \varepsilon, & X \not\equiv 0 \pmod 3 \end{cases}`}
        reads={m("games")}
        symbols={[
          { tex: "p_A", meaning: s("pA") },
          { tex: "p_B(X)", meaning: s("pB") },
          { tex: "p_1, p_2", meaning: s("p12") },
          { tex: "X", meaning: s("X"), unit: s("unit") },
          { tex: String.raw`\varepsilon`, meaning: s("eps") },
        ]}
      />
      <p>{m("games_numbers")}</p>
      <p>{m("chain_intro")}</p>
      <Equation
        tex={String.raw`s_{n+1} = P_g\,s_n, \qquad P_B = \begin{pmatrix} 0 & 1 - p_2 & p_2 \\ p_1 & 0 & 1 - p_2 \\ 1 - p_1 & p_2 & 0 \end{pmatrix}, \qquad \bar g_n = \sum_{r} s_{n,r}\,\bigl(2\,p_g(r) - 1\bigr)`}
        reads={m("chain")}
        symbols={[
          { tex: "s_n", meaning: s("sn") },
          { tex: "P_g", meaning: s("Pg") },
          { tex: "r", meaning: s("r") },
          { tex: String.raw`\bar g_n`, meaning: s("gn"), unit: s("unit") },
        ]}
      />
      <p>{m("alone_intro")}</p>
      <Equation
        tex={String.raw`\pi = \left(\tfrac{5}{13},\ \tfrac{2}{13},\ \tfrac{6}{13}\right), \qquad \pi_0\,p_1 + (\pi_1 + \pi_2)\,p_2 = \tfrac{5}{13}\cdot\tfrac{1}{10} + \tfrac{8}{13}\cdot\tfrac{3}{4} = \tfrac{1}{2}`}
        reads={m("alone")}
        symbols={[{ tex: String.raw`\pi = (\pi_0, \pi_1, \pi_2)`, meaning: s("pi") }]}
      />
      <p>{m("alone_numbers")}</p>
      <Equation
        tex={String.raw`p_1\,p_2\,p_2 \;\gtreqless\; (1 - p_1)(1 - p_2)(1 - p_2), \qquad \tfrac{1}{10}\cdot\tfrac{3}{4}\cdot\tfrac{3}{4} = \tfrac{9}{10}\cdot\tfrac{1}{4}\cdot\tfrac{1}{4} = \tfrac{9}{160}`}
        reads={m("key")}
        symbols={[{ tex: "p_1, p_2", meaning: s("p12") }]}
      />
      <p>{m("key_numbers")}</p>
    </>
  );
}

/** The long-run gain, B's break-even share, and the two games switched at random. */
function MixEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.parrondo.model.${key}`);
  const s = (key: string) => t(`experiments.parrondo.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`\mu = s_A\,(2\,p_A - 1) + s_B\,\Bigl(2\,\bigl[b\,p_1 + (1 - b)\,p_2\bigr] - 1\Bigr), \qquad b^* = \frac{p_2 - \tfrac{1}{2}}{p_2 - p_1}`}
        reads={m("rate")}
        symbols={[
          { tex: String.raw`\mu`, meaning: s("mu"), unit: s("unit") },
          { tex: "s_A, s_B", meaning: s("sAB") },
          { tex: "b", meaning: s("b") },
          { tex: "b^*", meaning: s("bstar") },
        ]}
      />
      <p>{m("rate_numbers")}</p>
      <Equation
        tex={String.raw`p'(r) = \tfrac{1}{2}\,\bigl(p_A + p_B(r)\bigr), \qquad \pi' = \tfrac{1}{709}\,(245,\ 180,\ 284), \qquad \mu = \tfrac{18}{709}`}
        reads={m("mixed")}
        symbols={[
          { tex: "p'(r)", meaning: s("pmix") },
          { tex: String.raw`\pi'`, meaning: s("pimix") },
        ]}
      />
      <p>{m("mixed_numbers")}</p>
      <p>{m("patterns")}</p>
      <p>{m("ratchet")}</p>
    </>
  );
}

export function ParrondoModel() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.parrondo.model.intro")}</p>
      <GameEquations />
      <MixEquations />
    </>
  );
}

export function ParrondoComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.parrondo.computed.${key}`);
  const s = (key: string) => t(`experiments.parrondo.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`T = P_{g_L}\cdots P_{g_1}, \qquad \pi = T\,\pi, \quad \pi_i \propto \det\,(I - T)_{[ii]}, \qquad \lambda_2 + \lambda_3 = \operatorname{tr} T - 1, \quad \lambda_2\,\lambda_3 = \det T`}
        reads={c("eigen")}
        symbols={[
          { tex: "T", meaning: s("T") },
          { tex: "L", meaning: s("L") },
          { tex: String.raw`(I - T)_{[ii]}`, meaning: s("minor") },
          { tex: String.raw`\lambda_2, \lambda_3`, meaning: s("lambda") },
        ]}
      />
      <p>{c("eigen_numbers")}</p>
      <p>{c("crowd")}</p>
      <p>{c("solved")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function ParrondoTrick({ epsilon }: { epsilon: number | null }) {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.parrondo.sweet.trick")}</p>
      <p>{t("experiments.parrondo.sweet.numbers")}</p>
      {epsilon !== null && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView epsilon={epsilon} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.parrondo.trick.caption")}
          </figcaption>
        </figure>
      )}
    </>
  );
}
