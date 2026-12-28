/**
 * The text below the play of the Catherine wheel: `FirewheelModel`, `FirewheelComputed`, `FirewheelTrick`.
 * The page holds the state and the play, `firewheel-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { BalanceChart } from "./firewheel-views";
import type { Setup } from "./simulate/firewheel";

/** The page's words, and the equations' symbols with their meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.firewheel.symbols.${key}`),
    unit,
  });
  return {
    p: (key: string) => t(`experiments.firewheel.${key}`),
    symbol,
    inertia: symbol("I", "I", "kg·m²"),
    omega: symbol(String.raw`\omega`, "omega", "1/s"),
    rockets: symbol("n", "n"),
    thrust: symbol("F", "F", "N"),
    radius: symbol("R", "R", "m"),
    pin: symbol(String.raw`M_\text{Z}`, "MZ", "N·m"),
    air: symbol("k", "k", "N·m·s²"),
    top: symbol(String.raw`\omega_\text{max}`, "omegamax", "1/s"),
  };
}

export function FirewheelModel() {
  const w = useWords();
  const { p, symbol } = w;
  return (
    <>
      <p>{p("model.push")}</p>
      <Equation
        tex={String.raw`I\,\frac{\mathrm{d}\omega}{\mathrm{d}t} = n\,F\,R - M_\text{Z} - k\,\omega^2`}
        reads={p("model.balance")}
        symbols={[w.inertia, w.omega, symbol("t", "t", "s"), w.rockets, w.thrust, w.radius, w.pin, w.air]}
      />
      <Equation
        tex={String.raw`k = \varrho\,C\left(A\,R^3 + \frac{d\,R^4}{4}\right)`}
        reads={p("model.air")}
        symbols={[
          w.air,
          symbol(String.raw`\varrho`, "rho", "kg/m³"),
          symbol("C", "C"),
          symbol("A", "A", "m²"),
          symbol("d", "d", "m"),
          w.radius,
        ]}
      />
      <p>{p("model.bar")}</p>
      <p>{p("model.gas")}</p>
      <Equation
        tex={String.raw`v = u\,\ln\frac{m_0}{m_1}`}
        reads={p("model.vacuum")}
        symbols={[
          symbol("v", "v", "m/s"),
          symbol("u", "u", "m/s"),
          symbol("m_0", "m0", "kg"),
          symbol("m_1", "m1", "kg"),
        ]}
      />
    </>
  );
}

export function FirewheelComputed() {
  const w = useWords();
  const { p, symbol } = w;
  return (
    <>
      <p>{p("computed.solved")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \omega = \omega_\text{max}\,\tanh(k\,\omega_\text{max}\,s) \\[4pt] s = \frac{1}{n\,q\,R^2}\,\ln\frac{I_0}{I} \end{gathered}`}
        reads={p("computed.course")}
        symbols={[
          w.omega,
          w.top,
          w.air,
          symbol("s", "s", "1/(N·m·s)"),
          w.rockets,
          symbol("q", "q", "kg/s"),
          w.radius,
          symbol("I_0", "I0", "kg·m²"),
          w.inertia,
        ]}
      />
      <p>{p("computed.figures")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

/** The exhibits nearest to this one, each after its sentence. */
const NEIGHBOURS: readonly Exhibit[] = ["sprinkler", "rocketequation", "fireworks"];

export function FirewheelTrick({ setup }: { setup: Setup | null }) {
  const { t } = useTranslation();
  const w = useWords();
  const { p } = w;
  return (
    <>
      <p>{p("sweet.answer")}</p>
      {setup && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <BalanceChart setup={setup} />
          <figcaption className="text-center text-caption text-muted">{p("balance.caption")}</figcaption>
        </figure>
      )}
      <Equation
        tex={String.raw`\omega_\text{max} = \sqrt{\frac{n\,F\,R - M_\text{Z}}{k}}`}
        reads={p("sweet.top")}
        symbols={[w.top, w.rockets, w.thrust, w.radius, w.pin, w.air]}
      />
      <p>{p("sweet.half")}</p>
      <p>{p("sweet.size")}</p>
      <p>{p("sweet.work")}</p>
      {NEIGHBOURS.map((exhibit) => (
        <p key={exhibit}>
          {p(`sweet.to_${exhibit}`)}{" "}
          <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
        </p>
      ))}
    </>
  );
}
