/**
 * The text below the candle's play: `CandleModel`, `CandleComputed`, `CandleTrick`.
 *
 * Apart from `candle-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `candle-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./candle-views";
import type { Candle } from "./simulate/candle";

/** Every symbol of the page's formulas, its unit; its meaning is `experiments.candle.symbols.<key>`. */
const SYMBOLS = {
  wax: { tex: String.raw`\mathrm{C_{25}H_{52}}` },
  O2: { tex: String.raw`\mathrm{O_2}` },
  CO2: { tex: String.raw`\mathrm{CO_2}` },
  H2O: { tex: String.raw`\mathrm{H_2O}` },
  xyz: { tex: "x, y, z" },
  a: { tex: "a" },
  mc: { tex: String.raw`m_{\mathrm{CO_2}}`, unit: "g" },
  mw: { tex: String.raw`m_{\mathrm{H_2O}}`, unit: "g" },
  mo: { tex: String.raw`m_{\mathrm{O_2}}`, unit: "g" },
  m: { tex: "m", unit: "g" },
  Mw: { tex: "M_w", unit: "g/mol" },
  M: { tex: String.raw`M_{\mathrm{CO_2}}, M_{\mathrm{H_2O}}, M_{\mathrm{O_2}}`, unit: "g/mol" },
  D: { tex: String.raw`\Delta`, unit: "g" },
  P: { tex: "P", unit: "W" },
  r: { tex: "r", unit: "g/s" },
  h: { tex: "h", unit: "J/g" },
  t: { tex: String.raw`t_\mathrm{out}`, unit: "s" },
  n: { tex: "n", unit: "mol" },
  x0: { tex: "x_0" },
  xe: { tex: "x_1" },
  k: { tex: "k" },
} as const;
type SymbolKey = keyof typeof SYMBOLS;

/** One formula, its sentence, and every symbol in it with its meaning and unit. */
function Formula({ tex, reads, symbols }: { tex: string; reads: string; symbols: readonly SymbolKey[] }) {
  const { t } = useTranslation();
  return (
    <Equation
      tex={tex}
      reads={t(`experiments.candle.${reads}`)}
      symbols={symbols.map((key) => ({ ...SYMBOLS[key], meaning: t(`experiments.candle.symbols.${key}`) }))}
    />
  );
}

export function CandleModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.candle.model.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Formula
        tex={String.raw`\begin{gathered} \mathrm{C_{25}H_{52}} + 38\,\mathrm{O_2} \\ \longrightarrow\; 25\,\mathrm{CO_2} + 26\,\mathrm{H_2O} \end{gathered}`}
        reads="model.burning"
        symbols={["wax", "O2", "CO2", "H2O"]}
      />
      <p>{m("atoms")}</p>
      <Formula
        tex={String.raw`\begin{gathered} m_{\mathrm{CO_2}} = \frac{m}{M_w}\,x\,M_{\mathrm{CO_2}} \\ m_{\mathrm{H_2O}} = \frac{m}{M_w}\,\frac{y}{2}\,M_{\mathrm{H_2O}} \\ m_{\mathrm{O_2}} = \frac{m}{M_w}\,a\,M_{\mathrm{O_2}} \\ a = x + \frac{y}{4} - \frac{z}{2} \end{gathered}`}
        reads="model.masses"
        symbols={["mc", "mw", "mo", "m", "Mw", "M", "xyz", "a"]}
      />
      <p>{m("masses_numbers")}</p>
      <Formula
        tex={String.raw`\Delta = \begin{cases} -m & \text{(1)} \\ m_{\mathrm{CO_2}} + m_{\mathrm{H_2O}} - m = m_{\mathrm{O_2}} & \text{(2)} \\ 0 & \text{(3)} \end{cases}`}
        reads="model.balance"
        symbols={["D", "m", "mc", "mw", "mo"]}
      />
      <p>{m("balance_numbers")}</p>
      <Formula tex={String.raw`P = r\,h`} reads="model.heat" symbols={["P", "r", "h"]} />
      <p>{m("heat_numbers")}</p>
      <p>{m("glass")}</p>
      <p>{m("water_trick")}</p>
    </>
  );
}

export function CandleComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.candle.computed.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Formula
        tex={String.raw`\begin{gathered} t_\mathrm{out} = \frac{n\,(x_0 - x_1)}{1 - k\,x_1} \cdot \frac{M_w}{a\,r} \\ k = 1 - \frac{x}{a} \end{gathered}`}
        reads="computed.out"
        symbols={["t", "n", "x0", "xe", "k", "Mw", "a", "r", "xyz"]}
      />
      <p>{c("beakers")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function CandleTrick({ candle }: { candle: Candle | null }) {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.candle.sweet.trick")}</p>
      <p>{t("experiments.candle.sweet.numbers")}</p>
      {candle && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView candle={candle} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.candle.trick.caption")}
          </figcaption>
        </figure>
      )}
    </>
  );
}
