/**
 * The text below the cell's play: `CellsizeModel`, `CellsizeComputed`, `CellsizeTrick`.
 *
 * Apart from `cellsize-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `cellsize-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./cellsize-views";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { figures, type Cell } from "./simulate/cellsize";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.cellsize.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.cellsize.${key}`), symbol };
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

/** How long the way takes, and how long the oxygen lasts. */
function TimeEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`t_w = \frac{R^2}{2\,n\,D}`}
        reads={p("model.way")}
        symbols={[symbol("t_w", "tw", "s"), symbol("R", "R", "m"), symbol("n", "n"), symbol("D", "D", "m²/s")]}
      />
      <p>{p("model.way_numbers")}</p>
      <Equation
        tex={String.raw`\tau = \frac{p_0}{a\,\Omega}`}
        reads={p("model.stock")}
        symbols={[
          symbol(String.raw`\tau`, "tau", "s"),
          symbol("p_0", "p0", "mmHg"),
          symbol("a", "a", "m³/(kg·s)"),
          symbol(String.raw`\Omega`, "Omega", "mmHg·kg/m³"),
        ]}
      />
      <p>{p("model.stock_numbers")}</p>
    </>
  );
}

/** The widest cell, and what is left of a wider one. */
function LimitEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`R_{\max} = \sqrt{2\,n\,D\,\tau}`}
        reads={p("model.limit")}
        symbols={[
          symbol(String.raw`R_{\max}`, "Rmax", "m"),
          symbol("n", "n"),
          symbol("D", "D", "m²/s"),
          symbol(String.raw`\tau`, "tau", "s"),
        ]}
      />
      <p>{p("model.limit_numbers")}</p>
      <Equation
        tex={String.raw`\begin{aligned} s &\approx \frac{A}{V}\,h, \qquad \frac{A}{V} = \frac{n}{R} \\ h &= \sqrt{2\,D\,\tau} \end{aligned}`}
        reads={p("model.skin")}
        symbols={[
          symbol("s", "s"),
          symbol("A", "A", "m²"),
          symbol("V", "V", "m³"),
          symbol("h", "h", "m"),
          symbol("n", "n"),
          symbol("R", "R", "m"),
          symbol("D", "D", "m²/s"),
          symbol(String.raw`\tau`, "tau", "s"),
        ]}
      />
      <p>{p("model.skin_numbers")}</p>
    </>
  );
}

export function CellsizeModel() {
  const { p } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <TimeEquations />
      <LimitEquations />
      <Linked text={p("model.link_scaling")} exhibit="scaling" />
      <Linked text={p("model.link_brownian")} exhibit="brownian" />
    </>
  );
}

export function CellsizeComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`\begin{gathered} \frac{\mathrm{d}^2 p}{\mathrm{d}r^2} + \frac{n-1}{r}\,\frac{\mathrm{d}p}{\mathrm{d}r} = \frac{a\,\Omega}{D} \\ p(R) = p_0 \end{gathered}`}
        reads={p("computed.balance")}
        symbols={[
          symbol("p", "p", "mmHg"),
          symbol("r", "r", "m"),
          symbol("n", "n"),
          symbol("a", "a", "m³/(kg·s)"),
          symbol(String.raw`\Omega`, "Omega", "mmHg·kg/m³"),
          symbol("D", "D", "m²/s"),
          symbol("R", "R", "m"),
          symbol("p_0", "p0", "mmHg"),
        ]}
      />
      <Equation
        tex={String.raw`p(r) = \frac{a\,\Omega}{6D}\left(r^2 + \frac{2\,r_k^3}{r} - 3\,r_k^2\right)`}
        reads={p("computed.ball")}
        symbols={[
          symbol("p", "p", "mmHg"),
          symbol("r", "r", "m"),
          symbol("r_k", "rk", "m"),
          symbol("a", "a", "m³/(kg·s)"),
          symbol(String.raw`\Omega`, "Omega", "mmHg·kg/m³"),
          symbol("D", "D", "m²/s"),
        ]}
      />
      <p>{p("computed.solved")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function CellsizeTrick({ cell }: { cell: Cell | null }) {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <p>{p("sweet.football")}</p>
      {cell && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView cell={cell} f={figures(cell)} />
          <figcaption className="text-center text-caption text-muted">{p("trick.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.big")}</p>
      <p>{p("sweet.nerve")}</p>
      <Linked text={p("sweet.finger")} exhibit="oxygen" />
      <p>{p("sweet.honest")}</p>
    </>
  );
}
