/**
 * The text below the honeycomb's play: `HoneycombModel`, `HoneycombComputed`, `HoneycombTrick`.
 *
 * Apart from `honeycomb-page.tsx` (the size limits, Marcel, 2026-12-11): the
 * page holds the state and the play, `honeycomb-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { TrickChart } from "./honeycomb-views";

/** The words of one part of the page, and those of its symbols. */
function useWords(part: "model" | "computed") {
  const { t } = useTranslation();
  return {
    m: (key: string) => t(`experiments.honeycomb.${part}.${key}`),
    s: (key: string) => t(`experiments.honeycomb.symbols.${key}`),
  };
}

/** The regular polygons, then the family that leads from the brick to the hexagon. */
function WallEquations() {
  const { t } = useTranslation();
  const { m, s } = useWords("model");
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`L_N = \tfrac12 \cdot 2\sqrt{N \tan\!\left(\tfrac{\pi}{N}\right) A}`}
        reads={m("polygon")}
        symbols={[
          { tex: "L_N", meaning: s("LN"), unit: "mm" },
          { tex: "N", meaning: s("N") },
          { tex: "A", meaning: s("A"), unit: "mm²" },
        ]}
      />
      <p>{m("polygon_numbers")}</p>
      <p>
        {m("round")} <TextLink href={exhibitEntry("packing").path}>{t("experiments.exhibits.packing.title")}</TextLink>
      </p>
      <p>{m("family_intro")}</p>
      <Equation
        tex={String.raw`L = \underbrace{\frac{A}{w} - r}_{h} + 2\sqrt{\frac{w^2}{4} + r^2}`}
        reads={m("family")}
        symbols={[
          { tex: "L", meaning: s("L"), unit: "mm" },
          { tex: "w", meaning: s("w"), unit: "mm" },
          { tex: "r", meaning: s("r"), unit: "mm" },
          { tex: "h", meaning: s("h"), unit: "mm" },
          { tex: "A", meaning: s("A"), unit: "mm²" },
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} \frac{\partial L}{\partial r} = -1 + \frac{2r}{\sqrt{w^2/4 + r^2}} = 0 \\[4pt] \Rightarrow\ r = \frac{w}{2\sqrt3} \end{gathered}`}
        reads={m("corner")}
        symbols={[
          { tex: "L", meaning: s("L"), unit: "mm" },
          { tex: "w", meaning: s("w"), unit: "mm" },
          { tex: "r", meaning: s("r"), unit: "mm" },
        ]}
      />
    </>
  );
}

/** Hales' bound, the bottom of the cell, and the bees. */
function BeeEquations() {
  const { m, s } = useWords("model");
  return (
    <>
      <p>{m("proof")}</p>
      <Equation
        tex={String.raw`L \ge \sqrt[4]{12}\,\sqrt{A} = 1.861\,\sqrt{A}`}
        reads={m("bound")}
        symbols={[
          { tex: "L", meaning: s("Lany"), unit: "mm" },
          { tex: "A", meaning: s("A"), unit: "mm²" },
        ]}
      />
      <p>{m("bottom_intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered} B = 3\sqrt3\,s\sqrt{x^2 + \tfrac{s^2}{4}} - 3\,s\,x \\ \frac{\mathrm{d}B}{\mathrm{d}x} = 0 \ \Rightarrow\ x = \frac{s}{\sqrt8} \end{gathered}`}
        reads={m("bottom")}
        symbols={[
          { tex: "B", meaning: s("B"), unit: "mm²" },
          { tex: "s", meaning: s("s"), unit: "mm" },
          { tex: "x", meaning: s("x"), unit: "mm" },
        ]}
      />
      <p>{m("bottom_numbers")}</p>
      <p>{m("honey")}</p>
      <p>{m("how")}</p>
      <p>{m("square_test")}</p>
    </>
  );
}

export function HoneycombModel() {
  return (
    <>
      <WallEquations />
      <BeeEquations />
    </>
  );
}

export function HoneycombComputed() {
  const { m, s } = useWords("computed");
  return (
    <>
      <p>{m("closed")}</p>
      <Equation
        tex={String.raw`\frac{\mathrm{d}w}{\mathrm{d}t} = -k\,\frac{\partial L}{\partial w}, \qquad \frac{\mathrm{d}r}{\mathrm{d}t} = -k\,\frac{\partial L}{\partial r}`}
        reads={m("downhill")}
        symbols={[
          { tex: "w, r", meaning: s("wr"), unit: "mm" },
          { tex: "L", meaning: s("L"), unit: "mm" },
          { tex: "k", meaning: s("k"), unit: "mm/s" },
          { tex: "t", meaning: s("t"), unit: "s" },
        ]}
      />
      <p>{m("solved")}</p>
      <p>{m("left_out")}</p>
    </>
  );
}

export function HoneycombTrick() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.honeycomb.sweet.share")}</p>
      <p>{t("experiments.honeycomb.sweet.bend")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickChart />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.honeycomb.trick.caption")}
        </figcaption>
      </figure>
      <p>{t("experiments.honeycomb.sweet.end")}</p>
    </>
  );
}
