/**
 * The text below the play of the suitcase on the belt: `ConveyorModel`, `ConveyorComputed`, `ConveyorTrick`.
 *
 * Apart from `conveyor-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `conveyor-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { BeltsChart } from "./conveyor-views";
import { exhibitEntry } from "./exhibits";
import type { Drop } from "./simulate/conveyor";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.conveyor.symbols.${key}`),
    unit,
  });
  return { t, p: (key: string) => t(`experiments.conveyor.${key}`), symbol };
}

export function ConveyorModel() {
  const { t, p, symbol } = useWords();
  return (
    <>
      <p>{p("model.slide_intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned} F &= \mu\,m\,g \\ t &= \frac{v}{\mu\,g} \end{aligned}`}
        reads={p("model.slide")}
        symbols={[
          symbol("F", "F", "N"),
          symbol(String.raw`\mu`, "mu"),
          symbol("m", "m", "kg"),
          symbol("g", "g", "m/s²"),
          symbol("t", "t", "s"),
          symbol("v", "v", "m/s"),
        ]}
      />
      <p>{p("model.ways_intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned} s_K &= \tfrac{1}{2}\,v\,t \\ s_B &= v\,t = 2\,s_K \end{aligned}`}
        reads={p("model.ways")}
        symbols={[symbol("s_K", "sK", "m"), symbol("s_B", "sB", "m"), symbol("v", "v", "m/s"), symbol("t", "t", "s")]}
      />
      <p>{p("model.energy_intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned} W &= F\,s_B = m\,v^2 \\ E &= F\,s_K = \tfrac{1}{2}\,m\,v^2 \\ Q &= W - E = \tfrac{1}{2}\,m\,v^2 \end{aligned}`}
        reads={p("model.energy")}
        symbols={[
          symbol("W", "W", "J"),
          symbol("E", "E", "J"),
          symbol("Q", "Q", "J"),
          symbol("F", "F", "N"),
          symbol("s_B", "sB", "m"),
          symbol("s_K", "sK", "m"),
          symbol("m", "m", "kg"),
          symbol("v", "v", "m/s"),
        ]}
      />
      <p>{p("model.belt_view")}</p>
      <p>
        {p("model.to_brakes")}{" "}
        <TextLink href={exhibitEntry("brakes").path}>{t("experiments.exhibits.brakes.title")}</TextLink>
      </p>
      <p>{p("model.sand")}</p>
      <p>{p("model.left_out")}</p>
    </>
  );
}

export function ConveyorComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.intro")}</p>
      <Equation
        tex={String.raw`W = \int F\,v\,\mathrm{d}t = v \int F\,\mathrm{d}t = v \cdot m\,v`}
        reads={p("computed.any")}
        symbols={[
          symbol("W", "W", "J"),
          symbol("F", "F_any", "N"),
          symbol("v", "v", "m/s"),
          symbol("t", "time", "s"),
          symbol("m", "m", "kg"),
        ]}
      />
      <p>{p("computed.solved")}</p>
    </>
  );
}

export function ConveyorTrick({ drop }: { drop: Drop | null }) {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("sweet.why")}</p>
      <p>{p("sweet.friction")}</p>
      <p>{p("sweet.steps")}</p>
      {drop && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <BeltsChart drop={drop} />
          <figcaption className="text-center text-caption text-muted">{p("belts.caption")}</figcaption>
        </figure>
      )}
      <Equation
        tex={String.raw`\begin{aligned} Q &= N\cdot\tfrac{1}{2}\,m\left(\frac{v}{N}\right)^{2} \\ \frac{Q}{W} &= \frac{1}{N + 1} \end{aligned}`}
        reads={p("sweet.share")}
        symbols={[
          symbol("Q", "Q", "J"),
          symbol("W", "W", "J"),
          symbol("N", "N"),
          symbol("m", "m", "kg"),
          symbol("v", "v_last", "m/s"),
        ]}
      />
      <p>{p("sweet.luggage")}</p>
    </>
  );
}
