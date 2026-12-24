/**
 * The text below the rope walker's play: `RopewalkModel`, `RopewalkComputed`, `RopewalkTrick`.
 *
 * Apart from `ropewalk-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `ropewalk-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { LengthChart } from "./ropewalk-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.ropewalk.symbols.${key}`),
    unit,
  });
  return { t, p: (key: string) => t(`experiments.ropewalk.${key}`), symbol };
}

/** How he tips, and what the pole adds to the moment of inertia. */
function TippingEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`I\,\ddot\theta = G\,\sin\theta, \qquad G = g \sum m\,h`}
        reads={p("model.tip")}
        symbols={[
          symbol("I", "I", "kg·m²"),
          symbol(String.raw`\theta`, "theta", "rad"),
          symbol("G", "G", "N·m"),
          symbol("g", "g", "m/s²"),
          symbol("m", "m", "kg"),
          symbol("h", "h", "m"),
        ]}
      />
      <Equation
        tex={String.raw`I = I_\text{K} + m_\text{S}\left(\frac{L^2}{12} + h^2 - \frac{2\,h\,s}{3} + \frac{s^2}{5}\right)`}
        reads={p("model.inertia")}
        symbols={[
          symbol(String.raw`I_\text{K}`, "IK", "kg·m²"),
          symbol(String.raw`m_\text{S}`, "mS", "kg"),
          symbol("L", "L", "m"),
          symbol("h", "hands", "m"),
          symbol("s", "s", "m"),
        ]}
      />
      <Equation
        tex={String.raw`T = \sqrt{\frac{I}{G}}, \qquad \theta \propto e^{t/T}`}
        reads={p("model.slowness")}
        symbols={[symbol("T", "T", "s"), symbol("t", "t", "s")]}
      />
      <p>{p("model.numbers")}</p>
    </>
  );
}

/** The answer that comes late, and how late it may come. */
function DelayEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.late_intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned} \ddot\theta(t) &= \frac{\sin\theta(t)}{T^2} \\ &\quad - p\,\theta(t - \tau) - d\,\dot\theta(t - \tau) \end{aligned}`}
        reads={p("model.feedback")}
        symbols={[symbol(String.raw`\tau`, "tau", "s"), symbol("p", "p", "1/s²"), symbol("d", "d", "1/s")]}
      />
      <Equation
        tex={String.raw`\tau < \sqrt{2}\;T`}
        reads={p("model.latest")}
        symbols={[symbol(String.raw`\tau`, "tau", "s"), symbol("T", "T", "s")]}
      />
      <p>{p("model.novices")}</p>
      <p>{p("model.stick")}</p>
      <Equation
        tex={String.raw`\tau_\text{H} < T\,\ln 2`}
        reads={p("model.hand")}
        symbols={[symbol(String.raw`\tau_\text{H}`, "tauH", "s"), symbol("T", "T", "s")]}
      />
    </>
  );
}

export function RopewalkModel() {
  const { t, p } = useWords();
  const link = (exhibit: Exhibit) => (
    <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
  );
  return (
    <>
      <TippingEquations />
      <DelayEquations />
      <p>
        {p("model.forks")} {link("forks")}
      </p>
      <p>
        {p("model.cartpole")} {link("cartpole")}
      </p>
      <p>
        {p("model.bicycle")} {link("bicycle")}
      </p>
    </>
  );
}

export function RopewalkComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.steps")}</p>
      <Equation
        tex={String.raw`\begin{gathered} t_\text{F} = T \int_0^{U} \frac{\mathrm{d}u}{\sqrt{1 - k^2 \cosh^2 u}} \\ k = \sin\frac{\theta_0}{2}, \qquad k \cosh U = \sin\frac{\theta_1}{2} \end{gathered}`}
        reads={p("computed.fall")}
        symbols={[
          symbol(String.raw`t_\text{F}`, "tF", "s"),
          symbol("T", "T", "s"),
          symbol("u,\\ U", "u"),
          symbol("k", "k"),
          symbol(String.raw`\theta_0,\ \theta_1`, "ends", "rad"),
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} p(\omega) = \left(\frac{1}{T^2} + \omega^2\right)\cos\omega\tau \\ \delta = \frac{p_\text{max} - 1/T^2}{p_\text{max} + 1/T^2} \end{gathered}`}
        reads={p("computed.region")}
        symbols={[
          symbol(String.raw`p(\omega)`, "pedge", "1/s²"),
          symbol(String.raw`\omega`, "omega", "1/s"),
          symbol(String.raw`p_\text{max}`, "pmax", "1/s²"),
          symbol(String.raw`\delta`, "delta"),
        ]}
      />
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function RopewalkTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      <p>{p("sweet.length")}</p>
      <p>{p("sweet.droop")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <LengthChart />
        <figcaption className="text-center text-caption text-muted">{p("lengths.caption")}</figcaption>
      </figure>
    </>
  );
}
