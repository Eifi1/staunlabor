/**
 * The text below the play of walking in a boat: `BoatwalkModel`, `BoatwalkComputed`, `BoatwalkTrick`.
 *
 * Apart from `boatwalk-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state
 * and the play, `boatwalk-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./boatwalk-views";
import { exhibitEntry, type Exhibit } from "./exhibits";
import type { Setup } from "./simulate/boatwalk";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.boatwalk.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.boatwalk.${key}`), symbol };
}

/** A paragraph that ends in a link to another exhibit. */
function Linked({ text, exhibit }: { text: string; exhibit: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  );
}

export function BoatwalkModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`X = -\frac{m}{m + M}\,L`}
        reads={p("model.shift")}
        symbols={[symbol("X", "X", "m"), symbol("m", "m", "kg"), symbol("M", "M", "kg"), symbol("L", "L", "m")]}
      />
      <Linked text={p("model.rope_link")} exhibit="tugofwar" />
      <Equation
        tex={String.raw`\begin{gathered} P = (m + M)\,V + m\,u \\ \frac{\mathrm{d}P}{\mathrm{d}t} = -F(V) \end{gathered}`}
        reads={p("model.push")}
        symbols={[
          symbol("P", "P", "kg m/s"),
          symbol("V", "V", "m/s"),
          symbol("u", "u", "m/s"),
          symbol("F", "F", "N"),
          symbol("t", "t", "s"),
        ]}
      />
      <Equation
        tex={String.raw`F = b\,V \;\Rightarrow\; P + b\,X = 0`}
        reads={p("model.linear")}
        symbols={[symbol("b", "b", "kg/s")]}
      />
      <p>{p("model.stool")}</p>
    </>
  );
}

export function BoatwalkComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.steps")}</p>
      <Equation
        tex={String.raw`F = F_0 \left(\frac{|V|}{0.5\ \mathrm{m/s}}\right)^{n}`}
        reads={p("computed.law")}
        symbols={[symbol("F", "F", "N"), symbol("F_0", "F0", "N"), symbol("V", "V", "m/s"), symbol("n", "n")]}
      />
      <p>{p("computed.tank")}</p>
      <p>{p("computed.assumed")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function BoatwalkTrick({ start }: { start: Setup | null }) {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <p>{p("sweet.water")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
          <TrickView start={start} />
          <figcaption className="text-center text-caption text-muted">{p("chart.caption_trick")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.past")}</p>
      <p>{p("sweet.open")}</p>
    </>
  );
}
