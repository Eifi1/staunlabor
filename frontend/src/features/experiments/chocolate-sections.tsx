/**
 * The text below the chocolate's play: `ChocolateModel`, `ChocolateComputed`, `ChocolateTrick`.
 *
 * Apart from `chocolate-page.tsx` from the first line (the size limits); the drawings are in `chocolate-views.tsx`.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { SeedsView } from "./chocolate-views";
import { exhibitEntry, type Exhibit } from "./exhibits";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.chocolate.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.chocolate.${key}`), symbol };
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

const PACE = "1/(min·K)";
const T_FIVE = String.raw`T_\mathrm{V}`;

export function ChocolateModel() {
  const { p, symbol } = useWords();
  const [V, U, L] = [symbol("V", "V"), symbol("U", "U"), symbol("L", "L")];
  const [T, five, time] = [symbol("T", "T", "°C"), symbol(T_FIVE, "TV", "°C"), symbol("t", "t", "min")];
  const g = symbol("g", "g", PACE);
  const turning = symbol("t_w", "tw", "min");
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \frac{\mathrm{d}V}{\mathrm{d}t} = g\,(T_\mathrm{V} - T)\,(n_\mathrm{V} + V)\,L + \frac{U}{t_w} \\[4pt] L = 1 - U - V \end{gathered}`}
        reads={p("model.five")}
        symbols={[V, time, g, five, T, symbol(String.raw`n_\mathrm{V}`, "nV"), L, U, turning]}
      />
      <Equation
        tex={String.raw`\frac{\mathrm{d}U}{\mathrm{d}t} = g\,(T_U - T)\,(n_U + U)\,L - \frac{U}{t_w}`}
        reads={p("model.quick")}
        symbols={[U, time, g, symbol("T_U", "TU", "°C"), T, symbol("n_U", "nU"), L, turning]}
      />
      <p>{p("model.numbers")}</p>
      <Equation
        tex={String.raw`\frac{\mathrm{d}V}{\mathrm{d}t} = -m\,(T - T_\mathrm{V})\,V`}
        reads={p("model.melt")}
        symbols={[V, time, symbol("m", "m", PACE), T, five]}
      />
      <p>{p("model.outcome")}</p>
      <Linked text={p("model.to_crystalgrow")} exhibit="crystalgrow" />
      <Linked text={p("model.to_heatpack")} exhibit="heatpack" />
    </>
  );
}

export function ChocolateComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.temperature")}</p>
      <Equation
        tex={String.raw`T(t) = B + (T_0 - B)\,e^{-t/\tau}`}
        reads={p("computed.relax")}
        symbols={[
          symbol("T", "T", "°C"),
          symbol("t", "t", "min"),
          symbol("B", "B", "°C"),
          symbol("T_0", "T0", "°C"),
          symbol(String.raw`\tau`, "tau", "min"),
        ]}
      />
      <p>{p("computed.steps")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function ChocolateTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <SeedsView />
        <figcaption className="text-center text-caption text-muted">{p("trick.caption")}</figcaption>
      </figure>
      <p>{p("sweet.numbers")}</p>
      <p>{p("sweet.not_only")}</p>
    </>
  );
}
