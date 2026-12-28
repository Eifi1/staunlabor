/**
 * The text below the play of the load that hangs still: `CraneloadModel`, `CraneloadComputed`, `CraneloadTrick`. The page holds the state
 * and the play, `craneload-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { PartsChart, WaitChart } from "./craneload-views";
import { exhibitEntry, type Exhibit } from "./exhibits";
import type { Setup } from "./simulate/craneload";

/** The page's words, and the equations' symbols with their meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.craneload.symbols.${key}`),
    unit,
  });
  return {
    p: (key: string) => t(`experiments.craneload.${key}`),
    ahead: symbol("q", "q", "m"),
    push: symbol(String.raw`\Delta v`, "dv", "m/s"),
    rhythm: symbol(String.raw`\omega`, "omega", "1/s"),
    time: symbol("t", "t", "s"),
    period: symbol("T", "T", "s"),
    rope: symbol("L", "L", "m"),
    gravity: symbol("g", "g", "m/s²"),
    wait: symbol(String.raw`\tau`, "tau", "s"),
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

export function CraneloadModel({ setup }: { setup: Setup | null }) {
  const w = useWords();
  const { p } = w;
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`\frac{T}{2} = \pi\,\sqrt{\frac{L}{g}}`}
        reads={p("model.half")}
        symbols={[w.period, w.rope, w.gravity]}
      />
      <p>{p("model.half_numbers")}</p>
      <Equation
        tex={String.raw`q = -\frac{\Delta v}{\omega}\,\sin(\omega\,t)`}
        reads={p("model.push")}
        symbols={[w.ahead, w.push, w.rhythm, w.time]}
      />
      <Equation
        tex={String.raw`A = \frac{v}{\omega}\,\left|\cos\frac{\pi\,\tau}{T}\right|`}
        reads={p("model.left")}
        symbols={[w.symbol("A", "A", "m"), w.symbol("v", "v", "m/s"), w.rhythm, w.wait, w.period]}
      />
      {setup && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <WaitChart setup={setup} />
          <figcaption className="text-center text-caption text-muted">{p("model.caption")}</figcaption>
        </figure>
      )}
      <p>{p("model.exact")}</p>
      <p>{p("model.three")}</p>
      <p>{p("model.brake")}</p>
      <p>{p("model.real")}</p>
      <Linked text={p("model.to_resonance")} exhibit="resonance" />
      <Linked text={p("model.to_damper")} exhibit="damper" />
      <Linked text={p("model.to_crane")} exhibit="crane" />
    </>
  );
}

export function CraneloadComputed() {
  const w = useWords();
  const { p } = w;
  const share = w.symbol("A_i", "Ai");
  const moment = w.symbol("t_i", "ti", "s");
  return (
    <>
      <Equation
        tex={String.raw`\ddot q = -\frac{g}{L}\,q - a`}
        reads={p("computed.pendulum")}
        symbols={[w.ahead, w.gravity, w.rope, w.symbol("a", "a", "m/s²")]}
      />
      <p>{p("computed.sum")}</p>
      <Equation
        tex={String.raw`\begin{aligned} V &= \sqrt{C^2 + S^2} \\[4pt] C &= \textstyle\sum_i A_i\cos(\omega\,t_i) \\[4pt] S &= \textstyle\sum_i A_i\sin(\omega\,t_i) \end{aligned}`}
        reads={p("computed.arrows")}
        symbols={[w.symbol("V", "V"), w.symbol("C,\\ S", "CS"), share, moment, w.rhythm]}
      />
      <p>{p("computed.tested")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function CraneloadTrick({ setup }: { setup: Setup | null }) {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <p>{p("sweet.speeds")}</p>
      {setup && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <PartsChart setup={setup} />
          <figcaption className="text-center text-caption text-muted">{p("sweet.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.price")}</p>
    </>
  );
}
