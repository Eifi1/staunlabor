/**
 * The text below the play of the milk that drives on: `TankerModel`, `TankerComputed`, `TankerTrick`. The page holds the state and the
 * play, `tanker-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import type { Setup } from "./simulate/tanker";
import { ThreeTanks } from "./tanker-views";

/** The page's words, and the equations' symbols with their meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.tanker.symbols.${key}`),
    unit,
  });
  return {
    p: (key: string) => t(`experiments.tanker.${key}`),
    brake: symbol("a", "a", "m/s²"),
    gravity: symbol("g", "g", "m/s²"),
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

export function TankerModel() {
  const w = useWords();
  const { p, symbol } = w;
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`\tan\alpha = \frac{a}{g}`}
        reads={p("model.tilt")}
        symbols={[symbol(String.raw`\alpha`, "alpha", "°"), w.brake, w.gravity]}
      />
      <Equation
        tex={String.raw`B = m\,x`}
        reads={p("model.moved")}
        symbols={[symbol("B", "B", "t·m"), symbol("m", "m", "t"), symbol("x", "x", "m")]}
      />
      <p>{p("model.swap")}</p>
      <p>{p("model.push")}</p>
      <Equation
        tex={String.raw`T = \frac{2\,l}{\sqrt{g\,h}}`}
        reads={p("model.beat")}
        symbols={[symbol("T", "T", "s"), symbol("l", "l", "m"), w.gravity, symbol("h", "h", "m")]}
      />
      <p>{p("model.after")}</p>
      <p>{p("model.chambers")}</p>
      <p>{p("model.real")}</p>
      <Linked text={p("model.to_coffee")} exhibit="coffeespill" />
      <Linked text={p("model.to_seiche")} exhibit="seiche" />
      <Linked text={p("model.to_craneload")} exhibit="craneload" />
    </>
  );
}

export function TankerComputed() {
  const w = useWords();
  const { p, symbol } = w;
  const section = symbol("A", "A", "m²");
  const flow = symbol("Q", "Q", "m³/s");
  const time = symbol("t", "t", "s");
  const place = symbol("s", "s", "m");
  return (
    <>
      <p>{p("computed.pieces")}</p>
      <Equation
        tex={String.raw`\frac{\partial A}{\partial t} + \frac{\partial Q}{\partial s} = 0`}
        reads={p("computed.volume")}
        symbols={[section, flow, time, place]}
      />
      <Equation
        tex={String.raw`\begin{aligned} \frac{\partial Q}{\partial t} &+ \frac{\partial}{\partial s}\left(\frac{Q^2}{A} + g\,I\right) \\[4pt] &= a\,A \end{aligned}`}
        reads={p("computed.momentum")}
        symbols={[flow, section, symbol("I", "I", "m³"), w.gravity, w.brake, time, place]}
      />
      <p>{p("computed.roof")}</p>
      <p>{p("computed.tested")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function TankerTrick({ setup }: { setup: Setup | null }) {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.answer")}</p>
      {setup && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <ThreeTanks setup={setup} />
          <figcaption className="text-center text-caption text-muted">{p("sweet.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.mirror")}</p>
      <p>{p("sweet.price")}</p>
    </>
  );
}
