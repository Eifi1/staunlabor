/**
 * The text below the freezing water's play: `TriplepointModel`, `TriplepointComputed`, `TriplepointTrick`.
 *
 * Apart from `triplepoint-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `triplepoint-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { HaltView } from "./triplepoint-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.triplepoint.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.triplepoint.${key}`), symbol };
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

/** What the pump takes and what that does to the water's heat. */
function BalanceEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`\dot m = S\,\frac{p_\mathrm{e}\,M}{R\,T}`}
        reads={p("model.pumped")}
        symbols={[
          symbol(String.raw`\dot m`, "mdot", "g/s"),
          symbol("S", "S", "L/s"),
          symbol(String.raw`p_\mathrm{e}`, "pe", "Pa"),
          symbol("M", "M", "kg/mol"),
          symbol("R", "R", "J/(mol·K)"),
          symbol("T", "T", "K"),
        ]}
      />
      <Equation
        tex={String.raw`P = \dot m\,L_\mathrm{v} - k\,(T_\mathrm{r} - T)`}
        reads={p("model.balance")}
        symbols={[
          symbol("P", "P", "W"),
          symbol(String.raw`\dot m`, "mdot", "g/s"),
          symbol(String.raw`L_\mathrm{v}`, "Lv", "J/g"),
          symbol("k", "k", "W/K"),
          symbol(String.raw`T_\mathrm{r}`, "Tr", "K"),
          symbol("T", "T", "K"),
        ]}
      />
      <Equation
        tex={String.raw`\frac{m_\mathrm{i}}{m_\mathrm{v}} = \frac{L_\mathrm{v}}{L_\mathrm{f}} = 7.5`}
        reads={p("model.share")}
        symbols={[
          symbol(String.raw`m_\mathrm{i}`, "mi", "g"),
          symbol(String.raw`m_\mathrm{v}`, "mv", "g"),
          symbol(String.raw`L_\mathrm{v}`, "Lv", "J/g"),
          symbol(String.raw`L_\mathrm{f}`, "Lf", "J/g"),
        ]}
      />
    </>
  );
}

export function TriplepointModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <BalanceEquations />
      <p>{p("model.freedom_intro")}</p>
      <Equation tex={String.raw`F = 3 - N`} reads={p("model.freedom")} symbols={[symbol("F", "F"), symbol("N", "N")]} />
      <p>{p("model.hundredth")}</p>
      <p>{p("model.real")}</p>
    </>
  );
}

export function TriplepointComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.curves")}</p>
      <Equation
        tex={String.raw`\begin{gathered}\ln\frac{p_\mathrm{e}}{p_\mathrm{c}} = \frac{T_\mathrm{c}}{T}\sum_{i=1}^{6} a_i\,\tau^{n_i} \\ \tau = 1 - \frac{T}{T_\mathrm{c}}\end{gathered}`}
        reads={p("computed.over_liquid")}
        symbols={[
          symbol(String.raw`p_\mathrm{e}`, "pe", "Pa"),
          symbol(String.raw`p_\mathrm{c}`, "pc", "Pa"),
          symbol(String.raw`T_\mathrm{c}`, "Tc", "K"),
          symbol("T", "T", "K"),
          symbol(String.raw`\tau`, "tau"),
          symbol("a_i,\\ n_i", "ai"),
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered}\ln\frac{p_\mathrm{e}}{p_\mathrm{t}} = \frac{1}{\theta}\sum_{i=1}^{3} b_i\,\theta^{r_i} \\ \theta = \frac{T}{T_\mathrm{t}}\end{gathered}`}
        reads={p("computed.over_ice")}
        symbols={[
          symbol(String.raw`p_\mathrm{e}`, "pe", "Pa"),
          symbol(String.raw`p_\mathrm{t}`, "pt", "Pa"),
          symbol(String.raw`T_\mathrm{t}`, "Tt", "K"),
          symbol("T", "T", "K"),
          symbol(String.raw`\theta`, "theta"),
          symbol("b_i,\\ r_i", "bi"),
        ]}
      />
      <Equation
        tex={String.raw`\frac{p_\mathrm{m}}{p_\mathrm{t}} = 1 + \sum_{i=1}^{3} c_i\,(1 - \theta^{s_i})`}
        reads={p("computed.melting")}
        symbols={[
          symbol(String.raw`p_\mathrm{m}`, "pm", "Pa"),
          symbol(String.raw`p_\mathrm{t}`, "pt", "Pa"),
          symbol(String.raw`\theta`, "theta"),
          symbol("c_i,\\ s_i", "ci"),
        ]}
      />
      <p>{p("computed.steps")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function TriplepointTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.boil")}</p>
      <p>{p("sweet.freeze")}</p>
      <p>{p("sweet.both")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <HaltView />
        <figcaption className="text-center text-caption text-muted">{p("sweet.caption")}</figcaption>
      </figure>
      <p>{p("sweet.kelvin")}</p>
      <Linked text={p("sweet.to_dryice")} to="dryice" />
      <Linked text={p("sweet.to_pressurecooker")} to="pressurecooker" />
    </>
  );
}
