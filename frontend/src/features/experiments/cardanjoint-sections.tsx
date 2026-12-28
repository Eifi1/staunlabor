/**
 * The text below the play of the joint that jerks: `CardanjointModel`, `CardanjointComputed`, `CardanjointTrick`.
 * The page holds the state and the play, `cardanjoint-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { LeadChart } from "./cardanjoint-views";
import { exhibitEntry, type Exhibit } from "./exhibits";
import type { Setup } from "./simulate/cardanjoint";

/** The page's words, and the equations' symbols with their meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.cardanjoint.symbols.${key}`),
    unit,
  });
  return {
    p: (key: string) => t(`experiments.cardanjoint.${key}`),
    symbol,
    drive: symbol(String.raw`\theta`, "theta", "°"),
    driven: symbol(String.raw`\varphi`, "phi", "°"),
    bend: symbol(String.raw`\beta`, "beta", "°"),
    first: symbol(String.raw`\beta_1`, "beta1", "°"),
    second: symbol(String.raw`\beta_2`, "beta2", "°"),
    speed: symbol(String.raw`\omega_1`, "omega1", "rad/s"),
    after: symbol(String.raw`\omega_2`, "omega2", "rad/s"),
  };
}

export function CardanjointModel() {
  const w = useWords();
  const { p, symbol } = w;
  return (
    <>
      <p>{p("model.cross")}</p>
      <Equation
        tex={String.raw`\tan\varphi = \frac{\tan\theta}{\cos\beta}`}
        reads={p("model.angles")}
        symbols={[w.driven, w.drive, w.bend]}
      />
      <Equation
        tex={String.raw`\begin{gathered} \frac{\omega_2}{\omega_1} = \frac{\cos\beta}{1 - \sin^2\!\beta\,\cos^2\!\theta} \\[4pt] \cos\beta \le \frac{\omega_2}{\omega_1} \le \frac{1}{\cos\beta} \end{gathered}`}
        reads={p("model.speeds")}
        symbols={[w.after, w.speed, w.bend, w.drive]}
      />
      <p>{p("model.numbers")}</p>
      <Equation
        tex={String.raw`\cos\beta_e = \begin{cases} \cos\beta_1 / \cos\beta_2 & \text{(a)} \\ \cos\beta_1 \cdot \cos\beta_2 & \text{(b)} \end{cases}`}
        reads={p("model.together")}
        symbols={[symbol(String.raw`\beta_e`, "betae", "°"), w.first, w.second]}
      />
      <p>{p("model.history")}</p>
    </>
  );
}

export function CardanjointComputed() {
  const w = useWords();
  const { p, symbol } = w;
  return (
    <>
      <p>{p("computed.chain")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \cosh x = 1 + \frac{A^2 + B^2}{2\,c_1 c_2} \\[4pt] A = (1 - c_1 c_2)\,\sin\delta \\ B = (c_1 - c_2)\,\cos\delta \end{gathered}`}
        reads={p("computed.spread")}
        symbols={[
          symbol("x", "x"),
          symbol("c_1", "c1"),
          symbol("c_2", "c2"),
          symbol(String.raw`\delta`, "delta", "°"),
          symbol("A", "A"),
          symbol("B", "B"),
        ]}
      />
      <Equation
        tex={String.raw`\alpha = -\omega_1^2\,\frac{\cos\beta\,\sin^2\!\beta\,\sin 2\theta}{(1 - \sin^2\!\beta\,\cos^2\!\theta)^2}`}
        reads={p("computed.jolt")}
        symbols={[symbol(String.raw`\alpha`, "alpha", "rad/s²"), w.speed, w.bend, w.drive]}
      />
      <p>{p("computed.left_out")}</p>
    </>
  );
}

/** The exhibits nearest to this one, each after its sentence. */
const NEIGHBOURS: readonly Exhibit[] = ["sundial", "gears", "differential"];

export function CardanjointTrick({ setup }: { setup: Setup | null }) {
  const { t } = useTranslation();
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.answer")}</p>
      {setup && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <LeadChart setup={setup} />
          <figcaption className="text-center text-caption text-muted">{p("trick.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.set")}</p>
      <p>{p("sweet.parallel")}</p>
      <p>{p("sweet.still")}</p>
      {NEIGHBOURS.map((exhibit) => (
        <p key={exhibit}>
          {p(`sweet.to_${exhibit}`)}{" "}
          <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
        </p>
      ))}
    </>
  );
}
