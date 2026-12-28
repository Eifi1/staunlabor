/**
 * The text below the wheelbarrow's play: `WheelbarrowModel`, `WheelbarrowComputed`, `WheelbarrowTrick`.
 *
 * Apart from `wheelbarrow-page.tsx` (the size limits): the page holds the state and the play, `wheelbarrow-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import type { Barrow } from "./simulate/wheelbarrow";
import { PlaceChart } from "./wheelbarrow-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.wheelbarrow.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.wheelbarrow.${key}`), symbol };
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

export function WheelbarrowModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered}Y\,L = m\,g\,a \\ N = m\,g - Y\end{gathered}`}
        reads={p("model.lever")}
        symbols={[
          symbol("Y", "Y", "N"),
          symbol("L", "L", "m"),
          symbol("m", "m", "kg"),
          symbol("g", "g", "m/s²"),
          symbol("a", "a", "m"),
          symbol("N", "N", "N"),
        ]}
      />
      <p>{p("model.lever_numbers")}</p>
      <Linked text={p("model.to_forearm")} exhibit="forearm" />
      <Linked text={p("model.to_pulleys")} exhibit="pulleys" />
      <p>{p("model.kerb_intro")}</p>
      <Equation
        tex={String.raw`\tan\alpha = \frac{\sqrt{2\,r\,h - h^2}}{r - h}`}
        reads={p("model.lean")}
        symbols={[symbol(String.raw`\alpha`, "alpha", "°"), symbol("r", "r", "m"), symbol("h", "h", "m")]}
      />
      <Equation
        tex={String.raw`\begin{gathered}X = (m\,g - Y)\,\tan\alpha \\ m\,g\,a = Y\,L \pm X\,H\end{gathered}`}
        reads={p("model.kerb")}
        symbols={[symbol("X", "X", "N"), symbol("Y", "Y", "N"), symbol("H", "H", "m")]}
      />
      <p>{p("model.kerb_numbers")}</p>
      <p>{p("model.left_out")}</p>
    </>
  );
}

export function WheelbarrowComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.system")}</p>
      <Equation
        tex={String.raw`Y = m\,g\,\frac{a \mp H\tan\alpha}{L \mp H\tan\alpha}`}
        reads={p("computed.solved")}
        symbols={[
          symbol("Y", "Y", "N"),
          symbol("m", "m", "kg"),
          symbol("g", "g", "m/s²"),
          symbol("a", "a", "m"),
          symbol("L", "L", "m"),
          symbol("H", "H", "m"),
          symbol(String.raw`\alpha`, "alpha", "°"),
        ]}
      />
      <p>{p("computed.best_intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned}F_{\min} &= m\,g\,\sin\alpha \\ a_{\min} &= L\sin^2\alpha \\ &\quad{} \pm H\sin\alpha\cos\alpha\end{aligned}`}
        reads={p("computed.best")}
        symbols={[
          symbol(String.raw`F_{\min}`, "Fmin", "N"),
          symbol(String.raw`a_{\min}`, "amin", "m"),
          symbol("m", "m", "kg"),
          symbol("g", "g", "m/s²"),
          symbol("L", "L", "m"),
          symbol("H", "H", "m"),
          symbol(String.raw`\alpha`, "alpha", "°"),
        ]}
      />
      <p>{p("computed.browser")}</p>
    </>
  );
}

export function WheelbarrowTrick({ barrow }: { barrow: Barrow | null }) {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.flat")}</p>
      <p>{p("sweet.kerb")}</p>
      {barrow && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <PlaceChart barrow={barrow} />
          <figcaption className="text-center text-caption text-muted">{p("chart.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.china")}</p>
    </>
  );
}
