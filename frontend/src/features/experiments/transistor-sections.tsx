/**
 * The text below the transistor's play: `TransistorModel`, `TransistorComputed`, `TransistorTrick`.
 *
 * Apart from `transistor-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `transistor-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { SeepChart } from "./transistor-views";

/** Every symbol of the page's formulas, its unit; its meaning is `experiments.transistor.symbols.<key>`. */
const SYMBOLS = {
  I: { tex: "I", unit: "A" },
  K: { tex: "K", unit: "A/V²" },
  VGS: { tex: "V_{GS}", unit: "V" },
  VT: { tex: "V_T", unit: "V" },
  VDS: { tex: "V_{DS}", unit: "V" },
  V: { tex: "V(y)", unit: "V" },
  y: { tex: "y", unit: "m" },
  L: { tex: "L", unit: "m" },
  U: { tex: "U", unit: "V" },
  R: { tex: "R", unit: "Ω" },
  Vin: { tex: String.raw`V_\mathrm{in}`, unit: "V" },
  Vout: { tex: String.raw`V_\mathrm{out}`, unit: "V" },
  a: { tex: "a", unit: "V" },
  b: { tex: "b", unit: "V" },
  E: { tex: "E", unit: "J" },
  C: { tex: "C", unit: "F" },
  IT: { tex: "I_T", unit: "A" },
  S: { tex: "S", unit: "V" },
  k: { tex: "k", unit: "J/K" },
  T: { tex: "T", unit: "K" },
  q: { tex: "q", unit: "C" },
} as const;
type SymbolKey = keyof typeof SYMBOLS;

/** One formula, its sentence, and every symbol in it with its meaning and unit. */
function Formula({ tex, reads, symbols }: { tex: string; reads: string; symbols: readonly SymbolKey[] }) {
  const { t } = useTranslation();
  return (
    <Equation
      tex={tex}
      reads={t(`experiments.transistor.${reads}`)}
      symbols={symbols.map((key) => ({ ...SYMBOLS[key], meaning: t(`experiments.transistor.symbols.${key}`) }))}
    />
  );
}

export function TransistorModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.transistor.model.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Formula
        tex={String.raw`I\,\mathrm{d}y = K\,L\,\big(V_{GS} - V_T - V(y)\big)\,\mathrm{d}V`}
        reads="model.piece"
        symbols={["I", "y", "K", "L", "VGS", "VT", "V"]}
      />
      <Formula
        tex={String.raw`I = \begin{cases} 0 & V_{GS} \le V_T \\ K\left((V_{GS} - V_T)\,V_{DS} - \tfrac{1}{2}V_{DS}^2\right) & V_{DS} < V_{GS} - V_T \\ \tfrac{1}{2}K\,(V_{GS} - V_T)^2 & V_{DS} \ge V_{GS} - V_T \end{cases}`}
        reads="model.law"
        symbols={["I", "K", "VGS", "VT", "VDS"]}
      />
      <p>{m("part")}</p>
      <Formula tex={String.raw`I = \frac{U - V_{DS}}{R}`} reads="model.lamp" symbols={["I", "U", "VDS", "R"]} />
      <p>{m("lamp_numbers")}</p>
      <p>{m("heat")}</p>
      <p>{m("pair_intro")}</p>
      <Formula
        tex={String.raw`\begin{gathered} V_\mathrm{out} = U - b + \sqrt{b^2 - a^2}, \qquad V_\mathrm{in} < \tfrac{1}{2}U \\ a = V_\mathrm{in} - V_T, \qquad b = U - V_\mathrm{in} - V_T \end{gathered}`}
        reads="model.pair"
        symbols={["Vout", "Vin", "U", "VT", "a", "b"]}
      />
      <p>{m("pair_numbers")}</p>
      <Formula tex={String.raw`E = C\,U^2`} reads="model.energy" symbols={["E", "C", "U"]} />
      <p>{m("energy_numbers")}</p>
      <p>
        {m("nand")} <TextLink href={exhibitEntry("adder").path}>{t("experiments.exhibits.adder.title")}</TextLink>
      </p>
    </>
  );
}

export function TransistorComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.transistor.computed.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Formula
        tex={String.raw`\big(V_{GS} - V_T - V(y)\big)^2 = (V_{GS} - V_T)^2 - \frac{y}{L}\left[(V_{GS} - V_T)^2 - (V_{GS} - V_T - V_{DS})^2\right]`}
        reads="computed.depth"
        symbols={["VGS", "VT", "V", "y", "L", "VDS"]}
      />
      <p>{c("solved")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function TransistorTrick() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.transistor.sweet.${key}`);
  return (
    <>
      <p>{s("trick")}</p>
      <p>{s("numbers")}</p>
      <p>{s("seep_intro")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <SeepChart />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.transistor.trick.caption")}
        </figcaption>
      </figure>
      <Formula
        tex={String.raw`\frac{I}{I_T} = 10^{-(V_T - V_{GS})/S}, \qquad S = \ln 10 \cdot \frac{k T}{q}`}
        reads="sweet.seep"
        symbols={["I", "IT", "VT", "VGS", "S", "k", "T", "q"]}
      />
      <p>{s("seep_numbers")}</p>
      <p>{s("history")}</p>
    </>
  );
}
