/**
 * The text below the play of the surfer who starts over on chosen pages:
 * `PagerankModel`, `PagerankComputed`, `PagerankTrick`.
 *
 * Apart from `pagerank-page.tsx` from the first line (the size limits): the
 * page holds the state and the play, `pagerank-views.tsx` the
 * web and `pagerank-charts.tsx` the charts, one of which stands here.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { VotesView } from "./pagerank-charts";
import type { Web } from "./simulate/pagerank";

export function PagerankModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.pagerank.model.${key}`);
  const s = (key: string) => t(`experiments.pagerank.symbols.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`x_i = (1 - d)\,v_i + d \sum_{j \to i} \frac{x_j}{L_j}`}
        reads={m("share")}
        symbols={[
          { tex: "x_i", meaning: s("x_i") },
          { tex: "d", meaning: s("d") },
          { tex: "v_i", meaning: s("v_i") },
          { tex: "j \\to i", meaning: s("j") },
          { tex: "L_j", meaning: s("L_j") },
        ]}
      />
      <p>{m("before")}</p>
      <p>{m("farm_intro")}</p>
      <Equation
        tex={String.raw`y = \frac{x}{1 - d^2}`}
        reads={m("farm")}
        symbols={[
          { tex: "y", meaning: s("y") },
          { tex: "x", meaning: s("x") },
        ]}
      />
      <p>{m("caught")}</p>
      <Equation
        tex={String.raw`y = \frac{1}{N} \left( \frac{1}{1 + d} + m\,\frac{d}{1 + d} \right)`}
        reads={m("votes")}
        symbols={[
          { tex: "N", meaning: s("N") },
          { tex: "m", meaning: s("m") },
        ]}
      />
      <p>{m("history")}</p>
      <p>{m("trust")}</p>
      <p>{m("price")}</p>
    </>
  );
}

export function PagerankComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.pagerank.computed.${key}`);
  const s = (key: string) => t(`experiments.pagerank.symbols.${key}`);
  return (
    <>
      <p>{c("web")}</p>
      <Equation
        tex={String.raw`(\mathbf{I} - d\,\mathbf{M})\,\mathbf{x} = (1 - d)\,\mathbf{v}`}
        reads={c("system")}
        symbols={[
          { tex: String.raw`\mathbf{x}`, meaning: s("vec") },
          { tex: String.raw`\mathbf{v}`, meaning: s("vec_v") },
          { tex: String.raw`\mathbf{M}`, meaning: s("M") },
          { tex: String.raw`\mathbf{I}`, meaning: s("I") },
        ]}
      />
      <p>{c("run")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function PagerankTrick({ web }: { web: Web }) {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.pagerank.sweet.${key}`);
  const s = (key: string) => t(`experiments.pagerank.symbols.${key}`);
  return (
    <>
      <p>{w("trick")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <VotesView web={web} />
        <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
      </figure>
      <p>{w("read")}</p>
      <Equation
        tex={String.raw`x_i^{S} = \frac{1}{|S|} \sum_{s \in S} x_i^{(s)}`}
        reads={w("mean")}
        symbols={[
          { tex: "x_i^{S}", meaning: s("x_S") },
          { tex: "S", meaning: s("S") },
          { tex: "|S|", meaning: s("size") },
          { tex: "x_i^{(s)}", meaning: s("x_s") },
        ]}
      />
      <p>{w("bubble")}</p>
    </>
  );
}
