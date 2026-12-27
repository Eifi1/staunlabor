/**
 * The text below the play of the bell that switches itself off: `DoorbellModel`, `DoorbellComputed`, `DoorbellTrick`.
 *
 * Apart from `doorbell-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `doorbell-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { TraceView } from "./doorbell-views";
import { exhibitEntry } from "./exhibits";
import type { Bell } from "./simulate/doorbell";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.doorbell.symbols.${key}`),
    unit,
  });
  return { t, p: (key: string) => t(`experiments.doorbell.${key}`), symbol };
}

export function DoorbellModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.motion_intro")}</p>
      <Equation
        tex={String.raw`m\,\ddot x = K\,i^2 - k\,x - b\,\dot x`}
        reads={p("model.motion")}
        symbols={[
          symbol("m", "m", "kg"),
          symbol("x", "x", "m"),
          symbol("K", "K", "N/A²"),
          symbol("i", "i", "A"),
          symbol("k", "k", "N/m"),
          symbol("b", "b", "N·s/m"),
        ]}
      />
      <p>{p("model.current_intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered} i = \frac{U}{R}\left(1 - e^{-t/\tau}\right), \\[0.4em] \tau = \frac{L}{R} \end{gathered}`}
        reads={p("model.current")}
        symbols={[
          symbol("i", "i", "A"),
          symbol("U", "U", "V"),
          symbol("R", "R", "Ω"),
          symbol("t", "t", "s"),
          symbol(String.raw`\tau`, "tau", "s"),
          symbol("L", "L", "H"),
        ]}
      />
      <p>{p("model.current_numbers")}</p>
      <p>{p("model.work_intro")}</p>
      <Equation
        tex={String.raw`W = \oint K\,i^2\,\mathrm{d}x`}
        reads={p("model.work")}
        symbols={[symbol("W", "W", "J"), symbol("K", "K", "N/A²"), symbol("i", "i", "A"), symbol("x", "x", "m")]}
      />
      <p>{p("model.work_numbers")}</p>
      <p>{p("model.spark_intro")}</p>
      <Equation
        tex={String.raw`E = \tfrac{1}{2}\,L\,i^2`}
        reads={p("model.spark")}
        symbols={[symbol("E", "E", "J"), symbol("L", "L", "H"), symbol("i", "i", "A")]}
      />
      <p>{p("model.spark_numbers")}</p>
    </>
  );
}

export function DoorbellComputed() {
  const { p } = useWords();
  return (
    <>
      <p>{p("computed.pieces")}</p>
      <p>{p("computed.chosen")}</p>
      <p>{p("computed.left_out")}</p>
      <p>{p("computed.sound")}</p>
    </>
  );
}

export function DoorbellTrick({ start }: { start: Bell | null }) {
  const { t, p } = useWords();
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <p>{p("sweet.lag")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TraceView start={start} />
          <figcaption className="text-center text-caption text-muted">{p("chart.trace_caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.rayleigh")}</p>
      <p>{p("sweet.rate")}</p>
      <p>
        {p("sweet.ticking")}{" "}
        <TextLink href={exhibitEntry("ticking").path}>{t("experiments.exhibits.ticking.title")}</TextLink>
      </p>
      <p>
        {p("sweet.vacuum")}{" "}
        <TextLink href={exhibitEntry("vacuum").path}>{t("experiments.exhibits.vacuum.title")}</TextLink>
      </p>
    </>
  );
}
