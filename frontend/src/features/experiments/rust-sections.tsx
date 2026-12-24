/**
 * The text below the play of zinc and rust: `RustModel`, `RustComputed`, `RustTrick`.
 *
 * Apart from `rust-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the
 * page holds the state and the play, `rust-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { TafelChart } from "./rust-views";

/** Every symbol of the page's formulas and its unit; its meaning is `experiments.rust.symbols.<key>`. */
const SYMBOLS = {
  Fe: { tex: String.raw`\mathrm{Fe},\ \mathrm{Fe^{2+}}` },
  Zn: { tex: String.raw`\mathrm{Zn},\ \mathrm{Zn^{2+}}` },
  e: { tex: String.raw`\mathrm{e^-}` },
  O2: { tex: String.raw`\mathrm{O_2}` },
  OH: { tex: String.raw`\mathrm{OH^-}` },
  iO: { tex: "i_O", unit: "A/m²" },
  F: { tex: "F", unit: "C/mol" },
  D: { tex: "D", unit: "m²/s" },
  c: { tex: "c", unit: "mol/m³" },
  d: { tex: "d", unit: "m" },
  s: { tex: "s", unit: "m" },
  i: { tex: "i", unit: "A/m²" },
  t: { tex: "t", unit: "s" },
  M: { tex: "M", unit: "kg/mol" },
  rho: { tex: String.raw`\rho`, unit: "kg/m³" },
  i0: { tex: "i_0", unit: "A/m²" },
  alpha: { tex: String.raw`\alpha` },
  E: { tex: "E", unit: "V" },
  E0: { tex: "E_0", unit: "V" },
  Rg: { tex: "R_g", unit: "J/(mol·K)" },
  T: { tex: "T", unit: "K" },
  kappa: { tex: String.raw`\kappa`, unit: "S/m" },
  x: { tex: "x", unit: "m" },
  iE: { tex: "i(E)", unit: "A/m²" },
  L: { tex: "L", unit: "m" },
  dE: { tex: String.raw`\Delta E`, unit: "V" },
  iFe: { tex: String.raw`i_{\mathrm{Fe}}`, unit: "A/m²" },
  B: { tex: "B", unit: "m" },
  b: { tex: "b", unit: "m" },
  a: { tex: "a", unit: "m" },
  Ek: { tex: "E_k", unit: "V" },
} as const;

/** A formula with its sentence and the legend of its symbols. */
function Formula({ tex, reads, symbols }: { tex: string; reads: string; symbols: (keyof typeof SYMBOLS)[] }) {
  const { t } = useTranslation();
  return (
    <Equation
      tex={tex}
      reads={reads}
      symbols={symbols.map((key) => ({ ...SYMBOLS[key], meaning: t(`experiments.rust.symbols.${key}`) }))}
    />
  );
}

/** Who gives electrons, who takes them, and how many the oxygen can take. */
function OxygenEquations({ m }: { m: (key: string) => string }) {
  const { t } = useTranslation();
  return (
    <>
      <p>
        {m("intro")} <TextLink href={exhibitEntry("voltaic").path}>{t("experiments.exhibits.voltaic.title")}</TextLink>
      </p>
      <Formula
        tex={String.raw`\begin{gathered} \mathrm{Fe} \to \mathrm{Fe^{2+}} + 2\,\mathrm{e^-} \\ \mathrm{Zn} \to \mathrm{Zn^{2+}} + 2\,\mathrm{e^-} \\ \mathrm{O_2} + 2\,\mathrm{H_2O} + 4\,\mathrm{e^-} \to 4\,\mathrm{OH^-} \end{gathered}`}
        reads={m("reactions")}
        symbols={["Fe", "Zn", "e", "O2", "OH"]}
      />
      <p>{m("limit_intro")}</p>
      <Formula tex={String.raw`i_O = \frac{4\,F\,D\,c}{d}`} reads={m("limit")} symbols={["iO", "F", "D", "c", "d"]} />
      <Formula
        tex={String.raw`s = \frac{i\,t\,M}{2\,F\,\rho}`}
        reads={m("faraday")}
        symbols={["s", "i", "t", "M", "F", "rho"]}
      />
      <p>{m("limit_numbers")}</p>
    </>
  );
}

export function RustModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.rust.model.${key}`);
  return (
    <>
      <OxygenEquations m={m} />
      <p>{m("tafel_intro")}</p>
      <Formula
        tex={String.raw`i(E) = i_0\,\exp\!\left(\frac{2\,\alpha F}{R_g T}\,(E - E_0)\right)`}
        reads={m("tafel")}
        symbols={["iE", "i0", "alpha", "F", "Rg", "T", "E", "E0"]}
      />
      <p>{m("tafel_numbers")}</p>
      <p>{m("water_intro")}</p>
      <Formula
        tex={String.raw`\kappa\,d\,\frac{\mathrm{d}^2E}{\mathrm{d}x^2} = i(E) - i_O`}
        reads={m("water")}
        symbols={["kappa", "d", "E", "x", "iE", "iO"]}
      />
      <Formula
        tex={String.raw`L = \sqrt{\frac{2\,\kappa\,d\,\Delta E}{i_O}}`}
        reads={m("reach")}
        symbols={["L", "kappa", "d", "dE", "iO"]}
      />
      <p>{m("reach_numbers")}</p>
      <Formula
        tex={String.raw`i_{\mathrm{Fe}} = i_O\,\frac{B}{b}`}
        reads={m("areas")}
        symbols={["iFe", "iO", "B", "b"]}
      />
      <p>{m("areas_numbers")}</p>
      <p>{m("air")}</p>
    </>
  );
}

export function RustComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.rust.computed.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Formula
        tex={String.raw`\frac{\kappa\,d}{a^2}\,\bigl(E_{k-1} - 2E_k + E_{k+1}\bigr) = i(E_k) - i_O`}
        reads={c("cells")}
        symbols={["Ek", "a", "kappa", "d", "iE", "iO"]}
      />
      <p>{c("solved")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function RustTrick() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.rust.sweet.trick")}</p>
      <p>{t("experiments.rust.sweet.tin")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TafelChart />
        <figcaption className="text-center text-caption text-muted">{t("experiments.rust.trick.caption")}</figcaption>
      </figure>
    </>
  );
}
