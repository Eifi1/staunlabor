/**
 * The text below the play of the kettle that roars: `KettlesongModel`, `KettlesongComputed`, `KettlesongTrick`.
 *
 * Apart from `kettlesong-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `kettlesong-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { SizeView } from "./kettlesong-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.kettlesong.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.kettlesong.${key}`), symbol };
}

/** A sentence that leads to a neighbour, and the neighbour's name. */
function Beside({ words, exhibit }: { words: string; exhibit: "pistolshrimp" | "kettlewhistle" }) {
  const { t } = useTranslation();
  return (
    <p>
      {words} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  );
}

export function KettlesongModel() {
  const { p, symbol } = useWords();
  const water = symbol("T", "T", "°C");
  const boiling = symbol("T_b", "Tb", "°C");
  const width = symbol("D", "D", "m");
  const life = symbol("t", "t", "s");
  return (
    <>
      <p>{p("model.answer")}</p>
      <p>{p("model.bubbles")}</p>
      <Equation
        tex={String.raw`t = \frac{\rho\,L\,D}{2\,h\,(T_b - T)}`}
        reads={p("model.life")}
        symbols={[
          life,
          symbol(String.raw`\rho`, "rho", "kg/m³"),
          symbol("L", "L", "J/kg"),
          width,
          symbol("h", "h", "W/(m²·K)"),
          boiling,
          water,
        ]}
      />
      <p>{p("model.pulse")}</p>
      <Equation
        tex={String.raw`E \sim \frac{D^6}{t^3} \sim D^3\,(T_b - T)^3`}
        reads={p("model.energy")}
        symbols={[symbol("E", "E"), width, life, boiling, water]}
      />
      <Equation
        tex={String.raw`W \sim P\,f\,(T_b - T)^3`}
        reads={p("model.all")}
        symbols={[symbol("W", "W"), symbol("P", "P", "W"), symbol("f", "f"), boiling, water]}
      />
      <p>{p("model.numbers")}</p>
      <p>{p("model.measured")}</p>
      <Beside words={p("model.shrimp")} exhibit="pistolshrimp" />
      <Beside words={p("model.whistle")} exhibit="kettlewhistle" />
    </>
  );
}

export function KettlesongComputed() {
  const { p, symbol } = useWords();
  const plate = symbol("T_p", "Tp", "°C");
  const first = symbol("T_0", "T0", "°C");
  return (
    <>
      <p>{p("computed.plate")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \frac{P}{A} = C\,(T_p - T_0)^{4/3}, \\[0.4em] f = 1 - \left(\frac{T_p - T}{T_p - T_0}\right)^{4/3} \end{gathered}`}
        reads={p("computed.share")}
        symbols={[
          symbol("P", "P", "W"),
          symbol("A", "A", "m²"),
          symbol("C", "C", "W/(m²·K^(4/3))"),
          plate,
          first,
          symbol("f", "f"),
          symbol("T", "T", "°C"),
        ]}
      />
      <p>{p("computed.skin")}</p>
      <p>{p("computed.assumed")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function KettlesongTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <SizeView />
        <figcaption className="text-center text-caption text-muted">{p("size.caption")}</figcaption>
      </figure>
      <p>{p("sweet.pitch")}</p>
    </>
  );
}
