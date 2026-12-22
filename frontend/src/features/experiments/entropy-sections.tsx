/**
 * The text below the play on how much is in a message: `EntropyModel`, `EntropyComputed`, `EntropyTrick`.
 *
 * Apart from `entropy-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `entropy-views.tsx` and
 * `entropy-charts.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { ContextView, TrickView } from "./entropy-charts";
import type { Code } from "./simulate/entropy";

/** What a character carries, the entropy, the mean length and its bounds, the budget of words. */
function CodeEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.entropy.model.${key}`);
  const s = (key: string) => t(`experiments.entropy.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`h_i = \log_2 \frac{1}{p_i}`}
        reads={m("information")}
        symbols={[
          { tex: "h_i", meaning: s("h"), unit: "bit" },
          { tex: "p_i", meaning: s("p") },
        ]}
      />
      <p>{m("information_numbers")}</p>
      <Equation
        tex={String.raw`H = \sum_i p_i \log_2 \frac{1}{p_i} = -\sum_i p_i \log_2 p_i`}
        reads={m("entropy")}
        symbols={[
          { tex: "H", meaning: s("H"), unit: "bit" },
          { tex: "p_i", meaning: s("p") },
        ]}
      />
      <p>{m("entropy_numbers")}</p>
      <p>{m("huffman")}</p>
      <Equation
        tex={String.raw`L = \sum_i p_i\, \ell_i, \qquad H \le L < H + 1`}
        reads={m("mean")}
        symbols={[
          { tex: "L", meaning: s("L"), unit: "bit" },
          { tex: String.raw`\ell_i`, meaning: s("l"), unit: "bit" },
          { tex: "H", meaning: s("H"), unit: "bit" },
          { tex: "p_i", meaning: s("p") },
        ]}
      />
      <p>{m("mean_numbers")}</p>
      <Equation
        tex={String.raw`\sum_i 2^{-\ell_i} \le 1`}
        reads={m("kraft")}
        symbols={[{ tex: String.raw`\ell_i`, meaning: s("l"), unit: "bit" }]}
      />
      <p>{m("kraft_numbers")}</p>
    </>
  );
}

/** The bent coin in blocks, and the letters that came before. */
function BeyondEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.entropy.model.${key}`);
  const s = (key: string) => t(`experiments.entropy.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`H \le \frac{L_n}{n} < H + \frac{1}{n}`}
        reads={m("blocks")}
        symbols={[
          { tex: "n", meaning: s("n") },
          { tex: "L_n", meaning: s("Ln"), unit: "bit" },
          { tex: "H", meaning: s("H_toss"), unit: "bit" },
        ]}
      />
      <p>{m("blocks_numbers")}</p>
      <p>{m("context_intro")}</p>
      <Equation
        tex={String.raw`F_N = -\sum_{b,\,j} p(b, j)\, \log_2 p_b(j)`}
        reads={m("context")}
        symbols={[
          { tex: "F_N", meaning: s("FN"), unit: "bit" },
          { tex: "b", meaning: s("b") },
          { tex: "j", meaning: s("j") },
          { tex: "p(b, j)", meaning: s("pbj") },
          { tex: "p_b(j)", meaning: s("pj") },
        ]}
      />
      <p>{m("context_numbers")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <ContextView />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.entropy.context.caption")}
        </figcaption>
      </figure>
    </>
  );
}

export function EntropyModel() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.entropy.model.intro")}</p>
      <CodeEquations />
      <BeyondEquations />
    </>
  );
}

export function EntropyComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.entropy.computed.${key}`);
  const s = (key: string) => t(`experiments.entropy.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`L = \frac{1}{W} \sum_{j=1}^{k-1} w_j`}
        reads={c("sum")}
        symbols={[
          { tex: "L", meaning: s("L"), unit: "bit" },
          { tex: "w_j", meaning: s("wj") },
          { tex: "W", meaning: s("W") },
          { tex: "k", meaning: s("k") },
        ]}
      />
      <p>{c("text")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

/** The trick, for the code in the play: each word's bits against its character's share. */
export function EntropyTrick({ code }: { code: Code | null }) {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.entropy.sweet.trick")}</p>
      <p>{t("experiments.entropy.sweet.numbers")}</p>
      {code && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView code={code} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.entropy.trick.caption")}
          </figcaption>
        </figure>
      )}
    </>
  );
}
