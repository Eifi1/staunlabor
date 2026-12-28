/**
 * The text below the play of the lamp in which wax rises and sinks: `LavalampModel`, `LavalampComputed`, `LavalampTrick`.
 *
 * Apart from `lavalamp-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `lavalamp-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.lavalamp.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.lavalamp.${key}`), symbol };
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

const RHO = String.raw`\varrho`;
const RHO_W = String.raw`\varrho_{\mathrm{w}}`;
const TAU = String.raw`\tau`;
const T_W = String.raw`T_{\mathrm{w}}`;

export function LavalampModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.expands")}</p>
      <p>{p("model.even")}</p>
      <Equation
        tex={String.raw`F = (${RHO_W} - ${RHO})\,V g`}
        reads={p("model.push")}
        symbols={[
          symbol("F", "F", "N"),
          symbol(RHO_W, "rhoW", "kg/m³"),
          symbol(RHO, "rho", "kg/m³"),
          symbol("V", "V", "m³"),
          symbol("g", "g", "m/s²"),
        ]}
      />
      <p>{p("model.round")}</p>
      <Equation
        tex={String.raw`\frac{dT}{dt} = \frac{${T_W} - T}{${TAU}}`}
        reads={p("model.warms")}
        symbols={[symbol("T", "T", "°C"), symbol(T_W, "Tw", "°C"), symbol("t", "t", "s"), symbol(TAU, "tau", "s")]}
      />
      <p>{p("model.waits")}</p>
    </>
  );
}

export function LavalampComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.stuff")}</p>
      <Equation
        tex={String.raw`\frac{1}{${RHO}} = \frac{1 - h}{${RHO}_{\mathrm{l}}} + \frac{h}{${RHO}_{\mathrm{s}}}`}
        reads={p("computed.mix")}
        symbols={[
          symbol(RHO, "rho", "kg/m³"),
          symbol("h", "h"),
          symbol(String.raw`${RHO}_{\mathrm{l}}`, "rhoL", "kg/m³"),
          symbol(String.raw`${RHO}_{\mathrm{s}}`, "rhoS", "kg/m³"),
        ]}
      />
      <Equation
        tex={String.raw`${TAU} = \frac{${RHO} c R}{3}\left(\frac{1}{\alpha} + \frac{R}{5\lambda}\right)`}
        reads={p("computed.lag")}
        symbols={[
          symbol(TAU, "tau", "s"),
          symbol(RHO, "rho", "kg/m³"),
          symbol("c", "c", "J/(kg·K)"),
          symbol("R", "R", "m"),
          symbol(String.raw`\alpha`, "alpha", "W/(m²·K)"),
          symbol(String.raw`\lambda`, "lambda", "W/(m·K)"),
        ]}
      />
      <Equation
        tex={String.raw`\left(${RHO} + \tfrac{1}{2}${RHO_W}\right) V \frac{dv}{dt} = F - W`}
        reads={p("computed.moves")}
        symbols={[
          symbol(RHO, "rho", "kg/m³"),
          symbol(RHO_W, "rhoW", "kg/m³"),
          symbol("V", "V", "m³"),
          symbol("v", "v", "m/s"),
          symbol("t", "t", "s"),
          symbol("F", "F", "N"),
          symbol("W", "W", "N"),
        ]}
      />
      <p>{p("computed.numbers")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function LavalampTrick() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("sweet.difference")}</p>
      <p>{p("sweet.recipe")}</p>
      <p>{p("sweet.over")}</p>
      <Equation
        tex={String.raw`t = ${TAU}\,\ln\frac{${T_W} - T_1}{${T_W} - T_2}`}
        reads={p("sweet.wait")}
        symbols={[
          symbol("t", "tWait", "s"),
          symbol(TAU, "tau", "s"),
          symbol(T_W, "Tw", "°C"),
          symbol("T_1", "T1", "°C"),
          symbol("T_2", "T2", "°C"),
        ]}
      />
      <p>{p("sweet.real")}</p>
      <Linked text={p("sweet.link_convection")} exhibit="convection" />
      <Linked text={p("sweet.link_lake")} exhibit="lakefreeze" />
    </>
  );
}
