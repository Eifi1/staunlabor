/**
 * The text below the titration's play: `TitrationModel`, `TitrationComputed`, `TitrationTrick`.
 *
 * Apart from `titration-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `titration-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import type { Flask } from "./simulate/titration";
import { TrickView } from "./titration-views";

/** Every symbol of the page's formulas, its unit; its meaning is `experiments.titration.symbols.<key>`. */
const SYMBOLS = {
  pH: { tex: String.raw`\mathrm{pH}` },
  H: { tex: String.raw`[\mathrm{H^+}]`, unit: "mol/L" },
  Na: { tex: String.raw`[\mathrm{Na^+}]`, unit: "mol/L" },
  OH: { tex: String.raw`[\mathrm{OH^-}]`, unit: "mol/L" },
  A: { tex: String.raw`[\mathrm{A^-}]`, unit: "mol/L" },
  HA: { tex: String.raw`[\mathrm{HA}]`, unit: "mol/L" },
  c: { tex: "c", unit: "mol/L" },
  n: { tex: "n" },
  v: { tex: "v", unit: "mL" },
  V: { tex: "V", unit: "mL" },
  Kw: { tex: "K_w", unit: "(mol/L)²" },
  Ka: { tex: "K_a", unit: "mol/L" },
  pKa: { tex: String.raw`\mathrm{p}K_a` },
  f: { tex: "f" },
  K12: { tex: "K_1, K_2", unit: "mol/L" },
  ca: { tex: String.raw`c_\mathrm{acid}`, unit: "mol/L" },
  nf: { tex: "n_f" },
  F: { tex: "F", unit: "mol/L" },
} as const;
type SymbolKey = keyof typeof SYMBOLS;

/** One formula, its sentence, and every symbol in it with its meaning and unit. */
function Formula({ tex, reads, symbols }: { tex: string; reads: string; symbols: readonly SymbolKey[] }) {
  const { t } = useTranslation();
  return (
    <Equation
      tex={tex}
      reads={t(`experiments.titration.${reads}`)}
      symbols={symbols.map((key) => ({ ...SYMBOLS[key], meaning: t(`experiments.titration.symbols.${key}`) }))}
    />
  );
}

/** The pH, the balance of the charges and its four parts. */
function DropEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.titration.model.${key}`);
  return (
    <>
      <Formula
        tex={String.raw`\mathrm{pH} = -\log_{10} \frac{[\mathrm{H^+}]}{1\ \mathrm{mol/L}}`}
        reads="model.ph"
        symbols={["pH", "H"]}
      />
      <p>{m("ph_numbers")}</p>
      <Formula
        tex={String.raw`[\mathrm{Na^+}] + [\mathrm{H^+}] = [\mathrm{OH^-}] + [\mathrm{A^-}]`}
        reads="model.balance"
        symbols={["Na", "H", "OH", "A"]}
      />
      <Formula
        tex={String.raw`\begin{gathered} [\mathrm{Na^+}] = \frac{c\,n\,v}{V + n\,v}, \qquad [\mathrm{OH^-}] = \frac{K_w}{[\mathrm{H^+}]} \\ [\mathrm{A^-}] = \frac{c\,V}{V + n\,v} \cdot \frac{K_a}{K_a + [\mathrm{H^+}]} \end{gathered}`}
        reads="model.parts"
        symbols={["Na", "OH", "A", "H", "c", "n", "v", "V", "Kw", "Ka"]}
      />
      <p>{m("jump")}</p>
    </>
  );
}

/** The vinegar's acid, the dye, and the acid read off the drops. */
function DyeEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.titration.model.${key}`);
  return (
    <>
      <Formula
        tex={String.raw`\mathrm{pH} = \mathrm{p}K_a + \log_{10} \frac{[\mathrm{A^-}]}{[\mathrm{HA}]}`}
        reads="model.half"
        symbols={["pH", "pKa", "A", "HA"]}
      />
      <p>{m("half_numbers")}</p>
      <Formula
        tex={String.raw`f = \frac{1}{1 + \dfrac{[\mathrm{H^+}]}{K_2} \left(1 + \dfrac{[\mathrm{H^+}]}{K_1}\right)}`}
        reads="model.dye"
        symbols={["f", "H", "K12"]}
      />
      <p>{m("dye_numbers")}</p>
      <Formula
        tex={String.raw`c_\mathrm{acid} \, V = c \, n_f \, v`}
        reads="model.count"
        symbols={["ca", "V", "c", "nf", "v"]}
      />
      <p>{m("count_numbers")}</p>
    </>
  );
}

export function TitrationModel() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.titration.model.intro")}</p>
      <DropEquations />
      <DyeEquations />
    </>
  );
}

export function TitrationComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.titration.computed.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Formula
        tex={String.raw`\begin{gathered} h = [\mathrm{H^+}] \\ F(h) = \frac{c\,n\,v}{V + n\,v} + h - \frac{K_w}{h} \\ {} - \frac{c\,V}{V + n\,v} \cdot \frac{K_a}{K_a + h} = 0 \end{gathered}`}
        reads="computed.root"
        symbols={["F", "H", "c", "n", "v", "V", "Kw", "Ka"]}
      />
      <p>{c("solved")}</p>
      <p>{c("table")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function TitrationTrick({ flask }: { flask: Flask | null }) {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.titration.sweet.trick")}</p>
      <p>{t("experiments.titration.sweet.numbers")}</p>
      {flask && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView flask={flask} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.titration.trick.caption")}
          </figcaption>
        </figure>
      )}
    </>
  );
}
