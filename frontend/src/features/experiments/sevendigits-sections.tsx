/**
 * The text below the play on how much fits into the head: `SevendigitsModel`, `SevendigitsComputed`,
 * `SevendigitsTrick`.
 *
 * Apart from `sevendigits-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page
 * holds the state, `sevendigits-run.tsx` the visitor's test, `sevendigits-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { SpansView } from "./sevendigits-views";

function useWords(part: "model" | "symbols" | "computed" | "sweet") {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.sevendigits.${part}.${key}`);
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

export function SevendigitsModel() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`u = \left\lceil \frac{n}{g} \right\rceil \le K \quad\Rightarrow\quad n \le K\,g`}
        reads={m("count")}
        symbols={[
          { tex: "u", meaning: s("u") },
          { tex: "n", meaning: s("n") },
          { tex: "g", meaning: s("g") },
          { tex: "K", meaning: s("K") },
        ]}
      />
      <p>{m("count_numbers")}</p>
      <p>{m("seven_four")}</p>
      <Equation
        tex={String.raw`H = n\,\log_2 a`}
        reads={m("bits")}
        symbols={[
          { tex: "H", meaning: s("H"), unit: "bit" },
          { tex: "n", meaning: s("n") },
          { tex: "a", meaning: s("a") },
        ]}
      />
      <p>{m("bits_numbers")}</p>
      <Linked text={m("entropy_link")} exhibit="entropy" />
      <Equation
        tex={String.raw`N = a^{\,g}`}
        reads={m("names")}
        symbols={[
          { tex: "N", meaning: s("N") },
          { tex: "a", meaning: s("a") },
          { tex: "g", meaning: s("g") },
        ]}
      />
      <p>{m("names_numbers")}</p>
      <p>{m("smith")}</p>
      <p>{m("limits")}</p>
    </>
  );
}

export function SevendigitsComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("test")}</p>
      <Equation
        tex={String.raw`L_{k+1} = \begin{cases} L_k + 1, & r_k = 1 \\ L_k - 1, & r_k = 0 \end{cases}`}
        reads={c("staircase")}
        symbols={[
          { tex: "L_k", meaning: s("Lk") },
          { tex: "r_k", meaning: s("rk") },
          { tex: "k", meaning: s("k") },
        ]}
      />
      <p>{c("half")}</p>
      <Equation
        tex={String.raw`S = \frac{1}{m} \sum_{j} \frac{L_j + L_{j+1}}{2}`}
        reads={c("mean")}
        symbols={[
          { tex: "S", meaning: s("S") },
          { tex: "m", meaning: s("m") },
          { tex: "j", meaning: s("j") },
        ]}
      />
      <p>{c("lists")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function SevendigitsTrick() {
  const { t } = useTranslation();
  const w = useWords("sweet");
  const s = useWords("symbols");
  return (
    <>
      <p>{w("pieces")}</p>
      <p>{w("miller")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <SpansView />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.sevendigits.trick.caption")}
        </figcaption>
      </figure>
      <Equation
        tex={String.raw`n_H = \frac{7\,\log_2 10}{\log_2 a}`}
        reads={w("same_bits")}
        symbols={[
          { tex: "n_H", meaning: s("nH") },
          { tex: "a", meaning: s("a") },
        ]}
      />
      <p>{w("honest")}</p>
    </>
  );
}
