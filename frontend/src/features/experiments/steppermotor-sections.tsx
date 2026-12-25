/**
 * The text below the play of the motor that counts: `SteppermotorModel`, `SteppermotorComputed`, `SteppermotorTrick`.
 *
 * Apart from `steppermotor-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the
 * state and the play, `steppermotor-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import type { Setup } from "./simulate/steppermotor";
import { TraceView } from "./steppermotor-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.steppermotor.symbols.${key}`),
    unit,
  });
  return { t, p: (key: string) => t(`experiments.steppermotor.${key}`), symbol };
}

/** The windings' pull, both on and one alone, and how far a pull draws a standing head back. */
function PullEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.pull_intro")}</p>
      <Equation
        tex={String.raw`F = F_0\,\sin\!\left(\tfrac{\pi}{2}\,(n - q)\right)`}
        reads={p("model.pull")}
        symbols={[symbol("F", "F", "N"), symbol("F_0", "F0", "N"), symbol("n", "n"), symbol("q", "q")]}
      />
      <p>{p("model.pull_numbers")}</p>
      <Equation
        tex={String.raw`F_0 = \frac{M_H}{r}, \qquad F_1 = \frac{F_0}{\sqrt{2}}`}
        reads={p("model.windings")}
        symbols={[
          symbol("F_0", "F0", "N"),
          symbol("M_H", "MH", "N·m"),
          symbol("r", "r", "m"),
          symbol("F_1", "F1", "N"),
        ]}
      />
      <p>{p("model.windings_numbers")}</p>
      <Equation
        tex={String.raw`\delta = \frac{2}{\pi}\,\arcsin\frac{F_Z}{F_0}`}
        reads={p("model.lag")}
        symbols={[symbol(String.raw`\delta`, "delta"), symbol("F_Z", "FZ", "N"), symbol("F_0", "F0", "N")]}
      />
      <p>{p("model.lag_numbers")}</p>
    </>
  );
}

export function SteppermotorModel() {
  const { t, p, symbol } = useWords();
  return (
    <>
      <PullEquations />
      <p>{p("model.motion_intro")}</p>
      <Equation
        tex={String.raw`m^{*}\,\ddot s = F - b\,\dot s - F_Z`}
        reads={p("model.motion")}
        symbols={[
          symbol("m^{*}", "mstar", "kg"),
          symbol("s", "s", "m"),
          symbol("F", "F", "N"),
          symbol("b", "b", "N·s/m"),
          symbol("F_Z", "FZ", "N"),
        ]}
      />
      <p>{p("model.beat_intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered} f = \frac{1}{2\pi}\sqrt{\frac{p\,M_H}{J}}, \\[0.4em] J = J_R + m\,r^2 \end{gathered}`}
        reads={p("model.beat")}
        symbols={[
          symbol("f", "f", "Hz"),
          symbol("p", "p"),
          symbol("M_H", "MH", "N·m"),
          symbol("J", "J", "kg·m²"),
          symbol("J_R", "JR", "kg·m²"),
          symbol("m", "m", "kg"),
          symbol("r", "r", "m"),
        ]}
      />
      <p>{p("model.beat_numbers")}</p>
      <p>{p("model.chance")}</p>
      <p>
        {p("model.rotor")}{" "}
        <TextLink href={exhibitEntry("rotor").path}>{t("experiments.exhibits.rotor.title")}</TextLink>
      </p>
    </>
  );
}

export function SteppermotorComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.steps")}</p>
      <p>{p("computed.ramp_intro")}</p>
      <Equation
        tex={String.raw`v_{\text{max}} = \sqrt{a\,N}`}
        reads={p("computed.ramp")}
        symbols={[symbol(String.raw`v_{\text{max}}`, "vmax", "1/s"), symbol("a", "a", "1/s²"), symbol("N", "N")]}
      />
      <p>{p("computed.chosen")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function SteppermotorTrick({ start }: { start: Setup | null }) {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      <p>{p("sweet.stumble")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TraceView start={start} />
          <figcaption className="text-center text-caption text-muted">{p("chart.trace_caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.four")}</p>
      <p>{p("sweet.home")}</p>
    </>
  );
}
