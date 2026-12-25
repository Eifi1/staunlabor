/**
 * The text below the play of the soap bubbles as metal: `BubbleraftModel`, `BubbleraftComputed`, `BubbleraftTrick`.
 *
 * Apart from `bubbleraft-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state
 * and the play, `bubbleraft-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.bubbleraft.symbols.${key}`),
    unit,
  });
  return { t, p: (key: string) => t(`experiments.bubbleraft.${key}`), symbol };
}

/** The row over its valleys: without a gap, and how wide a gap is. */
function RowEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned} \frac{\mathrm{d}u_i}{\mathrm{d}t} ={}& k\,(u_{i+1} - 2u_i + u_{i-1}) \\ & - \sin 2\pi u_i + f \end{aligned}`}
        reads={p("model.row")}
        symbols={[symbol("u_i", "u"), symbol("i", "i"), symbol("t", "t"), symbol("k", "k"), symbol("f", "f")]}
      />
      <Equation
        tex={String.raw`\sin 2\pi u = f`}
        reads={p("model.perfect")}
        symbols={[symbol("u", "u_all"), symbol("f", "f")]}
      />
      <Equation
        tex={String.raw`\begin{gathered} u(x) = \frac{2}{\pi}\arctan e^{x/\ell} \\ \ell = \sqrt{\frac{k}{2\pi}} \end{gathered}`}
        reads={p("model.kink")}
        symbols={[symbol("u", "u_at"), symbol("x", "x"), symbol(String.raw`\ell`, "ell"), symbol("k", "k")]}
      />
      <p>{p("model.softer")}</p>
      <p>{p("model.bragg")}</p>
    </>
  );
}

/** What it means for copper: the perfect crystal, the dislocations in each other's way, the bend. */
function CopperEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.to_copper")}</p>
      <Equation
        tex={String.raw`\tau_{\mathrm{m}} = \frac{G}{2\pi}`}
        reads={p("model.ideal")}
        symbols={[symbol(String.raw`\tau_{\mathrm{m}}`, "tau_m", "Pa"), symbol("G", "G", "Pa")]}
      />
      <Equation
        tex={String.raw`\tau = \alpha\,G\,b\,\sqrt{\rho}`}
        reads={p("model.taylor")}
        symbols={[
          symbol(String.raw`\tau`, "tau", "Pa"),
          symbol(String.raw`\alpha`, "alpha"),
          symbol("G", "G", "Pa"),
          symbol("b", "b", "m"),
          symbol(String.raw`\rho`, "rho", "1/m²"),
        ]}
      />
      <Equation
        tex={String.raw`\rho = \frac{1}{r\,b}`}
        reads={p("model.bend")}
        symbols={[symbol(String.raw`\rho`, "rho_bend", "1/m²"), symbol("r", "r", "m"), symbol("b", "b", "m")]}
      />
    </>
  );
}

export function BubbleraftModel() {
  const { t, p } = useWords();
  return (
    <>
      <RowEquations />
      <CopperEquations />
      {(["packing", "steel"] as const).map((exhibit) => (
        <p key={exhibit}>
          {p(`model.to_${exhibit}`)}{" "}
          <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
        </p>
      ))}
    </>
  );
}

export function BubbleraftComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`u_i(t + \Delta t) = u_i(t) + F_i\,\Delta t`}
        reads={p("computed.step")}
        symbols={[symbol("u_i", "u"), symbol("F_i", "F"), symbol(String.raw`\Delta t`, "dt")]}
      />
      <Equation
        tex={String.raw`\sum_j \frac{\partial F_i}{\partial u_j}\,\delta_j = -F_i`}
        reads={p("computed.newton")}
        symbols={[symbol("F_i", "F"), symbol("u_j", "u_j"), symbol(String.raw`\delta_j`, "delta")]}
      />
      <p>{p("computed.estimate")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function BubbleraftTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <p>{p("sweet.carpet")}</p>
      <p>{p("sweet.harder")}</p>
    </>
  );
}
