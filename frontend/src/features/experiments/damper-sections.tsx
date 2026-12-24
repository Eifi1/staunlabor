/**
 * The text below the ball in the tower's play: `DamperModel`, `DamperComputed`, `DamperTrick`.
 *
 * Apart from `damper-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `damper-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { LagView, PointsView } from "./damper-views";
import type { Setup } from "./simulate/damper";

/** The tower and the ball in it, each with its equation, and what the ball's pull is. */
function MotionEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.damper.model.${key}`);
  const s = (key: string) => t(`experiments.damper.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`\begin{gathered} \ddot x + 2\zeta_1\omega_1\,\dot x + \omega_1^2\,x \\ {} = \omega_1^2\,s\,\sin\varphi + \mu\,\big(\omega_2^2\,r + 2\zeta_2\omega_2\,\dot r\big) \end{gathered}`}
        reads={m("tower")}
        symbols={[
          { tex: "x", meaning: s("x"), unit: "cm" },
          { tex: "r", meaning: s("r"), unit: "cm" },
          { tex: String.raw`\omega_1`, meaning: s("omega1"), unit: "1/s" },
          { tex: String.raw`\zeta_1`, meaning: s("zeta1") },
          { tex: "s", meaning: s("s"), unit: "cm" },
          { tex: String.raw`\varphi`, meaning: s("phi"), unit: "rad" },
          { tex: String.raw`\mu`, meaning: s("mu") },
          { tex: String.raw`\omega_2`, meaning: s("omega2"), unit: "1/s" },
          { tex: String.raw`\zeta_2`, meaning: s("zeta2") },
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} \ddot r + 2\zeta_2\omega_2\,\dot r + \omega_2^2\,r = -\ddot x \\[4pt] \omega_2 = \sqrt{\frac{g}{L}} \end{gathered}`}
        reads={m("ball")}
        symbols={[
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: "L", meaning: s("L"), unit: "m" },
        ]}
      />
      <p>{m("ball_numbers")}</p>
      <Equation
        tex={String.raw`F = -m\,(\ddot x + \ddot r) = m\,\omega^2\,(x + r)`}
        reads={m("pull")}
        symbols={[
          { tex: "F", meaning: s("F"), unit: "N" },
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "1/s" },
          { tex: "x + r", meaning: s("place"), unit: "m" },
        ]}
      />
      <p>{m("pull_numbers")}</p>
    </>
  );
}

/** The ropes and the pistons that suit a ball, and what is left then. */
function TuningEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.damper.model.${key}`);
  const s = (key: string) => t(`experiments.damper.symbols.${key}`);
  return (
    <>
      <p>{m("tuning_intro")}</p>
      <Equation
        tex={String.raw`\frac{\omega_2}{\omega_1} = \frac{1}{1 + \mu}, \qquad \zeta_2 = \sqrt{\frac{3\mu}{8\,(1 + \mu)}}`}
        reads={m("best")}
        symbols={[
          { tex: String.raw`\omega_1,\ \omega_2`, meaning: s("both"), unit: "1/s" },
          { tex: String.raw`\mu`, meaning: s("mu") },
          { tex: String.raw`\zeta_2`, meaning: s("zeta2") },
        ]}
      />
      <Equation
        tex={String.raw`h = s\,\sqrt{1 + \frac{2}{\mu}}`}
        reads={m("height")}
        symbols={[
          { tex: "h", meaning: s("h"), unit: "cm" },
          { tex: "s", meaning: s("s"), unit: "cm" },
          { tex: String.raw`\mu`, meaning: s("mu") },
        ]}
      />
      <p>{m("best_numbers")}</p>
      <p>{m("wrong")}</p>
    </>
  );
}

export function DamperModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.damper.model.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <p>{m("assumed")}</p>
      <MotionEquations />
      <TuningEquations />
      <p>{m("gusts")}</p>
      <p>{m("real")}</p>
      <p>{m("elsewhere")}</p>
    </>
  );
}

export function DamperComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.damper.computed.${key}`);
  const s = (key: string) => t(`experiments.damper.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\begin{gathered} X = s\,\frac{P - \Omega^2}{\begin{gathered} (1 - \Omega^2 + 2i\zeta_1\Omega + \mu P) \\ {} \cdot (P - \Omega^2) - \mu P^2 \end{gathered}} \\[4pt] P = f^2 + 2i\zeta_2 f\,\Omega \end{gathered}`}
        reads={c("steady")}
        symbols={[
          { tex: "X", meaning: s("X"), unit: "cm" },
          { tex: String.raw`\Omega`, meaning: s("Omega") },
          { tex: "f", meaning: s("f") },
          { tex: "P", meaning: s("P") },
          { tex: "i", meaning: s("i") },
        ]}
      />
      <p>{c("solved")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function DamperTrick({ start }: { start: Setup | null }) {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.damper.sweet.${key}`);
  return (
    <>
      <p>{s("trick")}</p>
      <p>{s("heat")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <LagView setup={start} />
          <figcaption className="text-center text-caption text-muted">{s("lag_caption")}</figcaption>
        </figure>
      )}
      <p>{s("points")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <PointsView setup={start} />
          <figcaption className="text-center text-caption text-muted">{s("points_caption")}</figcaption>
        </figure>
      )}
    </>
  );
}
