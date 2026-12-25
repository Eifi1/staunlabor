/**
 * The text below the play of the piano in the ear: `CochleaModel`, `CochleaComputed`, `CochleaTrick`.
 *
 * Apart from `cochlea-page.tsx` (the size limits, Marcel, 2026-12-11): the
 * page holds the state and the play, `cochlea-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { FilterChart } from "./cochlea-views";
import { exhibitEntry } from "./exhibits";

/** The words of one part of the page, and those of its symbols. */
function useWords(part: "model" | "computed") {
  const { t } = useTranslation();
  return {
    m: (key: string) => t(`experiments.cochlea.${part}.${key}`),
    s: (key: string) => t(`experiments.cochlea.symbols.${key}`),
  };
}

/** The map from place to pitch, and what an octave takes of it. */
function MapEquations() {
  const { m, s } = useWords("model");
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned} f_0(x) &= 165.4\ \text{Hz} \\ &\quad \cdot \left(10^{\,2.1\,(1 - x/L)} - 0.88\right) \end{aligned}`}
        reads={m("map")}
        symbols={[
          { tex: "f_0", meaning: s("f0"), unit: "Hz" },
          { tex: "x", meaning: s("x"), unit: "mm" },
          { tex: "L", meaning: s("L"), unit: "mm" },
        ]}
      />
      <Equation
        tex={String.raw`\Delta x \approx \frac{L \log_{10} 2}{2.1} = 5.0\ \text{mm}`}
        reads={m("octave")}
        symbols={[
          { tex: String.raw`\Delta x`, meaning: s("dx"), unit: "mm" },
          { tex: "L", meaning: s("L"), unit: "mm" },
        ]}
      />
    </>
  );
}

/** The ear's filter, in hertz and as a piece of the membrane. */
function FilterEquations() {
  const { m, s } = useWords("model");
  return (
    <>
      <Equation
        tex={String.raw`B = 24.7\ \text{Hz} \cdot \left(4.37\,\frac{f}{1000\ \text{Hz}} + 1\right)`}
        reads={m("filter")}
        symbols={[
          { tex: "B", meaning: s("B"), unit: "Hz" },
          { tex: "f", meaning: s("f"), unit: "Hz" },
        ]}
      />
      <Equation
        tex={String.raw`b = \frac{B}{\left|\mathrm{d}f_0/\mathrm{d}x\right|}`}
        reads={m("piece")}
        symbols={[
          { tex: "b", meaning: s("b"), unit: "mm" },
          { tex: "B", meaning: s("B"), unit: "Hz" },
          { tex: "f_0", meaning: s("f0"), unit: "Hz" },
          { tex: "x", meaning: s("x"), unit: "mm" },
        ]}
      />
    </>
  );
}

export function CochleaModel() {
  const { t } = useTranslation();
  const { m } = useWords("model");
  return (
    <>
      <MapEquations />
      <FilterEquations />
      <p>{m("amplifier")}</p>
      <p>{m("finer")}</p>
      <p>
        {m("links")} <TextLink href={exhibitEntry("masking").path}>{t("experiments.exhibits.masking.title")}</TextLink>
        {" · "}
        <TextLink href={exhibitEntry("consonance").path}>{t("experiments.exhibits.consonance.title")}</TextLink>
      </p>
    </>
  );
}

export function CochleaComputed() {
  const { m, s } = useWords("computed");
  return (
    <>
      <p>{m("strips")}</p>
      <Equation
        tex={String.raw`\begin{aligned} \frac{\mathrm{d}^2 p}{\mathrm{d}x^2} + k^2 p &= 0 \\ p(0) = 1, \quad p(L) &= 0 \end{aligned}`}
        reads={m("wave")}
        symbols={[
          { tex: "p", meaning: s("p") },
          { tex: "x", meaning: s("x"), unit: "mm" },
          { tex: "k", meaning: s("k"), unit: "1/mm" },
          { tex: "L", meaning: s("L"), unit: "mm" },
        ]}
      />
      <Equation
        tex={String.raw`k^2 = \frac{\kappa^2}{r^2 - 1 + \mathrm{i}\,r/Q}, \qquad r = \frac{f_0(x)}{f}`}
        reads={m("number")}
        symbols={[
          { tex: "k", meaning: s("k"), unit: "1/mm" },
          { tex: String.raw`\kappa`, meaning: s("kappa"), unit: "1/mm" },
          { tex: "r", meaning: s("r") },
          { tex: "Q", meaning: s("Q") },
          { tex: "f_0", meaning: s("f0"), unit: "Hz" },
          { tex: "f", meaning: s("f"), unit: "Hz" },
          { tex: String.raw`\mathrm{i}`, meaning: s("i") },
        ]}
      />
      <p>{m("solved")}</p>
      <p>{m("chosen")}</p>
      <p>{m("left_out")}</p>
    </>
  );
}

export function CochleaTrick() {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.cochlea.sweet.${key}`);
  return (
    <>
      <p>{w("answer")}</p>
      <p>{w("piano")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
        <FilterChart />
        <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
      </figure>
      <p>{w("even")}</p>
    </>
  );
}
