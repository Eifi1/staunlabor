/**
 * The text below the surfer's play: `SurferModel`, `SurferComputed`,
 * `SurferTrick`.
 *
 * Apart from `surfer-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `surfer-views.tsx` the
 * web and `surfer-charts.tsx` the charts, two of which stand here.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { figures, type Links } from "./simulate/surfer";
import { BoredomView, VotesView } from "./surfer-charts";

export function SurferModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.surfer.model.${key}`);
  const s = (key: string) => t(`experiments.surfer.symbols.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`x_i = \frac{1 - d}{N} + d \sum_{j \to i} \frac{x_j}{L_j}`}
        reads={m("share")}
        symbols={[
          { tex: "x_i", meaning: s("x_i") },
          { tex: "d", meaning: s("d") },
          { tex: "N", meaning: s("N") },
          { tex: "j \\to i", meaning: s("j") },
          { tex: "L_j", meaning: s("L_j") },
        ]}
      />
      <Equation
        tex={String.raw`x_C = \frac{1 - d + d\,x_A}{N} + d\,\frac{x_B}{1} = 0.0162 + 0.85 \cdot 0.3844 = 0.3429`}
        reads={m("c")}
        symbols={[{ tex: "x_A, x_B, x_C", meaning: s("x_abc") }]}
      />
      <p>{m("ends")}</p>
      <Equation tex={String.raw`T_i = \frac{1}{x_i}`} reads={m("back")} symbols={[{ tex: "T_i", meaning: s("T_i") }]} />
      <Equation
        tex={String.raw`y = \frac{x}{1 - d^2} + \frac{d}{1 + d} \cdot \frac{m}{N}`}
        reads={m("farm")}
        symbols={[
          { tex: "y", meaning: s("y") },
          { tex: "x", meaning: s("x") },
          { tex: "m", meaning: s("m") },
        ]}
      />
      <p>{m("written")}</p>
      <p>{m("history")}</p>
      <p>{m("today")}</p>
    </>
  );
}

export function SurferComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.surfer.computed.${key}`);
  const s = (key: string) => t(`experiments.surfer.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\mathbf{x} = \mathbf{G}\,\mathbf{x}, \qquad G_{ij} = \frac{1 - d}{N} + d\,S_{ij}`}
        reads={c("eigen")}
        symbols={[
          { tex: String.raw`\mathbf{x}`, meaning: s("vec") },
          { tex: String.raw`\mathbf{G}`, meaning: s("G") },
          { tex: "S_{ij}", meaning: s("S") },
        ]}
      />
      <Equation
        tex={String.raw`\mathbf{x}^{(k+1)} = \mathbf{G}\,\mathbf{x}^{(k)}, \qquad e_k \le d^k\,e_0`}
        reads={c("rounds")}
        symbols={[
          { tex: "k", meaning: s("k") },
          { tex: "e_k", meaning: s("e_k") },
        ]}
      />
      <Equation
        tex={String.raw`\left|\frac{n_i}{n} - x_i\right| \sim \frac{1}{\sqrt{n}}`}
        reads={c("run")}
        symbols={[
          { tex: "n", meaning: s("n") },
          { tex: "n_i", meaning: s("n_i") },
        ]}
      />
      <p>{c("never")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function SurferTrick({ links, d }: { links: Links; d: number }) {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.surfer.sweet.${key}`);
  const shown = useMemo(() => figures(links, d), [links, d]);
  return (
    <>
      <p>{w("who")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <VotesView figures={shown} />
        <figcaption className="text-center text-caption text-muted">{w("caption_votes")}</figcaption>
      </figure>
      <p>{w("try")}</p>
      <p>{w("boredom")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <BoredomView links={links} d={d} />
        <figcaption className="text-center text-caption text-muted">{w("caption_boredom")}</figcaption>
      </figure>
    </>
  );
}
