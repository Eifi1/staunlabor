/**
 * The text below the tree's play: `TreewindModel`, `TreewindComputed`, `TreewindTrick`.
 *
 * Apart from `treewind-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state
 * and the play, `treewind-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import type { Tree } from "./simulate/treewind";
import { LoadChart } from "./treewind-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.treewind.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.treewind.${key}`), symbol };
}

export function TreewindModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`F = \tfrac{1}{2}\,\rho\,C\,A\,u^2`}
        reads={p("model.push")}
        symbols={[
          symbol("F", "F", "N"),
          symbol(String.raw`\rho`, "rho", "kg/m³"),
          symbol("C", "C"),
          symbol("A", "A", "m²"),
          symbol("u", "u", "m/s"),
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} C = c\,\left(\frac{u}{1\,\mathrm{m/s}}\right)^{-n} \\ F \propto u^{2-n} \end{gathered}`}
        reads={p("model.folds")}
        symbols={[symbol("c", "c"), symbol("n", "n")]}
      />
      <p>{p("model.measured")}</p>
      <Equation
        tex={String.raw`M = w\,F\,a`}
        reads={p("model.load")}
        symbols={[symbol("M", "M", "N m"), symbol("w", "w"), symbol("a", "a", "m")]}
      />
      <Equation
        tex={String.raw`\begin{gathered} M_\mathrm{T} = \frac{\pi}{32}\,k\,\sigma\,d^3\,\frac{a}{a - 1.3\,\mathrm{m}} \\ M_\mathrm{W} = K\,m \end{gathered}`}
        reads={p("model.limits")}
        symbols={[
          symbol(String.raw`M_\mathrm{T}`, "MT", "N m"),
          symbol("k", "k"),
          symbol(String.raw`\sigma`, "sigma", "Pa"),
          symbol("d", "d", "m"),
          symbol(String.raw`M_\mathrm{W}`, "MW", "N m"),
          symbol("K", "K", "N m/kg"),
          symbol("m", "m", "kg"),
        ]}
      />
      <p>{p("model.which")}</p>
    </>
  );
}

export function TreewindComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.direct")}</p>
      <Equation
        tex={String.raw`\begin{gathered} u_\mathrm{s} = u_0\,\sqrt{\frac{M_\mathrm{max}}{M_0}} \\ u_\mathrm{max} = u_0 \left(\frac{u_\mathrm{s}}{u_0}\right)^{\frac{2}{2-n}} \\ u_\mathrm{max} = u_\mathrm{s} \left(\frac{u_1}{u_0}\right)^{\frac{n}{2}} \end{gathered}`}
        reads={p("computed.wind")}
        symbols={[
          symbol(String.raw`u_\mathrm{s}`, "us", "m/s"),
          symbol(String.raw`u_\mathrm{max}`, "umax", "m/s"),
          symbol("u_0", "u0", "m/s"),
          symbol("u_1", "u1", "m/s"),
          symbol(String.raw`M_\mathrm{max}`, "Mmax", "N m"),
          symbol("M_0", "M0", "N m"),
        ]}
      />
      <p>{p("computed.numbers")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function TreewindTrick({ start }: { start: Tree | null }) {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.answer")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
          <LoadChart tree={start} />
          <figcaption className="text-center text-caption text-muted">{p("chart.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.gain")}</p>
      <p>{p("sweet.real")}</p>
    </>
  );
}
