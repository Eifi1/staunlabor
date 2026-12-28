/**
 * The text below the play on the board that roars: `BullroarerModel`, `BullroarerComputed`, `BullroarerTrick`. The page holds the state and
 * the play, `bullroarer-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./bullroarer-views";
import { exhibitEntry, type Exhibit } from "./exhibits";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.bullroarer.${part}.${key}`);
}

/** The measured turning, and the air's torque behind it. */
function TurningEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`f = 1.6\,\frac{F}{W} - 5, \qquad f_T = 2f`}
        reads={m("turning")}
        symbols={[
          { tex: "f", meaning: s("f"), unit: "1/s" },
          { tex: "F", meaning: s("F"), unit: "1/s" },
          { tex: "W", meaning: s("W"), unit: "m" },
          { tex: "f_T", meaning: s("fT"), unit: "Hz" },
        ]}
      />
      <p>{m("numbers")}</p>
      <Equation
        tex={String.raw`M = \alpha\,\rho\,H\,W^4\,\omega\,(\omega_0 - \omega)`}
        reads={m("torque")}
        symbols={[
          { tex: "M", meaning: s("M"), unit: "N·m" },
          { tex: String.raw`\alpha`, meaning: s("alpha") },
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "kg/m³" },
          { tex: "H", meaning: s("H"), unit: "m" },
          { tex: "W", meaning: s("W"), unit: "m" },
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "rad/s" },
          { tex: String.raw`\omega_0`, meaning: s("omega0"), unit: "rad/s" },
        ]}
      />
    </>
  );
}

/** How far the air can wind the cord. */
function CordEquation() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <Equation
      tex={String.raw`\theta_h = \frac{\alpha\,\rho\,H\,W^4\,\omega_0^2}{4\,\kappa}`}
      reads={m("held")}
      symbols={[
        { tex: String.raw`\theta_h`, meaning: s("thetah"), unit: "rad" },
        { tex: String.raw`\alpha`, meaning: s("alpha") },
        { tex: String.raw`\rho`, meaning: s("rho"), unit: "kg/m³" },
        { tex: "H", meaning: s("H"), unit: "m" },
        { tex: "W", meaning: s("W"), unit: "m" },
        { tex: String.raw`\omega_0`, meaning: s("omega0"), unit: "rad/s" },
        { tex: String.raw`\kappa`, meaning: s("kappa"), unit: "N·m/rad" },
      ]}
    />
  );
}

export function BullroarerModel() {
  const m = useWords("model");
  return (
    <>
      <p>{m("intro")}</p>
      <TurningEquations />
      <p>{m("cord")}</p>
      <CordEquation />
      <p>{m("cord_numbers")}</p>
      <p>{m("chosen")}</p>
    </>
  );
}

export function BullroarerComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`\begin{aligned} I\,\ddot\theta &= \alpha\,\rho\,H\,W^4\,\dot\theta\,(\omega_0 - \lvert\dot\theta\rvert) \\ &\quad - \kappa\,\theta \end{aligned}`}
        reads={c("motion")}
        symbols={[
          { tex: "I", meaning: s("I"), unit: "kg·m²" },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "rad" },
          { tex: String.raw`\alpha`, meaning: s("alpha") },
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "kg/m³" },
          { tex: "H", meaning: s("H"), unit: "m" },
          { tex: "W", meaning: s("W"), unit: "m" },
          { tex: String.raw`\omega_0`, meaning: s("omega0"), unit: "rad/s" },
          { tex: String.raw`\kappa`, meaning: s("kappa"), unit: "N·m/rad" },
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} L_4 = 72 + 54\,\lg\frac{F}{2} \\[4pt] r = 4\ \text{m}\cdot 10^{(L_4 - L_h)/20} \end{gathered}`}
        reads={c("reach")}
        symbols={[
          { tex: "L_4", meaning: s("L4"), unit: "dB" },
          { tex: "F", meaning: s("F"), unit: "1/s" },
          { tex: "r", meaning: s("r"), unit: "m" },
          { tex: "L_h", meaning: s("Lh"), unit: "dB" },
        ]}
      />
      <p>{c("paper")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

/** The exhibits nearest to this one, each after its sentence. */
const NEIGHBOURS: readonly Exhibit[] = ["aeolian", "flutter"];

export function BullroarerTrick() {
  const { t } = useTranslation();
  const w = useWords("sweet");
  return (
    <>
      <p>{w("answer")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickView />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.bullroarer.trick.caption")}
        </figcaption>
      </figure>
      <p>{w("glide")}</p>
      <p>{w("far")}</p>
      {NEIGHBOURS.map((exhibit) => (
        <p key={exhibit}>
          {w(exhibit)}{" "}
          <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
        </p>
      ))}
    </>
  );
}
