/**
 * The text below the play of "The word helps its letter": `WholewordsModel`, `WholewordsComputed`, `WholewordsTrick`.
 *
 * Apart from `wholewords-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the model's play, `wholewords-run.tsx` the visitor's test, `wholewords-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { PushView } from "./wholewords-views";

/** Every symbol of the page's formulas; none has a unit. Its meaning is `experiments.wholewords.symbols.<key>`. */
const SYMBOLS = {
  nw: { tex: "n_w" },
  fits: { tex: "L_+" },
  misses: { tex: "L_-" },
  others: { tex: "W" },
  nb: { tex: "n_b" },
  strokes_with: { tex: "s_+" },
  strokes_against: { tex: "s_-" },
  rho: { tex: String.raw`\rho` },
  own: { tex: "W_b" },
  a: { tex: "a" },
  next: { tex: "a'" },
  n: { tex: "n" },
  r: { tex: "r" },
  mean: { tex: String.raw`\bar a` },
  mean_next: { tex: String.raw`\bar a'` },
  Pk: { tex: "P_k" },
  Pr: { tex: "P_r" },
  Pf: { tex: "P_f" },
  C: { tex: "C" },
} as const;
type SymbolKey = keyof typeof SYMBOLS;

/** One formula, its sentence, and every symbol in it with its meaning. */
function Formula({ tex, reads, symbols }: { tex: string; reads: string; symbols: readonly SymbolKey[] }) {
  const { t } = useTranslation();
  return (
    <Equation
      tex={tex}
      reads={t(`experiments.wholewords.${reads}`)}
      symbols={symbols.map((key) => ({ ...SYMBOLS[key], meaning: t(`experiments.wholewords.symbols.${key}`) }))}
    />
  );
}

/** A sentence and the exhibit it leads to. */
function Linked({ text, exhibit }: { text: string; exhibit: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  );
}

export function WholewordsModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.wholewords.model.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Formula
        tex={String.raw`n_w = 0.07\,L_+ - 0.04\,L_- - 0.21\,W`}
        reads="model.words"
        symbols={["nw", "fits", "misses", "others"]}
      />
      <Formula
        tex={String.raw`n_b = 0.005\,s_+ - 0.15\,s_- + \rho\,W_b`}
        reads="model.letters"
        symbols={["nb", "strokes_with", "strokes_against", "rho", "own"]}
      />
      <Formula
        tex={String.raw`\begin{gathered} a' = a + n\,(1 - a) - 0.07\,(a - r) \\ (n > 0) \\ a' = a + n\,(a + 0.2) - 0.07\,(a - r) \\ (n < 0) \end{gathered}`}
        reads="model.change"
        symbols={["a", "next", "n", "r"]}
      />
      <Formula
        tex={String.raw`\bar a' = \bar a + 0.05\,(a - \bar a)`}
        reads="model.average"
        symbols={["mean", "mean_next", "a"]}
      />
      <Formula
        tex={String.raw`\begin{gathered} P_k = \frac{e^{10\,\bar a_k}}{\sum_j e^{10\,\bar a_j}} \\ C = P_r + \tfrac{1}{2}\,(1 - P_r - P_f) \end{gathered}`}
        reads="model.choice"
        symbols={["Pk", "mean", "C", "Pr", "Pf"]}
      />
      <p>{m("numbers")}</p>
      <p>{m("near")}</p>
    </>
  );
}

export function WholewordsComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.wholewords.computed.${key}`);
  return (
    <>
      <p>{c("measured")}</p>
      <p>{c("ours")}</p>
      <p>{c("yours")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function WholewordsTrick() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.wholewords.sweet.${key}`);
  return (
    <>
      <p>{s("answer")}</p>
      <p>{s("guess")}</p>
      <p>{s("shape")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <PushView />
        <figcaption className="text-center text-caption text-muted">{s("caption")}</figcaption>
      </figure>
      <p>{s("limit")}</p>
      <p>{s("cambridge")}</p>
      <Linked text={s("crowding")} exhibit="crowding" />
      <Linked text={s("attentionblink")} exhibit="attentionblink" />
    </>
  );
}
