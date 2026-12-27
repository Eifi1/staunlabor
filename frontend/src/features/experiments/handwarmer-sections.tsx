/**
 * The text below the play of the bag that rusts to keep warm: `HandwarmerModel`, `HandwarmerComputed`, `HandwarmerTrick`.
 *
 * Apart from `handwarmer-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `handwarmer-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { PowerChart } from "./handwarmer-views";
import type { Bag } from "./simulate/handwarmer";

/** The trick's three cloths, litres of air an hour: tight, the page's, loose. */
const THREE_AIRS = [1.5, 2.7, 4] as const;

const P_AIR = String.raw`P_\text{air}`;
const P_IRON = String.raw`P_\text{Fe}`;

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.handwarmer.symbols.${key}`),
    unit,
  });
  return { t, p: (key: string) => t(`experiments.handwarmer.${key}`), symbol };
}

function Linked({ text, exhibit }: { text: string; exhibit: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  );
}

export function HandwarmerModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.answer")}</p>
      <Equation
        tex={String.raw`\begin{gathered} 4\,\text{Fe} + 3\,\text{O}_2 \to 2\,\text{Fe}_2\text{O}_3 \\[0.4em] Q = \frac{m}{M}\cdot\frac{H}{2} \end{gathered}`}
        reads={p("model.heat")}
        symbols={[symbol("Q", "Q", "kJ"), symbol("m", "m", "g"), symbol("M", "M", "g/mol"), symbol("H", "H", "kJ/mol")]}
      />
      <p>{p("model.heat_numbers")}</p>
      <Equation
        tex={String.raw`\frac{1}{P} = \frac{1}{P_\text{air}} + \frac{1}{P_\text{Fe}}`}
        reads={p("model.brakes")}
        symbols={[symbol("P", "P", "W"), symbol(P_AIR, "Pair", "W"), symbol(P_IRON, "PFe", "W")]}
      />
      <p>{p("model.brakes_numbers")}</p>
      <Equation
        tex={String.raw`P_\text{Fe} = k\,m\,e^{-E/(R\,T)}`}
        reads={p("model.iron")}
        symbols={[
          symbol(P_IRON, "PFe", "W"),
          symbol("k", "k", "W/g"),
          symbol("m", "m_left", "g"),
          symbol("E", "E", "J/mol"),
          symbol("R", "R", "J/(mol·K)"),
          symbol("T", "T", "K"),
        ]}
      />
      <p>{p("model.iron_numbers")}</p>
      <p>{p("model.cold")}</p>
      <p>{p("model.safe")}</p>
      <Linked text={p("model.to_heatpack")} exhibit="heatpack" />
      <Linked text={p("model.to_rust")} exhibit="rust" />
    </>
  );
}

export function HandwarmerComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`\begin{gathered} C\,\frac{\text{d}T}{\text{d}t} = P - G\,(T - T_a) \\[0.4em] \frac{\text{d}m}{\text{d}t} = -\frac{P}{q} \end{gathered}`}
        reads={p("computed.system")}
        symbols={[
          symbol("C", "C", "J/K"),
          symbol("T", "T_bag", "°C"),
          symbol("t", "t", "s"),
          symbol("P", "P", "W"),
          symbol("G", "G", "W/K"),
          symbol("T_a", "Ta", "°C"),
          symbol("m", "m_left", "g"),
          symbol("q", "q", "J/g"),
        ]}
      />
      <p>{p("computed.steps")}</p>
      <p>{p("computed.chosen")}</p>
      <p>{p("computed.second")}</p>
      <p>{p("computed.scales")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function HandwarmerTrick({ start }: { start: Bag | null }) {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      <p>{p("sweet.numbers")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <PowerChart bag={start} airs={THREE_AIRS} />
          <figcaption className="text-center text-caption text-muted">{p("chart.trick_caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.hot")}</p>
      <p>{p("sweet.shut")}</p>
    </>
  );
}
