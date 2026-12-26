/**
 * The text below the play on the three knobs that hold the speed: `AutopilotModel`, `AutopilotComputed`, `AutopilotTrick`. The page
 * holds the state and the play, `autopilot-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./autopilot-views";
import { exhibitEntry, type Exhibit } from "./exhibits";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.autopilot.${part}.${key}`);
}

/** The symbols that stand in more than one formula. */
function useSymbols() {
  const s = useWords("symbols");
  return {
    e: { tex: "e", meaning: s("e"), unit: "m/s" },
    v: { tex: "v", meaning: s("v"), unit: "m/s" },
    u: { tex: "u", meaning: s("u") },
    u0: { tex: "u_0", meaning: s("u0") },
    kP: { tex: "k_P", meaning: s("kP"), unit: "1/(m/s)" },
    kI: { tex: "k_I", meaning: s("kI"), unit: "1/m" },
    kD: { tex: "k_D", meaning: s("kD"), unit: "1/(m/s²)" },
    f: { tex: "f", meaning: s("f") },
    tau: { tex: String.raw`\tau`, meaning: s("tau"), unit: "s" },
    a: { tex: "a", meaning: s("a"), unit: "1/s" },
    b: { tex: "b", meaning: s("b"), unit: "m/s²" },
  };
}

/** The three parts, and what each does by itself. */
function ControllerEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  const { e, v, u, u0, kP, kI, kD } = useSymbols();
  return (
    <>
      <Equation
        tex={String.raw`\begin{gathered} e = 20\,\text{m/s} - v \\[4pt] u = u_0 + k_P\,e + k_I\!\int\! e\,dt + k_D\,\dot e \end{gathered}`}
        reads={m("controller")}
        symbols={[e, v, u, u0, kP, kI, kD]}
      />
      <p>{m("three")}</p>
      <Equation
        tex={String.raw`e_\infty \approx \frac{u_h - u_0}{k_P}`}
        reads={m("rest")}
        symbols={[
          { tex: String.raw`e_\infty`, meaning: s("rest"), unit: "m/s" },
          { tex: "u_h", meaning: s("uh") },
          u0,
          kP,
        ]}
      />
    </>
  );
}

/** The car, its lagging engine, and where the swinging begins. */
function CarEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  const { v, f, tau, a, b, kP, kI, kD } = useSymbols();
  return (
    <>
      <Equation
        tex={String.raw`\begin{aligned} m\,\dot v = {} & f\,F(v) - m g\,C_r \\ & - k\,v^2 - m g\sin\theta \end{aligned}`}
        reads={m("car")}
        symbols={[
          { tex: "m", meaning: s("m"), unit: "kg" },
          v,
          f,
          { tex: "F(v)", meaning: s("F"), unit: "N" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: "C_r", meaning: s("Cr") },
          { tex: "k", meaning: s("k"), unit: "kg/m" },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "°" },
        ]}
      />
      <Equation
        tex={String.raw`\begin{aligned} \tau\,b\,k_I < {} & (1 + a\,\tau + b\,k_D) \\ & \cdot (a + b\,k_P) \end{aligned}`}
        reads={m("edge")}
        symbols={[tau, a, b, kP, kI, kD]}
      />
    </>
  );
}

/** The exhibits beside this one, each with a sentence and its link. */
function Neighbours() {
  const { t } = useTranslation();
  const m = useWords("model");
  const links: [Exhibit, string][] = [
    ["governor", "to_governor"],
    ["shower", "to_shower"],
    ["cartpole", "to_cartpole"],
  ];
  return links.map(([exhibit, key]) => (
    <p key={exhibit}>
      {m(key)} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  ));
}

export function AutopilotModel() {
  const m = useWords("model");
  return (
    <>
      <p>{m("loop")}</p>
      <ControllerEquations />
      <CarEquations />
      <p>{m("windup")}</p>
      <p>{m("real")}</p>
      <p>{m("history")}</p>
      <Neighbours />
    </>
  );
}

export function AutopilotComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  const { e, u, f, tau, a, b, kP, kI, kD } = useSymbols();
  return (
    <>
      <p>{c("steps")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \tau\,\dot f = u - f \\[4pt] \dot x = k_I\,e + 2\,(u - u_w) \end{gathered}`}
        reads={c("lag")}
        symbols={[tau, f, u, { tex: "x", meaning: s("x") }, kI, e, { tex: "u_w", meaning: s("uw") }]}
      />
      <Equation
        tex={String.raw`\begin{aligned} & \tau\,\lambda^3 + (1 + a\,\tau + b\,k_D)\,\lambda^2 \\ & + (a + b\,k_P)\,\lambda + b\,k_I = 0 \end{aligned}`}
        reads={c("roots")}
        symbols={[{ tex: String.raw`\lambda`, meaning: s("lambda"), unit: "1/s" }, tau, a, b, kP, kI, kD]}
      />
      <p>{c("numbers")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function AutopilotTrick() {
  const w = useWords("sweet");
  return (
    <>
      <p>{w("answer")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-2">
        <TrickView />
        <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
      </figure>
      <p>{w("numbers")}</p>
      <p>{w("eager")}</p>
    </>
  );
}
