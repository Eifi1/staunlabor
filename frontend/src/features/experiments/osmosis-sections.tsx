/**
 * The text below the egg's play: `OsmosisModel`, `OsmosisComputed`, `OsmosisTrick`.
 *
 * Apart from `osmosis-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `osmosis-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./osmosis-views";

/** The pressure, and the flow it drives. */
function PressureEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.osmosis.model.${key}`);
  const s = (key: string) => t(`experiments.osmosis.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`\Pi = c\,R\,T, \qquad c = i\,\frac{m}{M}`}
        reads={m("pressure")}
        symbols={[
          { tex: String.raw`\Pi`, meaning: s("Pi"), unit: "bar" },
          { tex: "c", meaning: s("c"), unit: "mol/L" },
          { tex: "R", meaning: s("R"), unit: "L·bar/(mol·K)" },
          { tex: "T", meaning: s("T"), unit: "K" },
          { tex: "i", meaning: s("i") },
          { tex: "m", meaning: s("m"), unit: "g/L" },
          { tex: "M", meaning: s("M"), unit: "g/mol" },
        ]}
      />
      <p>{m("pressure_numbers")}</p>
      <Equation
        tex={String.raw`\frac{\mathrm{d}v}{\mathrm{d}t} = \kappa \left( c_\mathrm{i} - c_\mathrm{a} - \frac{P}{R\,T} \right), \qquad c_\mathrm{i} = \frac{n}{v - b}`}
        reads={m("flow")}
        symbols={[
          { tex: "v", meaning: s("v") },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: String.raw`\kappa`, meaning: s("kappa"), unit: "L/(mol·s)" },
          { tex: String.raw`c_\mathrm{i}`, meaning: s("ci"), unit: "mol/L" },
          { tex: String.raw`c_\mathrm{a}`, meaning: s("ca"), unit: "mol/L" },
          { tex: "P", meaning: s("P"), unit: "bar" },
          { tex: "n", meaning: s("n"), unit: "mol/L" },
          { tex: "b", meaning: s("b") },
        ]}
      />
      <p>{m("why")}</p>
    </>
  );
}

/** Where the water comes to rest, without a wall and with one. */
function RestEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.osmosis.model.${key}`);
  const s = (key: string) => t(`experiments.osmosis.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`v_\infty = b + \frac{n}{c_\mathrm{a}}`}
        reads={m("rest")}
        symbols={[
          { tex: String.raw`v_\infty`, meaning: s("vend") },
          { tex: "b", meaning: s("b") },
          { tex: "n", meaning: s("n"), unit: "mol/L" },
          { tex: String.raw`c_\mathrm{a}`, meaning: s("ca"), unit: "mol/L" },
        ]}
      />
      <p>{m("egg_numbers")}</p>
      <p>{m("red_numbers")}</p>
      <Equation
        tex={String.raw`\begin{gathered} P = \varepsilon\,(v - 1) \quad (v > 1) \\ c_\mathrm{i}\,R\,T = c_\mathrm{a}\,R\,T + P \end{gathered}`}
        reads={m("wall")}
        symbols={[
          { tex: "P", meaning: s("P"), unit: "bar" },
          { tex: String.raw`\varepsilon`, meaning: s("eps"), unit: "bar" },
          { tex: "v", meaning: s("v") },
          { tex: String.raw`c_\mathrm{i}`, meaning: s("ci"), unit: "mol/L" },
          { tex: String.raw`c_\mathrm{a}`, meaning: s("ca"), unit: "mol/L" },
        ]}
      />
      <p>{m("leaf_numbers")}</p>
      <p>{m("reverse")}</p>
    </>
  );
}

export function OsmosisModel() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.osmosis.model.intro")}</p>
      <PressureEquations />
      <RestEquations />
    </>
  );
}

export function OsmosisComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.osmosis.computed.${key}`);
  const s = (key: string) => t(`experiments.osmosis.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\begin{gathered} v - v_\infty \propto 2^{-t/t_{1/2}} \\ \frac{\ln 2}{t_{1/2}} = \kappa \left( \frac{n}{(v_\infty - b)^2} + \frac{\varepsilon}{R\,T} \right) \end{gathered}`}
        reads={c("half")}
        symbols={[
          { tex: String.raw`t_{1/2}`, meaning: s("half"), unit: "s" },
          { tex: String.raw`\kappa`, meaning: s("kappa"), unit: "L/(mol·s)" },
          { tex: String.raw`\varepsilon`, meaning: s("eps"), unit: "bar" },
          { tex: String.raw`v_\infty`, meaning: s("vend") },
        ]}
      />
      <p>{c("pace")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function OsmosisTrick() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.osmosis.sweet.salad")}</p>
      <p>{t("experiments.osmosis.sweet.count")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickView />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.osmosis.trick.caption")}
        </figcaption>
      </figure>
      <p>{t("experiments.osmosis.sweet.dressing")}</p>
    </>
  );
}
