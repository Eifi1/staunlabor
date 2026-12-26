/**
 * The text below the play on the arm that reckons backwards: `RobotarmModel`, `RobotarmComputed`, `RobotarmTrick`. The page holds the
 * state and the play, `robotarm-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { TrickView } from "./robotarm-views";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.robotarm.${part}.${key}`);
}

/** The symbols the formulas share, each with its words. */
function useSymbols() {
  const s = useWords("symbols");
  return {
    a: { tex: "a", meaning: s("a"), unit: "cm" },
    b: { tex: "b", meaning: s("b"), unit: "cm" },
    r: { tex: "r", meaning: s("r"), unit: "cm" },
    xy: { tex: String.raw`x,\ y`, meaning: s("xy"), unit: "cm" },
    shoulder: { tex: String.raw`\theta_1`, meaning: s("theta1"), unit: "°" },
    elbow: { tex: String.raw`\theta_2`, meaning: s("theta2"), unit: "°" },
  };
}

/** Forwards, and backwards by the triangle. */
function AngleEquations() {
  const m = useWords("model");
  const { a, b, r, xy, shoulder, elbow } = useSymbols();
  return (
    <>
      <Equation
        tex={String.raw`\begin{aligned} x &= a\cos\theta_1 + b\cos(\theta_1 + \theta_2) \\ y &= a\sin\theta_1 + b\sin(\theta_1 + \theta_2) \end{aligned}`}
        reads={m("forward")}
        symbols={[xy, a, b, shoulder, elbow]}
      />
      <p>{m("triangle")}</p>
      <Equation
        tex={String.raw`\begin{gathered} r^2 = x^2 + y^2 \\[4pt] \theta_2 = \pm\arccos\frac{r^2 - a^2 - b^2}{2ab} \end{gathered}`}
        reads={m("elbow")}
        symbols={[r, xy, elbow, a, b]}
      />
      <Equation
        tex={String.raw`\begin{aligned} \theta_1 &= \operatorname{atan2}(y,\,x) - \alpha \\ \alpha &= \operatorname{atan2}(b\sin\theta_2, \\ &\qquad\quad a + b\cos\theta_2) \end{aligned}`}
        reads={m("shoulder")}
        symbols={[
          shoulder,
          xy,
          { tex: String.raw`\alpha`, meaning: m("alpha"), unit: "°" },
          a,
          b,
          elbow,
          { tex: String.raw`\operatorname{atan2}`, meaning: m("atan2") },
        ]}
      />
    </>
  );
}

/** How far the arm reaches, and how fast the elbow must turn on the way there. */
function RimEquations() {
  const m = useWords("model");
  const { a, b, r, elbow } = useSymbols();
  return (
    <>
      <Equation tex={String.raw`|a - b| \le r \le a + b`} reads={m("ring")} symbols={[a, b, r]} />
      <Equation
        tex={String.raw`w = \frac{r}{a\,b\,|\sin\theta_2|}`}
        reads={m("rate")}
        symbols={[{ tex: "w", meaning: m("w"), unit: "rad/cm" }, r, a, b, elbow]}
      />
    </>
  );
}

/** The exhibits beside this one, each with a sentence and its link. */
function Neighbours() {
  const { t } = useTranslation();
  const m = useWords("model");
  const links: [Exhibit, string][] = [
    ["linkage", "to_linkage"],
    ["forearm", "to_forearm"],
  ];
  return links.map(([exhibit, key]) => (
    <p key={exhibit}>
      {m(key)} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  ));
}

export function RobotarmModel() {
  const m = useWords("model");
  return (
    <>
      <p>{m("arm")}</p>
      <AngleEquations />
      <RimEquations />
      <p>{m("more")}</p>
      <Neighbours />
    </>
  );
}

export function RobotarmComputed() {
  const c = useWords("computed");
  return (
    <>
      <p>{c("closed")}</p>
      <p>{c("many")}</p>
      <p>{c("ours")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function RobotarmTrick() {
  const w = useWords("sweet");
  return (
    <>
      <p>{w("answer")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-2">
        <TrickView />
        <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
      </figure>
      <p>{w("numbers")}</p>
      <p>{w("rim")}</p>
    </>
  );
}
