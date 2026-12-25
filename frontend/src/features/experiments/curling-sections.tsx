/**
 * The text below the curling stone's play: `CurlingModel`, `CurlingComputed`, `CurlingTrick`.
 *
 * Apart from `curling-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state
 * and the play, `curling-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./curling-views";
import type { Setup } from "./simulate/curling";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.curling.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.curling.${key}`), symbol };
}

export function CurlingModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \mathrm{d}\vec F = -\mu\,m\,g\;w(\theta)\,\mathrm{d}\theta\;\frac{\vec u}{|\vec u|} \\ \vec u = \begin{pmatrix} v - r\omega\sin\theta \\ r\omega\cos\theta \end{pmatrix} \end{gathered}`}
        reads={p("model.piece")}
        symbols={[
          symbol(String.raw`\vec F`, "F", "N"),
          symbol(String.raw`\mu`, "mu"),
          symbol("m", "m", "kg"),
          symbol("g", "g", "m/s²"),
          symbol(String.raw`\theta`, "theta", "rad"),
          symbol("w", "w", "1/rad"),
          symbol(String.raw`\vec u`, "u", "m/s"),
          symbol("v", "v", "m/s"),
          symbol("r", "r", "m"),
          symbol(String.raw`\omega`, "omega", "rad/s"),
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} w(\theta) = \frac{1 - a\cos\theta}{2\pi} \\ a_\mathrm{G} = -\frac{2\,\mu\,h}{r} \end{gathered}`}
        reads={p("model.load")}
        symbols={[symbol("a", "a"), symbol(String.raw`a_\mathrm{G}`, "aG"), symbol("h", "h", "m")]}
      />
      <Equation
        tex={String.raw`F_\mathrm{S} \approx A\,\mu\,m\,g\,\frac{r\omega}{v}, \quad A = \frac{a}{2}`}
        reads={p("model.side")}
        symbols={[symbol(String.raw`F_\mathrm{S}`, "FS", "N"), symbol("A", "A")]}
      />
      <p>{p("model.melting")}</p>
      <p>{p("model.open")}</p>
    </>
  );
}

export function CurlingComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.system")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \frac{\mathrm{d}v}{\mathrm{d}t} = \frac{F_\mathrm{L}}{m}, \quad \frac{\mathrm{d}\varphi}{\mathrm{d}t} = \frac{F_\mathrm{S}}{m\,v} \\ \frac{\mathrm{d}\omega}{\mathrm{d}t} = \frac{M}{I} \end{gathered}`}
        reads={p("computed.steps")}
        symbols={[
          symbol("t", "t", "s"),
          symbol(String.raw`F_\mathrm{L}`, "FL", "N"),
          symbol(String.raw`\varphi`, "phi", "rad"),
          symbol("M", "M", "N m"),
          symbol("I", "I", "kg m²"),
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} y = \int \frac{v^2}{2\mu g}\,\mathrm{d}\varphi \\ {} = \int \frac{v^2}{2\mu g}\cdot\frac{A\,\mu g\,r\omega}{v^2}\,\mathrm{d}t = \frac{A\,r\,\Theta}{2} \end{gathered}`}
        reads={p("computed.bound")}
        symbols={[symbol("y", "y", "m"), symbol(String.raw`\Theta`, "Theta", "rad")]}
      />
      <p>{p("computed.numbers")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function CurlingTrick({ start }: { start: Setup | null }) {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <p>{p("sweet.bound")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
          <TrickView start={start} />
          <figcaption className="text-center text-caption text-muted">{p("chart.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.open")}</p>
    </>
  );
}
