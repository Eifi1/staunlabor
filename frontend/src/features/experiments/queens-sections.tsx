/**
 * The text below the play on the queens: `QueensModel`, `QueensComputed`,
 * `QueensTrick`.
 *
 * Apart from `queens-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `queens-views.tsx` the
 * drawings that stand here.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { LevelsView, WaysView } from "./queens-views";

const useWords = (part: string) => {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.queens.${part}.${key}`);
};

export function QueensModel() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`c_i \ne c_j, \quad |c_i - c_j| \ne j - i \quad (i < j)`}
        reads={m("rule")}
        symbols={[
          { tex: "c_i, c_j", meaning: s("c") },
          { tex: "i, j", meaning: s("ij") },
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} A = \binom{64}{8} = \frac{64 \cdot 63 \cdots 57}{8 \cdot 7 \cdots 1} \\ {} = 4\,426\,165\,368 \end{gathered}`}
        reads={m("ways")}
        symbols={[{ tex: "A", meaning: s("A") }]}
      />
      <p>{m("fewer")}</p>
      <Equation
        tex={String.raw`W = 22 \cdot 8^6 = 5\,767\,168`}
        reads={m("cut")}
        symbols={[{ tex: "W", meaning: s("W") }]}
      />
      <Equation
        tex={String.raw`92 = 11 \cdot 8 + 1 \cdot 4`}
        reads={m("families")}
        symbols={[
          { tex: "92", meaning: s("all") },
          { tex: "11", meaning: s("eleven") },
          { tex: "8, 4", meaning: s("alike") },
        ]}
      />
      <p>{m("sizes")}</p>
    </>
  );
}

export function QueensComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("search")}</p>
      <Equation
        tex={String.raw`\begin{gathered} B = \sum_{k=0}^{8} b_k = 1 + 8 + 42 \\ {} + 140 + 344 + 568 \\ {} + 550 + 312 + 92 = 2057 \end{gathered}`}
        reads={c("boards")}
        symbols={[
          { tex: "B", meaning: s("B") },
          { tex: "b_k", meaning: s("bk") },
          { tex: "k", meaning: s("k") },
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} T = 8\,(B - b_8) \\ {} = 8 \cdot (2057 - 92) = 15\,720 \end{gathered}`}
        reads={c("tests")}
        symbols={[
          { tex: "T", meaning: s("T") },
          { tex: "B", meaning: s("B") },
          { tex: "b_8", meaning: s("b8") },
        ]}
      />
      <p>{c("page")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

/** The trick: what turning back at the first clash saves, against three ways of looking at whole boards. */
export function QueensTrick() {
  const w = useWords("sweet");
  return (
    <>
      <p>{w("early")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <WaysView />
        <figcaption className="text-center text-caption text-muted">{w("ways_caption")}</figcaption>
      </figure>
      <p>{w("rows")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <LevelsView />
        <figcaption className="text-center text-caption text-muted">{w("levels_caption")}</figcaption>
      </figure>
      <p>{w("lost")}</p>
    </>
  );
}
