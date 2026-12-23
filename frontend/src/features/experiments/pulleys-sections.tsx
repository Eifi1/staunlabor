/**
 * The text below the pulley block's play: `PulleysModel`, `PulleysComputed`, `PulleysTrick`.
 * The page holds the state and the play, `pulleys-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./pulleys-views";
import type { Tackle } from "./simulate/pulleys";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.pulleys.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.pulleys.${key}`), symbol };
}

export function PulleysModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`T = \frac{W}{n}, \qquad s = n\,h`}
        reads={p("model.ideal")}
        symbols={[
          symbol("T", "T", "N"),
          symbol("W", "W", "N"),
          symbol("n", "n"),
          symbol("s", "s", "m"),
          symbol("h", "h", "m"),
        ]}
      />
      <Equation
        tex={String.raw`T\,s = \frac{W}{n}\,n\,h = W\,h`}
        reads={p("model.work")}
        symbols={[symbol(String.raw`T\,s`, "work", "J"), symbol(String.raw`W\,h`, "lift", "J")]}
      />
      <Equation
        tex="F_D = W + T"
        reads={p("model.hook")}
        symbols={[symbol("F_D", "FD", "N"), symbol("W", "W", "N"), symbol("T", "T", "N")]}
      />
      <p>{p("model.friction_intro")}</p>
      <Equation
        tex={String.raw`W = \frac{T}{K} + \frac{T}{K^2} + \dots + \frac{T}{K^n}`}
        reads={p("model.lifted")}
        symbols={[symbol("K", "K"), symbol("T", "T", "N"), symbol("W", "W", "N"), symbol("n", "n")]}
      />
      <p>{p("model.lifted_numbers")}</p>
      <Equation
        tex={String.raw`W = T_\downarrow K + T_\downarrow K^2 + \dots + T_\downarrow K^n`}
        reads={p("model.lowered")}
        symbols={[symbol(String.raw`T_\downarrow`, "Tdown", "N"), symbol("K", "K"), symbol("W", "W", "N")]}
      />
      <p>{p("model.lowered_numbers")}</p>
    </>
  );
}

export function PulleysComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.sum_intro")}</p>
      <Equation
        tex={String.raw`\frac{W}{T} = \frac{1 - K^{-n}}{K - 1} < \frac{1}{K - 1}`}
        reads={p("computed.sum")}
        symbols={[symbol(String.raw`\frac{W}{T}`, "gain"), symbol("K", "K"), symbol("n", "n")]}
      />
      <p>{p("computed.sum_numbers")}</p>
      <Equation
        tex={String.raw`W = \left(m + \left\lfloor \tfrac{n}{2} \right\rfloor m_R\right) g`}
        reads={p("computed.weight")}
        symbols={[symbol("m", "m", "kg"), symbol("m_R", "mR", "kg"), symbol("n", "n"), symbol("g", "g", "m/s²")]}
      />
      <p>{p("computed.weight_numbers")}</p>
      <p>{p("computed.sources")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function PulleysTrick({ tackle }: { tackle: Tackle | null }) {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      <p>{p("sweet.numbers")}</p>
      {tackle && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView tackle={{ ...tackle, parts: 6 }} />
          <figcaption className="text-center text-caption text-muted">{p("trick.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.limit")}</p>
      <p>{p("sweet.archimedes")}</p>
    </>
  );
}
