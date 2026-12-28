/**
 * The text below the play on throttle in the air: `MotojumpModel`, `MotojumpComputed`, `MotojumpTrick`. The page holds the state and the
 * play, `motojump-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { TrickView } from "./motojump-views";
import type { Jump } from "./simulate/motojump";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.motojump.${part}.${key}`);
}

/** What stays, and the torque that acts both ways. */
function SharingEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`D = J\,\Omega - I\,q`}
        reads={m("kept")}
        symbols={[
          { tex: "D", meaning: s("D"), unit: "kg·m²/s" },
          { tex: "J", meaning: s("J"), unit: "kg·m²" },
          { tex: String.raw`\Omega`, meaning: s("Omega"), unit: "rad/s" },
          { tex: "I", meaning: s("I"), unit: "kg·m²" },
          { tex: "q", meaning: s("q"), unit: "rad/s" },
        ]}
      />
      <Equation
        tex={String.raw`\Delta q = \frac{J}{I + J}\,\Delta\omega`}
        reads={m("gain")}
        symbols={[
          { tex: String.raw`\Delta q`, meaning: s("dq"), unit: "rad/s" },
          { tex: "J", meaning: s("J"), unit: "kg·m²" },
          { tex: "I", meaning: s("I"), unit: "kg·m²" },
          { tex: String.raw`\Delta\omega`, meaning: s("domega"), unit: "rad/s" },
        ]}
      />
    </>
  );
}

export function MotojumpModel() {
  const m = useWords("model");
  return (
    <>
      <p>{m("intro")}</p>
      <SharingEquations />
      <p>{m("numbers")}</p>
      <p>{m("limit")}</p>
      <p>{m("car")}</p>
      <p>{m("chosen")}</p>
    </>
  );
}

export function MotojumpComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`T = \frac{2\,v\,\sin\alpha}{g} \qquad \Omega_0 = \frac{v}{r}`}
        reads={c("start")}
        symbols={[
          { tex: "T", meaning: s("T"), unit: "s" },
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: String.raw`\alpha`, meaning: s("alpha"), unit: "°" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: String.raw`\Omega_0`, meaning: s("Omega0"), unit: "rad/s" },
          { tex: "r", meaning: s("r"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`\begin{aligned} \theta_T &= \alpha + q_0\,T \\ &\quad + \Delta q\,\Bigl(T - t_a - \frac{\tau}{2}\Bigr) \\[4pt] \tau &= \frac{I\,\lvert\Delta q\rvert}{M} \end{aligned}`}
        reads={c("landing")}
        symbols={[
          { tex: String.raw`\theta_T`, meaning: s("theta"), unit: "°" },
          { tex: String.raw`\alpha`, meaning: s("alpha"), unit: "°" },
          { tex: "q_0", meaning: s("q0"), unit: "rad/s" },
          { tex: "T", meaning: s("T"), unit: "s" },
          { tex: String.raw`\Delta q`, meaning: s("dq"), unit: "rad/s" },
          { tex: "t_a", meaning: s("ta"), unit: "s" },
          { tex: String.raw`\tau`, meaning: s("tau"), unit: "s" },
          { tex: "I", meaning: s("I"), unit: "kg·m²" },
          { tex: "M", meaning: s("M"), unit: "N·m" },
        ]}
      />
      <p>{c("closed")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

/** The exhibits nearest to this one, each after its sentence. */
const NEIGHBOURS: readonly Exhibit[] = ["reactionwheel", "wheelie", "cat"];

export function MotojumpTrick({ jump }: { jump: Jump | null }) {
  const { t } = useTranslation();
  const w = useWords("sweet");
  return (
    <>
      <p>{w("answer")}</p>
      <p>{w("early")}</p>
      {jump && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView jump={jump} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.motojump.trick.caption")}
          </figcaption>
        </figure>
      )}
      <p>{w("force")}</p>
      {NEIGHBOURS.map((exhibit) => (
        <p key={exhibit}>
          {w(exhibit)}{" "}
          <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
        </p>
      ))}
    </>
  );
}
