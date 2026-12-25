/**
 * The text below the play on how far one word is from another: `EditdistanceModel`,
 * `EditdistanceComputed`, `EditdistanceTrick`.
 *
 * Apart from `editdistance-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page
 * holds the state, `editdistance-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { WaysView } from "./editdistance-views";
import { exhibitEntry, type Exhibit } from "./exhibits";

function useWords(part: "model" | "symbols" | "computed" | "sweet") {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.editdistance.${part}.${key}`);
}

/** A sentence that ends in another exhibit's title, linked. */
function Linked({ text, exhibit }: { text: string; exhibit: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  );
}

export function EditdistanceModel() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`D_{i,j} = \min \begin{cases} D_{i-1,j-1} + w \\ D_{i-1,j} + 1 \\ D_{i,j-1} + 1 \end{cases}`}
        reads={m("least")}
        symbols={[
          { tex: "D_{i,j}", meaning: s("Dij") },
          { tex: "i", meaning: s("i") },
          { tex: "j", meaning: s("j") },
          { tex: "w", meaning: s("w") },
        ]}
      />
      <p>{m("least_numbers")}</p>
      <Equation
        tex={String.raw`w(x,y) = \begin{cases} 0, & x = y \\ \tfrac{1}{2}, & x \sim y \\ 1, & x \not\sim y \end{cases}`}
        reads={m("cost")}
        symbols={[
          { tex: "w", meaning: s("w") },
          { tex: "x, y", meaning: s("xy") },
          { tex: String.raw`x \sim y`, meaning: s("touch") },
        ]}
      />
      <p>{m("half")}</p>
      <p>{m("nearest")}</p>
      <p>{m("swapped")}</p>
      <p>{m("genes")}</p>
      <Linked text={m("codon_link")} exhibit="codon" />
      <Linked text={m("hamming_link")} exhibit="hamming" />
    </>
  );
}

export function EditdistanceComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("edge")}</p>
      <Equation
        tex={String.raw`D_{i,0} = i, \qquad D_{0,j} = j`}
        reads={c("edge_reads")}
        symbols={[
          { tex: "D_{i,0}", meaning: s("Di0") },
          { tex: "D_{0,j}", meaning: s("D0j") },
        ]}
      />
      <p>{c("back")}</p>
      <p>{c("keys")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function EditdistanceTrick() {
  const w = useWords("sweet");
  const s = useWords("symbols");
  return (
    <>
      <p>{w("small")}</p>
      <p>{w("table")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <WaysView />
        <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
      </figure>
      <Equation
        tex={String.raw`W_{m,n} = W_{m-1,n-1} + W_{m-1,n} + W_{m,n-1}`}
        reads={w("ways")}
        symbols={[
          { tex: "W_{m,n}", meaning: s("W") },
          { tex: "m, n", meaning: s("mn") },
        ]}
      />
      <p>{w("phone")}</p>
    </>
  );
}
