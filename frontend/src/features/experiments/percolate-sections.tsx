/**
 * The text below the play of the water in the layer: `PercolateModel`, `PercolateComputed`, `PercolateTrick`.
 *
 * Apart from `percolate-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `percolate-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { SharesChart } from "./percolate-views";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.percolate.${part}.${key}`);
}

export function PercolateModel() {
  const { t } = useTranslation();
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`\sum_{j} \,(P_i - P_j) = 0`}
        reads={m("balance")}
        symbols={[
          { tex: "P_i", meaning: s("Pi") },
          { tex: "P_j", meaning: s("Pj") },
        ]}
      />
      <Equation
        tex={String.raw`A = \frac{Q}{Q_0}, \quad Q_0 = \frac{L}{L + 1}`}
        reads={m("outflow")}
        symbols={[
          { tex: "A", meaning: s("A") },
          { tex: "Q", meaning: s("Q") },
          { tex: "Q_0", meaning: s("Q0") },
          { tex: "L", meaning: s("L") },
        ]}
      />
      <Equation
        tex={String.raw`A \sim (p - p_c)^{t}`}
        reads={m("rise")}
        symbols={[
          { tex: "A", meaning: s("A") },
          { tex: "p", meaning: s("p") },
          { tex: "p_c", meaning: s("pc") },
          { tex: "t", meaning: s("t") },
        ]}
      />
      <p>{m("left_out")}</p>
      <p>
        {m("forest_link")}{" "}
        <TextLink href={exhibitEntry("forest").path}>{t("experiments.exhibits.forest.title")}</TextLink>
      </p>
    </>
  );
}

export function PercolateComputed() {
  const c = useWords("computed");
  return (
    <>
      <p>{c("draws")}</p>
      <p>{c("solve")}</p>
      <p>{c("sources")}</p>
    </>
  );
}

export function PercolateTrick({ seed }: { seed: number | undefined }) {
  const w = useWords("sweet");
  const c = useWords("chart");
  return (
    <>
      <p>{w("answer")}</p>
      <p>{w("trickle")}</p>
      {seed !== undefined && (
        <figure className="mx-auto w-full max-w-xl space-y-2">
          <SharesChart seed={seed} />
          <figcaption className="text-center text-caption text-muted">{c("caption")}</figcaption>
        </figure>
      )}
      <p>{w("average")}</p>
      <p>{w("mesh")}</p>
      <p>{w("space")}</p>
    </>
  );
}
