/**
 * The text below the play of the mug that catches itself: `LoopingpendulumModel`, `LoopingpendulumComputed`, `LoopingpendulumTrick`.
 * The page holds the state and the play, `loopingpendulum-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { PullChart } from "./loopingpendulum-views";
import type { Setup } from "./simulate/loopingpendulum";

/** The page's words, and the equations' symbols with their meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.loopingpendulum.symbols.${key}`),
    unit,
  });
  return {
    p: (key: string) => t(`experiments.loopingpendulum.${key}`),
    nutPull: symbol("T_1", "T1", "N"),
    mugPull: symbol("T_2", "T2", "N"),
    mu: symbol(String.raw`\mu`, "mu"),
    angle: symbol(String.raw`\theta`, "theta", "rad"),
    mug: symbol("M", "M", "kg"),
    nut: symbol("m", "m", "kg"),
    gravity: symbol("g", "g", "m/s²"),
    free: symbol(String.raw`\ell`, "l", "m"),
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

export function LoopingpendulumModel() {
  const w = useWords();
  const { p } = w;
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`m\,\ell^2\,\dot\theta \approx \text{const.}`}
        reads={p("model.pirouette")}
        symbols={[w.nut, w.free, w.spin]}
      />
      <p>{p("model.pirouette_numbers")}</p>
      <Linked text={p("model.to_platform")} exhibit="platform" />
      <Equation
        tex={String.raw`T_1 \approx m\,\ell\,\dot\theta^2`}
        reads={p("model.pull")}
        symbols={[w.nutPull, w.nut, w.free, w.spin]}
      />
      <Equation
        tex={String.raw`T_2 = T_1\,e^{\mu\theta}`}
        reads={p("model.capstan")}
        symbols={[w.mugPull, w.nutPull, w.mu, w.angle]}
      />
      <p>{p("model.capstan_numbers")}</p>
      <Linked text={p("model.to_capstan")} exhibit="capstan" />
      <Equation
        tex={String.raw`M\,g \le T_1\,e^{\mu\theta}`}
        reads={p("model.holds")}
        symbols={[w.mug, w.gravity, w.nutPull, w.mu, w.angle]}
      />
      <Equation
        tex={String.raw`M\,g\,s = E_m + Q + W`}
        reads={p("model.energy")}
        symbols={[
          w.mug,
          w.gravity,
          w.symbol("s", "s", "m"),
          w.symbol("E_m", "Em", "J"),
          w.symbol("Q", "Q", "J"),
          w.symbol("W", "W", "J"),
        ]}
      />
      <p>{p("model.energy_numbers")}</p>
      <p>{p("model.measured")}</p>
    </>
  );
}

export function LoopingpendulumComputed() {
  const w = useWords();
  const { p } = w;
  return (
    <>
      <p>{p("computed.intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned} m\,(\ell\,\dot\theta^2 - \dot u) &= T_1 + m\,g\cos\theta \\[4pt] \ell\,\ddot\theta + 2u\,\dot\theta - R\,\dot\theta^2 &= g\sin\theta \\[4pt] M\,\dot u &= T_2 - M\,g \end{aligned}`}
        reads={p("computed.system")}
        symbols={[
          w.nut,
          w.mug,
          w.free,
          w.angle,
          w.symbol("u", "u", "m/s"),
          w.symbol("R", "R", "m"),
          w.nutPull,
          w.mugPull,
          w.gravity,
        ]}
      />
      <p>{p("computed.solved")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function LoopingpendulumTrick({ setup }: { setup: Setup | null }) {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <p>{p("sweet.both")}</p>
      {setup && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <PullChart setup={setup} />
          <figcaption className="text-center text-caption text-muted">{p("sweet.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.slippery")}</p>
      <p>{p("sweet.heavier")}</p>
    </>
  );
}
