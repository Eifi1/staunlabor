/**
 * The text below the play of the Peltier module: `PeltierModel`, `PeltierComputed`, `PeltierTrick`.
 *
 * Apart from `peltier-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `peltier-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { PricesView } from "./peltier-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.peltier.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.peltier.${key}`), symbol };
}

/** A sentence that leads to a neighbour, and the neighbour's name. */
function Beside({ words, exhibit }: { words: string; exhibit: "thermocouple" | "heatpump" }) {
  const { t } = useTranslation();
  return (
    <p>
      {words} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  );
}

export function PeltierModel() {
  const { p, symbol } = useWords();
  const alpha = symbol(String.raw`\alpha`, "alpha", "V/K");
  const [current, cold, ohm, leak] = [
    symbol("I", "I", "A"),
    symbol("T_c", "Tc", "K"),
    symbol("R", "R", "Ω"),
    symbol("K", "K", "W/K"),
  ];
  return (
    <>
      <p>{p("model.answer")}</p>
      <p>{p("model.carriers")}</p>
      <Equation
        tex={String.raw`\begin{gathered} q = \alpha\,I\,T_c - \tfrac{1}{2}\,I^2 R \\ {} - K\,(T_h - T_c) \end{gathered}`}
        reads={p("model.balance")}
        symbols={[symbol("q", "q", "W"), alpha, current, cold, symbol("T_h", "Th", "K"), ohm, leak]}
      />
      <p>{p("model.square")}</p>
      <Equation
        tex={String.raw`I_{\text{best}} = \frac{\alpha\,T_c}{R}`}
        reads={p("model.best")}
        symbols={[symbol(String.raw`I_{\text{best}}`, "Ibest", "A"), alpha, cold, ohm]}
      />
      <p>{p("model.limit_intro")}</p>
      <Equation
        tex={String.raw`\Delta T_{\max} = \frac{\alpha^2}{R\,K} \cdot \frac{T_c^2}{2}`}
        reads={p("model.limit")}
        symbols={[symbol(String.raw`\Delta T_{\max}`, "dTmax", "K"), alpha, ohm, leak, cold]}
      />
      <p>{p("model.sink")}</p>
      <Beside words={p("model.backwards")} exhibit="thermocouple" />
      <Beside words={p("model.compressor")} exhibit="heatpump" />
    </>
  );
}

export function PeltierComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.sheet")}</p>
      <p>{p("computed.hot_intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered} T_h = T_r + r\,(q + P), \\[0.4em] P = \alpha\,I\,(T_h - T_c) + I^2 R \end{gathered}`}
        reads={p("computed.hot")}
        symbols={[
          symbol("T_h", "Th", "K"),
          symbol("T_r", "Tr", "K"),
          symbol("r", "r", "K/W"),
          symbol("q", "q", "W"),
          symbol("P", "P", "W"),
          symbol(String.raw`\alpha`, "alpha", "V/K"),
          symbol("I", "I", "A"),
          symbol("T_c", "Tc", "K"),
          symbol("R", "R", "Ω"),
        ]}
      />
      <p>{p("computed.against")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function PeltierTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <PricesView />
        <figcaption className="text-center text-caption text-muted">{p("prices.caption")}</figcaption>
      </figure>
      <p>{p("sweet.compressor")}</p>
      <p>{p("sweet.why")}</p>
    </>
  );
}
