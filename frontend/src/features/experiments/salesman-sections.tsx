/**
 * The text below the round trip's play: `SalesmanModel`, `SalesmanComputed`,
 * `SalesmanTrick`.
 *
 * Apart from `salesman-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `salesman-views.tsx` the
 * board and `salesman-charts.tsx` the charts, two of which stand here.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { CrossingView, GrowthView } from "./salesman-charts";

export function SalesmanModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.salesman.model.${key}`);
  const s = (key: string) => t(`experiments.salesman.symbols.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`L = d_{12} + d_{23} + \dots + d_{(n-1)\,n} + d_{n1}`}
        reads={m("length")}
        symbols={[
          { tex: "L", meaning: s("L") },
          { tex: "d_{12}", meaning: s("d") },
          { tex: "n", meaning: s("n") },
        ]}
      />
      <Equation
        tex={String.raw`Z = \frac{(n - 1)!}{2} = \frac{9!}{2} = 181\,440`}
        reads={m("count")}
        symbols={[{ tex: "Z", meaning: s("Z") }]}
      />
      <Equation
        tex={String.raw`\overline{L} = \frac{2}{n - 1} \sum_{i < j} d_{ij}`}
        reads={m("mean")}
        symbols={[
          { tex: String.raw`\overline{L}`, meaning: s("mean") },
          { tex: "d_{ij}", meaning: s("dij") },
        ]}
      />
      <p>{m("nearest")}</p>
      <Equation
        tex={String.raw`\overline{AB} + \overline{CD} < \overline{AC} + \overline{BD}`}
        reads={m("cross")}
        symbols={[
          { tex: "A, B, C, D", meaning: s("ABCD") },
          { tex: String.raw`\overline{AB}`, meaning: s("AB") },
        ]}
      />
      <p>{m("two")}</p>
      <p>{m("hard")}</p>
      <p>{m("records")}</p>
      <p>{m("history")}</p>
      <p>{m("ants")}</p>
    </>
  );
}

export function SalesmanComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.salesman.computed.${key}`);
  const s = (key: string) => t(`experiments.salesman.symbols.${key}`);
  return (
    <>
      <p>{c("search")}</p>
      <Equation
        tex={String.raw`W(M, k) = \min_{j \ne k} \bigl( W(M \setminus k,\, j) + d_{jk} \bigr)`}
        reads={c("table")}
        symbols={[
          { tex: "W(M, k)", meaning: s("W") },
          { tex: "M", meaning: s("M") },
          { tex: "j, k", meaning: s("jk") },
        ]}
      />
      <Equation
        tex={String.raw`S = (n - 1)(n - 2) \cdot 2^{\,n-3}`}
        reads={c("steps")}
        symbols={[{ tex: "S", meaning: s("S") }]}
      />
      <p>{c("bound")}</p>
      <p>{c("boards")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function SalesmanTrick({ pins }: { pins: number }) {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.salesman.sweet.${key}`);
  return (
    <>
      <p>{w("growth")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <GrowthView pins={pins} />
        <figcaption className="text-center text-caption text-muted">{w("caption_growth")}</figcaption>
      </figure>
      <p>{w("faster")}</p>
      <p>{w("cross")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <CrossingView />
        <figcaption className="text-center text-caption text-muted">{w("caption_cross")}</figcaption>
      </figure>
      <p>{w("clever")}</p>
    </>
  );
}
