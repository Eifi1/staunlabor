/**
 * The text below the play of two indicators in step: `BlinkersModel`, `BlinkersComputed`, `BlinkersTrick` (with the caliper the
 * reader opens).
 *
 * Apart from `blinkers-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `blinkers-views.tsx` the drawings.
 */

import { useState } from "react";
import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { SliderField } from "@/shared/ui/slider-field";
import { CaliperView } from "./blinkers-views";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { LENGTH_MM, vernier } from "./simulate/blinkers";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.blinkers.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.blinkers.${key}`), symbol };
}

function Linked({ text, exhibit }: { text: string; exhibit: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  );
}

export function BlinkersModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned} \frac{1}{T} &= \left|\frac{1}{a} - \frac{1}{b}\right| \\ T &= \frac{a\,b}{|b - a|} \end{aligned}`}
        reads={p("model.meet")}
        symbols={[symbol("T", "T", "s"), symbol("a", "a", "s"), symbol("b", "b", "s")]}
      />
      <p>{p("model.counting")}</p>
      <Equation
        tex={String.raw`n_a = \frac{b}{|b - a|}, \qquad n_b = \frac{a}{|b - a|}`}
        reads={p("model.flashes")}
        symbols={[symbol("n_a", "na"), symbol("n_b", "nb"), symbol("a", "a", "s"), symbol("b", "b", "s")]}
      />
      <p>{p("model.rules")}</p>
      <p>{p("model.elsewhere")}</p>
      <p>{p("model.real")}</p>
      <Linked text={p("model.to_beats")} exhibit="beats" />
      <Linked text={p("model.to_metronomes")} exhibit="metronomes" />
    </>
  );
}

export function BlinkersComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned} \varphi &= \frac{t}{a} - \frac{t - s}{b} \\ d &= \min\left(\varphi - \lfloor\varphi\rfloor,\; \lceil\varphi\rceil - \varphi\right) \end{aligned}`}
        reads={p("computed.apart")}
        symbols={[
          symbol(String.raw`\varphi`, "phi"),
          symbol("d", "d"),
          symbol("t", "t", "s"),
          symbol("s", "s", "s"),
          symbol("a", "a", "s"),
          symbol("b", "b", "s"),
        ]}
      />
      <p>{p("computed.left_out")}</p>
    </>
  );
}

/** A caliper the reader opens: the mark that meets the rule tells the tenths. */
function Caliper() {
  const { p } = useWords();
  const [length, setLength] = useState(2.3);
  return (
    <figure className="mx-auto w-full max-w-xl space-y-2" data-no-dock>
      <CaliperView length={length} reading={vernier(length)} />
      <SliderField
        label={p("caliper.length")}
        unit="mm"
        value={length}
        min={LENGTH_MM[0]}
        max={LENGTH_MM[1]}
        step={0.01}
        digits={2}
        hint={p("caliper.length_hint")}
        onChange={(v) => setLength(Math.min(LENGTH_MM[1], Math.max(LENGTH_MM[0], v)))}
      />
      <figcaption className="text-center text-caption text-muted">{p("caliper.caption")}</figcaption>
    </figure>
  );
}

export function BlinkersTrick() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("sweet.count")}</p>
      <p>{p("sweet.ruler")}</p>
      <Caliper />
      <Equation
        tex={String.raw`n = \frac{L - \lfloor L \rfloor}{1\ \text{mm} - 0.9\ \text{mm}}`}
        reads={p("sweet.reading")}
        symbols={[symbol("n", "n"), symbol("L", "L", "mm")]}
      />
      <p>{p("sweet.eye")}</p>
      <Linked text={p("sweet.to_moire")} exhibit="moire" />
    </>
  );
}
