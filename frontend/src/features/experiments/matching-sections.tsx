/**
 * The text below the play of who goes with whom: `MatchingModel`,
 * `MatchingComputed`, `MatchingTrick`.
 *
 * Apart from `matching-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `matching-views.tsx` the
 * drawing that stands here.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { CrowdView } from "./matching-views";

const useWords = (part: string) => {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.matching.${part}.${key}`);
};

export function MatchingModel() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`p_a(f) < p_a(f_a), \quad p_f(a) < p_f(a_f)`}
        reads={m("rather")}
        symbols={[
          { tex: "a, f", meaning: s("af") },
          { tex: "f_a", meaning: s("fa") },
          { tex: "a_f", meaning: s("af_has") },
          { tex: "p_a(f)", meaning: s("pa") },
          { tex: "p_f(a)", meaning: s("pf") },
        ]}
      />
      <Equation
        tex={String.raw`Z = n! = n \cdot (n - 1) \cdots 2 \cdot 1`}
        reads={m("all")}
        symbols={[
          { tex: "Z", meaning: s("Z") },
          { tex: "n", meaning: s("n") },
        ]}
      />
      <p>{m("ends")}</p>
      <Equation
        tex={String.raw`A \le n\,(n - 1) + 1`}
        reads={m("asks")}
        symbols={[
          { tex: "A", meaning: s("A") },
          { tex: "n", meaning: s("n") },
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} R \le 1 + n\,(n - 1) + 1 - n \\ {} = n^2 - 2n + 2 \end{gathered}`}
        reads={m("rounds")}
        symbols={[
          { tex: "R", meaning: s("R") },
          { tex: "n", meaning: s("n") },
        ]}
      />
      <p>{m("limits")}</p>
    </>
  );
}

export function MatchingComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("page")}</p>
      <Equation
        tex={String.raw`\bar{p} = \frac{A}{n}`}
        reads={c("mean")}
        symbols={[
          { tex: String.raw`\bar{p}`, meaning: s("p") },
          { tex: "A", meaning: s("A") },
          { tex: "n", meaning: s("n") },
        ]}
      />
      <Equation
        tex={String.raw`\bar{p} \le 1 + \frac{1}{2} + \frac{1}{3} + \dots + \frac{1}{n}`}
        reads={c("bound")}
        symbols={[
          { tex: String.raw`\bar{p}`, meaning: s("p_many") },
          { tex: "n", meaning: s("n") },
        ]}
      />
      <p>{c("left_out")}</p>
    </>
  );
}

/** The trick: why a no stays right, and what it is worth to be the one who asks. */
export function MatchingTrick() {
  const w = useWords("sweet");
  return (
    <>
      <p>{w("no")}</p>
      <p>{w("asker")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <CrowdView />
        <figcaption className="text-center text-caption text-muted">{w("crowd_caption")}</figcaption>
      </figure>
      <p>{w("real")}</p>
    </>
  );
}
