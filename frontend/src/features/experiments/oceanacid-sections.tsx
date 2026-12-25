/**
 * The text below the play of the sea that turns more acidic: `OceanacidModel`, `OceanacidComputed`,
 * `OceanacidTrick`.
 *
 * `oceanacid-page.tsx` holds the state and the play, `oceanacid-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { ShareChart } from "./oceanacid-views";
import type { Sea } from "./simulate/oceanacid";

/** Every symbol of the page's formulas, its unit; its meaning is `experiments.oceanacid.symbols.<key>`. */
const SYMBOLS = {
  CO2: { tex: String.raw`\mathrm{CO_2^*}` },
  HCO3: { tex: String.raw`\mathrm{HCO_3^-}` },
  CO3: { tex: String.raw`\mathrm{CO_3^{2-}}` },
  H: { tex: String.raw`\mathrm{H^+}` },
  OH: { tex: String.raw`\mathrm{OH^-}` },
  borate: { tex: String.raw`\mathrm{B(OH)_4^-}` },
  Ca: { tex: String.raw`\mathrm{Ca^{2+}}` },
  water: { tex: String.raw`\mathrm{H_2O}` },
  brackets: { tex: String.raw`[\;]`, unit: "mol/kg" },
  p: { tex: "p", unit: "atm" },
  K0: { tex: "K_0", unit: "mol/(kg·atm)" },
  K12: { tex: "K_1, K_2", unit: "mol/kg" },
  A: { tex: "A", unit: "mol/kg" },
  Ac: { tex: String.raw`A_\mathrm{C}`, unit: "mol/kg" },
  Omega: { tex: String.raw`\Omega` },
  Ksp: { tex: String.raw`K_\mathrm{sp}`, unit: "(mol/kg)²" },
} as const;
type SymbolKey = keyof typeof SYMBOLS;

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.oceanacid.${part}.${key}`);
}

/** One formula, its sentence, and every symbol in it with its meaning and unit. */
function Formula({ tex, reads, symbols }: { tex: string; reads: string; symbols: readonly SymbolKey[] }) {
  const s = useWords("symbols");
  return <Equation tex={tex} reads={reads} symbols={symbols.map((key) => ({ ...SYMBOLS[key], meaning: s(key) }))} />;
}

/** A paragraph that ends in a link to another exhibit. */
function Linked({ text, exhibit }: { text: string; exhibit: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  );
}

export function OceanacidModel() {
  const m = useWords("model");
  return (
    <>
      <p>{m("intro")}</p>
      <Formula
        tex={String.raw`[\mathrm{CO_2^*}] = K_0\,p`}
        reads={m("dissolves")}
        symbols={["CO2", "K0", "p", "brackets"]}
      />
      <Formula
        tex={String.raw`\begin{aligned} K_1 &= \frac{[\mathrm{H^+}]\,[\mathrm{HCO_3^-}]}{[\mathrm{CO_2^*}]} \\ K_2 &= \frac{[\mathrm{H^+}]\,[\mathrm{CO_3^{2-}}]}{[\mathrm{HCO_3^-}]} \end{aligned}`}
        reads={m("splits")}
        symbols={["H", "HCO3", "CO3", "CO2", "K12"]}
      />
      <Formula
        tex={String.raw`\begin{aligned} A &= [\mathrm{HCO_3^-}] + 2\,[\mathrm{CO_3^{2-}}] \\ &\quad + [\mathrm{B(OH)_4^-}] + [\mathrm{OH^-}] - [\mathrm{H^+}] \end{aligned}`}
        reads={m("charge")}
        symbols={["A", "HCO3", "CO3", "borate", "OH", "H"]}
      />
      <p>{m("numbers")}</p>
      <Formula
        tex={String.raw`\Omega = \frac{[\mathrm{Ca^{2+}}]\,[\mathrm{CO_3^{2-}}]}{K_\mathrm{sp}}`}
        reads={m("saturation")}
        symbols={["Omega", "Ca", "CO3", "Ksp"]}
      />
      <p>{m("cold")}</p>
      <p>{m("future")}</p>
      <p>{m("alive")}</p>
      <Linked text={m("soda")} exhibit="soda" />
      <Linked text={m("limescale")} exhibit="limescale" />
      <Linked text={m("buffer")} exhibit="buffer" />
    </>
  );
}

export function OceanacidComputed() {
  const c = useWords("computed");
  return (
    <>
      <p>{c("system")}</p>
      <Formula
        tex={String.raw`\begin{aligned} A_\mathrm{C} &= A - [\mathrm{B(OH)_4^-}] \\ &\quad - [\mathrm{OH^-}] + [\mathrm{H^+}] \\ K_0\,p &= \frac{A_\mathrm{C}\,[\mathrm{H^+}]^2}{K_1\left([\mathrm{H^+}] + 2K_2\right)} \end{aligned}`}
        reads={c("solve")}
        symbols={["Ac", "A", "borate", "OH", "H", "K0", "p", "K12"]}
      />
      <p>{c("left_out")}</p>
    </>
  );
}

export function OceanacidTrick({ sea }: { sea: Sea }) {
  const { t } = useTranslation();
  const s = useWords("sweet");
  return (
    <>
      <p>{s("trick")}</p>
      <Formula
        tex={String.raw`\mathrm{CO_2^* + CO_3^{2-} + H_2O \;\rightleftharpoons\; 2\,HCO_3^-}`}
        reads={s("swap")}
        symbols={["CO2", "CO3", "water", "HCO3"]}
      />
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <ShareChart sea={sea} />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.oceanacid.share.caption")}
        </figcaption>
      </figure>
      <p>{s("why")}</p>
    </>
  );
}
