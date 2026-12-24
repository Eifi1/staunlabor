/**
 * The text below the circles' play: `EpicyclesModel`, `EpicyclesComputed`, `EpicyclesTrick`.
 *
 * Apart from `epicycles-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state
 * and the play, `epicycles-views.tsx` the drawings.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { CornerView } from "./epicycles-views";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { corners, drawing } from "./simulate/epicycles";

/** The page's words, and an equation's symbol with its meaning; every length here is in one unit, the reader's own. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string) => ({ tex, meaning: t(`experiments.epicycles.symbols.${key}`) });
  return { t, p: (key: string) => t(`experiments.epicycles.${key}`), symbol };
}

/** A sentence that ends in a link to another exhibit. */
function Linked({ text, exhibit }: { text: string; exhibit: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  );
}

export function EpicyclesModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`z(t) = c_0 + \sum_{n \ne 0} c_n\, e^{2\pi i n t}`}
        reads={p("model.sum")}
        symbols={[
          symbol("z", "z"),
          symbol("t", "t"),
          symbol("n", "n"),
          symbol("c_n", "cn"),
          symbol("c_0", "c0"),
          symbol("i", "i"),
        ]}
      />
      <Equation
        tex={String.raw`c_n = \int_0^1 z(t)\, e^{-2\pi i n t}\,\mathrm{d}t`}
        reads={p("model.coefficient")}
        symbols={[symbol("c_n", "cn"), symbol("z", "z"), symbol("t", "t"), symbol("n", "n"), symbol("i", "i")]}
      />
      <Linked text={p("model.sound")} exhibit="timbre" />
      <Equation
        tex={String.raw`q_k^2 = \sum_{n \in F} |c_n|^2`}
        reads={p("model.mean")}
        symbols={[symbol("q_k", "qk"), symbol("F", "missing"), symbol("n", "n"), symbol("c_n", "cn")]}
      />
      <Equation
        tex={String.raw`\begin{gathered} r_n = \frac{8}{\pi^2 n^2}\,R \\ f_k \approx \frac{2}{\pi^2 k}\,R \end{gathered}`}
        reads={p("model.square")}
        symbols={[symbol("r_n", "rn"), symbol("n", "n"), symbol("R", "R"), symbol("f_k", "fk"), symbol("k", "k")]}
      />
      <Linked text={p("model.history")} exhibit="retrograde" />
    </>
  );
}

export function EpicyclesComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.system")}</p>
      <Equation
        tex={String.raw`\begin{gathered} c_n = \frac{L}{(2\pi n)^2} \sum_j \left(u_j - v_j\right) \\ {} \cdot e^{-2\pi i n t_j} \end{gathered}`}
        reads={p("computed.corners")}
        symbols={[
          symbol("c_n", "cn"),
          symbol("L", "L"),
          symbol("n", "n"),
          symbol("j", "j"),
          symbol("u_j", "uv"),
          symbol("v_j", "un"),
          symbol("t_j", "tj"),
          symbol("i", "i"),
        ]}
      />
      <p>{p("computed.solved")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function EpicyclesTrick() {
  const { p } = useWords();
  const square = useMemo(() => drawing(corners("square")), []);
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <p>{p("sweet.corner")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <CornerView square={square} />
        <figcaption className="text-center text-caption text-muted">{p("trick.caption")}</figcaption>
      </figure>
      <p>{p("sweet.eight")}</p>
    </>
  );
}
