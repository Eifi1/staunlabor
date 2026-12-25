/**
 * The text below the trampoline's play: `TrampolineModel`, `TrampolineComputed`, `TrampolineTrick`.
 *
 * Apart from `trampoline-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `trampoline-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import type { Jumper } from "./simulate/trampoline";
import { MomentChart } from "./trampoline-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.trampoline.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.trampoline.${key}`), symbol };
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

export function TrampolineModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`F = k\,z, \qquad N = \frac{F}{m\,g}`}
        reads={p("model.mat")}
        symbols={[
          symbol("F", "F", "N"),
          symbol("k", "k", "N/m"),
          symbol("z", "z", "m"),
          symbol("N", "N"),
          symbol("m", "m", "kg"),
          symbol("g", "g", "m/s²"),
        ]}
      />
      <p>{p("model.measured")}</p>
      <Equation
        tex={String.raw`W = k\,s\left(z + \frac{s}{2}\right)`}
        reads={p("model.work")}
        symbols={[symbol("W", "W", "J"), symbol("s", "s", "m")]}
      />
      <Equation
        tex={String.raw`\Delta h = \frac{W}{m\,g} \approx N\,s`}
        reads={p("model.lift")}
        symbols={[symbol(String.raw`\Delta h`, "dh", "m")]}
      />
      <p>{p("model.lift_numbers")}</p>
      <Equation
        tex={String.raw`h' = (1 - \lambda)\,(h + \Delta h)`}
        reads={p("model.loss")}
        symbols={[symbol("h'", "h2", "m"), symbol("h", "h", "m"), symbol(String.raw`\lambda`, "lambda")]}
      />
      <p>{p("model.level")}</p>
      <Linked text={p("model.pumping")} exhibit="pumping" />
    </>
  );
}

export function TrampolineComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.system")}</p>
      <Equation
        tex={String.raw`\ddot z = g - \frac{k}{m}\,z`}
        reads={p("computed.swing")}
        symbols={[symbol(String.raw`\ddot z`, "zdd", "m/s²")]}
      />
      <Equation
        tex={String.raw`\begin{gathered} T = \frac{1}{\omega}\left(\pi + 2\arctan\frac{g}{\omega\,v}\right) \\ \omega = \sqrt{\frac{k}{m}} \end{gathered}`}
        reads={p("computed.contact")}
        symbols={[symbol("T", "T", "s"), symbol(String.raw`\omega`, "omega", "rad/s"), symbol("v", "v", "m/s")]}
      />
      <p>{p("computed.row")}</p>
      <p>{p("computed.assumed")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function TrampolineTrick({ jumper }: { jumper: Jumper | null }) {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      <p>{p("sweet.moment")}</p>
      {jumper && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <MomentChart jumper={jumper} />
          <figcaption className="text-center text-caption text-muted">{p("trick.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.grows")}</p>
    </>
  );
}
