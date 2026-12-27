/**
 * The text below the play of what a mirror swaps: `MirrorswapModel`, `MirrorswapComputed`, `MirrorswapTrick`.
 *
 * Apart from `mirrorswap-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `mirrorswap-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { SheetView } from "./mirrorswap-views";

const POINT = String.raw`x,\,y,\,z`;

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.mirrorswap.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.mirrorswap.${key}`), symbol };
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

export function MirrorswapModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`(x,\,y,\,z) \to (x,\,y,\,-z)`}
        reads={p("model.flip")}
        symbols={[symbol(POINT, "xyz")]}
      />
      <p>{p("model.flip_more")}</p>
      <Equation
        tex={String.raw`\vec v' = \vec v - 2\,(\vec v\cdot\vec n)\,\vec n`}
        reads={p("model.normal")}
        symbols={[
          symbol(String.raw`\vec v`, "v"),
          symbol(String.raw`\vec v'`, "v_image"),
          symbol(String.raw`\vec n`, "n"),
        ]}
      />
      <p>{p("model.normal_more")}</p>
      <Equation
        tex={String.raw`\begin{aligned} R\,(x,\,y,\,z) &= (-x,\,y,\,-z) \\ M\,(x,\,y,\,z) &= (x,\,y,\,-z) \end{aligned}`}
        reads={p("model.turn")}
        symbols={[symbol("R", "R"), symbol("M", "M"), symbol(POINT, "xyz")]}
      />
      <p>{p("model.turn_more")}</p>
      <Equation
        tex={String.raw`\rho = 2\,\alpha = 180^\circ`}
        reads={p("model.corner")}
        symbols={[symbol(String.raw`\rho`, "rho", "°"), symbol(String.raw`\alpha`, "alpha", "°")]}
      />
      <p>{p("model.corner_more")}</p>
      <p>{p("model.more")}</p>
      <Linked text={p("model.link_kaleidoscope")} exhibit="kaleidoscope" />
      <Linked text={p("model.link_mirrormolecule")} exhibit="mirrormolecule" />
    </>
  );
}

export function MirrorswapComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.system")}</p>
      <Equation
        tex={String.raw`\begin{gathered} A = M\,R^{\mathsf T}, \quad \det A = -1 \\ A\,\vec d = -\vec d \end{gathered}`}
        reads={p("computed.left_over")}
        symbols={[symbol("A", "A"), symbol("M", "M"), symbol("R", "R"), symbol(String.raw`\vec d`, "d")]}
      />
      <Equation
        tex={String.raw`\delta = \frac{\varphi}{2}`}
        reads={p("computed.half")}
        symbols={[symbol(String.raw`\delta`, "delta", "°"), symbol(String.raw`\varphi`, "phi", "°")]}
      />
      <p>{p("computed.compared")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function MirrorswapTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      <p>{p("sweet.sheet")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <SheetView />
        <figcaption className="text-center text-caption text-muted">{p("sheets.caption")}</figcaption>
      </figure>
      <p>{p("sweet.people")}</p>
    </>
  );
}
