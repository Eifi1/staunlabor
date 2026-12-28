/**
 * The text below the play of the roast's page: `RoastModel`, `RoastComputed`, `RoastTrick`. The page holds the state and the play,
 * `roast-views.tsx` the drawings.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { TrickView } from "./roast-views";
import { figures, run, type Roast } from "./simulate/roast";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.roast.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.roast.${key}`), symbol };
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

export function RoastModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`\frac{\partial T}{\partial t} = \frac{\alpha}{r^2}\,\frac{\partial}{\partial r}\!\left(r^2\,\frac{\partial T}{\partial r}\right)`}
        reads={p("model.heat")}
        symbols={[
          symbol("T", "T", "°C"),
          symbol("t", "t", "s"),
          symbol("r", "r", "m"),
          symbol(String.raw`\alpha`, "alpha", "m²/s"),
        ]}
      />
      <Equation
        tex={String.raw`\alpha = \frac{k}{\rho\,c}`}
        reads={p("model.diffusivity")}
        symbols={[
          symbol(String.raw`\alpha`, "alpha", "m²/s"),
          symbol("k", "k", "W/(m·K)"),
          symbol(String.raw`\rho`, "rho", "kg/m³"),
          symbol("c", "c", "J/(kg·K)"),
        ]}
      />
      <p>{p("model.surface")}</p>
      <Equation
        tex={String.raw`\begin{aligned} q = h\,\Big[ & (T_L - T_O) \\ & - w\,\frac{p(T_O) - p_L}{\gamma} \Big] \end{aligned}`}
        reads={p("model.balance")}
        symbols={[
          symbol("q", "q", "W/m²"),
          symbol("h", "h", "W/(m²·K)"),
          symbol("T_L", "TL", "°C"),
          symbol("T_O", "TO", "°C"),
          symbol("w", "w"),
          symbol("p(T_O)", "pO", "Pa"),
          symbol("p_L", "pL", "Pa"),
          symbol(String.raw`\gamma`, "gamma", "Pa/K"),
        ]}
      />
      <p>{p("model.wet")}</p>
      <p>{p("model.measured")}</p>
      <p>{p("model.size")}</p>
      <Equation
        tex={String.raw`t \sim \frac{R^2}{\alpha} \sim M^{2/3}`}
        reads={p("model.scaling")}
        symbols={[
          symbol("t", "t", "s"),
          symbol("R", "R", "m"),
          symbol(String.raw`\alpha`, "alpha", "m²/s"),
          symbol("M", "M", "kg"),
        ]}
      />
    </>
  );
}

export function RoastComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.shells")}</p>
      <Equation
        tex={String.raw`\begin{gathered} T_i' = T_i + \frac{3}{5}\cdot\frac{F_{i+1} - F_i}{(i+1)^3 - i^3} \\[4pt] F_i = i^2\,(T_i - T_{i-1}) \end{gathered}`}
        reads={p("computed.step")}
        symbols={[symbol("T_i", "Ti", "°C"), symbol("T_i'", "Tnew", "°C"), symbol("i", "i"), symbol("F_i", "Fi", "K")]}
      />
      <p>{p("computed.numbers")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function RoastTrick({ roast }: { roast: Roast | null }) {
  const { p } = useWords();
  const course = useMemo(() => (roast ? run(roast) : null), [roast]);
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <p>{p("sweet.hump")}</p>
      {roast && course && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView course={course} shown={figures(roast, course)} />
          <figcaption className="text-center text-caption text-muted">{p("trick.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.oven")}</p>
      <p>{p("sweet.juice")}</p>
      <Linked text={p("sweet.egg")} exhibit="egg" />
    </>
  );
}
