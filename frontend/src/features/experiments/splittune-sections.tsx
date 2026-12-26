/**
 * The text below the play on two songs in one line: `SplittuneModel`, `SplittuneComputed`, `SplittuneTrick`. The page holds the
 * state and the play, `splittune-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.splittune.${part}.${key}`);
}

/** Nearness: the least leaps, and when the ranges are apart. */
function NearEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`\begin{gathered} o_i = \max(a_i,\,b_i) \\ u_i = \min(a_i,\,b_i) \\[4pt] \sum_i |o_{i+1} - o_i| + |u_{i+1} - u_i| \\ \to\ \min \end{gathered}`}
        reads={m("least")}
        symbols={[
          { tex: "a_i", meaning: s("a") },
          { tex: "b_i", meaning: s("b") },
          { tex: "o_i", meaning: s("o") },
          { tex: "u_i", meaning: s("u") },
          { tex: "i", meaning: s("i") },
        ]}
      />
      <p>{m("whole_songs")}</p>
      <Equation
        tex={String.raw`d = k + b_\mathrm{min} - a_\mathrm{max}`}
        reads={m("ranges")}
        symbols={[
          { tex: "d", meaning: s("d") },
          { tex: "k", meaning: s("k") },
          { tex: String.raw`b_\mathrm{min}`, meaning: s("bmin") },
          { tex: String.raw`a_\mathrm{max}`, meaning: s("amax") },
        ]}
      />
    </>
  );
}

/** The exhibits beside this one, each with a sentence and its link. */
function Neighbours() {
  const { t } = useTranslation();
  const m = useWords("model");
  const links: [Exhibit, string][] = [
    ["twostreams", "to_twostreams"],
    ["cocktail", "to_cocktail"],
    ["neckercube", "to_neckercube"],
  ];
  return links.map(([exhibit, key]) => (
    <p key={exhibit}>
      {m(key)} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  ));
}

export function SplittuneModel() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("rule")}</p>
      <NearEquations />
      <p>{m("dowling")}</p>
      <p>{m("not_all")}</p>
      <Equation
        tex={String.raw`I_c = \max\bigl(3,\ 0.15\,(T - 100)\bigr)`}
        reads={m("tempo")}
        symbols={[
          { tex: "I_c", meaning: s("Ic") },
          { tex: "T", meaning: s("T"), unit: "ms" },
        ]}
      />
      <p>{m("knowing")}</p>
      <Neighbours />
    </>
  );
}

export function SplittuneComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("songs")}</p>
      <Equation
        tex={String.raw`f = 440 \cdot 2^{(s - 9)/12}`}
        reads={c("pitch")}
        symbols={[
          { tex: "f", meaning: s("f"), unit: "Hz" },
          { tex: "s", meaning: s("s") },
        ]}
      />
      <p>{c("sound")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function SplittuneTrick() {
  const w = useWords("sweet");
  return (
    <>
      <p>{w("answer")}</p>
      <p>{w("numbers")}</p>
      <p>{w("bach")}</p>
    </>
  );
}
