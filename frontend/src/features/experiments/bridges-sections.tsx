/**
 * The text below the play on the bridges: `BridgesModel`, `BridgesComputed`,
 * `BridgesTrick`.
 *
 * Apart from `bridges-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `bridges-views.tsx` the
 * drawings that stand here.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { AttemptsView, PairsView } from "./bridges-views";

const useWords = (part: string) => {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.bridges.${part}.${key}`);
};

export function BridgesModel() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`\sum_{v} d_v = 2\,e`}
        reads={m("sum")}
        symbols={[
          { tex: "d_v", meaning: s("d") },
          { tex: "v", meaning: s("v") },
          { tex: "e", meaning: s("e") },
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} \sum_{v} \left\lceil \frac{d_v}{2} \right\rceil = e + \frac{u}{2} \le e + 1 \\ \Longrightarrow\quad u \le 2 \end{gathered}`}
        reads={m("letters")}
        symbols={[
          { tex: "d_v", meaning: s("d") },
          { tex: "e", meaning: s("e") },
          { tex: "u", meaning: s("u") },
        ]}
      />
      <p>{m("proof")}</p>
      <Equation
        tex={String.raw`s \ge \frac{u}{2} - 1, \qquad r \ge \frac{u}{2}`}
        reads={m("postman")}
        symbols={[
          { tex: "s", meaning: s("s") },
          { tex: "r", meaning: s("r") },
          { tex: "u", meaning: s("u") },
        ]}
      />
      <p>{m("today")}</p>
      <p>{m("places")}</p>
    </>
  );
}

export function BridgesComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`W(v, R) = \sum_{b \in R,\ b \ni v} W(v_b,\ R \setminus b), \qquad W(v, \varnothing) = 1`}
        reads={c("count")}
        symbols={[
          { tex: "W(v, R)", meaning: s("W") },
          { tex: "R", meaning: s("R") },
          { tex: "b", meaning: s("b") },
          { tex: "v_b", meaning: s("vb") },
        ]}
      />
      <p>{c("both")}</p>
      <p>{c("walk")}</p>
      <p>{c("twice")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

/** The trick: bridges are used up in pairs; and what the rule spares one. */
export function BridgesTrick() {
  const w = useWords("sweet");
  return (
    <>
      <p>{w("pairs")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <PairsView />
        <figcaption className="text-center text-caption text-muted">{w("pairs_caption")}</figcaption>
      </figure>
      <p>{w("four")}</p>
      <p>{w("attempts")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <AttemptsView />
        <figcaption className="text-center text-caption text-muted">{w("attempts_caption")}</figcaption>
      </figure>
    </>
  );
}
