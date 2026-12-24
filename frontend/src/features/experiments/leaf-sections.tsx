/**
 * The text below the leaf's play: `LeafModel`, `LeafComputed`, `LeafTrick`.
 *
 * Apart from `leaf-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the
 * page holds the state and the play, `leaf-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { BalanceChart, ColourView } from "./leaf-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.leaf.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.leaf.${key}`), symbol };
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

const RATE = "µmol/(m²·s)";

/** What a leaf makes out of what, and how fast at which light. */
function CurveEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`6\,\mathrm{CO_2} + 6\,\mathrm{H_2O} \;\rightarrow\; \mathrm{C_6H_{12}O_6} + 6\,\mathrm{O_2}`}
        reads={p("model.reaction")}
        symbols={[
          symbol(String.raw`\mathrm{CO_2}`, "CO2"),
          symbol(String.raw`\mathrm{H_2O}`, "H2O"),
          symbol(String.raw`\mathrm{C_6H_{12}O_6}`, "sugar"),
          symbol(String.raw`\mathrm{O_2}`, "O2"),
        ]}
      />
      <p>{p("model.bend")}</p>
      <Equation
        tex={String.raw`\begin{gathered} P = \frac{b - \sqrt{b^2 - 4\,\theta\,\varphi I\,P_\infty}}{2\,\theta} \\[4pt] b = \varphi I + P_\infty \end{gathered}`}
        reads={p("model.curve")}
        symbols={[
          symbol("P", "P", RATE),
          symbol("I", "I", RATE),
          symbol(String.raw`\varphi`, "phi"),
          symbol(String.raw`P_\infty`, "Pinf", RATE),
          symbol(String.raw`\theta`, "theta"),
          symbol("b", "b", RATE),
        ]}
      />
      <p>{p("model.numbers")}</p>
    </>
  );
}

/** The breathing, and the day's sum. */
function DayEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`P(I_\mathrm{c}) = R`}
        reads={p("model.even")}
        symbols={[symbol("P", "P", RATE), symbol(String.raw`I_\mathrm{c}`, "Ic", RATE), symbol("R", "R", RATE)]}
      />
      <Equation
        tex={String.raw`S = h\,P(I) - 24\ \mathrm{h} \cdot R`}
        reads={p("model.day")}
        symbols={[
          symbol("S", "S", "µmol/m²"),
          symbol("h", "h", "s"),
          symbol("P", "P", RATE),
          symbol("I", "I", RATE),
          symbol("R", "R", RATE),
        ]}
      />
      <p>{p("model.example")}</p>
      <p>{p("model.house")}</p>
    </>
  );
}

/** Red, green and blue. */
function ColourEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.colours")}</p>
      <Equation
        tex={String.raw`\frac{\mathrm{d}P}{\mathrm{d}I} = \varphi\, e^{-\varphi I / P_\infty}`}
        reads={p("model.extra")}
        symbols={[
          symbol(String.raw`\mathrm{d}P/\mathrm{d}I`, "dPdI"),
          symbol(String.raw`\varphi`, "phi"),
          symbol("I", "I", RATE),
          symbol(String.raw`P_\infty`, "Pinf", RATE),
        ]}
      />
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <ColourView />
        <figcaption className="text-center text-caption text-muted">{p("colours.caption")}</figcaption>
      </figure>
      <p>{p("model.green")}</p>
    </>
  );
}

export function LeafModel() {
  return (
    <>
      <CurveEquations />
      <DayEquations />
      <ColourEquations />
    </>
  );
}

export function LeafComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.system")}</p>
      <Equation
        tex={String.raw`\begin{gathered} G = \frac{24\ \mathrm{h}}{h}\,R \\[4pt] I = \frac{G\,(P_\infty - \theta\,G)}{\varphi\,(P_\infty - G)} \end{gathered}`}
        reads={p("computed.need")}
        symbols={[
          symbol("G", "G", RATE),
          symbol("h", "h", "s"),
          symbol("R", "R", RATE),
          symbol("I", "I", RATE),
          symbol(String.raw`P_\infty`, "Pinf", RATE),
          symbol(String.raw`\theta`, "theta"),
          symbol(String.raw`\varphi`, "phi"),
        ]}
      />
      <p>{p("computed.sources")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function LeafTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      <p>{p("sweet.numbers")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <BalanceChart />
        <figcaption className="text-center text-caption text-muted">{p("balance.caption")}</figcaption>
      </figure>
      <p>{p("sweet.strong")}</p>
      <Linked text={p("sweet.solar")} exhibit="solar" />
      <Linked text={p("sweet.sap")} exhibit="tree" />
    </>
  );
}
