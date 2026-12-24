/**
 * The text below the spinner's play: `SpinnerModel`, `SpinnerComputed`, `SpinnerTrick`.
 *
 * Apart from `spinner-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the
 * state and the play, `spinner-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import type { Setup } from "./simulate/spinner";
import { TrickView } from "./spinner-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.spinner.symbols.${key}`),
    unit,
  });
  return { t, p: (key: string) => t(`experiments.spinner.${key}`), symbol };
}

/** How much turning the spinner holds, and what takes it away. */
function RunEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered} I = 3\left(\tfrac12\,m\,r^2 + m\,d^2\right) \\ {} + \tfrac12\,m_\mathrm{K}\,d^2 \end{gathered}`}
        reads={p("model.inertia")}
        symbols={[
          symbol("I", "I", "kg m²"),
          symbol("m", "m", "kg"),
          symbol("r", "r", "m"),
          symbol("d", "d", "m"),
          symbol(String.raw`m_\mathrm{K}`, "mK", "kg"),
        ]}
      />
      <Equation
        tex={String.raw`I\,\frac{\mathrm{d}\omega}{\mathrm{d}t} = -\left(M_0 + k_1\,\omega + k_2\,\omega^2\right)`}
        reads={p("model.brakes")}
        symbols={[
          symbol(String.raw`\omega`, "omega", "rad/s"),
          symbol("t", "t", "s"),
          symbol("M_0", "M0", "N m"),
          symbol("k_1", "k1", "N m s"),
          symbol("k_2", "k2", "N m s²"),
        ]}
      />
      <p>{p("model.measured")}</p>
      <p>{p("model.exponential")}</p>
      <Equation
        tex={String.raw`E = \tfrac12\,I\,\omega_0^2`}
        reads={p("model.energy")}
        symbols={[symbol("E", "E", "J"), symbol(String.raw`\omega_0`, "w0", "rad/s")]}
      />
    </>
  );
}

/** What the fingers feel. */
function HandEquations() {
  const { t, p, symbol } = useWords();
  return (
    <>
      <p>{p("model.hand_intro")}</p>
      <Equation
        tex={String.raw`M = \left|\frac{\mathrm{d}\vec L}{\mathrm{d}t}\right| = I\,\omega\,\frac{\pi}{T}`}
        reads={p("model.hand")}
        symbols={[symbol("M", "M", "N m"), symbol(String.raw`\vec L`, "L", "kg m²/s"), symbol("T", "T", "s")]}
      />
      {(["swivel", "flywheel"] as const).map((near) => (
        <p key={near}>
          {p(`model.${near}`)}{" "}
          <TextLink href={exhibitEntry(near).path}>{t(`experiments.exhibits.${near}.title`)}</TextLink>
        </p>
      ))}
    </>
  );
}

export function SpinnerModel() {
  return (
    <>
      <RunEquations />
      <HandEquations />
    </>
  );
}

export function SpinnerComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.system")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \omega(t) = \frac{\omega_0 - \left(a + \tfrac12\,b\,\omega_0\right) q}{1 + \left(\tfrac12\,b + c\,\omega_0\right) q} \\ q = \frac{\tanh\!\left(\sqrt{D}\,t\right)}{\sqrt{D}}, \quad D = \tfrac14\,b^2 - a\,c \end{gathered}`}
        reads={p("computed.speed")}
        symbols={[
          symbol("a", "a", "rad/s²"),
          symbol("b", "b", "1/s"),
          symbol("c", "c", "1/rad"),
          symbol("q", "q", "s"),
          symbol("D", "D", "1/s²"),
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} t_\mathrm{s} = \frac{\operatorname{artanh}\!\left(\sqrt{D}\,q_\mathrm{s}\right)}{\sqrt{D}} \\ q_\mathrm{s} = \frac{\omega_0}{a + \tfrac12\,b\,\omega_0} \end{gathered}`}
        reads={p("computed.stop")}
        symbols={[symbol(String.raw`t_\mathrm{s}`, "ts", "s"), symbol(String.raw`q_\mathrm{s}`, "qs", "s")]}
      />
      <p>{p("computed.assumed")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function SpinnerTrick({ start }: { start: Setup | null }) {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <p>{p("sweet.flick")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
          <TrickView start={start} />
          <figcaption className="text-center text-caption text-muted">{p("trick.caption")}</figcaption>
        </figure>
      )}
    </>
  );
}
