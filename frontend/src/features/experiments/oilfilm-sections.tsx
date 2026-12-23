/**
 * The text below the oil film's play: `OilfilmModel`, `OilfilmComputed`,
 * `OilfilmTrick`.
 *
 * Apart from `oilfilm-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `oilfilm-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { EveryPatchView } from "./oilfilm-views";

/** Every symbol of the page's formulas, its unit; its meaning is `experiments.oilfilm.symbols.<key>`. */
const SYMBOLS = {
  h: { tex: "h", unit: "m" },
  V: { tex: "V", unit: "m³" },
  A: { tex: "A", unit: "m²" },
  D: { tex: "D", unit: "m" },
  VT: { tex: String.raw`V_\mathrm{T}`, unit: "m³" },
  n: { tex: "n" },
  N: { tex: "N", unit: "1/mol" },
  Vm: { tex: String.raw`V_\mathrm{m}`, unit: "m³/mol" },
  k: { tex: "k" },
  dD: { tex: String.raw`\Delta D`, unit: "m" },
  dh: { tex: String.raw`\Delta h`, unit: "m" },
  dN: { tex: String.raw`\Delta N`, unit: "1/mol" },
  hL: { tex: String.raw`h_\mathrm{L}`, unit: "m" },
} as const;
type SymbolKey = keyof typeof SYMBOLS;

/** One formula, its sentence, and every symbol in it with its meaning and unit. */
function Formula({ tex, reads, symbols }: { tex: string; reads: string; symbols: readonly SymbolKey[] }) {
  const { t } = useTranslation();
  return (
    <Equation
      tex={tex}
      reads={t(`experiments.oilfilm.${reads}`)}
      symbols={symbols.map((key) => ({ ...SYMBOLS[key], meaning: t(`experiments.oilfilm.symbols.${key}`) }))}
    />
  );
}

export function OilfilmModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.oilfilm.model.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Formula
        tex={String.raw`h = \frac{V}{A}, \qquad A = \frac{\pi}{4} D^2`}
        reads="model.height"
        symbols={["h", "V", "A", "D"]}
      />
      <p>{m("height_numbers")}</p>
      <Formula tex={String.raw`V = \frac{V_\mathrm{T}}{n}`} reads="model.thinned" symbols={["V", "VT", "n"]} />
      <p>{m("standing")}</p>
      <p>{m("standing_numbers")}</p>
      <Formula
        tex={String.raw`N = \frac{k^2\, V_\mathrm{m}}{h^3}`}
        reads="model.mole"
        symbols={["N", "k", "Vm", "h"]}
      />
      <p>{m("mole_numbers")}</p>
      <Formula
        tex={String.raw`\frac{\Delta h}{h} \approx 2\,\frac{\Delta D}{D}, \qquad \frac{\Delta N}{N} \approx 6\,\frac{\Delta D}{D}`}
        reads="model.errors"
        symbols={["D", "dD", "h", "dh", "N", "dN"]}
      />
      <p>{m("errors_numbers")}</p>
      <p>{m("slick")}</p>
    </>
  );
}

export function OilfilmComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.oilfilm.computed.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Formula
        tex={String.raw`D = \sqrt{\frac{4\,V}{\pi\, h_\mathrm{L}}}`}
        reads="computed.patch"
        symbols={["D", "V", "hL"]}
      />
      <p>{c("range")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function OilfilmTrick() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.oilfilm.sweet.${key}`);
  return (
    <>
      <p>{s("trick")}</p>
      <p>{s("stops")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <EveryPatchView />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.oilfilm.chart.caption")}
        </figcaption>
      </figure>
      <p>{s("line")}</p>
    </>
  );
}
