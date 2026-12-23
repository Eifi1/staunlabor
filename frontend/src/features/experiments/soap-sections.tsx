/**
 * The text below the soap's play: `SoapModel`, `SoapComputed`, `SoapTrick`.
 *
 * Apart from `soap-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `soap-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { TailView } from "./soap-views";

/** Every symbol of the page's formulas, its unit; its meaning is `experiments.soap.symbols.<key>`. */
const SYMBOLS = {
  C: { tex: "C", unit: "mmol/L" },
  s: { tex: "s", unit: "mmol/L" },
  m: { tex: "m", unit: "mmol/L" },
  n: { tex: "n" },
  K: { tex: "K", unit: "(mmol/L)¹⁻ⁿ" },
  cmc: { tex: String.raw`c_\mathrm{K}`, unit: "mmol/L" },
  N: { tex: "N" },
  l: { tex: "l", unit: "nm" },
  v: { tex: "v", unit: "nm³" },
  G: { tex: "G", unit: "g/L" },
  h: { tex: "h" },
  MF: { tex: String.raw`M_\mathrm{F}`, unit: "g/mol" },
  F: { tex: "F" },
} as const;
type SymbolKey = keyof typeof SYMBOLS;

/** One formula, its sentence, and every symbol in it with its meaning and unit. */
function Formula({ tex, reads, symbols }: { tex: string; reads: string; symbols: readonly SymbolKey[] }) {
  const { t } = useTranslation();
  return (
    <Equation
      tex={tex}
      reads={t(`experiments.soap.${reads}`)}
      symbols={symbols.map((key) => ({ ...SYMBOLS[key], meaning: t(`experiments.soap.symbols.${key}`) }))}
    />
  );
}

/** The balance between single molecules and balls, and where its constant comes from. */
function BalanceEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.soap.model.${key}`);
  return (
    <>
      <Formula
        tex={String.raw`C = s + n\,m, \qquad m = K\,s^{\,n}`}
        reads="model.balance"
        symbols={["C", "s", "n", "m", "K"]}
      />
      <Formula
        tex={String.raw`K = \frac{n-2}{n^2\,(2n-1)} \left( c_\mathrm{K}\, \frac{2n^2-n}{2n^2-2} \right)^{1-n}`}
        reads="model.constant"
        symbols={["K", "n", "cmc"]}
      />
      <p>{m("balance_numbers")}</p>
    </>
  );
}

/** The limit by the tail, the ball's size, the grease in it, and what of washing that is. */
function TailEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.soap.model.${key}`);
  return (
    <>
      <Formula
        tex={String.raw`\log_{10} \frac{c_\mathrm{K}}{1\ \mathrm{mmol/L}} = 4.521 - 0.3007\,N`}
        reads="model.rule"
        symbols={["cmc", "N"]}
      />
      <p>{m("rule_numbers")}</p>
      <Formula
        tex={String.raw`\begin{gathered} n = \frac{4\pi\,l^3}{3\,v} \\ l = 0.280 + 0.1265\,(N-1) \\ \frac{v}{l} = 0.21\ \mathrm{nm^2} \end{gathered}`}
        reads="model.size"
        symbols={["n", "l", "v", "N"]}
      />
      <p>{m("size_numbers")}</p>
      <p>{m("sheets")}</p>
      <Formula tex={String.raw`G = h\,M_\mathrm{F}\,m`} reads="model.grease" symbols={["G", "h", "MF", "m"]} />
      <p>{m("grease_numbers")}</p>
      <p>{m("washing")}</p>
      <p>{m("proper")}</p>
    </>
  );
}

export function SoapModel() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.soap.model.intro")}</p>
      <BalanceEquations />
      <TailEquations />
    </>
  );
}

export function SoapComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.soap.computed.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Formula
        tex={String.raw`\begin{gathered} F(s) = \ln(n K) + n \ln s - \ln(C - s) \\ F(s) = 0 \end{gathered}`}
        reads="computed.root"
        symbols={["F", "s", "n", "K", "C"]}
      />
      <p>{c("solved")}</p>
      <p>{c("drawn")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function SoapTrick() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.soap.sweet.trick")}</p>
      <p>{t("experiments.soap.sweet.power")}</p>
      <p>{t("experiments.soap.sweet.tail")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TailView />
        <figcaption className="text-center text-caption text-muted">{t("experiments.soap.tail.caption")}</figcaption>
      </figure>
    </>
  );
}
