/**
 * The text below the play on the words of a list: `WordlistModel`, `WordlistComputed`, `WordlistTrick`.
 *
 * Apart from `wordlist-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state,
 * `wordlist-run.tsx` the visitor's test, `wordlist-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { PauseView } from "./wordlist-views";

function useWords(part: "model" | "symbols" | "computed" | "sweet") {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.wordlist.${part}.${key}`);
}

/** A sentence that ends in another exhibit's title, linked. */
function Linked({ text, exhibit }: { text: string; exhibit: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  );
}

export function WordlistTrick() {
  const w = useWords("sweet");
  return (
    <>
      <p>{w("answer")}</p>
      <p>{w("test")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <PauseView />
        <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
      </figure>
      <p>{w("aloud")}</p>
      <p>{w("honest")}</p>
      <Linked text={w("sevendigits")} exhibit="sevendigits" />
      <Linked text={w("forgetting")} exhibit="forgetting" />
    </>
  );
}

export function WordlistModel() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`b_i = \left(1 - \frac{1}{r}\right)^{N - \max(i,\,r)}`}
        reads={m("kept")}
        symbols={[
          { tex: "b_i", meaning: s("b") },
          { tex: "r", meaning: s("r") },
          { tex: "N", meaning: s("N") },
          { tex: "i", meaning: s("i") },
        ]}
      />
      <p>{m("kept_numbers")}</p>
      <Equation
        tex={String.raw`s = \theta\,t\,j`}
        reads={m("trace")}
        symbols={[
          { tex: "s", meaning: s("s") },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "1/s" },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: "j", meaning: s("j") },
        ]}
      />
      <p>{m("trace_numbers")}</p>
      <Equation
        tex={String.raw`g(s) = 1 - \left[1 - \frac{s}{S}\left(1 - e^{-s}\right)\right]^{R}`}
        reads={m("search")}
        symbols={[
          { tex: "g", meaning: s("g") },
          { tex: "s", meaning: s("s") },
          { tex: "S", meaning: s("S") },
          { tex: "R", meaning: s("R") },
        ]}
      />
      <p>{m("numbers")}</p>
      <p>{m("limits")}</p>
    </>
  );
}

export function WordlistComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("intro")}</p>
      <Equation
        tex={String.raw`N = n + \left\lceil \frac{D}{t} \right\rceil`}
        reads={c("steps")}
        symbols={[
          { tex: "N", meaning: s("N") },
          { tex: "n", meaning: s("n") },
          { tex: "D", meaning: s("D"), unit: "s" },
          { tex: "t", meaning: s("t"), unit: "s" },
        ]}
      />
      <Equation
        tex={String.raw`\begin{aligned} p_i &= b_i + \sum_{e=m+1}^{N} w_e\,g(s_e) \\ w_e &= \frac{1}{r}\left(1 - \frac{1}{r}\right)^{e-m-1} \\ s_e &= \theta\,t\,(e - i) \end{aligned}`}
        reads={c("sum")}
        symbols={[
          { tex: "p_i", meaning: s("p") },
          { tex: "b_i", meaning: s("b") },
          { tex: "e", meaning: s("e") },
          { tex: "m", meaning: s("m") },
          { tex: "w_e", meaning: s("w") },
          { tex: "s_e", meaning: s("se") },
          { tex: "g", meaning: s("g") },
        ]}
      />
      <p>{c("total")}</p>
      <p>{c("lists")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}
