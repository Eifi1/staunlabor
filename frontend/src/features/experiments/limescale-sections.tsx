/**
 * The text below the limescale's play: `LimescaleModel`, `LimescaleComputed`, `LimescaleTrick`.
 *
 * Apart from `limescale-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `limescale-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./limescale-views";
import { figures, type Way } from "./simulate/limescale";

/** Every symbol of the page's formulas, its unit; its meaning is `experiments.limescale.symbols.<key>`. */
const SYMBOLS = {
  CaCO3: { tex: String.raw`\mathrm{CaCO_3}` },
  CO2: { tex: String.raw`\mathrm{CO_2}` },
  Ca: { tex: String.raw`\mathrm{Ca^{2+}}` },
  HCO3: { tex: String.raw`\mathrm{HCO_3^-}` },
  CO3: { tex: String.raw`\mathrm{CO_3^{2-}}` },
  H: { tex: String.raw`\mathrm{H^+}` },
  OH: { tex: String.raw`\mathrm{OH^-}` },
  CaHCO3: { tex: String.raw`\mathrm{CaHCO_3^+}` },
  brackets: { tex: String.raw`[\;]`, unit: "mol/L" },
  P: { tex: "P", unit: "atm" },
  KH: { tex: "K_H", unit: "mol/(L·atm)" },
  K12: { tex: "K_1, K_2", unit: "mol/L" },
  KC: { tex: "K_C", unit: "(mol/L)²" },
  c: { tex: "c", unit: "mol/L" },
  W: { tex: "W", unit: "cm/a" },
  alpha: { tex: String.raw`\alpha`, unit: "cm/s" },
  cc: { tex: String.raw`c, c_\mathrm{eq}`, unit: "mol/cm³" },
  gamma: { tex: String.raw`\gamma` },
  z: { tex: "z" },
  size: { tex: String.raw`\mathring{a}`, unit: "Å" },
  I: { tex: "I", unit: "mol/L" },
  A: { tex: "A", unit: "√(L/mol)" },
  B: { tex: "B", unit: "√(L/mol)/Å" },
  b: { tex: "b", unit: "L/mol" },
} as const;
type SymbolKey = keyof typeof SYMBOLS;

/** One formula, its sentence, and every symbol in it with its meaning and unit. */
function Formula({ tex, reads, symbols }: { tex: string; reads: string; symbols: readonly SymbolKey[] }) {
  const { t } = useTranslation();
  return (
    <Equation
      tex={tex}
      reads={t(`experiments.limescale.${reads}`)}
      symbols={symbols.map((key) => ({ ...SYMBOLS[key], meaning: t(`experiments.limescale.symbols.${key}`) }))}
    />
  );
}

export function LimescaleModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.limescale.model.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Formula
        tex={String.raw`\begin{gathered} \mathrm{CaCO_3 + CO_2 + H_2O} \\ \rightleftharpoons\; \mathrm{Ca^{2+} + 2\,HCO_3^-} \end{gathered}`}
        reads="model.dissolve"
        symbols={["CaCO3", "CO2", "Ca", "HCO3"]}
      />
      <p>{m("air")}</p>
      <Formula
        tex={String.raw`\begin{gathered} K_H = \frac{[\mathrm{CO_2}]}{P}, \quad K_1 = \frac{[\mathrm{H^+}]\,[\mathrm{HCO_3^-}]}{[\mathrm{CO_2}]} \\ K_2 = \frac{[\mathrm{H^+}]\,[\mathrm{CO_3^{2-}}]}{[\mathrm{HCO_3^-}]} \\ K_C = [\mathrm{Ca^{2+}}]\,[\mathrm{CO_3^{2-}}] \end{gathered}`}
        reads="model.constants"
        symbols={["KH", "K12", "KC", "P", "brackets", "H", "CO3"]}
      />
      <Formula
        tex={String.raw`c \approx \sqrt[3]{\frac{K_H \, K_1 \, K_C}{4 \, K_2} \, P}`}
        reads="model.cube"
        symbols={["c", "P", "KH", "K12", "KC"]}
      />
      <p>{m("cube_numbers")}</p>
      <p>{m("hardness")}</p>
      <p>{m("kettle")}</p>
      <Formula
        tex={String.raw`\begin{gathered} W = 1.168 \cdot 10^{9} \, \alpha \, (c - c_\mathrm{eq}) \\ \alpha = (0.52 + 0.04\,t + 0.004\,t^2) \cdot 10^{-5} \end{gathered}`}
        reads="model.growth"
        symbols={["W", "alpha", "cc"]}
      />
      <p>{m("growth_numbers")}</p>
    </>
  );
}

export function LimescaleComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.limescale.computed.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Formula
        tex={String.raw`\begin{gathered} 2\,[\mathrm{Ca^{2+}}] + [\mathrm{CaHCO_3^+}] + [\mathrm{H^+}] \\ {} = [\mathrm{HCO_3^-}] + 2\,[\mathrm{CO_3^{2-}}] + [\mathrm{OH^-}] \end{gathered}`}
        reads="computed.balance"
        symbols={["brackets", "Ca", "CaHCO3", "H", "HCO3", "CO3", "OH"]}
      />
      <Formula
        tex={String.raw`\log_{10} \gamma = -\frac{A \, z^2 \sqrt{I}}{1 + B \, \mathring{a} \sqrt{I}} + b \, I`}
        reads="computed.activity"
        symbols={["gamma", "z", "size", "I", "A", "B", "b"]}
      />
      <p>{c("solved")}</p>
      <p>{c("checked")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function LimescaleTrick({ way }: { way: Way | null }) {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.limescale.sweet.trick")}</p>
      <p>{t("experiments.limescale.sweet.numbers")}</p>
      {way && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView way={way} shown={figures(way)} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.limescale.trick.caption")}
          </figcaption>
        </figure>
      )}
    </>
  );
}
