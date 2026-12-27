/**
 * The text below the twelve coins' play: `TwelvecoinsModel`, `TwelvecoinsComputed`, `TwelvecoinsTrick`.
 *
 * Apart from `twelvecoins-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `twelvecoins-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { TreeView } from "./twelvecoins-views";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.twelvecoins.${part}.${key}`);
}

/** A sentence that ends on another exhibit, its title the link. */
function Linked({ text, exhibit }: { text: string; exhibit: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  );
}

export function TwelvecoinsModel() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`2c \le 3^w`}
        reads={m("count")}
        symbols={[
          { tex: "c", meaning: s("c") },
          { tex: "w", meaning: s("w") },
        ]}
      />
      <p>{m("count_numbers")}</p>
      <Equation
        tex={String.raw`H = \sum_i \frac{n_i}{N} \log_2 \frac{N}{n_i}`}
        reads={m("bits")}
        symbols={[
          { tex: "H", meaning: s("H"), unit: "bit" },
          { tex: "n_i", meaning: s("ni") },
          { tex: "N", meaning: s("N") },
        ]}
      />
      <p>{m("bits_numbers")}</p>
      <p>{m("thirteen")}</p>
      <p>{m("spare")}</p>
      <Equation
        tex={String.raw`c_{\max} = \frac{3^w - 3}{2}`}
        reads={m("most")}
        symbols={[
          { tex: String.raw`c_{\max}`, meaning: s("cmax") },
          { tex: "w", meaning: s("w") },
        ]}
      />
      <p>{m("most_numbers")}</p>
      <p>{m("history")}</p>
      <Linked text={m("halving")} exhibit="halving" />
      <Linked text={m("entropy")} exhibit="entropy" />
    </>
  );
}

export function TwelvecoinsComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("marks")}</p>
      <Equation
        tex={String.raw`W(S) = 1 + \min_{g}\, \max_{i}\, W(S_{g,i})`}
        reads={c("recursion")}
        symbols={[
          { tex: "W", meaning: s("W") },
          { tex: "S", meaning: s("S") },
          { tex: "g", meaning: s("g") },
          { tex: "i", meaning: s("i") },
          { tex: "S_{g,i}", meaning: s("Sgi") },
        ]}
      />
      <p>{c("all")}</p>
      <p>{c("dodge")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function TwelvecoinsTrick() {
  const { t } = useTranslation();
  const w = useWords("sweet");
  return (
    <>
      <p>{w("thirds")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TreeView />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.twelvecoins.tree.caption")}
        </figcaption>
      </figure>
      <p>{w("off")}</p>
      <p>{w("swap")}</p>
    </>
  );
}
