/**
 * The text below the play of falling from the tenth floor: `MousefallModel`, `MousefallComputed`, `MousefallTrick`.
 *
 * Apart from `mousefall-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `mousefall-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { TrickView } from "./mousefall-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.mousefall.symbols.${key}`),
    unit,
  });
  return { t, p: (key: string) => t(`experiments.mousefall.${key}`), symbol };
}

const VE = String.raw`v_\mathrm{e}`;
const LINKS = [
  ["scaling", "to_scaling"],
  ["parachute", "to_parachute"],
  ["raindrop", "to_raindrop"],
] as const;

export function MousefallModel() {
  const { t, p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`\tfrac12\,\rho\,C A\,${VE}^2 = m\,g \;\Rightarrow\; ${VE} = \sqrt{\frac{2\,m\,g}{\rho\,C A}}`}
        reads={p("model.balance")}
        symbols={[
          symbol(VE, "ve", "m/s"),
          symbol("m", "m", "kg"),
          symbol("g", "g", "m/s²"),
          symbol(String.raw`\rho`, "rho", "kg/m³"),
          symbol("C", "C"),
          symbol("A", "A", "m²"),
        ]}
      />
      <Equation
        tex={String.raw`A \propto m^{2/3} \;\Rightarrow\; ${VE} = v_\mathrm{M}\left(\frac{m}{m_\mathrm{M}}\right)^{1/6}`}
        reads={p("model.size")}
        symbols={[
          symbol("A", "A", "m²"),
          symbol("m", "m", "kg"),
          symbol(VE, "ve", "m/s"),
          symbol(String.raw`v_\mathrm{M}`, "vM", "m/s"),
          symbol(String.raw`m_\mathrm{M}`, "mM", "kg"),
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} h_0 = H\left(1 - e^{-h/H}\right) \\ H = \frac{${VE}^2}{2\,g}, \qquad \frac{E}{m} = g\,h_0 \end{gathered}`}
        reads={p("model.energy")}
        symbols={[
          symbol("h_0", "h0", "m"),
          symbol("h", "h", "m"),
          symbol("H", "H", "m"),
          symbol(VE, "ve", "m/s"),
          symbol("E/m", "Em", "J/kg"),
          symbol("g", "g", "m/s²"),
        ]}
      />
      <p>{p("model.cat")}</p>
      {LINKS.map(([exhibit, key]) => (
        <p key={exhibit}>
          {p(`model.${key}`)}{" "}
          <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
        </p>
      ))}
    </>
  );
}

export function MousefallComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`\frac{\mathrm{d}v}{\mathrm{d}t} = g\left(1 - \frac{v^2}{${VE}^2}\right)`}
        reads={p("computed.motion")}
        symbols={[symbol("v", "v", "m/s"), symbol("t", "t", "s"), symbol("g", "g", "m/s²"), symbol(VE, "ve", "m/s")]}
      />
      <Equation
        tex={String.raw`\begin{gathered} v = ${VE}\,\tanh\frac{g\,t}{${VE}} \\ h = \frac{${VE}^2}{g}\,\ln\cosh\frac{g\,t}{${VE}} \end{gathered}`}
        reads={p("computed.solved")}
        symbols={[
          symbol("v", "v", "m/s"),
          symbol("h", "h", "m"),
          symbol("t", "t", "s"),
          symbol("g", "g", "m/s²"),
          symbol(VE, "ve", "m/s"),
        ]}
      />
      <p>{p("computed.numbers")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function MousefallTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.surface")}</p>
      <p>{p("sweet.most")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickView />
        <figcaption className="text-center text-caption text-muted">{p("trick.caption")}</figcaption>
      </figure>
      <p>{p("sweet.low")}</p>
      <p>{p("sweet.landing")}</p>
    </>
  );
}
