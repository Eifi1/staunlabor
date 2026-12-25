/**
 * The text below the play of the candles that flicker in time: `CandlesyncModel`, `CandlesyncComputed`, `CandlesyncTrick`.
 *
 * Apart from `candlesync-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `candlesync-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { CountView, LeapView } from "./candlesync-views";
import { exhibitEntry, type Exhibit } from "./exhibits";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.candlesync.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.candlesync.${key}`), symbol };
}

/** A sentence and the exhibit it leads to. */
function Linked({ text, to }: { text: string; to: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(to).path}>{t(`experiments.exhibits.${to}.title`)}</TextLink>
    </p>
  );
}

export function CandlesyncModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \varepsilon\,\dot u = -u + a_u\,v\,e(u) \\ e(u) = \exp\frac{c\,u}{c + u} \end{gathered}`}
        reads={p("model.heat")}
        symbols={[
          symbol("u", "u"),
          symbol(String.raw`\dot u`, "udot"),
          symbol("v", "v"),
          symbol("e(u)", "e"),
          symbol(String.raw`\varepsilon`, "eps"),
          symbol("a_u", "au"),
          symbol("c", "c"),
        ]}
      />
      <Equation
        tex={String.raw`\dot v = 1 - v - a_v\,v\,e(u)`}
        reads={p("model.oxygen")}
        symbols={[symbol(String.raw`\dot v`, "vdot"), symbol("a_v", "av")]}
      />
      <p>{p("model.candles")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <CountView />
        <figcaption className="text-center text-caption text-muted">{p("count.caption")}</figcaption>
      </figure>
      <Equation
        tex={String.raw`\begin{aligned} \dot v_1 = {} & 1 - v_1 - a_v\,v_1\,e(u_1) \\ & {} + \frac{\gamma}{x^2}\,\lvert\dot u_2\rvert \end{aligned}`}
        reads={p("model.neighbour")}
        symbols={[
          symbol("v_1", "v1"),
          symbol("u_1", "u1"),
          symbol(String.raw`\dot u_2`, "u2dot"),
          symbol(String.raw`\gamma`, "gamma", "cm²"),
          symbol("x", "x", "cm"),
        ]}
      />
      <p>{p("model.cause")}</p>
      <p>{p("model.real")}</p>
      <Linked text={p("model.to_candle")} to="candle" />
    </>
  );
}

export function CandlesyncComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.steps")}</p>
      <Equation
        tex={String.raw`\begin{gathered} f = \frac{8}{t_9 - t_1} \\ \varphi = f\,\lvert t' - t_8\rvert \end{gathered}`}
        reads={p("computed.pulses")}
        symbols={[
          symbol("f", "f", "Hz"),
          symbol("t_1, t_8, t_9", "t", "s"),
          symbol("t'", "tp", "s"),
          symbol(String.raw`\varphi`, "phi"),
        ]}
      />
      <p>{p("computed.seconds")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function CandlesyncTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.why")}</p>
      <p>{p("sweet.neighbour")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <LeapView />
        <figcaption className="text-center text-caption text-muted">{p("leap.caption")}</figcaption>
      </figure>
      <p>{p("sweet.both")}</p>
      <Linked text={p("sweet.to_metronomes")} to="metronomes" />
      <Linked text={p("sweet.to_firefly")} to="firefly" />
    </>
  );
}
