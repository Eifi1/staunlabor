/**
 * The text below the lift's play: `LiftweightModel`, `LiftweightComputed`, `LiftweightTrick`.
 *
 * Apart from `liftweight-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `liftweight-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { WorstChart } from "./liftweight-views";
import type { Ride } from "./simulate/liftweight";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.liftweight.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.liftweight.${key}`), symbol };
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

/** What the motor has to do. */
function PowerEquation() {
  const { p, symbol } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`\begin{aligned} F &= (P + m - W + \rho\,Q)\,g \\ N &= \begin{cases} F\,v/\eta & F > 0 \\ F\,v\,\eta & F \le 0 \end{cases} \end{aligned}`}
        reads={p("model.power")}
        symbols={[
          symbol("F", "F", "N"),
          symbol("P", "P", "kg"),
          symbol("m", "m", "kg"),
          symbol("W", "W", "kg"),
          symbol(String.raw`\rho`, "rho"),
          symbol("Q", "Q", "kg"),
          symbol("g", "g", "m/s²"),
          symbol("N", "N", "W"),
          symbol("v", "v", "m/s"),
          symbol(String.raw`\eta`, "eta"),
        ]}
      />
      <p>{p("model.power_numbers")}</p>
      <p>{p("model.fitted")}</p>
    </>
  );
}

/** What the groove holds, and what the ride asks of it. */
function GripEquations() {
  const { p, symbol } = useWords();
  const heavy = symbol("T_1", "T1", "N");
  const light = symbol("T_2", "T2", "N");
  return (
    <>
      <Equation
        tex={String.raw`\frac{T_1}{T_2} \le e^{f\alpha},\quad f = \frac{\mu}{\sin(\gamma/2)}`}
        reads={p("model.grip")}
        symbols={[
          heavy,
          light,
          symbol("f", "f"),
          symbol(String.raw`\alpha`, "alpha", "rad"),
          symbol(String.raw`\mu`, "mu"),
          symbol(String.raw`\gamma`, "gamma", "rad"),
        ]}
      />
      <Equation
        tex={String.raw`\frac{T_1}{T_2} = \frac{M_1\,(g + a)}{M_2\,(g - a)}`}
        reads={p("model.start")}
        symbols={[
          heavy,
          light,
          symbol("M_1", "M1", "kg"),
          symbol("M_2", "M2", "kg"),
          symbol("g", "g", "m/s²"),
          symbol("a", "a", "m/s²"),
        ]}
      />
      <p>{p("model.grip_numbers")}</p>
    </>
  );
}

export function LiftweightModel() {
  const { p } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <PowerEquation />
      <GripEquations />
      <Linked text={p("model.link_capstan")} exhibit="capstan" />
    </>
  );
}

export function LiftweightComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.how")}</p>
      <Equation
        tex={String.raw`E = N\,\frac{H}{v}`}
        reads={p("computed.energy")}
        symbols={[symbol("E", "E", "J"), symbol("N", "N", "W"), symbol("H", "H", "m"), symbol("v", "v", "m/s")]}
      />
      <p>{p("computed.sources")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function LiftweightTrick({ ride }: { ride: Ride | null }) {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <p>{p("sweet.back")}</p>
      <p>{p("sweet.half")}</p>
      {ride && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <WorstChart weight={ride.weight_kg} />
          <figcaption className="text-center text-caption text-muted">{p("trick.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.grip")}</p>
      <p>{p("sweet.honest")}</p>
      <Linked text={p("sweet.link_recuperation")} exhibit="recuperation" />
      <Linked text={p("sweet.link_crane")} exhibit="crane" />
    </>
  );
}
