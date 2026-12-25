/**
 * The text below the play of the liquid that waits: `IodineclockModel`, `IodineclockComputed`, `IodineclockTrick`.
 *
 * Apart from `iodineclock-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state
 * and the play, `iodineclock-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { InsideChart, WarmthChart } from "./iodineclock-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.iodineclock.symbols.${key}`),
    unit,
  });
  return { t, p: (key: string) => t(`experiments.iodineclock.${key}`), symbol };
}

export function IodineclockModel() {
  const { t, p, symbol } = useWords();
  return (
    <>
      <p>{p("model.answer")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \mathrm{S_2O_8^{2-}} + 2\,\mathrm{I^-} \\ {} \rightarrow 2\,\mathrm{SO_4^{2-}} + \mathrm{I_2} \end{gathered}`}
        reads={p("model.slow")}
        symbols={[
          symbol(String.raw`\mathrm{S_2O_8^{2-}}`, "persulfate"),
          symbol(String.raw`\mathrm{I^-}`, "iodide"),
          symbol(String.raw`\mathrm{SO_4^{2-}}`, "sulfate"),
          symbol(String.raw`\mathrm{I_2}`, "iodine"),
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} 2\,\mathrm{S_2O_3^{2-}} + \mathrm{I_2} \\ {} \rightarrow \mathrm{S_4O_6^{2-}} + 2\,\mathrm{I^-} \end{gathered}`}
        reads={p("model.fast")}
        symbols={[
          symbol(String.raw`\mathrm{S_2O_3^{2-}}`, "thiosulfate"),
          symbol(String.raw`\mathrm{I_2}`, "iodine"),
          symbol(String.raw`\mathrm{S_4O_6^{2-}}`, "tetrathionate"),
          symbol(String.raw`\mathrm{I^-}`, "iodide"),
        ]}
      />
      <p>{p("model.rate_intro")}</p>
      <Equation
        tex={String.raw`r = k\,P\,I`}
        reads={p("model.rate")}
        symbols={[
          symbol("r", "r", "mol/(l·s)"),
          symbol("k", "k", "l/(mol·s)"),
          symbol("P", "P", "mol/l"),
          symbol("I", "I", "mol/l"),
        ]}
      />
      <Equation
        tex={String.raw`t \approx \frac{S}{2\,k\,P\,I}`}
        reads={p("model.wait")}
        symbols={[
          symbol("t", "t", "s"),
          symbol("S", "S", "mol/l"),
          symbol("k", "k", "l/(mol·s)"),
          symbol("P", "P", "mol/l"),
          symbol("I", "I", "mol/l"),
        ]}
      />
      <p>{p("model.order")}</p>
      <Equation
        tex={String.raw`k = A\,e^{-E/(R\,T)}`}
        reads={p("model.warmth")}
        symbols={[
          symbol("k", "k", "l/(mol·s)"),
          symbol("A", "A", "l/(mol·s)"),
          symbol("E", "E", "J/mol"),
          symbol("R", "R", "J/(mol·K)"),
          symbol("T", "T", "K"),
        ]}
      />
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <WarmthChart />
        <figcaption className="text-center text-caption text-muted">{p("warmth.caption")}</figcaption>
      </figure>
      <p>
        {p("model.pulse")}{" "}
        <TextLink href={exhibitEntry("reaction").path}>{t("experiments.iodineclock.model.pulse_link")}</TextLink>
      </p>
    </>
  );
}

export function IodineclockComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.before")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \frac{dP}{dt} = -k\,P\,I, \\[0.4em] t = \frac{1}{k\,I}\,\ln\frac{P_0}{P_0 - S/2} \end{gathered}`}
        reads={p("computed.gone")}
        symbols={[
          symbol("P", "P", "mol/l"),
          symbol("P_0", "P0", "mol/l"),
          symbol("I", "I", "mol/l"),
          symbol("S", "S", "mol/l"),
          symbol("k", "k", "l/(mol·s)"),
          symbol("t", "t", "s"),
        ]}
      />
      <Equation
        tex={String.raw`\frac{dy}{dt} = k\,(P_1 - y)(I - 2y)`}
        reads={p("computed.after")}
        symbols={[
          symbol("y", "y", "mol/l"),
          symbol("P_1", "P1", "mol/l"),
          symbol("I", "I", "mol/l"),
          symbol("k", "k", "l/(mol·s)"),
          symbol("t", "t", "s"),
        ]}
      />
      <p>{p("computed.seen")}</p>
      <p>{p("computed.sources")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function IodineclockTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <InsideChart />
        <figcaption className="text-center text-caption text-muted">{p("inside.caption")}</figcaption>
      </figure>
      <p>{p("sweet.sudden")}</p>
      <p>{p("sweet.clock")}</p>
    </>
  );
}
