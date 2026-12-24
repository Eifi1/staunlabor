/**
 * The text below the play of "More keys, more thinking time": `ChoiceModel`, `ChoiceComputed`,
 * `ChoiceTrick`.
 *
 * Apart from `choice-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the
 * state and the model's card, `choice-run.tsx` the visitor's run, `choice-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { HalvingView, MeasuredView } from "./choice-views";

export function ChoiceModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.choice.model.${key}`);
  const s = (key: string) => t(`experiments.choice.symbols.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`H = \log_2 n`}
        reads={m("information")}
        symbols={[
          { tex: "H", meaning: s("H"), unit: "bit" },
          { tex: "n", meaning: s("n") },
        ]}
      />
      <Equation
        tex={String.raw`T = a + b\,H`}
        reads={m("line")}
        symbols={[
          { tex: "T", meaning: s("T"), unit: "ms" },
          { tex: "a", meaning: s("a"), unit: "ms" },
          { tex: "b", meaning: s("b"), unit: "ms/bit" },
        ]}
      />
      <p>{m("plus_one")}</p>
      <Equation
        tex={String.raw`H = -\sum_{i=1}^{n} p_i\,\log_2 p_i`}
        reads={m("uneven")}
        symbols={[
          { tex: "p_i", meaning: s("p") },
          { tex: "i", meaning: s("i") },
        ]}
      />
      <p>{m("numbers")}</p>
      <p>{m("assumed")}</p>
      <p>{m("limits")}</p>
    </>
  );
}

export function ChoiceComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.choice.computed.${key}`);
  const s = (key: string) => t(`experiments.choice.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`\begin{gathered} b = \frac{\sum_k (x_k - \bar x)(y_k - \bar y)}{\sum_k (x_k - \bar x)^2}, \\[0.4em] a = \bar y - b\,\bar x \end{gathered}`}
        reads={c("fit")}
        symbols={[
          { tex: "k", meaning: s("k") },
          { tex: "x_k", meaning: s("x"), unit: "bit" },
          { tex: "y_k", meaning: s("y"), unit: "ms" },
          { tex: String.raw`\bar x, \bar y`, meaning: s("bar") },
        ]}
      />
      <p>{c("sure")}</p>
      <p>{c("few")}</p>
      <p>{c("lag")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function ChoiceTrick() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.choice.sweet.${key}`);
  return (
    <>
      <p>{s("trick")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <HalvingView />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.choice.trick.caption_halving")}
        </figcaption>
      </figure>
      <p>{s("measured")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <MeasuredView />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.choice.trick.caption_measured")}
        </figcaption>
      </figure>
    </>
  );
}
