/**
 * The text below the swing ride's play: `ChairoplaneModel`, `ChairoplaneComputed`, `ChairoplaneTrick`.
 *
 * Apart from `chairoplane-page.tsx` (the size limits): the page holds the state and the play, `chairoplane-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { AngleChart } from "./chairoplane-views";
import { exhibitEntry, type Exhibit } from "./exhibits";
import type { Setup } from "./simulate/chairoplane";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.chairoplane.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.chairoplane.${key}`), symbol };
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

export function ChairoplaneModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned}S\cos\theta &= m\,g \\ S\sin\theta &= \frac{m\,v^2}{r}\end{aligned}`}
        reads={p("model.forces")}
        symbols={[
          symbol("S", "S", "N"),
          symbol(String.raw`\theta`, "theta", "°"),
          symbol("m", "m", "kg"),
          symbol("g", "g", "m/s²"),
          symbol("v", "v", "m/s"),
          symbol("r", "r", "m"),
        ]}
      />
      <Equation
        tex={String.raw`\tan\theta = \frac{v^2}{r\,g}`}
        reads={p("model.angle")}
        symbols={[
          symbol(String.raw`\theta`, "theta", "°"),
          symbol("v", "v", "m/s"),
          symbol("r", "r", "m"),
          symbol("g", "g", "m/s²"),
        ]}
      />
      <Linked text={p("model.to_bankedcurve")} exhibit="bankedcurve" />
      <p>{p("model.turn_intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered}r = R + L\sin\theta \\ T = 2\pi\sqrt{\frac{r}{g\tan\theta}}\end{gathered}`}
        reads={p("model.turn")}
        symbols={[symbol("T", "T", "s"), symbol("R", "R", "m"), symbol("L", "L", "m")]}
      />
      <p>{p("model.turn_numbers")}</p>
      <p>{p("model.meet_intro")}</p>
      <Equation
        tex={String.raw`h = \frac{r}{\tan\theta} = \frac{g}{\omega^2}`}
        reads={p("model.meet")}
        symbols={[symbol("h", "h", "m"), symbol(String.raw`\omega`, "omega", "rad/s")]}
      />
      <p>{p("model.meet_numbers")}</p>
      <Linked text={p("model.to_governor")} exhibit="governor" />
      <p>{p("model.left_out")}</p>
    </>
  );
}

export function ChairoplaneComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned}\omega^2\,(R + L\sin\theta)\cos\theta & \\ {}- g\sin\theta &= 0\end{aligned}`}
        reads={p("computed.root")}
        symbols={[
          symbol(String.raw`\omega`, "omega", "rad/s"),
          symbol("R", "R", "m"),
          symbol("L", "L", "m"),
          symbol(String.raw`\theta`, "theta", "°"),
          symbol("g", "g", "m/s²"),
        ]}
      />
      <p>{p("computed.solved")}</p>
    </>
  );
}

export function ChairoplaneTrick({ setup }: { setup: Setup | null }) {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      <p>{p("sweet.numbers")}</p>
      <p>{p("sweet.seen")}</p>
      {setup && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <AngleChart setup={setup} />
          <figcaption className="text-center text-caption text-muted">{p("chart.caption")}</figcaption>
        </figure>
      )}
    </>
  );
}
