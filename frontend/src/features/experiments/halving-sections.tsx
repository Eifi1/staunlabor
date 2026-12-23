/**
 * The text below the play on a million in twenty questions: `HalvingModel`,
 * `HalvingComputed`, `HalvingTrick`.
 *
 * Apart from `halving-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `halving-views.tsx` the
 * drawings that stand here.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { CutView, TreeView } from "./halving-views";

const useWords = (part: string) => {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.halving.${part}.${key}`);
};

export function HalvingModel() {
  const m = useWords("model");
  const s = useWords("symbols");
  const mean = { tex: String.raw`\bar q`, meaning: s("mean") };
  const n = { tex: "n", meaning: s("n") };
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered} 2^q \ge n \;\Rightarrow\; q = \lceil \log_2 n \rceil \\ 2^{19} < 10^6 \le 2^{20} \end{gathered}`}
        reads={m("least")}
        symbols={[{ tex: "q", meaning: s("q") }, n]}
      />
      <Equation
        tex={String.raw`\begin{gathered} \bar q = 20 - \frac{2^{20} - 10^6}{10^6} \\ {} = 20 - 0.0486 = 19.95 \end{gathered}`}
        reads={m("average")}
        symbols={[mean]}
      />
      <Equation
        tex={String.raw`\bar b = \frac{n + 1}{2} = 500\,000.5`}
        reads={m("one")}
        symbols={[{ tex: String.raw`\bar b`, meaning: s("looks") }, n]}
      />
      <p>{m("sorted")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \bar q \approx \frac{\log_2 n}{H(p)} \\ H(p) = -p \log_2 p \\ {} - (1 - p) \log_2 (1 - p) \end{gathered}`}
        reads={m("share")}
        symbols={[mean, n, { tex: "p", meaning: s("p") }, { tex: "H(p)", meaning: s("bits") }]}
      />
      <Equation
        tex={String.raw`n\,(q + 1) \le 2^q`}
        reads={m("lie")}
        symbols={[n, { tex: "q", meaning: s("q_lie") }]}
      />
      <p>{m("ulam")}</p>
    </>
  );
}

export function HalvingComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("steps")}</p>
      <Equation
        tex={String.raw`m = a + \lfloor p\,(b - a + 1) \rfloor - 1`}
        reads={c("cut")}
        symbols={[
          { tex: "m", meaning: s("m") },
          { tex: "a, b", meaning: s("ab") },
          { tex: "p", meaning: s("p") },
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} S(n) = n + S(u) + S(n - u) \\ \bar q = \frac{S(n)}{n} \end{gathered}`}
        reads={c("sum")}
        symbols={[
          { tex: "S(n)", meaning: s("sum") },
          { tex: "u", meaning: s("u") },
          { tex: String.raw`\bar q`, meaning: s("mean") },
        ]}
      />
      <p>{c("dodge")}</p>
      <p>{c("binary")}</p>
      <p>{c("bug")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

/** The trick: twenty answers make a million different rows of yes and no; and the middle need not be hit. */
export function HalvingTrick() {
  const w = useWords("sweet");
  return (
    <>
      <p>{w("ways")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TreeView />
        <figcaption className="text-center text-caption text-muted">{w("tree_caption")}</figcaption>
      </figure>
      <p>{w("double")}</p>
      <p>{w("cut")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <CutView />
        <figcaption className="text-center text-caption text-muted">{w("cut_caption")}</figcaption>
      </figure>
    </>
  );
}
