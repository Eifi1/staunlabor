/**
 * The text below the play of the land shared out by nearness: `VoronoiModel`, `VoronoiComputed`, `VoronoiTrick`.
 *
 * Apart from `voronoi-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `voronoi-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.voronoi.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.voronoi.${key}`), symbol };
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

export function VoronoiModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`|x - p_i| \le |x - p_j|`}
        reads={p("model.nearest")}
        symbols={[symbol("x", "x"), symbol("p_i", "pi"), symbol("p_j", "pj"), symbol("|\\ldots|", "way", "m")]}
      />
      <p>{p("model.cut")}</p>
      <Equation
        tex={String.raw`\begin{gathered} (x - m)\cdot(p_j - p_i) = 0 \\ m = \tfrac{1}{2}(p_i + p_j) \end{gathered}`}
        reads={p("model.border")}
        symbols={[symbol("x", "xb"), symbol("m", "m"), symbol("p_i,\\,p_j", "pij")]}
      />
      <p>{p("model.corner")}</p>
      <p>{p("model.snow")}</p>
      <p>{p("model.line")}</p>
      <p>{p("model.giraffe")}</p>
      <Linked text={p("model.link_zebra")} exhibit="zebra" />
    </>
  );
}

export function VoronoiComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.rule")}</p>
      <Equation
        tex={String.raw`s = \frac{1}{A}\sum_k D_k\,c_k`}
        reads={p("computed.centre")}
        symbols={[symbol("s", "s"), symbol("A", "A", "m²"), symbol("D_k", "Dk", "m²"), symbol("c_k", "ck")]}
      />
      <Equation
        tex={String.raw`w = \sqrt{\frac{1}{F}\sum_i \int_{Z_i} |x - p_i|^2\,dx}`}
        reads={p("computed.typical")}
        symbols={[symbol("w", "w", "m"), symbol("F", "F", "m²"), symbol("Z_i", "Zi"), symbol("p_i", "pi")]}
      />
      <Equation
        tex={String.raw`\begin{aligned} \int_{Z_i} |x - p_i|^2\,dx = {} & \int_{Z_i} |x - s|^2\,dx \\ & {} + A\,|p_i - s|^2 \end{aligned}`}
        reads={p("computed.better")}
        symbols={[symbol("Z_i", "Zi"), symbol("p_i", "pi"), symbol("s", "s"), symbol("A", "A", "m²")]}
      />
      <Equation
        tex={String.raw`w_6 = \sqrt{\frac{5}{18\sqrt{3}}\cdot\frac{F}{n}}`}
        reads={p("computed.hexagon")}
        symbols={[symbol("w_6", "w6", "m"), symbol("F", "F", "m²"), symbol("n", "n")]}
      />
      <p>{p("computed.numbers")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function VoronoiTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      <p>{p("sweet.first")}</p>
      <p>{p("sweet.grid")}</p>
      <Linked text={p("sweet.link_honeycomb")} exhibit="honeycomb" />
    </>
  );
}
