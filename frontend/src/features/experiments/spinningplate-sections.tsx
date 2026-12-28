/**
 * The text below the spinning plate's play: `SpinningplateModel`, `SpinningplateComputed`, `SpinningplateTrick`.
 *
 * Apart from `spinningplate-page.tsx` (the size limits): the page holds the state and the play, `spinningplate-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import type { Plate } from "./simulate/spinningplate";
import { NeededChart } from "./spinningplate-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.spinningplate.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.spinningplate.${key}`), symbol };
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

export function SpinningplateModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`\omega_\text{min} = \frac{2\,\sqrt{A\,g\,h}}{C}`}
        reads={p("model.least")}
        symbols={[
          symbol(String.raw`\omega_\text{min}`, "least", "rad/s"),
          symbol("A", "A", "m²"),
          symbol("C", "C", "m²"),
          symbol("g", "g", "m/s²"),
          symbol("h", "h", "m"),
        ]}
      />
      <p>{p("model.inertia_intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered}C = c\,R^2 \\ A = \frac{C}{2} + h^2\end{gathered}`}
        reads={p("model.inertia")}
        symbols={[symbol("c", "c"), symbol("R", "R", "m")]}
      />
      <p>{p("model.numbers")}</p>
      <p>{p("model.rub_intro")}</p>
      <Equation
        tex={String.raw`\alpha = \frac{2}{3}\,\frac{\mu\,g\,a}{C}`}
        reads={p("model.rub")}
        symbols={[symbol(String.raw`\alpha`, "alpha", "rad/s²"), symbol(String.raw`\mu`, "mu"), symbol("a", "a", "m")]}
      />
      <p>{p("model.rub_numbers")}</p>
      <p>{p("model.end")}</p>
      <Linked text={p("model.to_fingerball")} exhibit="fingerball" />
      <Linked text={p("model.to_gyroscope")} exhibit="gyroscope" />
      <p>{p("model.left_out")}</p>
    </>
  );
}

export function SpinningplateComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.system")}</p>
      <Equation
        tex={String.raw`\begin{aligned}\dot{\vec e} &= \frac{\vec L\times\vec e}{A} \\ \dot{\vec L} &= g\,h\,\vec z\times\vec e - C\,\alpha\,\vec e\end{aligned}`}
        reads={p("computed.steps")}
        symbols={[
          symbol(String.raw`\vec e`, "e"),
          symbol(String.raw`\vec L`, "L", "m²/s"),
          symbol(String.raw`\vec z`, "z"),
        ]}
      />
      <p>{p("computed.small_intro")}</p>
      <Equation
        tex={String.raw`A\,\ddot u = i\,C\,\omega\,\dot u + g\,h\,u`}
        reads={p("computed.small")}
        symbols={[symbol("u", "u"), symbol("i", "i"), symbol(String.raw`\omega`, "omega", "rad/s")]}
      />
      <p>{p("computed.solved")}</p>
    </>
  );
}

export function SpinningplateTrick({ plate }: { plate: Plate | null }) {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      <p>{p("sweet.numbers")}</p>
      {plate && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <NeededChart plate={plate} />
          <figcaption className="text-center text-caption text-muted">{p("chart.caption")}</figcaption>
        </figure>
      )}
    </>
  );
}
