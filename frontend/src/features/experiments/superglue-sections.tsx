/**
 * The text below the glue's play: `SuperglueModel`, `SuperglueComputed`, `SuperglueTrick`.
 *
 * Apart from `superglue-page.tsx` from the first line (the size limits); the drawings are in `superglue-views.tsx`.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { StepsView } from "./superglue-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.superglue.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.superglue.${key}`), symbol };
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

export function SuperglueModel() {
  const { p, symbol } = useWords();
  const [F, S, D] = [symbol("F", "F", "N"), symbol("S", "S", "m²"), symbol("D", "D", "m")];
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered} F = \frac{A}{6\pi\,D^3\,(1 + D/D_0)}\,S \\[4pt] D_0 = \frac{6\pi B}{A} \end{gathered}`}
        reads={p("model.bare")}
        symbols={[F, symbol("A", "A", "J"), D, symbol("D_0", "D0", "m"), symbol("B", "B", "J·m"), S]}
      />
      <p>{p("model.bare_numbers")}</p>
      <Equation
        tex={String.raw`F = \min\left(\frac{2\,\gamma}{D},\ p_L\right) S`}
        reads={p("model.water")}
        symbols={[F, symbol(String.raw`\gamma`, "gamma", "N/m"), D, symbol("p_L", "pL", "Pa"), S]}
      />
      <p>{p("model.water_numbers")}</p>
      <Linked text={p("model.to_tension")} exhibit="tension" />
      <Equation
        tex={String.raw`F = \sigma\,S`}
        reads={p("model.glue")}
        symbols={[F, symbol(String.raw`\sigma`, "sigma", "Pa"), S]}
      />
      <p>{p("model.glue_numbers")}</p>
      <Linked text={p("model.to_gecko")} exhibit="gecko" />
    </>
  );
}

export function SuperglueComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.closed")}</p>
      <Equation
        tex={String.raw`D^3\left(1 + \frac{D}{D_0}\right) = \frac{A\,S}{6\pi\,m\,g}`}
        reads={p("computed.widest")}
        symbols={[
          symbol("D", "Dmax", "m"),
          symbol("D_0", "D0", "m"),
          symbol("A", "A", "J"),
          symbol("S", "S", "m²"),
          symbol("m", "m", "kg"),
          symbol("g", "g", "m/s²"),
        ]}
      />
      <p>{p("computed.numbers")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function SuperglueTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      <p>{p("sweet.hard")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <StepsView />
        <figcaption className="text-center text-caption text-muted">{p("steps.caption")}</figcaption>
      </figure>
      <p>{p("sweet.smooth")}</p>
    </>
  );
}
