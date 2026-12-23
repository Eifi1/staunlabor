/**
 * The text below the play on the four colours: `FourColoursModel`,
 * `FourColoursComputed`, `FourColoursTrick`.
 *
 * Apart from `fourcolours-page.tsx` from the first line (the size limits,
 * Marcel, 2026-12-11): the page holds the state and the play,
 * `fourcolours-views.tsx` the drawings that stand here.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { BeforeView, SchwyzView } from "./fourcolours-views";

const useWords = (part: string) => {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.fourcolours.${part}.${key}`);
};

export function FourColoursModel() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`u \sim v \quad\Rightarrow\quad f(u) \ne f(v)`}
        reads={m("rule")}
        symbols={[
          { tex: "u, v", meaning: s("uv") },
          { tex: "f", meaning: s("f") },
          { tex: String.raw`\sim`, meaning: s("sim") },
        ]}
      />
      <Equation
        tex={String.raw`P_m(k) = (k-1)^m + (-1)^m\,(k-1), \qquad P_7(2) = 1 - 1 = 0`}
        reads={m("ring")}
        symbols={[
          { tex: "m", meaning: s("m") },
          { tex: "k", meaning: s("k") },
          { tex: "P_m(k)", meaning: s("Pm") },
        ]}
      />
      <p>{m("exclaves")}</p>
      <Equation
        tex={String.raw`\begin{gathered} n - e + a = 2, \quad 3a \le 2e \quad\Rightarrow\quad e \le 3n - 6 \\ \bar{d} = \frac{2e}{n} \le 6 - \frac{12}{n} < 6 \end{gathered}`}
        reads={m("euler")}
        symbols={[
          { tex: "n", meaning: s("n") },
          { tex: "e", meaning: s("e") },
          { tex: "a", meaning: s("a") },
          { tex: String.raw`\bar{d}`, meaning: s("d") },
        ]}
      />
      <p>{m("six_five")}</p>
      <p>{m("four")}</p>
    </>
  );
}

export function FourColoursComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("maps")}</p>
      <Equation
        tex={String.raw`f(v_i) = \min\bigl(\{1, 2, 3, \dots\} \setminus \{\,f(v_j) : j < i,\ v_j \sim v_i\,\}\bigr) \le 1 + b_i`}
        reads={c("greedy")}
        symbols={[
          { tex: "v_i", meaning: s("vi") },
          { tex: "f", meaning: s("f") },
          { tex: "b_i", meaning: s("b") },
        ]}
      />
      <p>{c("orders")}</p>
      <p>{c("search")}</p>
      <Equation
        tex={String.raw`W' = \sum W \cdot \begin{cases} 1 \\ k - g \end{cases}`}
        reads={c("count")}
        symbols={[
          { tex: "W, W'", meaning: s("W") },
          { tex: "k", meaning: s("k") },
          { tex: "g", meaning: s("g") },
        ]}
      />
      <p>{c("left_out")}</p>
    </>
  );
}

/** The trick: why three are too few, and in which order four are enough without a second look. */
export function FourColoursTrick() {
  const w = useWords("sweet");
  return (
    <>
      <p>{w("three")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <SchwyzView />
        <figcaption className="text-center text-caption text-muted">{w("schwyz_caption")}</figcaption>
      </figure>
      <p>{w("order")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <BeforeView />
        <figcaption className="text-center text-caption text-muted">{w("before_caption")}</figcaption>
      </figure>
      <p>{w("every")}</p>
    </>
  );
}
