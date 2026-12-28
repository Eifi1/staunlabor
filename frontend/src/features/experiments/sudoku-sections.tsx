/**
 * The text below the play on the Sudoku: `SudokuModel`, `SudokuComputed`, `SudokuTrick`.
 *
 * Apart from `sudoku-page.tsx` for the size limits; the drawing that stands here is `sudoku-views.tsx`'s.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { WaysView } from "./sudoku-views";

const useWords = (part: string) => {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.sudoku.${part}.${key}`);
};

/** A paragraph that ends in a link to another exhibit. */
function Linked({ text, exhibit }: { text: string; exhibit: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  );
}

export function SudokuModel() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("rule")}</p>
      <Equation tex={String.raw`n = 8 + 8 + 4 = 20`} reads={m("peers")} symbols={[{ tex: "n", meaning: s("n") }]} />
      <Equation
        tex={String.raw`M_z = \{1, \dots, 9\} \setminus S_z`}
        reads={m("open")}
        symbols={[
          { tex: "M_z", meaning: s("M") },
          { tex: "S_z", meaning: s("S") },
          { tex: "z", meaning: s("z") },
        ]}
      />
      <Equation
        tex={String.raw`P = \prod_z m_z \approx 4.6 \cdot 10^{38}`}
        reads={m("fillings")}
        symbols={[
          { tex: "P", meaning: s("P") },
          { tex: "m_z", meaning: s("m") },
          { tex: "z", meaning: s("z") },
        ]}
      />
      <p>{m("proper")}</p>
      <p>{m("seventeen")}</p>
      <p>{m("proof")}</p>
    </>
  );
}

export function SudokuComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("step")}</p>
      <Equation
        tex={String.raw`\begin{gathered} v + g - r = 81 \\ 17 + 127 - 63 = 81 \end{gathered}`}
        reads={c("balance")}
        symbols={[
          { tex: "v", meaning: s("v") },
          { tex: "g", meaning: s("g") },
          { tex: "r", meaning: s("r") },
        ]}
      />
      <p>{c("count")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

/** The answer, then what thinking ahead saves on four puzzles. */
export function SudokuTrick() {
  const w = useWords("sweet");
  return (
    <>
      <p>{w("answer")}</p>
      <p>{w("where")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
        <WaysView />
        <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
      </figure>
      <p>{w("hard")}</p>
      <p>{w("trap")}</p>
      <Linked text={w("link_queens")} exhibit="queens" />
    </>
  );
}
