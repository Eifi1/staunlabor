/**
 * The text below the play on the text nobody wrote: `BabbleModel`,
 * `BabbleComputed`, `BabbleTrick`.
 *
 * Apart from `babble-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `babble-views.tsx` the
 * drawing that stands here.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./babble-views";

const useWords = (part: string) => {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.babble.${part}.${key}`);
};

export function BabbleModel() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`p(x \mid w) = \frac{n(wx)}{n(w)}`}
        reads={m("odds")}
        symbols={[
          { tex: "p(x \\mid w)", meaning: s("pxw") },
          { tex: "n(wx)", meaning: s("nwx") },
          { tex: "n(w)", meaning: s("nw") },
        ]}
      />
      <p>{m("odds_numbers")}</p>
      <p>{m("chain")}</p>
      <Equation
        tex={String.raw`\begin{gathered} F = \sum_{w,\,x} p(wx)\, \log_2 \frac{1}{p(x \mid w)} \\ s = 2^F \end{gathered}`}
        reads={m("open")}
        symbols={[
          { tex: "F", meaning: s("F"), unit: "bit" },
          { tex: "p(wx)", meaning: s("pwx") },
          { tex: "p(x \\mid w)", meaning: s("pxw") },
          { tex: "s", meaning: s("s") },
        ]}
      />
      <p>{m("open_numbers")}</p>
      <p>{m("shannon")}</p>
      <Equation
        tex={String.raw`M = A^m`}
        reads={m("many")}
        symbols={[
          { tex: "M", meaning: s("M") },
          { tex: "A", meaning: s("A") },
          { tex: "m", meaning: s("m") },
        ]}
      />
      <p>{m("many_numbers")}</p>
      <p>{m("words")}</p>
      <p>{m("today")}</p>
    </>
  );
}

export function BabbleComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`j = \lfloor u \cdot n(w) \rfloor`}
        reads={c("draw")}
        symbols={[
          { tex: "j", meaning: s("j") },
          { tex: "u", meaning: s("u") },
          { tex: "n(w)", meaning: s("nw") },
        ]}
      />
      <p>{c("ring")}</p>
      <p>{c("same")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

/** The trick: more memory gives more words, and then only the text itself. */
export function BabbleTrick() {
  const w = useWords("sweet");
  return (
    <>
      <p>{w("words")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickView />
        <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
      </figure>
      <p>{w("copy")}</p>
      <p>{w("sentence")}</p>
    </>
  );
}
