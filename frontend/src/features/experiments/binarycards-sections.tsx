/**
 * The text below the play of the cards that know your number: `BinarycardsModel`, `BinarycardsComputed`, `BinarycardsTrick`.
 *
 * Apart from `binarycards-page.tsx` (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `binarycards-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { PatternView } from "./binarycards-views";
import { exhibitEntry, type Exhibit } from "./exhibits";

/** The words of one part of the page, and those of its symbols. */
function useWords(part: "model" | "computed") {
  const { t } = useTranslation();
  return {
    m: (key: string) => t(`experiments.binarycards.${part}.${key}`),
    s: (key: string) => t(`experiments.binarycards.symbols.${key}`),
  };
}

/** A sentence that leads to another exhibit. */
function Leads({ to, says }: { to: Exhibit; says: string }) {
  const { t } = useTranslation();
  return (
    <p>
      {says} <TextLink href={exhibitEntry(to).path}>{t(`experiments.exhibits.${to}.title`)}</TextLink>
    </p>
  );
}

export function BinarycardsModel() {
  const { m, s } = useWords("model");
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned} n &= 32\,b_5 + 16\,b_4 + 8\,b_3 \\ &\quad + 4\,b_2 + 2\,b_1 + b_0 \end{aligned}`}
        reads={m("sum")}
        symbols={[
          { tex: "n", meaning: s("n") },
          { tex: String.raw`b_0 \dots b_5`, meaning: s("b") },
        ]}
      />
      <Equation
        tex={String.raw`b_k = \left\lfloor \frac{n}{2^k} \right\rfloor \bmod 2`}
        reads={m("digit")}
        symbols={[
          { tex: "b_k", meaning: s("bk") },
          { tex: "k", meaning: s("k") },
          { tex: "n", meaning: s("n") },
          { tex: String.raw`\lfloor\ \rfloor`, meaning: s("floor") },
          { tex: String.raw`\bmod 2`, meaning: s("mod") },
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} 1 + 2 + 4 + \dots + 2^{K-1} \\ = 2^K - 1 \end{gathered}`}
        reads={m("largest")}
        symbols={[{ tex: "K", meaning: s("K") }]}
      />
      <p>{m("only")}</p>
      <Equation
        tex={String.raw`n' = n \pm 2^k`}
        reads={m("slip")}
        symbols={[
          { tex: "n'", meaning: s("found") },
          { tex: "n", meaning: s("n") },
          { tex: "k", meaning: s("k_wrong") },
        ]}
      />
      <Leads to="hamming" says={m("to_hamming")} />
      <p>{m("leibniz")}</p>
      <Leads to="adder" says={m("to_adder")} />
    </>
  );
}

export function BinarycardsComputed() {
  const { m, s } = useWords("computed");
  return (
    <>
      <p>{m("cards")}</p>
      <Equation
        tex={String.raw`A = \frac{K!}{m!\,(K-m)!}`}
        reads={m("alike")}
        symbols={[
          { tex: "A", meaning: s("A") },
          { tex: "K", meaning: s("K") },
          { tex: "m", meaning: s("m") },
          { tex: "!", meaning: s("factorial") },
        ]}
      />
      <p>{m("left_out")}</p>
    </>
  );
}

export function BinarycardsTrick() {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.binarycards.sweet.${key}`);
  return (
    <>
      <p>{w("answer")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <PatternView />
        <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
      </figure>
      <p>{w("binary")}</p>
      <p>{w("more")}</p>
      <Leads to="halving" says={w("to_halving")} />
    </>
  );
}
