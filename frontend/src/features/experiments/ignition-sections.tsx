/**
 * The text below the ignition coil's play: `IgnitionModel`, `IgnitionComputed`, `IgnitionTrick`.
 *
 * Apart from `ignition-page.tsx` (the size limits): the page holds the state and the play, `ignition-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { BreakChart } from "./ignition-views";
import type { Setup } from "./simulate/ignition";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.ignition.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.ignition.${key}`), symbol };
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

export function IgnitionModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned} I(t) &= \frac{U}{R}\left(1 - e^{-R\,t/L}\right) \\ E &= \tfrac12\,L\,I^2 \end{aligned}`}
        reads={p("model.filling")}
        symbols={[
          symbol("I", "I", "A"),
          symbol("t", "t", "s"),
          symbol("U", "U", "V"),
          symbol("R", "R", "Ω"),
          symbol("L", "L", "H"),
          symbol("E", "E", "J"),
        ]}
      />
      <Equation
        tex={String.raw`v = L\,\frac{\Delta I}{\Delta t}`}
        reads={p("model.law")}
        symbols={[
          symbol("v", "v", "V"),
          symbol("L", "L", "H"),
          symbol(String.raw`\Delta I`, "dI", "A"),
          symbol(String.raw`\Delta t`, "dt", "s"),
        ]}
      />
      <Equation
        tex={String.raw`\begin{aligned} \tfrac12\,C\,v_{\max}^2 &= \tfrac12\,L\,I^2 \\ v_{\max} &= I\,\sqrt{\frac{L}{C}} \end{aligned}`}
        reads={p("model.most")}
        symbols={[
          symbol("C", "C", "F"),
          symbol(String.raw`v_{\max}`, "vmax", "V"),
          symbol("L", "L", "H"),
          symbol("I", "Ib", "A"),
        ]}
      />
      <Equation
        tex={String.raw`\begin{aligned} U_2 &= n\,v \\ C &= C_1 + n^2\,C_2 \end{aligned}`}
        reads={p("model.turns")}
        symbols={[
          symbol("U_2", "U2", "V"),
          symbol("n", "n"),
          symbol("v", "v", "V"),
          symbol("C", "C", "F"),
          symbol("C_1", "C1", "F"),
          symbol("C_2", "C2", "F"),
        ]}
      />
      <Equation
        tex={String.raw`U_F = 3\,\tfrac{\text{kV}}{\text{mm}} \cdot d`}
        reads={p("model.gap")}
        symbols={[symbol("U_F", "UF", "kV"), symbol("d", "d", "mm")]}
      />
      <p>{p("model.real")}</p>
      <p>{p("model.left_out")}</p>
    </>
  );
}

export function IgnitionComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.closed")}</p>
      <Equation
        tex={String.raw`\begin{aligned} t \le T:\ v &= \frac{L\,I}{T}\,(1 - \cos\omega t) \\ t > T:\ v &= \frac{2\,L\,I}{T}\,\sin\frac{\omega T}{2} \\ &\quad \cdot \sin\omega\!\left(t - \tfrac{T}{2}\right) \\ \omega &= \frac{1}{\sqrt{L\,C}} \end{aligned}`}
        reads={p("computed.swing")}
        symbols={[
          symbol("v", "v", "V"),
          symbol("t", "tb", "s"),
          symbol("T", "T", "s"),
          symbol("L", "L", "H"),
          symbol("I", "Ib", "A"),
          symbol(String.raw`\omega`, "omega", "1/s"),
          symbol("C", "C", "F"),
        ]}
      />
      <p>{p("computed.numbers")}</p>
    </>
  );
}

/** The trick's coil: the page's start, whatever the sliders say. */
const START: Setup = { closed_ms: 4, break_us: 10, turns: 80, gap_mm: 6 };

export function IgnitionTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <p>{p("sweet.speed")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
        <BreakChart setup={START} />
        <figcaption className="text-center text-caption text-muted">{p("sweet.caption")}</figcaption>
      </figure>
      <p>{p("sweet.energy")}</p>
      <p>{p("sweet.closing")}</p>
      <Linked text={p("sweet.transformer")} exhibit="transformer" />
      <Linked text={p("sweet.spark")} exhibit="spark" />
      <Linked text={p("sweet.piezo")} exhibit="piezolighter" />
    </>
  );
}
