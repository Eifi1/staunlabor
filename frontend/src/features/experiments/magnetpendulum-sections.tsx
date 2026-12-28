/**
 * The text below the play of the pendulum over three magnets: `MagnetpendulumModel`, `MagnetpendulumComputed`, `MagnetpendulumTrick`.
 * The page holds the state and the play, `magnetpendulum-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";

/** The page's words, and the equations' symbols with their meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.magnetpendulum.symbols.${key}`),
    unit,
  });
  return {
    p: (key: string) => t(`experiments.magnetpendulum.${key}`),
    place: symbol(String.raw`\vec r`, "r"),
    magnet: symbol(String.raw`\vec r_i`, "ri"),
    far: symbol("D_i", "D"),
    swing: symbol(String.raw`\omega_0`, "omega"),
    height: symbol("d", "d"),
    symbol,
  };
}

/** A sentence and the exhibit it leads to. */
function Linked({ text, exhibit }: { text: string; exhibit: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  );
}

export function MagnetpendulumModel() {
  const w = useWords();
  const { p } = w;
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned} \ddot{\vec r} = &-\omega_0^2\,\vec r - \alpha\,\dot{\vec r} \\[4pt] &+ \sum_{i=1}^{3} \frac{\vec r_i - \vec r}{D_i^3} \end{aligned}`}
        reads={p("model.motion")}
        symbols={[w.place, w.swing, w.symbol(String.raw`\alpha`, "alpha"), w.magnet, w.far]}
      />
      <p>{p("model.pulls")}</p>
      <Equation
        tex={String.raw`\begin{aligned} E = {}&\tfrac12\,v^2 + \tfrac12\,\omega_0^2\,r^2 \\[4pt] &- \sum_{i=1}^{3} \frac{1}{D_i} \end{aligned}`}
        reads={p("model.energy")}
        symbols={[w.symbol("E", "E"), w.symbol("v", "v"), w.symbol("r", "r_len"), w.swing, w.far]}
      />
      <p>{p("model.caught")}</p>
      <Equation
        tex={String.raw`f(\varepsilon) \sim \varepsilon^{\theta}`}
        reads={p("model.uncertain")}
        symbols={[w.symbol("f", "f"), w.symbol(String.raw`\varepsilon`, "eps"), w.symbol(String.raw`\theta`, "theta")]}
      />
      <p>{p("model.smooth")}</p>
      <Linked text={p("model.to_chaos")} exhibit="chaos" />
      <Linked text={p("model.to_mandelbrot")} exhibit="mandelbrot" />
    </>
  );
}

export function MagnetpendulumComputed() {
  const w = useWords();
  const { p } = w;
  return (
    <>
      <p>{p("computed.units")}</p>
      <Equation
        tex={String.raw`\tau = \omega_0\,\sqrt{L/g}`}
        reads={p("computed.time")}
        symbols={[w.symbol(String.raw`\tau`, "tau", "s"), w.swing, w.symbol("L", "L", "m"), w.symbol("g", "g", "m/s²")]}
      />
      <Equation
        tex={String.raw`\begin{aligned} D_i &= \sqrt{|\vec r_i - \vec r|^2 + d^2} \\[4pt] h &= 0.08\,\min_i D_i \end{aligned}`}
        reads={p("computed.step")}
        symbols={[w.far, w.place, w.magnet, w.height, w.symbol("h", "h")]}
      />
      <p>{p("computed.rounding")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function MagnetpendulumTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <p>{p("sweet.price")}</p>
      <p>{p("sweet.friction")}</p>
    </>
  );
}
