/**
 * The text below all the lights on's board: `LightsModel`, `LightsComputed`, `LightsTrick`.
 *
 * Apart from `lights-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `lights-views.tsx` the
 * drawings.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { alone, reduce, switched, type Board } from "./simulate/lights";
import { TrickView, type TrickRing } from "./lights-views";

/** Pressing is adding: the lamps after the presses, a key's lamps, the goal. */
function AddingEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.lights.model.${key}`);
  const s = (key: string) => t(`experiments.lights.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`s = s_0 + A\,x \pmod 2, \qquad x_j \in \{0, 1\}`}
        reads={m("adding")}
        symbols={[
          { tex: "s", meaning: s("s") },
          { tex: "s_0", meaning: s("s0") },
          { tex: "A", meaning: s("A") },
          { tex: "x, x_j", meaning: s("x") },
        ]}
      />
      <Equation
        tex={String.raw`(A x)_i = x_{i-1} + x_i + x_{i+1}, \qquad (A x)_{r,c} = x_{r,c} + x_{r-1,c} + x_{r+1,c} + x_{r,c-1} + x_{r,c+1}`}
        reads={m("boards")}
        symbols={[
          { tex: "i", meaning: s("i") },
          { tex: "r, c", meaning: s("rc") },
        ]}
      />
      <Equation tex={String.raw`A\,x = g + s_0 \pmod 2`} reads={m("goal")} symbols={[{ tex: "g", meaning: s("g") }]} />
      <p>{m("goal_numbers")}</p>
    </>
  );
}

/** How many starts can be solved, and which: the rank, the quiet patterns, the ring's rule. */
function CountEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.lights.model.${key}`);
  const s = (key: string) => t(`experiments.lights.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`\frac{2^{r}}{2^{N}} = 2^{-d}, \qquad d = N - r`}
        reads={m("count")}
        symbols={[
          { tex: "N", meaning: s("N") },
          { tex: "r", meaning: s("r") },
          { tex: "d", meaning: s("d") },
        ]}
      />
      <Equation
        tex={String.raw`\sum_i \,(g + s_0)_i\, v_{k,i} = 0 \pmod 2, \qquad k = 1, \dots, d`}
        reads={m("test")}
        symbols={[{ tex: "v_k", meaning: s("v") }]}
      />
      <p>{m("grid_numbers")}</p>
      <Equation
        tex={String.raw`d = 2 \ \ (3 \mid n), \qquad d = 0 \ \ (3 \nmid n)`}
        reads={m("ring")}
        symbols={[{ tex: "n", meaning: s("n") }]}
      />
      <p>{m("ring_numbers")}</p>
      <Equation
        tex={String.raw`x_{\mathbf 1} = x_{\mathbf 0} + \mathbf{1}, \qquad |x_{\mathbf 1}| + |x_{\mathbf 0}| = n`}
        reads={m("complement")}
        symbols={[
          { tex: String.raw`x_{\mathbf 1}, x_{\mathbf 0}`, meaning: s("x10") },
          { tex: String.raw`\mathbf{1}`, meaning: s("one") },
          { tex: "|x|", meaning: s("count") },
        ]}
      />
      <p>{m("complement_numbers")}</p>
    </>
  );
}

export function LightsModel() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.lights.model.intro")}</p>
      <AddingEquations />
      <CountEquations />
    </>
  );
}

export function LightsComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.lights.computed.${key}`);
  const s = (key: string) => t(`experiments.lights.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`R\,A = E, \qquad x_{p_i} = \big(R\,(g + s_0)\big)_i, \quad i = 1, \dots, r`}
        reads={c("reduce")}
        symbols={[
          { tex: "R", meaning: s("R") },
          { tex: "E", meaning: s("E") },
          { tex: "p_i", meaning: s("p") },
        ]}
      />
      <Equation
        tex={String.raw`x^{*} = \arg\min_{c \in \{0,1\}^{d}} \Big|\, x + \sum_{k} c_k\, v_k \Big|`}
        reads={c("fewest")}
        symbols={[
          { tex: String.raw`x^{*}`, meaning: s("xstar") },
          { tex: "c_k", meaning: s("c") },
        ]}
      />
      <p>{c("solved")}</p>
      <p>{c("starts")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

const SEVEN: Board = { shape: "ring", size: 7 };
const SIX: Board = { shape: "ring", size: 6 };

/** The trick's two rings from the port: the keys that switch the top lamp of
 *  seven alone, and the six lamps' first quiet pattern. */
function trickRings(): { seven: TrickRing; six: TrickRing } {
  const sevenKeys = alone(SEVEN, 0) ?? [];
  const sixKeys = reduce(SIX).quiet[0] ?? [];
  return {
    seven: { n: 7, keys: sevenKeys, counts: switched(SEVEN, sevenKeys) },
    six: { n: 6, keys: sixKeys, counts: switched(SIX, sixKeys) },
  };
}

export function LightsTrick() {
  const { t } = useTranslation();
  const rings = useMemo(() => trickRings(), []);
  return (
    <>
      <p>{t("experiments.lights.sweet.trick")}</p>
      <p>{t("experiments.lights.sweet.numbers")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickView seven={rings.seven} six={rings.six} />
        <figcaption className="text-center text-caption text-muted">{t("experiments.lights.trick.caption")}</figcaption>
      </figure>
    </>
  );
}
