/**
 * The text below the bike's play: `WheelieModel`, `WheelieComputed`, `WheelieTrick`.
 *
 * Apart from `wheelie-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `wheelie-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import type { Machine } from "./simulate/wheelie";
import { TrickView } from "./wheelie-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.wheelie.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.wheelie.${key}`), symbol };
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

/** The loads on the wheels and the two pushes that empty one of them. */
function LoadEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned} N_f &= m\,\frac{g\,b - a\,h}{L} \\ N_r &= m\,\frac{g\,(L - b) + a\,h}{L} \end{aligned}`}
        reads={p("model.loads")}
        symbols={[
          symbol("N_f", "Nf", "N"),
          symbol("N_r", "Nr", "N"),
          symbol("m", "m", "kg"),
          symbol("a", "a", "m/s²"),
          symbol("g", "g", "m/s²"),
          symbol("L", "L", "m"),
          symbol("b", "b", "m"),
          symbol("h", "h", "m"),
        ]}
      />
      <p>{p("model.load_numbers")}</p>
      <Equation
        tex={String.raw`a_{\text{max}} = g\,\frac{b}{h}, \quad d_{\text{max}} = g\,\frac{L - b}{h}`}
        reads={p("model.limits")}
        symbols={[
          symbol(String.raw`a_{\text{max}}`, "amax", "m/s²"),
          symbol(String.raw`d_{\text{max}}`, "dmax", "m/s²"),
        ]}
      />
      <p>{p("model.limit_numbers")}</p>
      <p>{p("model.measured")}</p>
    </>
  );
}

/** The tyres' grip and the engine's power. */
function RoadEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.grip_intro")}</p>
      <Equation
        tex={String.raw`a_\mu = \mu\,g\,\frac{L - b}{L - \mu\,h}, \quad \mu < \frac{b}{h}`}
        reads={p("model.grip")}
        symbols={[symbol(String.raw`a_\mu`, "amu", "m/s²"), symbol(String.raw`\mu`, "mu")]}
      />
      <p>{p("model.grip_numbers")}</p>
      <Equation
        tex={String.raw`P = m\,v\,a_{\text{max}}`}
        reads={p("model.power")}
        symbols={[symbol("P", "P", "W"), symbol("v", "v", "m/s")]}
      />
      <p>{p("model.power_numbers")}</p>
    </>
  );
}

export function WheelieModel() {
  const { p } = useWords();
  return (
    <>
      <LoadEquations />
      <RoadEquations />
      <Linked text={p("model.countersteer")} exhibit="countersteer" />
    </>
  );
}

export function WheelieComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.system")}</p>
      <Equation
        tex={String.raw`\begin{gathered} (k^2 + r^2)\,\ddot\theta = \\ a\,r\sin(\varphi + \theta) - g\,r\cos(\varphi + \theta) \end{gathered}`}
        reads={p("computed.turn")}
        symbols={[
          symbol(String.raw`\theta`, "theta", "rad"),
          symbol(String.raw`\varphi`, "phi", "rad"),
          symbol("r", "r", "m"),
          symbol("k", "k", "m"),
        ]}
      />
      <p>{p("computed.turn_numbers")}</p>
      <Equation
        tex={String.raw`a_{\text{hold}}(\theta) = g\cot(\varphi + \theta)`}
        reads={p("computed.hold")}
        symbols={[symbol(String.raw`a_{\text{hold}}`, "ahold", "m/s²")]}
      />
      <Linked text={p("computed.cartpole")} exhibit="cartpole" />
      <p>{p("computed.solved")}</p>
      <p>{p("computed.assumed")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function WheelieTrick({ machine }: { machine: Machine | null }) {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      <p>{p("sweet.pull")}</p>
      {machine && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView machine={machine} />
          <figcaption className="text-center text-caption text-muted">{p("trick.caption")}</figcaption>
        </figure>
      )}
      <Equation
        tex={String.raw`x = b - h\,\frac{a}{g}`}
        reads={p("sweet.foot")}
        symbols={[
          symbol("x", "x", "m"),
          symbol("b", "b", "m"),
          symbol("h", "h", "m"),
          symbol("a", "a", "m/s²"),
          symbol("g", "g", "m/s²"),
        ]}
      />
      <p>{p("sweet.after")}</p>
    </>
  );
}
