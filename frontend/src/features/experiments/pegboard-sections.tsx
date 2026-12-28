/**
 * The text below the play of the area that is counted: `PegboardModel`, `PegboardComputed`, `PegboardTrick`.
 *
 * Apart from `pegboard-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `pegboard-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { BoardView } from "./pegboard-views";
import { SHAPES } from "./simulate/pegboard";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.pegboard.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.pegboard.${key}`), symbol };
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

export function PegboardModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`A = i + \frac{b}{2} - 1`}
        reads={p("model.rule")}
        symbols={[symbol("A", "A"), symbol("i", "i"), symbol("b", "b")]}
      />
      <p>{p("model.fish")}</p>
      <p>{p("model.cut")}</p>
      <Equation
        tex={String.raw`A = \frac{T}{2}`}
        reads={p("model.half")}
        symbols={[symbol("A", "A"), symbol("T", "T")]}
      />
      <p>{p("model.why")}</p>
      <Linked text={p("model.link_voronoi")} exhibit="voronoi" />
      <p>{p("model.hole")}</p>
      <Equation
        tex={String.raw`A = i + \frac{b}{2} - 1 + h`}
        reads={p("model.holes")}
        symbols={[symbol("A", "A"), symbol("i", "i"), symbol("b", "b"), symbol("h", "h")]}
      />
      <p>{p("model.frame")}</p>
      <p>{p("model.pick")}</p>
    </>
  );
}

export function PegboardComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.count")}</p>
      <Equation
        tex={String.raw`A = \tfrac{1}{2}\,\Bigl|\sum_k (x_k y_{k+1} - x_{k+1} y_k)\Bigr|`}
        reads={p("computed.shoelace")}
        symbols={[symbol("A", "A"), symbol("x_k,\\,y_k", "xk")]}
      />
      <p>{p("computed.both")}</p>
      <p>{p("computed.lines")}</p>
      <p>{p("computed.band")}</p>
      <p>{p("computed.solid")}</p>
      <Linked text={p("computed.link_needle")} exhibit="needle" />
    </>
  );
}

export function PegboardTrick() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("sweet.turn")}</p>
      <figure className="mx-auto w-full max-w-md space-y-2">
        <BoardView bands={SHAPES.fish} look="turns" />
        <figcaption className="text-center text-caption text-muted">{p("sweet.caption")}</figcaption>
      </figure>
      <Equation
        tex={String.raw`A = \sum_p \frac{\alpha_p}{360^\circ}`}
        reads={p("sweet.sum")}
        symbols={[symbol("A", "A"), symbol("p", "p"), symbol("\\alpha_p", "alpha", "°")]}
      />
      <p>{p("sweet.triangle")}</p>
      <p>{p("sweet.band")}</p>
      <p>{p("sweet.hole")}</p>
    </>
  );
}
