/**
 * The text below the play of hot and cold water in a freezer: `MpembaModel`, `MpembaComputed`, `MpembaTrick`.
 *
 * Apart from `mpemba-page.tsx` (the size limits): the page holds the state and the play, `mpemba-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { StartChart } from "./mpemba-views";
import type { Setup } from "./simulate/mpemba";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.mpemba.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.mpemba.${key}`), symbol };
}

/** A sentence and the exhibit it leads to. */
function Linked({ text, exhibit }: { text: string; exhibit: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  );
}

export function MpembaModel() {
  const { p, symbol } = useWords();
  const temperature = symbol("T", "T", "°C");
  const air = symbol("T_L", "TL", "°C");
  const gone = symbol(String.raw`\dot m`, "mdot", "kg/s");
  const mass = symbol("m", "m", "kg");
  const heat = symbol("c", "c", "J/(kg·K)");
  const fusion = symbol("L", "L", "J/kg");
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned} \dot Q &= G\,(T - T_L) + L_v\,\dot m \\ m c\,\frac{\mathrm{d}T}{\mathrm{d}t} &= -\dot Q \end{aligned}`}
        reads={p("model.cooling")}
        symbols={[
          symbol(String.raw`\dot Q`, "Q", "W"),
          symbol("G", "G", "W/K"),
          temperature,
          air,
          symbol("L_v", "Lv", "J/kg"),
          gone,
          mass,
          heat,
          symbol("t", "t", "s"),
        ]}
      />
      <Equation
        tex={String.raw`\dot m = \beta A\,\big(\rho(T) - \rho(T_L)\big)`}
        reads={p("model.evaporation")}
        symbols={[
          gone,
          symbol(String.raw`\beta`, "beta", "m/s"),
          symbol("A", "A", "m²"),
          symbol(String.raw`\rho`, "rho", "kg/m³"),
        ]}
      />
      <p>{p("model.chance")}</p>
      <Equation
        tex={String.raw`x = \frac{c\,\Delta T}{L}`}
        reads={p("model.first")}
        symbols={[symbol("x", "x"), heat, symbol(String.raw`\Delta T`, "dT", "K"), fusion]}
      />
      <Equation
        tex={String.raw`t_e = \frac{m\,(1 - x)}{\dot Q_0/L + \dot m_0}`}
        reads={p("model.solid")}
        symbols={[
          symbol("t_e", "te", "s"),
          mass,
          symbol("x", "x"),
          symbol(String.raw`\dot Q_0`, "Q0", "W"),
          fusion,
          symbol(String.raw`\dot m_0`, "m0", "kg/s"),
        ]}
      />
      <p>{p("model.measured")}</p>
      <p>{p("model.left_out")}</p>
    </>
  );
}

export function MpembaComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`\begin{aligned} y &= \ln(T - T_L) \\ \mathrm{d}t &= -\frac{m c\,(T - T_L)}{\dot Q}\,\mathrm{d}y \end{aligned}`}
        reads={p("computed.steps")}
        symbols={[
          symbol("y", "y"),
          symbol("T", "T", "°C"),
          symbol("T_L", "TL", "°C"),
          symbol("t", "t", "s"),
          symbol("m", "m", "kg"),
          symbol("c", "c", "J/(kg·K)"),
          symbol(String.raw`\dot Q`, "Q", "W"),
        ]}
      />
      <p>{p("computed.draws")}</p>
    </>
  );
}

export function MpembaTrick({ setup }: { setup: Setup | null }) {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <p>{p("sweet.water")}</p>
      {setup && (
        <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
          <StartChart setup={setup} />
          <figcaption className="text-center text-caption text-muted">{p("start.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.history")}</p>
      <p>{p("sweet.open")}</p>
      <Linked text={p("sweet.supercooling")} exhibit="supercooling" />
      <Linked text={p("sweet.coffee")} exhibit="coffee" />
    </>
  );
}
