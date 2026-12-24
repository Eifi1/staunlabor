/**
 * The text below the radon's play: `RadonModel`, `RadonComputed`, `RadonTrick`.
 *
 * Apart from `radon-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `radon-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./radon-views";
import type { Cellar } from "./simulate/radon";

/** Every symbol of the page's formulas, its unit; its meaning is `experiments.radon.symbols.<key>`. */
const SYMBOLS = {
  A: { tex: "A", unit: "Bq" },
  N: { tex: "N" },
  lambda: { tex: String.raw`\lambda`, unit: "1/s" },
  T: { tex: "T", unit: "s" },
  Ni: { tex: String.raw`N_1, N_2, \ldots` },
  lambdai: { tex: String.raw`\lambda_1, \lambda_2, \ldots`, unit: "1/s" },
  C: { tex: "C", unit: "Bq/m³" },
  t: { tex: "t", unit: "h" },
  S: { tex: "S", unit: "Bq/(m³·h)" },
  v: { tex: "v", unit: "1/h" },
  Ca: { tex: String.raw`C_\mathrm{out}`, unit: "Bq/m³" },
  lambdah: { tex: String.raw`\lambda`, unit: "1/h" },
  Cend: { tex: String.raw`C_\infty`, unit: "Bq/m³" },
  C0: { tex: "C_0", unit: "Bq/m³" },
  Ai: { tex: "A_i", unit: "Bq/m³" },
  Aii: { tex: "A_{i-1}", unit: "Bq/m³" },
  li: { tex: String.raw`\lambda_i`, unit: "1/h" },
} as const;
type SymbolKey = keyof typeof SYMBOLS;

/** One formula, its sentence, and every symbol in it with its meaning and unit. */
function Formula({ tex, reads, symbols }: { tex: string; reads: string; symbols: readonly SymbolKey[] }) {
  const { t } = useTranslation();
  return (
    <Equation
      tex={tex}
      reads={t(`experiments.radon.${reads}`)}
      symbols={symbols.map((key) => ({ ...SYMBOLS[key], meaning: t(`experiments.radon.symbols.${key}`) }))}
    />
  );
}

/** What a becquerel is, and why every station of an old chain decays equally often. */
function ChainEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.radon.model.${key}`);
  return (
    <>
      <Formula
        tex={String.raw`A = \lambda N, \qquad \lambda = \frac{\ln 2}{T}`}
        reads="model.activity"
        symbols={["A", "lambda", "N", "T"]}
      />
      <p>{m("activity_numbers")}</p>
      <Formula
        tex={String.raw`\lambda_1 N_1 = \lambda_2 N_2 = \lambda_3 N_3 = \ldots`}
        reads="model.balance"
        symbols={["lambdai", "Ni"]}
      />
      <p>{m("balance_numbers")}</p>
    </>
  );
}

/** The cellar's balance, where it ends, and the radon's children in its air. */
function CellarEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.radon.model.${key}`);
  return (
    <>
      <Formula
        tex={String.raw`\frac{\mathrm{d}C}{\mathrm{d}t} = S + v\,C_\mathrm{out} - (v + \lambda)\,C`}
        reads="model.cellar"
        symbols={["C", "t", "S", "v", "Ca", "lambdah"]}
      />
      <Formula
        tex={String.raw`C_\infty = \frac{S + v\,C_\mathrm{out}}{v + \lambda}`}
        reads="model.end"
        symbols={["Cend", "S", "v", "Ca", "lambdah"]}
      />
      <p>{m("end_numbers")}</p>
      <Formula
        tex={String.raw`\frac{\mathrm{d}A_i}{\mathrm{d}t} = \lambda_i\,A_{i-1} - (\lambda_i + v)\,A_i`}
        reads="model.children"
        symbols={["Ai", "Aii", "li", "v", "t"]}
      />
      <p>{m("children_numbers")}</p>
      <p>{m("reference")}</p>
    </>
  );
}

export function RadonModel() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.radon.model.intro")}</p>
      <ChainEquations />
      <CellarEquations />
    </>
  );
}

export function RadonComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.radon.computed.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Formula
        tex={String.raw`C(t) = C_\infty + (C_0 - C_\infty)\,\mathrm{e}^{-(\lambda + v)\,t}`}
        reads="computed.solution"
        symbols={["C", "Cend", "C0", "lambdah", "v", "t"]}
      />
      <p>{c("chain")}</p>
      <p>{c("houses")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function RadonTrick({ cellar }: { cellar: Cellar | null }) {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.radon.sweet.gas")}</p>
      <p>{t("experiments.radon.sweet.airing")}</p>
      <p>{t("experiments.radon.sweet.hour")}</p>
      {cellar && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView cellar={cellar} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.radon.trick.caption")}
          </figcaption>
        </figure>
      )}
    </>
  );
}
