/**
 * The text below the linkages' play: `LinkageModel`, `LinkageComputed`, `LinkageTrick`.
 *
 * Apart from `linkage-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `linkage-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./linkage-views";
import type { Setup } from "./simulate/linkage";

/** The symbols' words. */
function useSymbols() {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.linkage.symbols.${key}`);
}

/** Peaucellier's cell: the constant product, the line, and the great circle. */
function CellEquations() {
  const { t } = useTranslation();
  const s = useSymbols();
  const m = (key: string) => t(`experiments.linkage.model.${key}`);
  return (
    <>
      <p>{m("cell")}</p>
      <Equation
        tex={String.raw`\overline{OC}\cdot\overline{OP} = a^2 - b^2`}
        reads={m("product")}
        symbols={[
          { tex: String.raw`\overline{OC}`, meaning: s("OC"), unit: "cm" },
          { tex: String.raw`\overline{OP}`, meaning: s("OP"), unit: "cm" },
          { tex: "a", meaning: s("a"), unit: "cm" },
          { tex: "b", meaning: s("b"), unit: "cm" },
        ]}
      />
      <Equation
        tex={String.raw`\overline{OC} = 2r\cos\theta \quad\Rightarrow\quad \overline{OP}\,\cos\theta = \frac{a^2 - b^2}{2r}`}
        reads={m("line")}
        symbols={[
          { tex: String.raw`\overline{OC}`, meaning: s("OC"), unit: "cm" },
          { tex: String.raw`\overline{OP}`, meaning: s("OP"), unit: "cm" },
          { tex: "r", meaning: s("r"), unit: "cm" },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "°" },
          { tex: "a", meaning: s("a"), unit: "cm" },
          { tex: "b", meaning: s("b"), unit: "cm" },
        ]}
      />
      <p>{m("line_numbers")}</p>
      <Equation
        tex={String.raw`\rho = \frac{(a^2 - b^2)\,r}{\lvert e^2 - r^2\rvert}`}
        reads={m("circle")}
        symbols={[
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "cm" },
          { tex: "e", meaning: s("e"), unit: "cm" },
          { tex: "r", meaning: s("r"), unit: "cm" },
          { tex: "a", meaning: s("a"), unit: "cm" },
          { tex: "b", meaning: s("b"), unit: "cm" },
        ]}
      />
      <p>{m("circle_numbers")}</p>
    </>
  );
}

export function LinkageModel() {
  const { t } = useTranslation();
  const s = useSymbols();
  const m = (key: string) => t(`experiments.linkage.model.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`x \approx \frac{y^5}{4\,c\,R^3}`}
        reads={m("fifth")}
        symbols={[
          { tex: "x", meaning: s("x"), unit: "cm" },
          { tex: "y", meaning: s("y"), unit: "cm" },
          { tex: "c", meaning: s("c"), unit: "cm" },
          { tex: "R", meaning: s("R"), unit: "cm" },
        ]}
      />
      <p>{m("fifth_numbers")}</p>
      <CellEquations />
      <p>{m("history")}</p>
      <p>{m("sober")}</p>
    </>
  );
}

export function LinkageComputed() {
  const { t } = useTranslation();
  const s = useSymbols();
  const c = (key: string) => t(`experiments.linkage.computed.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`(u - x_1)^2 + (v - y_1)^2 = c^2, \qquad (u - R)^2 + \left(v + \tfrac{c}{2}\right)^2 = R^2`}
        reads={c("watt")}
        symbols={[
          { tex: "u,\\ v", meaning: s("uv"), unit: "cm" },
          { tex: "x_1,\\ y_1", meaning: s("xy1"), unit: "cm" },
          { tex: "c", meaning: s("c"), unit: "cm" },
          { tex: "R", meaning: s("R"), unit: "cm" },
        ]}
      />
      <Equation
        tex={String.raw`\vec{P} = \frac{a^2 - b^2}{\lvert\vec{C}\rvert^2}\,\vec{C}`}
        reads={c("cell")}
        symbols={[
          { tex: String.raw`\vec{P}`, meaning: s("P"), unit: "cm" },
          { tex: String.raw`\vec{C}`, meaning: s("C"), unit: "cm" },
          { tex: "a", meaning: s("a"), unit: "cm" },
          { tex: "b", meaning: s("b"), unit: "cm" },
        ]}
      />
      <p>{c("search")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function LinkageTrick({ setup }: { setup: Setup | null }) {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.linkage.sweet.trick")}</p>
      {setup && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView setup={setup} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.linkage.sweet.caption")}
          </figcaption>
        </figure>
      )}
      <p>{t("experiments.linkage.sweet.why")}</p>
    </>
  );
}
