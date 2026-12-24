/**
 * The text below the fuel cell's play: `FuelcellModel`, `FuelcellComputed`, `FuelcellTrick`.
 *
 * Apart from `fuelcell-page.tsx` from the first line (the size limits, Marcel, 2026-12-11):
 * the page holds the state and the play, `fuelcell-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { SplitView, WaysView } from "./fuelcell-views";
import { figures, type Setup } from "./simulate/fuelcell";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.fuelcell.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.fuelcell.${key}`), symbol };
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

/** The two halves of the burning, and the most work there is in it. */
function EnergyEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned} \mathrm{H_2} &\rightarrow 2\,\mathrm{H^+} + 2\,\mathrm{e^-} \\ \tfrac{1}{2}\,\mathrm{O_2} + 2\,\mathrm{H^+} + 2\,\mathrm{e^-} &\rightarrow \mathrm{H_2O} \end{aligned}`}
        reads={p("model.halves")}
        symbols={[
          symbol(String.raw`\mathrm{H_2}`, "H2"),
          symbol(String.raw`\mathrm{O_2}`, "O2"),
          symbol(String.raw`\mathrm{H^+}`, "Hplus"),
          symbol(String.raw`\mathrm{e^-}`, "e"),
          symbol(String.raw`\mathrm{H_2O}`, "H2O"),
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} E = \frac{\Delta G}{2F} = 1.23\ \mathrm{V} \\[4pt] \frac{\Delta G}{\Delta H} = \frac{237\ \mathrm{kJ}}{286\ \mathrm{kJ}} = 83\ \% \end{gathered}`}
        reads={p("model.ideal")}
        symbols={[
          symbol("E", "E", "V"),
          symbol(String.raw`\Delta G`, "dG", "J/mol"),
          symbol(String.raw`\Delta H`, "dH", "J/mol"),
          symbol("F", "F", "C/mol"),
        ]}
      />
      <Linked text={p("model.backwards")} exhibit="electrolysis" />
    </>
  );
}

/** The three losses, and the share that a voltage means. */
function LossEquations() {
  const { p, symbol } = useWords();
  const current = symbol("I", "I", "A");
  const warmth = [symbol("R", "R", "J/(mol·K)"), symbol("T", "T", "K"), symbol("F", "F", "C/mol")];
  return (
    <>
      <p>{p("model.losses")}</p>
      <Equation
        tex={String.raw`\begin{aligned} U = E &- \frac{R\,T}{\alpha F}\,\ln\frac{I}{I_0} - I\,R_\mathrm{s} \\ &+ \frac{R\,T}{2F}\,\ln\!\left(1 - \frac{I}{I_\mathrm{L}}\right) \end{aligned}`}
        reads={p("model.curve")}
        symbols={[
          symbol("U", "U", "V"),
          symbol("E", "E", "V"),
          current,
          symbol(String.raw`\alpha`, "alpha"),
          symbol("I_0", "I0", "A"),
          symbol(String.raw`R_\mathrm{s}`, "Rs", "Ω"),
          symbol(String.raw`I_\mathrm{L}`, "IL", "A"),
          ...warmth,
        ]}
      />
      <p>{p("model.numbers")}</p>
      <Equation
        tex={String.raw`\eta = \frac{2F\,U}{\Delta H} = \frac{U}{1.48\ \mathrm{V}}`}
        reads={p("model.share")}
        symbols={[
          symbol(String.raw`\eta`, "eta"),
          symbol("U", "U", "V"),
          symbol(String.raw`\Delta H`, "dH", "J/mol"),
          symbol("F", "F", "C/mol"),
        ]}
      />
      <p>{p("model.stack")}</p>
    </>
  );
}

/** There and back, and from the power station to the wheel. */
function WayEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.round_trip")}</p>
      <Equation
        tex={String.raw`\begin{aligned} \eta_\mathrm{H} &= 0.79 \cdot 0.89 \cdot 0.56 \cdot 0.95^2 = 0.36 \\ \eta_\mathrm{B} &= 0.95^2 \cdot 0.96 \cdot 0.95^2 = 0.78 \end{aligned}`}
        reads={p("model.ways")}
        symbols={[symbol(String.raw`\eta_\mathrm{H}`, "etaH"), symbol(String.raw`\eta_\mathrm{B}`, "etaB")]}
      />
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <WaysView />
        <figcaption className="text-center text-caption text-muted">{p("ways.caption")}</figcaption>
      </figure>
      <p>{p("model.ways_real")}</p>
      <Linked text={p("model.battery")} exhibit="lithium" />
    </>
  );
}

export function FuelcellModel() {
  return (
    <>
      <EnergyEquations />
      <LossEquations />
      <WayEquations />
    </>
  );
}

export function FuelcellComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.system")}</p>
      <Equation
        tex={String.raw`\begin{gathered} P = U\,I, \qquad \frac{\mathrm{d}P}{\mathrm{d}I} = 0: \\[4pt] U = \frac{R\,T}{\alpha F} + I\,R_\mathrm{s} + \frac{R\,T}{2F}\,\frac{I}{I_\mathrm{L} - I} \end{gathered}`}
        reads={p("computed.peak")}
        symbols={[
          symbol("P", "P", "W"),
          symbol("U", "U", "V"),
          symbol("I", "I", "A"),
          symbol(String.raw`\alpha`, "alpha"),
          symbol(String.raw`R_\mathrm{s}`, "Rs", "Ω"),
          symbol(String.raw`I_\mathrm{L}`, "IL", "A"),
          symbol("R", "R", "J/(mol·K)"),
          symbol("T", "T", "K"),
          symbol("F", "F", "C/mol"),
        ]}
      />
      <p>{p("computed.solved")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function FuelcellTrick({ start }: { start: Setup | null }) {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      <p>{p("sweet.numbers")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <SplitView share={figures(start).share} />
          <figcaption className="text-center text-caption text-muted">{p("split.caption")}</figcaption>
        </figure>
      )}
      <Linked text={p("sweet.lemons")} exhibit="voltaic" />
    </>
  );
}
