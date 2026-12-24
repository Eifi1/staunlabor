/**
 * The text below the shrew's play: `ShrewModel`, `ShrewComputed`, `ShrewTrick`.
 *
 * Apart from `shrew-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `shrew-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { TrickView } from "./shrew-views";
import type { Setup } from "./simulate/shrew";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.shrew.symbols.${key}`),
    unit,
  });
  return { t, p: (key: string) => t(`experiments.shrew.${key}`), symbol };
}

/** The warmth made and lost, and the food for it. */
function HeatEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`R = 3.4\ \mathrm{W}\cdot M^{3/4}`}
        reads={p("model.rest")}
        symbols={[symbol("R", "R", "W"), symbol("M", "M", "kg")]}
      />
      <Equation
        tex={String.raw`\begin{gathered} V = \frac{5.7\ \mathrm{mW/K}}{p}\,W^{0.495} \\ {} \cdot (37\ {}^\circ\mathrm{C} - T_\mathrm{L}) \end{gathered}`}
        reads={p("model.loss")}
        symbols={[
          symbol("V", "V", "W"),
          symbol("W", "W", "g"),
          symbol("p", "p"),
          symbol(String.raw`T_\mathrm{L}`, "TL", "°C"),
        ]}
      />
      <Equation
        tex={String.raw`m = \frac{\max(3R,\,V)\cdot 86\,400\ \mathrm{s}}{4.7\ \mathrm{kJ/g}}`}
        reads={p("model.food")}
        symbols={[symbol("m", "m", "g")]}
      />
      <Equation
        tex={String.raw`T_\mathrm{k} = 37\ {}^\circ\mathrm{C} - \frac{37\ {}^\circ\mathrm{C} - T_\mathrm{L}}{V}\,R`}
        reads={p("model.critical")}
        symbols={[symbol(String.raw`T_\mathrm{k}`, "Tk", "°C")]}
      />
      <Equation
        tex={String.raw`t = \frac{f\,W\cdot 37\ \mathrm{kJ/g}}{\max(3R,\,V)}`}
        reads={p("model.fast")}
        symbols={[symbol("t", "t", "s"), symbol("f", "f")]}
      />
    </>
  );
}

export function ShrewModel() {
  const { t, p } = useWords();
  return (
    <>
      <HeatEquations />
      <p>{p("model.measured")}</p>
      <p>{p("model.wild")}</p>
      <p>{p("model.colder")}</p>
      <p>{p("model.torpor")}</p>
      {(["scaling", "thermos"] as const).map((near) => (
        <p key={near}>
          {p(`model.${near}`)}{" "}
          <TextLink href={exhibitEntry(near).path}>{t(`experiments.exhibits.${near}.title`)}</TextLink>
        </p>
      ))}
    </>
  );
}

export function ShrewComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.system")}</p>
      <Equation
        tex={String.raw`\begin{gathered} c\,M\,\frac{\mathrm{d}T}{\mathrm{d}t} = R\cdot 2.5^{(T - 37\,{}^\circ\mathrm{C})/10\,\mathrm{K}} \\ {} - G\,(T - T_\mathrm{L}), \qquad \tau = \frac{c\,M}{G} \end{gathered}`}
        reads={p("computed.night")}
        symbols={[
          symbol("c", "c", "J/(kg K)"),
          symbol("T", "T", "°C"),
          symbol("G", "G", "W/K"),
          symbol(String.raw`\tau`, "tau", "s"),
        ]}
      />
      <Equation
        tex={String.raw`M_\mathrm{w} = \left(\frac{V_1}{3.4\ \mathrm{W}}\right)^{1/0.255}\,\mathrm{kg}`}
        reads={p("computed.crossing")}
        symbols={[symbol(String.raw`M_\mathrm{w}`, "Mw", "kg"), symbol("V_1", "V1", "W")]}
      />
      <p>{p("computed.assumed")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function ShrewTrick({ setup }: { setup: Setup | null }) {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <p>{p("sweet.crossing")}</p>
      {setup && (
        <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
          <TrickView setup={setup} />
          <figcaption className="text-center text-caption text-muted">{p("trick.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.always")}</p>
    </>
  );
}
