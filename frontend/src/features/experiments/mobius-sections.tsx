/**
 * The text below the play of the strip with one side: `MobiusModel`,
 * `MobiusComputed`, `MobiusTrick`.
 *
 * Apart from `mobius-page.tsx` (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `mobius-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { FlatView } from "./mobius-views";

/** The words of one part of the page, and those of its symbols. */
function useWords(part: "model" | "computed") {
  const { t } = useTranslation();
  return {
    m: (key: string) => t(`experiments.mobius.${part}.${key}`),
    s: (key: string) => t(`experiments.mobius.symbols.${key}`),
  };
}

export function MobiusModel() {
  const { m, s } = useWords("model");
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`(v,\ f) \;\to\; \bigl((-1)^n\,v,\ (-1)^n f\bigr)`}
        reads={m("join")}
        symbols={[
          { tex: "v", meaning: s("v"), unit: "cm" },
          { tex: "f", meaning: s("f") },
          { tex: "n", meaning: s("n") },
        ]}
      />
      <p>{m("sides")}</p>
      <p>{m("cuts")}</p>
      <p>{m("twists_intro")}</p>
      <Equation
        tex={String.raw`h = 2\,|U|, \qquad n = 1:\ |U| = 2,\ h = 4`}
        reads={m("twists")}
        symbols={[
          { tex: "h", meaning: s("h") },
          { tex: "U", meaning: s("U") },
          { tex: "n", meaning: s("n") },
        ]}
      />
      <p>{m("knot")}</p>
      <p>{m("paper")}</p>
      <Equation
        tex={String.raw`L > \sqrt3\,B`}
        reads={m("shortest")}
        symbols={[
          { tex: "L", meaning: s("L"), unit: "cm" },
          { tex: "B", meaning: s("B"), unit: "cm" },
        ]}
      />
      <p>{m("history")}</p>
    </>
  );
}

export function MobiusComputed() {
  const { m, s } = useWords("computed");
  return (
    <>
      <p>{m("surface_intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered} x = (R + v\cos\alpha)\cos\varphi, \quad y = (R + v\cos\alpha)\sin\varphi \\ z = v\sin\alpha, \qquad \alpha = 90^\circ + \tfrac{n}{2}\,\varphi \end{gathered}`}
        reads={m("surface")}
        symbols={[
          { tex: "x, y, z", meaning: s("xyz"), unit: "cm" },
          { tex: "R", meaning: s("R"), unit: "cm" },
          { tex: "v", meaning: s("v"), unit: "cm" },
          { tex: String.raw`\alpha`, meaning: s("alpha"), unit: "°" },
          { tex: String.raw`\varphi`, meaning: s("phi"), unit: "°" },
          { tex: "n", meaning: s("n") },
        ]}
      />
      <p>{m("crossings_intro")}</p>
      <Equation
        tex={String.raw`U = \tfrac12\,(P - M)`}
        reads={m("crossings")}
        symbols={[
          { tex: "U", meaning: s("U") },
          { tex: "P", meaning: s("P") },
          { tex: "M", meaning: s("M") },
        ]}
      />
      <p>{m("left_out")}</p>
    </>
  );
}

export function MobiusTrick() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.mobius.sweet.halves")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <FlatView strip={{ twists: 1, cut: "middle", way: 1, apart: 0 }} label={t("experiments.mobius.view_trick")} />
        <figcaption className="text-center text-caption text-muted">{t("experiments.mobius.sweet.caption")}</figcaption>
      </figure>
      <p>{t("experiments.mobius.sweet.edge")}</p>
      <p>{t("experiments.mobius.sweet.third")}</p>
    </>
  );
}
