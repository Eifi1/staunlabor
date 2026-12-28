/**
 * The text below the play of the wagon on the hump: `ShuntingModel`, `ShuntingComputed`, `ShuntingTrick`. The page holds the state and the
 * play, `shunting-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { EnergyBars, HitChart } from "./shunting-views";
import type { Setup } from "./simulate/shunting";

/** The page's words, and the equations' symbols with their meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.shunting.symbols.${key}`),
    unit,
  });
  return {
    p: (key: string) => t(`experiments.shunting.${key}`),
    rolling: symbol("m_1", "m1", "t"),
    standing: symbol("m_2", "m2", "t"),
    touch: symbol("c", "c", "m/s"),
    together: symbol("u", "u", "m/s"),
    gravity: symbol("g", "g", "m/s²"),
    resistance: symbol("w", "w"),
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

export function ShuntingModel({ setup }: { setup: Setup | null }) {
  const w = useWords();
  const { p } = w;
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`v^2 = v_0^2 + 2\,g\,(h - w\,s)`}
        reads={p("model.run")}
        symbols={[
          w.symbol("v", "v", "m/s"),
          w.symbol("v_0", "v0", "m/s"),
          w.gravity,
          w.symbol("h", "h", "m"),
          w.resistance,
          w.symbol("s", "s", "m"),
        ]}
      />
      <p>{p("model.runners")}</p>
      <Equation
        tex={String.raw`b = \sqrt{c^2 + 2\,g\,w\,d}`}
        reads={p("model.release")}
        symbols={[w.symbol("b", "b", "m/s"), w.touch, w.gravity, w.resistance, w.symbol("d", "d", "m")]}
      />
      <Equation
        tex={String.raw`u = \frac{m_1\,c}{m_1 + m_2}`}
        reads={p("model.together")}
        symbols={[w.together, w.rolling, w.standing, w.touch]}
      />
      <Equation
        tex={String.raw`E = \frac12\,\frac{m_1\,m_2}{m_1 + m_2}\,c^2`}
        reads={p("model.buffers")}
        symbols={[w.symbol("E", "E", "kJ"), w.rolling, w.standing, w.touch]}
      />
      {setup && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <EnergyBars setup={setup} />
          <figcaption className="text-center text-caption text-muted">{p("model.caption")}</figcaption>
        </figure>
      )}
      <p>{p("model.where")}</p>
      <p>{p("model.sure")}</p>
      <p>{p("model.real")}</p>
      <Linked text={p("model.to_headon")} exhibit="headon" />
      <Linked text={p("model.to_cradle")} exhibit="cradle" />
      <Linked text={p("model.to_rollingtyre")} exhibit="rollingtyre" />
    </>
  );
}

export function ShuntingComputed() {
  const w = useWords();
  const { p } = w;
  return (
    <>
      <p>{p("computed.pieces")}</p>
      <Equation
        tex={String.raw`t = \sum_i \frac{2\,s_i}{v_i + v_{i+1}}`}
        reads={p("computed.time")}
        symbols={[w.symbol("t", "t", "s"), w.symbol("s_i", "si", "m"), w.symbol("v_i,\\ v_{i+1}", "vi", "m/s")]}
      />
      <p>{p("computed.chosen")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function ShuntingTrick({ setup }: { setup: Setup | null }) {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <p>{p("sweet.square")}</p>
      {setup && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <HitChart setup={setup} />
          <figcaption className="text-center text-caption text-muted">{p("sweet.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.brake")}</p>
    </>
  );
}
