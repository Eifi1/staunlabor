/**
 * The text below the bottle organ's play: `BottlesModel`, `BottlesComputed`, `BottlesTrick`.
 *
 * Apart from `bottles-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `bottles-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./bottles-views";
import type { Bottle } from "./simulate/bottles";

/** Helmholtz's formula, its mass and spring, and the air's speed of sound. */
function FormulaEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.bottles.model.${key}`);
  const s = (key: string) => t(`experiments.bottles.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`f_H = \frac{c}{2\pi}\sqrt{\frac{A}{V\,L'}}, \qquad L' = L + 1.5\,r`}
        reads={m("formula")}
        symbols={[
          { tex: "f_H", meaning: s("fH"), unit: "Hz" },
          { tex: "c", meaning: s("c"), unit: "m/s" },
          { tex: "A", meaning: s("A"), unit: "m²" },
          { tex: "V", meaning: s("V"), unit: "m³" },
          { tex: "L'", meaning: s("Leff"), unit: "m" },
          { tex: "L", meaning: s("L"), unit: "m" },
          { tex: "r", meaning: s("r"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`m = \rho\,A\,L', \qquad K = \frac{\rho\,c^2 A^2}{V}, \qquad 2\pi f_H = \sqrt{\frac{K}{m}}`}
        reads={m("spring")}
        symbols={[
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "kg/m³" },
          { tex: "K", meaning: s("K"), unit: "N/m" },
        ]}
      />
      <Equation
        tex={String.raw`c = 331.3\ \tfrac{\text{m}}{\text{s}} \cdot \sqrt{1 + \frac{\theta}{273.15\ ^\circ\text{C}}}`}
        reads={m("speed")}
        symbols={[{ tex: String.raw`\theta`, meaning: s("theta"), unit: "°C" }]}
      />
      <p>{m("formula_numbers")}</p>
    </>
  );
}

/** The scale's levels by the formula. */
function ScaleEquation() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.bottles.model.${key}`);
  const s = (key: string) => t(`experiments.bottles.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`\frac{f_s}{f_0} = 2^{s/12} \;\Rightarrow\; V_s = V_0 \cdot 2^{-s/6}, \qquad w_s = 1 - 2^{-s/6}`}
        reads={m("scale")}
        symbols={[
          { tex: "s", meaning: s("s") },
          { tex: "f_0, f_s", meaning: s("fs"), unit: "Hz" },
          { tex: "V_0, V_s", meaning: s("Vs"), unit: "m³" },
          { tex: "w_s", meaning: s("ws") },
        ]}
      />
      <p>{m("scale_numbers")}</p>
    </>
  );
}

/** Where the formula fails: the neck's own wave, and the neck alone full to it. */
function NeckEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.bottles.model.${key}`);
  const s = (key: string) => t(`experiments.bottles.symbols.${key}`);
  return (
    <>
      <p>{m("neck_intro")}</p>
      <Equation
        tex={String.raw`x \tan x = \frac{A\,L'}{V}, \qquad f = \frac{x\,c}{2\pi L'}`}
        reads={m("neck")}
        symbols={[
          { tex: "x", meaning: s("x") },
          { tex: "f", meaning: s("f"), unit: "Hz" },
        ]}
      />
      <Equation
        tex={String.raw`V \to 0: \quad x \to \frac{\pi}{2}, \qquad f \to \frac{c}{4\,L'}`}
        reads={m("full")}
        symbols={[{ tex: String.raw`V \to 0`, meaning: s("full") }]}
      />
      <p>{m("neck_numbers")}</p>
    </>
  );
}

export function BottlesModel() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.bottles.model.intro")}</p>
      <FormulaEquations />
      <ScaleEquation />
      <NeckEquations />
    </>
  );
}

export function BottlesComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.bottles.computed.${key}`);
  const s = (key: string) => t(`experiments.bottles.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\rho A L'\,\ddot\xi = -\frac{\rho\,c^2 A^2}{V}\,\xi \;\Rightarrow\; \xi(t) = \xi_0 \cos(2\pi f_H t)`}
        reads={c("motion")}
        symbols={[
          { tex: String.raw`\xi`, meaning: s("xi"), unit: "m" },
          { tex: "t", meaning: s("t"), unit: "s" },
        ]}
      />
      <p>{c("solved")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function BottlesTrick({ bottle }: { bottle: Bottle | null }) {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.bottles.sweet.trick")}</p>
      <p>{t("experiments.bottles.sweet.numbers")}</p>
      {bottle && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView bottle={bottle} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.bottles.trick.caption")}
          </figcaption>
        </figure>
      )}
    </>
  );
}
