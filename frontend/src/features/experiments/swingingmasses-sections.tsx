/**
 * The text below the play of the light weight that holds up the heavy one: `SwingingmassesModel`, `SwingingmassesComputed`,
 * `SwingingmassesTrick`. The page holds the state and the play, `swingingmasses-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import type { Setup } from "./simulate/swingingmasses";
import { BalanceChart, PullChart } from "./swingingmasses-views";

/** The page's words, and the equations' symbols with their meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.swingingmasses.symbols.${key}`),
    unit,
  });
  return {
    p: (key: string) => t(`experiments.swingingmasses.${key}`),
    heavy: symbol("M", "M", "kg"),
    light: symbol("m", "m", "kg"),
    gravity: symbol("g", "g", "m/s²"),
    pull: symbol("T", "T", "N"),
    string: symbol("r", "r", "m"),
    angle: symbol(String.raw`\theta`, "theta", "rad"),
    spin: symbol(String.raw`\dot\theta`, "spin", "rad/s"),
    symbol,
  };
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

export function SwingingmassesModel() {
  const w = useWords();
  const { p } = w;
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`a = g\,\frac{M - m}{M + m}`}
        reads={p("model.hanging")}
        symbols={[w.symbol("a", "a", "m/s²"), w.gravity, w.heavy, w.light]}
      />
      <Equation
        tex={String.raw`\begin{aligned} T &= \frac{M\,m}{M + m} \\ &\quad \cdot \bigl(g\,(1 + \cos\theta) + r\,\dot\theta^2\bigr) \end{aligned}`}
        reads={p("model.pull")}
        symbols={[w.pull, w.heavy, w.light, w.gravity, w.angle, w.string, w.spin]}
      />
      <p>{p("model.pull_numbers")}</p>
      <Equation
        tex={String.raw`\overline{T} = M\,g`}
        reads={p("model.mean")}
        symbols={[w.symbol(String.raw`\overline{T}`, "mean", "N"), w.heavy, w.gravity]}
      />
      <Equation
        tex={String.raw`\frac{M}{m} \approx 1 + \frac{\theta_0^2}{4}`}
        reads={p("model.small")}
        symbols={[w.heavy, w.light, w.symbol(String.raw`\theta_0`, "theta0", "rad")]}
      />
      <p>{p("model.close")}</p>
      <p>{p("model.paths")}</p>
      <p>{p("model.measured")}</p>
      <Linked text={p("model.to_looping")} exhibit="loopingpendulum" />
      <Linked text={p("model.to_pumping")} exhibit="pumping" />
    </>
  );
}

export function SwingingmassesComputed() {
  const w = useWords();
  const { p } = w;
  return (
    <>
      <p>{p("computed.intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned} (M + m)\,\ddot r &= m\,r\,\dot\theta^2 + m\,g\cos\theta \\ &\quad - M\,g \\[4pt] r\,\ddot\theta &= -2\,\dot r\,\dot\theta - g\sin\theta \end{aligned}`}
        reads={p("computed.system")}
        symbols={[w.heavy, w.light, w.string, w.angle, w.gravity]}
      />
      <p>{p("computed.solved")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function SwingingmassesTrick({ setup }: { setup: Setup | null }) {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <p>{p("sweet.numbers")}</p>
      {setup && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <PullChart setup={setup} />
          <figcaption className="text-center text-caption text-muted">{p("sweet.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.wider")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <BalanceChart />
        <figcaption className="text-center text-caption text-muted">{p("sweet.balance_caption")}</figcaption>
      </figure>
      <p>{p("sweet.runs_down")}</p>
    </>
  );
}
