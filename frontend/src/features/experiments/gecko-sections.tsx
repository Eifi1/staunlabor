/**
 * The text below the gecko's play: `GeckoModel`, `GeckoComputed`, `GeckoTrick`.
 *
 * Apart from `gecko-page.tsx` from the first line (the size limits, Marcel, 2026-12-11):
 * the page holds the state and the play, `gecko-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { HairView } from "./gecko-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.gecko.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.gecko.${key}`), symbol };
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

export function GeckoModel() {
  const { p, symbol } = useWords();
  const [W, R, n, A] = [symbol("W", "W", "J/m²"), symbol("R", "R", "m"), symbol("n", "n"), symbol("A", "A", "m²")];
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`F_\mathrm{vdW} = \frac{H\,R}{6\,D^2}`}
        reads={p("model.gap")}
        symbols={[symbol(String.raw`F_\mathrm{vdW}`, "Fv", "N"), symbol("H", "H", "J"), R, symbol("D", "D", "m")]}
      />
      <Linked text={p("model.stm")} exhibit="stm" />
      <Equation
        tex={String.raw`F_1 = \frac{3}{2}\,\pi\,W\,R`}
        reads={p("model.tip")}
        symbols={[symbol("F_1", "F1", "N"), W, R]}
      />
      <Equation
        tex={String.raw`\begin{gathered} A = n\,\pi\,R^2 \\[4pt] F = s\,n\,F_1 = \frac{3}{2}\,s\,W\,\sqrt{\pi\,A\,n} \end{gathered}`}
        reads={p("model.split")}
        symbols={[A, n, R, symbol("F", "F", "N"), symbol("s", "s"), symbol("F_1", "F1", "N"), W]}
      />
      <p>{p("model.gecko")}</p>
      <p>{p("model.measured")}</p>
      <Linked text={p("model.scaling")} exhibit="scaling" />
    </>
  );
}

export function GeckoComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.system")}</p>
      <Equation
        tex={String.raw`n_\mathrm{min} = \frac{1}{\pi A}\left(\frac{2\,m\,g}{3\,s\,W}\right)^{2}`}
        reads={p("computed.needed")}
        symbols={[
          symbol(String.raw`n_\mathrm{min}`, "nmin"),
          symbol("A", "A", "m²"),
          symbol("m", "m", "kg"),
          symbol("g", "g", "m/s²"),
          symbol("s", "s"),
          symbol("W", "W", "J/m²"),
        ]}
      />
      <p>{p("computed.numbers")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function GeckoTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      <p>{p("sweet.off")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <HairView />
        <figcaption className="text-center text-caption text-muted">{p("hairs.caption")}</figcaption>
      </figure>
      <p>{p("sweet.reserve")}</p>
    </>
  );
}
