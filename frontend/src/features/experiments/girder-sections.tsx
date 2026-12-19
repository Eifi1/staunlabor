/**
 * The text below the plank's play: `GirderModel`, `GirderComputed`, `GirderTrick`.
 *
 * Apart from `girder-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `girder-views.tsx` the
 * drawings. Every figure in these words is asserted in
 * `backend/tests/unit/test_experiment_girder.py`.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickChart } from "./girder-views";
import type { Plank } from "./simulate/girder";

/** The words of a model's part and of a symbol. */
function useWords() {
  const { t } = useTranslation();
  return {
    m: (key: string) => t(`experiments.girder.model.${key}`),
    s: (key: string) => t(`experiments.girder.symbols.${key}`),
  };
}

/** The bending line, the sag in the middle and under a load anywhere. */
function BendingEquations() {
  const { m, s } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`E I\,w''(x) = -M(x)`}
        reads={m("bending")}
        symbols={[
          { tex: "E", meaning: s("E"), unit: "Pa" },
          { tex: "I", meaning: s("I"), unit: "m⁴" },
          { tex: "w", meaning: s("w"), unit: "m" },
          { tex: "x", meaning: s("x"), unit: "m" },
          { tex: "M", meaning: s("M"), unit: "N·m" },
        ]}
      />
      <Equation
        tex={String.raw`w_m = \frac{F L^3}{48\,E I} + \frac{5\,q L^4}{384\,E I}`}
        reads={m("middle")}
        symbols={[
          { tex: "w_m", meaning: s("wm"), unit: "m" },
          { tex: "F", meaning: s("F"), unit: "N" },
          { tex: "L", meaning: s("L"), unit: "m" },
          { tex: "q", meaning: s("q"), unit: "N/m" },
        ]}
      />
      <p>{m("middle_numbers")}</p>
      <Equation
        tex={String.raw`w(x) = \frac{F\,(L-a)\,x\,\bigl(L^2 - (L-a)^2 - x^2\bigr)}{6\,L\,E I}, \qquad 0 \le x \le a`}
        reads={m("anywhere")}
        symbols={[
          { tex: "a", meaning: s("a"), unit: "m" },
          { tex: "L - a", meaning: s("La"), unit: "m" },
        ]}
      />
      <p>{m("anywhere_numbers")}</p>
    </>
  );
}

/** The second moment of the plank flat and on edge, of the I and of the tube. */
function SectionEquations() {
  const { m, s } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`I_1 = \frac{b\,h^3}{12}, \qquad I_2 = \frac{h\,b^3}{12}, \qquad \frac{I_2}{I_1} = \left(\frac{b}{h}\right)^2`}
        reads={m("section")}
        symbols={[
          { tex: "I_1, I_2", meaning: s("I12"), unit: "m⁴" },
          { tex: "b", meaning: s("b"), unit: "m" },
          { tex: "h", meaning: s("h"), unit: "m" },
        ]}
      />
      <p>{m("section_numbers")}</p>
      <Equation
        tex={String.raw`I_I = \frac{B H^3 - (B - t)(H - 2t)^3}{12}, \qquad I_\circ = \frac{\pi\,(D^4 - d^4)}{64}`}
        reads={m("shapes")}
        symbols={[
          { tex: String.raw`I_I, I_\circ`, meaning: s("Ishapes"), unit: "m⁴" },
          { tex: "B, H", meaning: s("BH"), unit: "m" },
          { tex: "t", meaning: s("t"), unit: "m" },
          { tex: "D, d", meaning: s("Dd"), unit: "m" },
        ]}
      />
      <p>{m("shapes_numbers")}</p>
    </>
  );
}

/** The stress across the section and the load that breaks the plank. */
function StressEquations() {
  const { m, s } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`\sigma(z) = \frac{M\,z}{I}, \qquad \sigma_\text{max} = \frac{M_\text{max}\,c}{I}, \quad c = \frac{H}{2}`}
        reads={m("stress")}
        symbols={[
          { tex: String.raw`\sigma`, meaning: s("sigma"), unit: "Pa" },
          { tex: "z", meaning: s("z"), unit: "m" },
          { tex: String.raw`M_\text{max}`, meaning: s("Mmax"), unit: "N·m" },
          { tex: "c", meaning: s("c"), unit: "m" },
        ]}
      />
      <p>{m("stress_numbers")}</p>
      <Equation
        tex={String.raw`F_B = \frac{2\,\sigma_B\,b\,h^2}{3\,L}`}
        reads={m("breaking")}
        symbols={[
          { tex: "F_B", meaning: s("FB"), unit: "N" },
          { tex: String.raw`\sigma_B`, meaning: s("sigmaB"), unit: "Pa" },
        ]}
      />
      <p>{m("breaking_numbers")}</p>
      <p>{m("galileo")}</p>
    </>
  );
}

export function GirderModel() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.girder.model.intro")}</p>
      <BendingEquations />
      <SectionEquations />
      <StressEquations />
    </>
  );
}

export function GirderComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.girder.computed.${key}`);
  const s = (key: string) => t(`experiments.girder.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`E I\,w''''(x) = q + F\,\delta(x - a), \qquad w(0) = w(L) = 0, \quad w''(0) = w''(L) = 0`}
        reads={c("beam")}
        symbols={[
          { tex: "w''''", meaning: s("w4"), unit: "1/m³" },
          { tex: String.raw`\delta`, meaning: s("delta"), unit: "1/m" },
        ]}
      />
      <p>{c("solved")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function GirderTrick({ plank }: { plank: Plank | null }) {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.girder.sweet.trick")}</p>
      <p>{t("experiments.girder.sweet.numbers")}</p>
      {plank && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickChart plank={plank} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.girder.trick.caption")}
          </figcaption>
        </figure>
      )}
    </>
  );
}
