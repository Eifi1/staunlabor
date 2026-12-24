/**
 * The text below the play of the flock without a leader: `FlockModel`,
 * `FlockComputed`, `FlockTrick`.
 *
 * Apart from `flock-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `flock-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./flock-views";
import type { Flock } from "./simulate/flock";

/** The page's words: the model's, the computation's and their symbols'. */
function useWords() {
  const { t } = useTranslation();
  return {
    m: (key: string) => t(`experiments.flock.model.${key}`),
    c: (key: string) => t(`experiments.flock.computed.${key}`),
    s: (key: string) => t(`experiments.flock.symbols.${key}`),
  };
}

/** The one rule, and the measure of how far the birds agree. */
function Rule() {
  const { m, s } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`\begin{gathered} \vec s_i \leftarrow \frac{\sum_{j \in U_i} \vec s_j}{\left|\sum_{j \in U_i} \vec s_j\right|} \\[6pt] \vec s_i \leftarrow R(\xi_i)\,\vec s_i, \quad -a \le \xi_i \le a \\[6pt] \vec x_i \leftarrow \vec x_i + v\,\vec s_i \end{gathered}`}
        reads={m("rule")}
        symbols={[
          { tex: String.raw`\vec s_i`, meaning: s("s") },
          { tex: "U_i", meaning: s("U") },
          { tex: String.raw`R(\xi_i)`, meaning: s("R") },
          { tex: String.raw`\xi_i`, meaning: s("xi"), unit: "rad" },
          { tex: "a", meaning: s("a"), unit: "rad" },
          { tex: String.raw`\vec x_i`, meaning: s("x") },
          { tex: "v", meaning: s("v") },
        ]}
      />
      <p>{m("whom")}</p>
      <Equation
        tex={String.raw`\varphi = \frac{1}{N}\left|\sum_{i=1}^{N} \vec s_i\right|`}
        reads={m("order")}
        symbols={[
          { tex: String.raw`\varphi`, meaning: s("phi") },
          { tex: "N", meaning: s("N") },
          { tex: String.raw`\vec s_i`, meaning: s("s") },
        ]}
      />
    </>
  );
}

/** What is known without a flight: the most the error leaves, and how many are within sight. */
function Bounds() {
  const { m, s } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`\varphi_{\max} = \frac{\sin a}{a}`}
        reads={m("ceiling")}
        symbols={[
          { tex: String.raw`\varphi_{\max}`, meaning: s("phimax") },
          { tex: "a", meaning: s("a"), unit: "rad" },
        ]}
      />
      <Equation
        tex={String.raw`n = \frac{N - 1}{N} \cdot \frac{\pi}{d^2}`}
        reads={m("seen")}
        symbols={[
          { tex: "n", meaning: s("n") },
          { tex: "N", meaning: s("N") },
          { tex: "d", meaning: s("d") },
        ]}
      />
    </>
  );
}

export function FlockModel() {
  const { m } = useWords();
  return (
    <>
      <p>{m("intro")}</p>
      <Rule />
      <Bounds />
    </>
  );
}

export function FlockComputed() {
  const { c, s } = useWords();
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\varphi_0 = \sqrt{\frac{\pi}{4N}}`}
        reads={c("chance")}
        symbols={[
          { tex: String.raw`\varphi_0`, meaning: s("phi0") },
          { tex: "N", meaning: s("N") },
        ]}
      />
      <p>{c("long")}</p>
      <p>{c("figure")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function FlockTrick({ flock }: { flock: Flock }) {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.flock.sweet.nobody")}</p>
      <p>{t("experiments.flock.sweet.error")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickView flock={flock} />
        <figcaption className="text-center text-caption text-muted">{t("experiments.flock.trick.caption")}</figcaption>
      </figure>
      <p>{t("experiments.flock.sweet.apart")}</p>
      <p>{t("experiments.flock.sweet.real")}</p>
    </>
  );
}
