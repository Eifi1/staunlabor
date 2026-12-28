/**
 * The text below the play of the two equal balls: `DeadballModel`, `DeadballComputed`, `DeadballTrick`.
 *
 * Apart from `deadball-page.tsx` (the size limits): the page holds the state and the play, `deadball-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.deadball.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.deadball.${key}`), symbol };
}

/** A sentence and the exhibit it leads to. */
function Linked({ text, exhibit }: { text: string; exhibit: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  );
}

export function DeadballModel() {
  const { p, symbol } = useWords();
  const push = symbol("J", "J", "N·s");
  const ball = symbol("m", "m", "kg");
  const before = symbol("u", "u", "m/s");
  const after = symbol("v", "v", "m/s");
  const bounce = symbol("e", "e");
  const answers = symbol("M_e", "Me", "kg");
  return (
    <>
      <p>{p("model.words")}</p>
      <Equation tex={String.raw`J = m\,(u - v)`} reads={p("model.push")} symbols={[push, ball, before, after]} />
      <p>{p("model.bounce_intro")}</p>
      <Equation
        tex={String.raw`J = (1 + e)\,\frac{m\,M_e}{m + M_e}\,u`}
        reads={p("model.factor")}
        symbols={[push, bounce, ball, answers, before]}
      />
      <p>{p("model.tip_intro")}</p>
      <Equation
        tex={String.raw`\frac{J^2}{2 M_e} > M g\,\frac{\sqrt{H^2 + b^2} - H}{2}`}
        reads={p("model.tip")}
        symbols={[
          push,
          answers,
          symbol("M", "M", "kg"),
          symbol("g", "g", "m/s²"),
          symbol("H", "H", "m"),
          symbol("b", "b", "m"),
        ]}
      />
      <p>{p("model.energy")}</p>
      <p>{p("model.rubber")}</p>
      <p>{p("model.force")}</p>
      <p>{p("model.left_out")}</p>
      <Linked text={p("model.to_stackedballs")} exhibit="stackedballs" />
      <Linked text={p("model.to_bounce")} exhibit="bounce" />
      <Linked text={p("model.to_superball")} exhibit="superball" />
      <Linked text={p("model.to_dominoes")} exhibit="dominoes" />
    </>
  );
}

export function DeadballComputed() {
  const { p, symbol } = useWords();
  const height = symbol("H", "H", "m");
  const width = symbol("b", "b", "m");
  const gravity = symbol("g", "g", "m/s²");
  return (
    <>
      <p>{p("computed.strike_intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered}y = \frac{2\,(H^2 + b^2)}{3\,H} \\ M_e = \frac{3}{4}\,\frac{M\,H^2}{H^2 + b^2}\end{gathered}`}
        reads={p("computed.strike")}
        symbols={[symbol("y", "y", "m"), height, width, symbol("M_e", "Me", "kg"), symbol("M", "M", "kg")]}
      />
      <p>{p("computed.film_intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered}\ddot\theta = -\frac{g}{L}\,\sin\theta \\ \ddot\varphi = -\frac{3g}{4R}\,\sin(\alpha - \varphi)\end{gathered}`}
        reads={p("computed.film")}
        symbols={[
          symbol(String.raw`\theta`, "theta", "rad"),
          gravity,
          symbol("L", "L", "m"),
          symbol(String.raw`\varphi`, "phi", "rad"),
          symbol("R", "R", "m"),
          symbol(String.raw`\alpha`, "alpha", "rad"),
        ]}
      />
      <p>{p("computed.numbers")}</p>
    </>
  );
}

export function DeadballTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      <p>{p("sweet.twice")}</p>
      <p>{p("sweet.energy")}</p>
    </>
  );
}
