/**
 * The text below the battery's play: `LithiumModel`, `LithiumComputed`, `LithiumTrick`.
 *
 * Apart from `lithium-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `lithium-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./lithium-views";

/** The two shelves, the lithium for a charge, what a gram holds. */
function ShelfEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.lithium.model.${key}`);
  const s = (key: string) => t(`experiments.lithium.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`\begin{aligned} \mathrm{LiCoO_2} &\rightleftharpoons \mathrm{Li_{0.5}CoO_2} + \tfrac12\,\mathrm{Li^+} + \tfrac12\,\mathrm{e^-} \\ \mathrm{C_6} + \mathrm{Li^+} + \mathrm{e^-} &\rightleftharpoons \mathrm{LiC_6} \end{aligned}`}
        reads={m("shelves")}
        symbols={[
          { tex: String.raw`\mathrm{LiCoO_2}`, meaning: s("LCO") },
          { tex: String.raw`\mathrm{Li^+}`, meaning: s("Li") },
          { tex: String.raw`\mathrm{e^-}`, meaning: s("e") },
          { tex: String.raw`\mathrm{LiC_6}`, meaning: s("LiC6") },
        ]}
      />
      <p>{m("shelves_note")}</p>
      <Equation
        tex={String.raw`m = \frac{Q\,M}{F}`}
        reads={m("faraday")}
        symbols={[
          { tex: "m", meaning: s("m"), unit: "g" },
          { tex: "Q", meaning: s("Q"), unit: "C" },
          { tex: "M", meaning: s("M"), unit: "g/mol" },
          { tex: "F", meaning: s("F"), unit: "C/mol" },
        ]}
      />
      <p>{m("faraday_numbers")}</p>
      <Equation
        tex={String.raw`q = \frac{F}{3.6\,M_\mathrm{f}}`}
        reads={m("gram")}
        symbols={[
          { tex: "q", meaning: s("q"), unit: "mAh/g" },
          { tex: String.raw`M_\mathrm{f}`, meaning: s("Mf"), unit: "g/mol" },
        ]}
      />
      <p>{m("gram_numbers")}</p>
    </>
  );
}

/** The voltage from two materials and a current, and the charger's two stages. */
function ChargeEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.lithium.model.${key}`);
  const s = (key: string) => t(`experiments.lithium.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`V = U \pm I\,R, \qquad U = U_+(y) - U_-(x)`}
        reads={m("volts")}
        symbols={[
          { tex: "V", meaning: s("V"), unit: "V" },
          { tex: "U", meaning: s("U"), unit: "V" },
          { tex: "U_+(y)", meaning: s("Up"), unit: "V" },
          { tex: "U_-(x)", meaning: s("Un"), unit: "V" },
          { tex: "I", meaning: s("I"), unit: "A" },
          { tex: "R", meaning: s("R"), unit: "Ω" },
        ]}
      />
      <p>{m("volts_numbers")}</p>
      <Equation
        tex={String.raw`I = \min\left(I_\mathrm{L},\ \frac{V_\mathrm{max} - U}{R}\right)`}
        reads={m("charger")}
        symbols={[
          { tex: String.raw`I_\mathrm{L}`, meaning: s("IL"), unit: "A" },
          { tex: String.raw`V_\mathrm{max}`, meaning: s("Vmax"), unit: "V" },
        ]}
      />
      <p>{m("charger_numbers")}</p>
    </>
  );
}

export function LithiumModel() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.lithium.model.intro")}</p>
      <p>{t("experiments.lithium.model.history")}</p>
      <ShelfEquations />
      <ChargeEquations />
    </>
  );
}

export function LithiumComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.lithium.computed.${key}`);
  const s = (key: string) => t(`experiments.lithium.symbols.${key}`);
  return (
    <>
      <p>{c("cell")}</p>
      <Equation
        tex={String.raw`\frac{\mathrm{d}z}{\mathrm{d}t} = \pm\frac{I}{Q}, \qquad y = 0.95 - 0.5\,z, \qquad x = 0.02 + 0.85\,z`}
        reads={c("level")}
        symbols={[
          { tex: "z", meaning: s("z") },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: "y", meaning: s("y") },
          { tex: "x", meaning: s("x") },
        ]}
      />
      <p>{c("fits")}</p>
      <p>{c("solved")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function LithiumTrick() {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.lithium.sweet.${key}`);
  const s = (key: string) => t(`experiments.lithium.symbols.${key}`);
  return (
    <>
      <p>{w("trick")}</p>
      <Equation
        tex={String.raw`c_N = (1 - \varepsilon)^N`}
        reads={w("rounds")}
        symbols={[
          { tex: "c_N", meaning: s("cN") },
          { tex: String.raw`\varepsilon`, meaning: s("eps") },
          { tex: "N", meaning: s("N") },
        ]}
      />
      <p>{w("numbers")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickView />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.lithium.trick.caption")}
        </figcaption>
      </figure>
    </>
  );
}
