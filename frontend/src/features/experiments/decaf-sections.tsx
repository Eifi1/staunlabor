/**
 * The text below the play of coffee without caffeine: `DecafModel`, `DecafComputed`, `DecafTrick`.
 *
 * Apart from `decaf-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `decaf-views.tsx` the drawings.
 */

import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { DissolveChart, PressureChart, WashView } from "./decaf-views";
import { exhibitEntry, type Exhibit } from "./exhibits";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.decaf.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.decaf.${key}`), symbol };
}

/** A sentence and the exhibit it leads to. */
function Linked({ text, to }: { text: string; to: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(to).path}>{t(`experiments.exhibits.${to}.title`)}</TextLink>
    </p>
  );
}

function Drawn({ children, caption }: { children: ReactNode; caption: string }) {
  return (
    <figure className="mx-auto w-full max-w-xl space-y-1">
      {children}
      <figcaption className="text-center text-caption text-muted">{caption}</figcaption>
    </figure>
  );
}

export function DecafTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.dense")}</p>
      <Drawn caption={p("chart.pressure_caption")}>
        <PressureChart />
      </Drawn>
      <p>{p("sweet.taste")}</p>
      <Drawn caption={p("chart.wash_caption")}>
        <WashView />
      </Drawn>
      <p>{p("sweet.full")}</p>
    </>
  );
}

export function DecafModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <p>{p("model.critical")}</p>
      <Linked text={p("model.to_condensing")} to="condensing" />
      <Equation
        tex={String.raw`\frac{c}{c_0} = \left(\frac{\rho}{\rho_0}\right)^{4.41}`}
        reads={p("model.power")}
        symbols={[
          symbol("c", "c", "g/kg"),
          symbol("c_0", "c0", "g/kg"),
          symbol(String.raw`\rho`, "rho", "kg/m³"),
          symbol(String.raw`\rho_0`, "rho0", "kg/m³"),
        ]}
      />
      <Drawn caption={p("chart.dissolve_caption")}>
        <DissolveChart />
      </Drawn>
      <p>{p("model.beans")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \frac{\mathrm{d}m}{\mathrm{d}t} = -\eta\,K\,q\,m \\ T_{1/2} = \frac{\ln 2}{\eta\,K\,q} \end{gathered}`}
        reads={p("model.halves")}
        symbols={[
          symbol("m", "m", "g"),
          symbol("t", "t", "h"),
          symbol(String.raw`\eta`, "eta"),
          symbol("K", "K"),
          symbol("q", "q", "1/h"),
          symbol("T_{1/2}", "half", "h"),
        ]}
      />
      <p>{p("model.counter")}</p>
      <Linked text={p("model.to_counter")} to="countercurrent" />
      <p>{p("model.charcoal")}</p>
      <Linked text={p("model.to_charcoal")} to="activecarbon" />
    </>
  );
}

export function DecafComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`\begin{aligned} p &= \frac{R T}{v - b} \\ &\quad - \frac{a(T)}{v^2 + 2 b v - b^2} \end{aligned}`}
        reads={p("computed.state")}
        symbols={[
          symbol("p", "p", "Pa"),
          symbol("T", "T", "K"),
          symbol("v", "v", "m³/mol"),
          symbol("R", "R", "J/(mol·K)"),
          symbol("a(T)", "a", "Pa·m⁶/mol²"),
          symbol("b", "b", "m³/mol"),
        ]}
      />
      <p>{p("computed.assumed")}</p>
      <p>{p("computed.scatter")}</p>
      <p>{p("computed.patent")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}
