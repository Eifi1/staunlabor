/**
 * The text below the marmot's play: `HibernateModel`, `HibernateComputed`, `HibernateTrick`.
 *
 * Apart from `hibernate-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `hibernate-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { FatChart } from "./hibernate-views";
import type { Den } from "./simulate/hibernate";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.hibernate.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.hibernate.${key}`), symbol };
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

export function HibernateModel() {
  const { p, symbol } = useWords();
  const conductance = symbol("C", "C", "ml/(kg·h·K)");
  const burrow = symbol("T_B", "TB", "°C");
  const oxygen = symbol("O", "O", "ml/kg");
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`r = \frac{C\,(T - T_B)}{O}`}
        reads={p("model.loss")}
        symbols={[symbol("r", "r", "1/h"), conductance, symbol("T", "T", "°C"), burrow, oxygen]}
      />
      <Equation
        tex={String.raw`T_S = T_B + \frac{V}{C}`}
        reads={p("model.torpor")}
        symbols={[symbol("T_S", "TS", "°C"), burrow, symbol("V", "V", "ml/(kg·h)"), conductance]}
      />
      <p>{p("model.throttle")}</p>
      <Equation
        tex={String.raw`w = \frac{c\,(T_W - T_S)}{H} + \frac{C\,D\,t_w}{O}`}
        reads={p("model.warming")}
        symbols={[
          symbol("w", "w"),
          symbol("c", "c", "kJ/(kg·K)"),
          symbol("T_W", "TW", "°C"),
          symbol("T_S", "TS", "°C"),
          symbol("H", "H", "kJ/kg"),
          conductance,
          symbol("D", "D", "K"),
          symbol("t_w", "tw", "h"),
          oxygen,
        ]}
      />
      <p>{p("model.measured")}</p>
      <Linked text={p("model.link_cellar")} exhibit="cellar" />
    </>
  );
}

export function HibernateComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.how")}</p>
      <Equation
        tex={String.raw`\begin{aligned} T &= T_S + (T_W - T_S)\,e^{-t/\tau} \\ \tau &= \frac{c\,O}{C\,H} \end{aligned}`}
        reads={p("computed.cooling")}
        symbols={[
          symbol("T", "T", "°C"),
          symbol("T_S", "TS", "°C"),
          symbol("T_W", "TW", "°C"),
          symbol("t", "t", "h"),
          symbol(String.raw`\tau`, "tau", "h"),
          symbol("c", "c", "kJ/(kg·K)"),
          symbol("O", "O", "ml/kg"),
          symbol("C", "C", "ml/(kg·h·K)"),
          symbol("H", "H", "kJ/kg"),
        ]}
      />
      <Equation
        tex={String.raw`F = m_0\,\bigl(1 - e^{-b}\bigr)`}
        reads={p("computed.fat")}
        symbols={[symbol("F", "F", "g"), symbol("m_0", "m0", "g"), symbol("b", "b")]}
      />
      <p>{p("computed.sources")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function HibernateTrick({ den }: { den: Den | null }) {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <p>{p("sweet.waking")}</p>
      {den && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <FatChart den={den} />
          <figcaption className="text-center text-caption text-muted">{p("chart.fat_caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.why")}</p>
      <p>{p("sweet.real")}</p>
      <Linked text={p("sweet.link_shrew")} exhibit="shrew" />
      <Linked text={p("sweet.link_penguins")} exhibit="penguins" />
    </>
  );
}
