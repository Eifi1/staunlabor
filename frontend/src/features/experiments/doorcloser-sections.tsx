/**
 * The text below the play on the door that shuts gently: `DoorcloserModel`, `DoorcloserComputed`, `DoorcloserTrick`. The page holds
 * the state and the play, `doorcloser-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./doorcloser-views";
import { exhibitEntry, type Exhibit } from "./exhibits";

const BRAKE = "N·m·s/rad";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.doorcloser.${part}.${key}`);
}

/** What moves the door, and the brake that fits it. */
function BrakeEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`I\,\ddot\theta + c\,\dot\theta + k\,\theta = 0`}
        reads={m("motion")}
        symbols={[
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "rad" },
          { tex: "I", meaning: s("I"), unit: "kg·m²" },
          { tex: "c", meaning: s("c"), unit: BRAKE },
          { tex: "k", meaning: s("k"), unit: "N·m/rad" },
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} I = \frac{m\,b^2}{3} \\[4pt] c_c = 2\sqrt{k\,I} \qquad \zeta = \frac{c}{c_c} \end{gathered}`}
        reads={m("critical")}
        symbols={[
          { tex: "I", meaning: s("I"), unit: "kg·m²" },
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: "b", meaning: s("b"), unit: "m" },
          { tex: "k", meaning: s("k"), unit: "N·m/rad" },
          { tex: "c", meaning: s("c"), unit: BRAKE },
          { tex: "c_c", meaning: s("cc"), unit: BRAKE },
          { tex: String.raw`\zeta`, meaning: s("zeta") },
        ]}
      />
    </>
  );
}

/** What is left when the brake is too weak: the blow, or the way past the middle. */
function BlowEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`\begin{gathered} \omega_0 = \sqrt{\frac{k}{I}} \\[4pt] t_1 = \frac{\pi - \arccos\zeta}{\omega_0\sqrt{1 - \zeta^2}} \\[4pt] v = b\,\omega_0\,\theta_0\,e^{-\zeta\omega_0 t_1} \end{gathered}`}
        reads={m("slam")}
        symbols={[
          { tex: String.raw`\omega_0`, meaning: s("omega"), unit: "rad/s" },
          { tex: "k", meaning: s("k"), unit: "N·m/rad" },
          { tex: "I", meaning: s("I"), unit: "kg·m²" },
          { tex: "t_1", meaning: s("t1"), unit: "s" },
          { tex: String.raw`\zeta`, meaning: s("zeta") },
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: "b", meaning: s("b"), unit: "m" },
          { tex: String.raw`\theta_0`, meaning: s("theta0"), unit: "rad" },
        ]}
      />
      <Equation
        tex={String.raw`\theta_1 = \theta_0\,e^{-\pi\zeta/\sqrt{1 - \zeta^2}}`}
        reads={m("over")}
        symbols={[
          { tex: String.raw`\theta_1`, meaning: s("theta1"), unit: "°" },
          { tex: String.raw`\theta_0`, meaning: s("theta0"), unit: "°" },
          { tex: String.raw`\zeta`, meaning: s("zeta") },
        ]}
      />
    </>
  );
}

/** The exhibits beside this one, each with a sentence and its link. */
function Neighbours() {
  const { t } = useTranslation();
  const m = useWords("model");
  const links: [Exhibit, string][] = [
    ["shockabsorber", "to_shockabsorber"],
    ["circuit", "to_circuit"],
  ];
  return links.map(([exhibit, key]) => (
    <p key={exhibit}>
      {m(key)} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  ));
}

export function DoorcloserModel() {
  const m = useWords("model");
  return (
    <>
      <p>{m("oil")}</p>
      <BrakeEquations />
      <BlowEquations />
      <p>{m("heavy")}</p>
      <p>{m("real")}</p>
      <Neighbours />
    </>
  );
}

export function DoorcloserComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("closed")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \tau = \omega_0 t \qquad s = \sqrt{|1 - \zeta^2|} \\[6pt] \zeta < 1: \\ \theta = \theta_0\,e^{-\zeta\tau}\bigl(\cos s\tau + \tfrac{\zeta}{s}\sin s\tau\bigr) \\[6pt] \zeta = 1: \\ \theta = \theta_0\,e^{-\tau}(1 + \tau) \\[6pt] \zeta > 1: \\ \theta = \theta_0\,e^{-\zeta\tau}\bigl(\cosh s\tau + \tfrac{\zeta}{s}\sinh s\tau\bigr) \end{gathered}`}
        reads={c("solution")}
        symbols={[
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "°" },
          { tex: String.raw`\theta_0`, meaning: s("theta0"), unit: "°" },
          { tex: String.raw`\tau`, meaning: s("tau") },
          { tex: String.raw`\omega_0`, meaning: s("omega"), unit: "rad/s" },
          { tex: String.raw`\zeta`, meaning: s("zeta") },
          { tex: "s", meaning: s("s") },
        ]}
      />
      <Equation
        tex={String.raw`t \approx \frac{c}{k}\,\ln 90`}
        reads={c("creep")}
        symbols={[
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: "c", meaning: s("c"), unit: BRAKE },
          { tex: "k", meaning: s("k"), unit: "N·m/rad" },
        ]}
      />
      <p>{c("near")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function DoorcloserTrick() {
  const w = useWords("sweet");
  return (
    <>
      <p>{w("answer")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-2">
        <TrickView />
        <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
      </figure>
      <p>{w("numbers")}</p>
      <p>{w("swing")}</p>
    </>
  );
}
