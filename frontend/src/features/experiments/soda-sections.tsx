/**
 * The text below the bottle's play: `SodaModel`, `SodaComputed`, `SodaTrick`.
 *
 * Apart from `soda-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `soda-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./soda-views";

/** What holds the gas in the drink, and what a bubble needs. */
export function SodaModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.soda.model.${key}`);
  const s = (key: string) => t(`experiments.soda.symbols.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`c = M\,k(T)\,p`}
        reads={m("henry")}
        symbols={[
          { tex: "c", meaning: s("c"), unit: "g/L" },
          { tex: "M", meaning: s("M"), unit: "g/mol" },
          { tex: "k", meaning: s("k"), unit: "mol/(L·bar)" },
          { tex: "T", meaning: s("T"), unit: "K" },
          { tex: "p", meaning: s("p"), unit: "bar" },
        ]}
      />
      <p>{m("henry_numbers")}</p>
      <Equation
        tex={String.raw`r_\mathrm{k} = \frac{2\,\gamma}{\dfrac{c}{M\,k} - p_0}`}
        reads={m("germ")}
        symbols={[
          { tex: String.raw`r_\mathrm{k}`, meaning: s("rk"), unit: "m" },
          { tex: String.raw`\gamma`, meaning: s("gamma"), unit: "N/m" },
          { tex: "c", meaning: s("c"), unit: "g/L" },
          { tex: "M", meaning: s("M"), unit: "g/mol" },
          { tex: "k", meaning: s("k"), unit: "mol/(L·bar)" },
          { tex: "p_0", meaning: s("p0"), unit: "Pa" },
        ]}
      />
      <p>{m("germ_numbers")}</p>
      <Equation
        tex={String.raw`c^{*} = M\,k \left( p_0 + \frac{2\,\gamma}{r} \right)`}
        reads={m("stop")}
        symbols={[
          { tex: "c^{*}", meaning: s("cs"), unit: "g/L" },
          { tex: "r", meaning: s("r"), unit: "m" },
          { tex: String.raw`\gamma`, meaning: s("gamma"), unit: "N/m" },
          { tex: "p_0", meaning: s("p0"), unit: "Pa" },
          { tex: "M", meaning: s("M"), unit: "g/mol" },
          { tex: "k", meaning: s("k"), unit: "mol/(L·bar)" },
        ]}
      />
      <p>{m("stop_numbers")}</p>
      <p>{m("nyos")}</p>
    </>
  );
}

export function SodaComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.soda.computed.${key}`);
  const s = (key: string) => t(`experiments.soda.symbols.${key}`);
  return (
    <>
      <p>{c("shut")}</p>
      <Equation
        tex={String.raw`p = \frac{n / V}{k + \dfrac{V_\mathrm{H}}{V\,R\,T}}`}
        reads={c("sealed")}
        symbols={[
          { tex: "p", meaning: s("p"), unit: "bar" },
          { tex: "n", meaning: s("n"), unit: "mol" },
          { tex: "V", meaning: s("V"), unit: "L" },
          { tex: String.raw`V_\mathrm{H}`, meaning: s("VH"), unit: "L" },
          { tex: "k", meaning: s("k"), unit: "mol/(L·bar)" },
          { tex: "R", meaning: s("R"), unit: "L·bar/(mol·K)" },
          { tex: "T", meaning: s("T"), unit: "K" },
        ]}
      />
      <p>{c("half")}</p>
      <Equation
        tex={String.raw`\frac{\mathrm{d}c}{\mathrm{d}t} = -k_\mathrm{b}\,(c - c^{*}) - k_\mathrm{s}\,(c - c_\mathrm{a})`}
        reads={c("way_out")}
        symbols={[
          { tex: "c", meaning: s("c"), unit: "g/L" },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: String.raw`k_\mathrm{b}`, meaning: s("kb"), unit: "1/s" },
          { tex: "c^{*}", meaning: s("cs"), unit: "g/L" },
          { tex: String.raw`k_\mathrm{s}`, meaning: s("ks"), unit: "1/s" },
          { tex: String.raw`c_\mathrm{a}`, meaning: s("ca"), unit: "g/L" },
        ]}
      />
      <p>{c("pace")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function SodaTrick() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.soda.sweet.where")}</p>
      <p>{t("experiments.soda.sweet.pressure")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickView />
        <figcaption className="text-center text-caption text-muted">{t("experiments.soda.trick.caption")}</figcaption>
      </figure>
      <p>{t("experiments.soda.sweet.germ")}</p>
    </>
  );
}
