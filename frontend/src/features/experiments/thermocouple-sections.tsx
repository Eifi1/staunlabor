/**
 * The text below the play of the two wires that measure a glow: `ThermocoupleModel`, `ThermocoupleComputed`,
 * `ThermocoupleTrick`.
 *
 * Apart from `thermocouple-page.tsx` from the first line (the size limits): the page holds the state and the play,
 * `thermocouple-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./thermocouple-views";

export function ThermocoupleModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.thermocouple.model.${key}`);
  const s = (key: string) => t(`experiments.thermocouple.symbols.${key}`);
  const ends = [
    { tex: "T_h", meaning: s("Th"), unit: "°C" },
    { tex: "T_k", meaning: s("Tk"), unit: "°C" },
  ];
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`V = \int_{T_k}^{T_h} (S_+ - S_-)\,dT`}
        reads={m("along")}
        symbols={[
          { tex: "V", meaning: s("V"), unit: "V" },
          { tex: "S_+", meaning: s("Splus"), unit: "V/K" },
          { tex: "S_-", meaning: s("Sminus"), unit: "V/K" },
          ...ends,
        ]}
      />
      <Equation
        tex={String.raw`V = E(T_h) - E(T_k)`}
        reads={m("difference")}
        symbols={[{ tex: "V", meaning: s("V"), unit: "mV" }, { tex: "E", meaning: s("E"), unit: "mV" }, ...ends]}
      />
      <Equation
        tex={String.raw`E(T_h) = V + E(T_k)`}
        reads={m("reading")}
        symbols={[{ tex: "E", meaning: s("E"), unit: "mV" }, { tex: "V", meaning: s("V"), unit: "mV" }, ...ends]}
      />
      <p>{m("numbers")}</p>
      <p>{m("flame")}</p>
    </>
  );
}

export function ThermocoupleComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.thermocouple.computed.${key}`);
  const s = (key: string) => t(`experiments.thermocouple.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`\begin{aligned} E(T) &= \sum_{i=0}^{9} c_i\,T^i \\ &\quad + a_0\,e^{a_1 (T - a_2)^2} \end{aligned}`}
        reads={c("table")}
        symbols={[
          { tex: "E", meaning: s("E"), unit: "mV" },
          { tex: "T", meaning: s("T"), unit: "°C" },
          { tex: "c_i", meaning: s("ci"), unit: "mV/°Cⁱ" },
          { tex: "a_0", meaning: s("a0"), unit: "mV" },
          { tex: "a_1", meaning: s("a1"), unit: "1/°C²" },
          { tex: "a_2", meaning: s("a2"), unit: "°C" },
        ]}
      />
      <Equation
        tex={String.raw`S = S_+ - S_- = \frac{dE}{dT}`}
        reads={c("slope")}
        symbols={[
          { tex: "S", meaning: s("S"), unit: "µV/K" },
          { tex: "S_+", meaning: s("Splus"), unit: "µV/K" },
          { tex: "S_-", meaning: s("Sminus"), unit: "µV/K" },
          { tex: "E", meaning: s("E"), unit: "µV" },
          { tex: "T", meaning: s("T"), unit: "°C" },
        ]}
      />
      <p>{c("backwards")}</p>
      <p>{c("real")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function ThermocoupleTrick() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.thermocouple.sweet.${key}`);
  return (
    <>
      <p>{s("trick")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickView />
        <figcaption className="text-center text-caption text-muted">{s("caption")}</figcaption>
      </figure>
      <p>{s("degrees")}</p>
      <p>{s("myth")}</p>
    </>
  );
}
