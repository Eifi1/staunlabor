/**
 * The text below the blood buffer's play: `BufferModel`, `BufferComputed`, `BufferTrick`.
 *
 * Apart from `buffer-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `buffer-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./buffer-views";

/** Every symbol of the page's formulas, its unit; its meaning is `experiments.buffer.symbols.<key>`. */
const SYMBOLS = {
  pH: { tex: String.raw`\mathrm{pH}` },
  B: { tex: String.raw`[\mathrm{HCO_3^-}]`, unit: "mmol/L" },
  C: { tex: String.raw`[\mathrm{CO_2}]`, unit: "mmol/L" },
  s: { tex: "s", unit: "mmol/(L·mmHg)" },
  p: { tex: "p", unit: "mmHg" },
  p0: { tex: "p_0", unit: "mmHg" },
  c0: { tex: "c_0", unit: "mmol/L" },
  a: { tex: "a", unit: "mmol/L" },
  beta: { tex: String.raw`\beta`, unit: "mmol/L" },
  T: { tex: "T", unit: "mmol/L" },
  K: { tex: "K", unit: "mol/L" },
  h: { tex: "h", unit: "mol/L" },
  Kw: { tex: "K_w", unit: "(mol/L)²" },
} as const;
type SymbolKey = keyof typeof SYMBOLS;

/** One formula, its sentence, and every symbol in it with its meaning and unit. */
function Formula({ tex, reads, symbols }: { tex: string; reads: string; symbols: readonly SymbolKey[] }) {
  const { t } = useTranslation();
  return (
    <Equation
      tex={tex}
      reads={t(`experiments.buffer.${reads}`)}
      symbols={symbols.map((key) => ({ ...SYMBOLS[key], meaning: t(`experiments.buffer.symbols.${key}`) }))}
    />
  );
}

export function BufferModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.buffer.model.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Formula
        tex={String.raw`\begin{gathered} \mathrm{pH} = 6.1 + \log_{10} \frac{[\mathrm{HCO_3^-}]}{[\mathrm{CO_2}]} \\ [\mathrm{CO_2}] = s\,p \end{gathered}`}
        reads="model.ph"
        symbols={["pH", "B", "C", "s", "p"]}
      />
      <p>{m("ph_numbers")}</p>
      <Formula
        tex={String.raw`\mathrm{pH} = 6.1 + \log_{10} \frac{c_0 - a}{s\,p_0 + a}`}
        reads="model.lid"
        symbols={["pH", "c0", "a", "s", "p0"]}
      />
      <p>{m("lid_numbers")}</p>
      <Formula
        tex={String.raw`\mathrm{pH} = 6.1 + \log_{10} \frac{c_0 - a}{s\,p}`}
        reads="model.lungs"
        symbols={["pH", "c0", "a", "s", "p"]}
      />
      <p>{m("lungs_numbers")}</p>
      <Formula
        tex={String.raw`\begin{gathered} \beta_1 = \ln 10 \cdot \frac{T K h}{(K + h)^2} \\ \beta_2 = \ln 10 \cdot (c_0 - a) \end{gathered}`}
        reads="model.capacity"
        symbols={["beta", "T", "K", "h", "c0", "a"]}
      />
      <p>{m("capacity_numbers")}</p>
      <p>{m("sprint")}</p>
      <p>{m("proteins")}</p>
    </>
  );
}

export function BufferComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.buffer.computed.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Formula
        tex={String.raw`\begin{gathered} c_0 - a + h = [\mathrm{HCO_3^-}] + \frac{K_w}{h} \\ [\mathrm{HCO_3^-}]_1 = \frac{T K}{K + h} \\ [\mathrm{HCO_3^-}]_2 = \frac{K s\,p}{h} \end{gathered}`}
        reads="computed.charges"
        symbols={["c0", "a", "h", "B", "Kw", "T", "K", "s", "p"]}
      />
      <p>{c("solved")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function BufferTrick() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.buffer.sweet.trick")}</p>
      <p>{t("experiments.buffer.sweet.numbers")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickView />
        <figcaption className="text-center text-caption text-muted">{t("experiments.buffer.trick.caption")}</figcaption>
      </figure>
      <p>{t("experiments.buffer.sweet.body")}</p>
    </>
  );
}
