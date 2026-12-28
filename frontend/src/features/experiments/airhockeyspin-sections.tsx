/**
 * The text below the play of the hit that turns: `AirhockeyspinModel`, `AirhockeyspinComputed`, `AirhockeyspinTrick`.
 * The page holds the state and the play, `airhockeyspin-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { PlaceChart } from "./airhockeyspin-views";
import { exhibitEntry, type Exhibit } from "./exhibits";
import type { Setup } from "./simulate/airhockeyspin";

/** The page's words, and the equations' symbols with their meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.airhockeyspin.symbols.${key}`),
    unit,
  });
  return {
    p: (key: string) => t(`experiments.airhockeyspin.${key}`),
    symbol,
    flight: symbol("v", "v", "m/s"),
    push: symbol("J", "J", "N·s"),
    mass: symbol("m", "m", "kg"),
    turning: symbol(String.raw`\omega`, "omega", "rad/s"),
    beside: symbol("b", "b", "m"),
    inertia: symbol("I", "I", "kg·m²"),
    hammer: symbol("M", "M", "kg"),
    coming: symbol("u", "u", "m/s"),
    bounce: symbol("e", "e"),
    answers: symbol("m_b", "mb", "kg"),
  };
}

export function AirhockeyspinModel() {
  const w = useWords();
  const { p } = w;
  return (
    <>
      <p>{p("model.push_intro")}</p>
      <Equation
        tex={String.raw`v = \frac{J}{m}, \qquad \omega = \frac{J\,b}{I}`}
        reads={p("model.push")}
        symbols={[w.flight, w.push, w.mass, w.turning, w.beside, w.inertia]}
      />
      <p>{p("model.energy_intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered} E = \tfrac12\,J\,(v + \omega b) \\[4pt] = \tfrac12\,m v^2 + \tfrac12\,I \omega^2 \end{gathered}`}
        reads={p("model.energy")}
        symbols={[w.symbol("E", "E", "J"), w.push, w.flight, w.turning, w.beside, w.mass, w.inertia]}
      />
      <p>{p("model.hammer_intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \frac{1}{m_b} = \frac{1}{m} + \frac{b^2}{I} \\[4pt] J = \frac{(1 + e)\,u}{1/M + 1/m_b} \end{gathered}`}
        reads={p("model.hammer")}
        symbols={[w.answers, w.mass, w.beside, w.inertia, w.push, w.bounce, w.coming, w.hammer]}
      />
      <p>{p("model.light")}</p>
      <p>{p("model.left_out")}</p>
    </>
  );
}

export function AirhockeyspinComputed() {
  const w = useWords();
  const { p, symbol } = w;
  return (
    <>
      <p>{p("computed.closed")}</p>
      <Equation
        tex={String.raw`\begin{gathered} I = \tfrac18\,m\,B^2 \quad \text{(a)} \\ I = \tfrac1{12}\,m\,B^2 \quad \text{(b)} \end{gathered}`}
        reads={p("computed.inertia")}
        symbols={[w.inertia, w.mass, symbol("B", "B", "m")]}
      />
      <Equation
        tex={String.raw`W = \frac{(1 - e^2)\,u^2}{2\,(1/M + 1/m_b)}`}
        reads={p("computed.heat")}
        symbols={[symbol("W", "W", "J"), w.bounce, w.coming, w.hammer, w.answers]}
      />
      <p>{p("computed.turns")}</p>
    </>
  );
}

/** The exhibits nearest to this one, each after its sentence. */
const NEIGHBOURS: readonly Exhibit[] = ["sweetspot", "baton", "deadball"];

export function AirhockeyspinTrick({ start }: { start: Setup | null }) {
  const { t } = useTranslation();
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <p>{p("sweet.source")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <PlaceChart start={start} />
          <figcaption className="text-center text-caption text-muted">{p("chart.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.swing")}</p>
      <p>{p("sweet.bullet")}</p>
      {NEIGHBOURS.map((exhibit) => (
        <p key={exhibit}>
          {p(`sweet.to_${exhibit}`)}{" "}
          <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
        </p>
      ))}
    </>
  );
}
