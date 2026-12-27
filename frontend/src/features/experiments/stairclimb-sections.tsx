/**
 * The text below the play of the stairs on chocolate: `StairclimbModel`, `StairclimbComputed`, `StairclimbTrick`.
 *
 * Apart from `stairclimb-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `stairclimb-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import type { Setup } from "./simulate/stairclimb";
import { PaceView } from "./stairclimb-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.stairclimb.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.stairclimb.${key}`), symbol };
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

export function StairclimbModel() {
  const { p, symbol } = useWords();
  const mass = symbol("m", "m", "kg");
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`W = m\,g\,h`}
        reads={p("model.work")}
        symbols={[symbol("W", "W", "J"), mass, symbol("g", "g", "m/s²"), symbol("h", "h", "m")]}
      />
      <p>{p("model.work_numbers")}</p>
      <Equation
        tex={String.raw`E = \frac{W}{\eta} + r\,m\,t`}
        reads={p("model.food")}
        symbols={[
          symbol("E", "E", "J"),
          symbol("W", "W", "J"),
          symbol(String.raw`\eta`, "eta"),
          symbol("r", "r", "W/kg"),
          mass,
          symbol("t", "t", "s"),
        ]}
      />
      <p>{p("model.food_numbers")}</p>
      <Linked text={p("model.food_link")} exhibit="foodenergy" />
      <p>{p("model.measured")}</p>
      <p>{p("model.down")}</p>
    </>
  );
}

export function StairclimbComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.closed")}</p>
      <Equation
        tex={String.raw`t = \frac{h}{s\,n}`}
        reads={p("computed.time")}
        symbols={[symbol("t", "t", "s"), symbol("h", "h", "m"), symbol("s", "s", "m"), symbol("n", "n", "1/s")]}
      />
      <p>{p("computed.time_numbers")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function StairclimbTrick({ start }: { start: Setup | null }) {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      <Equation
        tex={String.raw`P = \frac{W}{t}`}
        reads={p("sweet.power")}
        symbols={[symbol("P", "P", "W"), symbol("W", "W", "J"), symbol("t", "t", "s")]}
      />
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
          <PaceView start={start} />
          <figcaption className="text-center text-caption text-muted">{p("pace.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.numbers")}</p>
      <p>{p("sweet.runner")}</p>
      <p>{p("sweet.two_steps")}</p>
      <Linked text={p("sweet.pedal_link")} exhibit="pedal" />
    </>
  );
}
