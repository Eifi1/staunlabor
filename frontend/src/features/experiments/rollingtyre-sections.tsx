/**
 * The text below the play of what rolls on: `RollingtyreModel`, `RollingtyreComputed`, `RollingtyreTrick`. The page holds the state and
 * the play, `rollingtyre-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { WaysChart } from "./rollingtyre-views";
import { figures, type Setup } from "./simulate/rollingtyre";

/** The page's words, and the equations' symbols with their meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.rollingtyre.symbols.${key}`),
    unit,
  });
  return {
    p: (key: string) => t(`experiments.rollingtyre.${key}`),
    force: symbol("F", "F", "N"),
    coefficient: symbol("c", "c"),
    mass: symbol("m", "m", "kg"),
    gravity: symbol("g", "g", "m/s²"),
    linear: symbol("b", "b", "N·s/m"),
    square: symbol("k", "k", "N·s²/m²"),
    speed: symbol("v", "v", "m/s"),
    way: symbol("s", "s", "m"),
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

export function RollingtyreModel() {
  const w = useWords();
  const { p } = w;
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`F = c\,m\,g + b\,v + k\,v^2`}
        reads={p("model.force")}
        symbols={[w.force, w.coefficient, w.mass, w.gravity, w.linear, w.square, w.speed]}
      />
      <p>{p("model.force_numbers")}</p>
      <Equation
        tex={String.raw`\frac{E}{m\,s} = \frac{F}{m}`}
        reads={p("model.energy")}
        symbols={[w.symbol("E", "E", "J"), w.mass, w.symbol("s", "driven", "m"), w.force]}
      />
      <p>{p("model.energy_numbers")}</p>
      <Equation
        tex={String.raw`i = \frac{F}{m\,g}`}
        reads={p("model.slope")}
        symbols={[w.symbol("i", "i"), w.force, w.mass, w.gravity]}
      />
      <p>{p("model.slope_numbers")}</p>
      <p>{p("model.person")}</p>
      <p>{p("model.freight")}</p>
      <Linked text={p("model.to_cruising")} exhibit="cruising" />
      <Linked text={p("model.to_railwheel")} exhibit="railwheel" />
      <Linked text={p("model.to_tyrepressure")} exhibit="tyrepressure" />
    </>
  );
}

export function RollingtyreComputed() {
  const w = useWords();
  const { p } = w;
  const start = w.symbol("v_0", "v0", "m/s");
  const time = w.symbol("T", "T", "s");
  return (
    <>
      <Equation
        tex={String.raw`m\,\frac{\mathrm{d}v}{\mathrm{d}t} = -F(v)`}
        reads={p("computed.motion")}
        symbols={[w.mass, w.speed, w.symbol("t", "t", "s"), w.symbol("F(v)", "F", "N")]}
      />
      <Equation
        tex={String.raw`\begin{gathered} T = \frac{2m}{r}\left(\varphi(v_0) - \varphi(0)\right) \\[4pt] \varphi(v) = \arctan\frac{2k\,v + b}{r} \\[4pt] r = \sqrt{4k\,c\,m\,g - b^2} \end{gathered}`}
        reads={p("computed.time")}
        symbols={[
          time,
          w.symbol(String.raw`\varphi`, "phi", "rad"),
          w.symbol("r", "r", "N·s/m"),
          start,
          w.mass,
          w.square,
          w.linear,
          w.coefficient,
          w.gravity,
        ]}
      />
      <Equation
        tex={String.raw`s = \frac{m}{2k}\,\ln\frac{F(v_0)}{c\,m\,g} - \frac{b}{2k}\,T`}
        reads={p("computed.way")}
        symbols={[w.way, w.mass, w.square, w.symbol("F(v_0)", "F0", "N"), w.coefficient, w.gravity, w.linear, time]}
      />
      <p>{p("computed.solved")}</p>
      <p>{p("computed.sources")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

/** `setup` is the page's start: the drawing keeps to it, whatever the sliders say. */
export function RollingtyreTrick({ setup }: { setup: Setup | null }) {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <p>{p("sweet.wheels")}</p>
      {setup && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <WaysChart shown={figures(setup)} />
          <figcaption className="text-center text-caption text-muted">{p("sweet.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.swap")}</p>
      <p>{p("sweet.real")}</p>
    </>
  );
}
