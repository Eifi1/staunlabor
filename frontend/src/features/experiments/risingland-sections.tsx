/**
 * The text below the play of Sweden's rise: `RisinglandModel`, `RisinglandComputed`, `RisinglandTrick`.
 *
 * Apart from `risingland-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `risingland-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { HalvingView } from "./risingland-views";
import { figures, type Setup } from "./simulate/risingland";

/** The High Coast today, for the trick's bars. */
const COAST: Setup = { years: 0, rate: 8, decay: 4550 };

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.risingland.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.risingland.${key}`), symbol };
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

export function RisinglandModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.dent")}</p>
      <p>{p("model.flow")}</p>
      <Equation
        tex={String.raw`v(t) = \frac{w(t)}{\tau}`}
        reads={p("model.pace")}
        symbols={[symbol("v(t)", "vt", "mm/a"), symbol("w(t)", "wt", "mm"), symbol(String.raw`\tau`, "tau", "a")]}
      />
      <Equation
        tex={String.raw`w(t) = v\,\tau\,e^{-t/\tau}`}
        reads={p("model.decay")}
        symbols={[
          symbol("w(t)", "wt", "mm"),
          symbol("v", "v", "mm/a"),
          symbol(String.raw`\tau`, "tau", "a"),
          symbol("t", "t", "a"),
        ]}
      />
      <p>{p("model.sea")}</p>
      <p>{p("model.measured")}</p>
      <p>{p("model.places")}</p>
      <Linked text={p("model.link_iceberg")} exhibit="iceberg" />
      <Linked text={p("model.link_iceage")} exhibit="iceage" />
    </>
  );
}

export function RisinglandComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.numbers")}</p>
      <Equation
        tex={String.raw`\begin{gathered} h = v\,\tau\left(e^{T/\tau} - 1\right) \\ {} - S(T) \end{gathered}`}
        reads={p("computed.shore")}
        symbols={[
          symbol("h", "h", "m"),
          symbol("v", "v", "m/a"),
          symbol(String.raw`\tau`, "tau", "a"),
          symbol("T", "T", "a"),
          symbol("S(T)", "S", "m"),
        ]}
      />
      <p>{p("computed.sea")}</p>
      <Equation
        tex={String.raw`\eta = \frac{\tau\,\varrho\,g\,\lambda}{4\pi}`}
        reads={p("computed.viscosity")}
        symbols={[
          symbol(String.raw`\eta`, "eta", "Pa·s"),
          symbol(String.raw`\tau`, "tau", "s"),
          symbol(String.raw`\varrho`, "rho", "kg/m³"),
          symbol("g", "g", "m/s²"),
          symbol(String.raw`\lambda`, "lambda", "m"),
        ]}
      />
      <p>{p("computed.otherwise")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function RisinglandTrick() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
        <HalvingView setup={COAST} half={figures(COAST).half_years} />
        <figcaption className="text-center text-caption text-muted">{p("halving.caption")}</figcaption>
      </figure>
      <Equation
        tex={String.raw`t_{\frac12} = \tau\,\ln 2`}
        reads={p("sweet.half")}
        symbols={[symbol(String.raw`t_{\frac12}`, "half", "a"), symbol(String.raw`\tau`, "tau", "a")]}
      />
      <p>{p("sweet.catch")}</p>
    </>
  );
}
