/**
 * The text below the play of the heat hidden in steam: `SteamburnModel`, `SteamburnComputed`, `SteamburnTrick`.
 *
 * Apart from `steamburn-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `steamburn-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { HeatView } from "./steamburn-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.steamburn.symbols.${key}`),
    unit,
  });
  return {
    p: (key: string) => t(`experiments.steamburn.${key}`),
    symbol,
    latent: symbol("L", "L", "J/g"),
    capacity: symbol("c", "c", "J/(g·K)"),
    boiling: symbol("T_S", "TS", "°C"),
  };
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

export function SteamburnModel() {
  const { p, symbol, latent, capacity, boiling } = useWords();
  const mass = symbol("m", "m", "g");
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`Q_K = m\,L`}
        reads={p("model.condense")}
        symbols={[symbol("Q_K", "QK", "J"), mass, latent]}
      />
      <p>{p("model.condense_numbers")}</p>
      <Equation
        tex={String.raw`Q_A = m\,c\,(T_S - T)`}
        reads={p("model.cool")}
        symbols={[symbol("Q_A", "QA", "J"), mass, capacity, boiling, symbol("T", "T", "°C")]}
      />
      <p>{p("model.cool_numbers")}</p>
      <p>{p("model.skin")}</p>
      <p>{p("model.burn")}</p>
      <p>{p("model.white")}</p>
      <Linked text={p("model.link")} exhibit="claycooler" />
    </>
  );
}

export function SteamburnComputed() {
  const { p, symbol, latent, capacity, boiling } = useWords();
  return (
    <>
      <p>{p("computed.closed")}</p>
      <Equation
        tex={String.raw`m_D = \frac{m_M\,c_M\,(T_Z - T_0)}{x\,L + c\,(T_S - T_Z)}`}
        reads={p("computed.milk")}
        symbols={[
          symbol("m_D", "mD", "g"),
          symbol("m_M", "mM", "g"),
          symbol("c_M", "cM", "J/(g·K)"),
          symbol("T_Z", "TZ", "°C"),
          symbol("T_0", "T0", "°C"),
          symbol("x", "x"),
          latent,
          capacity,
          boiling,
        ]}
      />
      <p>{p("computed.milk_numbers")}</p>
      <p>{p("computed.measured")}</p>
      <p>{p("computed.wet")}</p>
      <p>{p("computed.left_out")}</p>
      <Linked text={p("computed.link")} exhibit="coffee" />
    </>
  );
}

export function SteamburnTrick() {
  const { p, symbol, latent, capacity, boiling } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
        <HeatView />
        <figcaption className="text-center text-caption text-muted">{p("heat.caption")}</figcaption>
      </figure>
      <Equation
        tex={String.raw`\frac{Q_D}{Q_W} = 1 + \frac{L}{c\,(T_S - T)}`}
        reads={p("sweet.ratio")}
        symbols={[
          symbol("Q_D", "QD", "J"),
          symbol("Q_W", "QW", "J"),
          latent,
          capacity,
          boiling,
          symbol("T", "T", "°C"),
        ]}
      />
      <p>{p("sweet.numbers")}</p>
      <p>{p("sweet.milk")}</p>
    </>
  );
}
