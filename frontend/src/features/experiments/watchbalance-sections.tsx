/**
 * The text below the play of the heart of the watch: `WatchbalanceModel`, `WatchbalanceComputed`, `WatchbalanceTrick`.
 *
 * Apart from `watchbalance-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `watchbalance-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import type { Watch } from "./simulate/watchbalance";
import { WarmthChart } from "./watchbalance-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.watchbalance.symbols.${key}`),
    unit,
  });
  return { t, p: (key: string) => t(`experiments.watchbalance.${key}`), symbol };
}

export function WatchbalanceModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.period_intro")}</p>
      <Equation
        tex={String.raw`T = 2\pi\sqrt{\frac{I}{\kappa}}`}
        reads={p("model.period")}
        symbols={[symbol("T", "T", "s"), symbol("I", "I", "kg·m²"), symbol(String.raw`\kappa`, "kappa", "N·m")]}
      />
      <p>{p("model.period_numbers")}</p>
      <p>{p("model.spot_intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered} M = 86\,400\,\text{s}\cdot q\,\cos\varphi\,\frac{J_1(A)}{A}, \\[0.4em] q = \frac{b\,g}{I\,(2\pi/T)^2} \end{gathered}`}
        reads={p("model.spot")}
        symbols={[
          symbol("M", "M", "s"),
          symbol("q", "q"),
          symbol("b", "b", "kg·m"),
          symbol("g", "g", "m/s²"),
          symbol(String.raw`\varphi`, "phi", "°"),
          symbol("A", "A", "rad"),
          symbol("J_1", "J1"),
          symbol("I", "I", "kg·m²"),
          symbol("T", "T", "s"),
        ]}
      />
      <p>{p("model.spot_numbers")}</p>
      <p>{p("model.warmth_intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \frac{\Delta T}{T} = \frac{1}{2}\left(\frac{\Delta I}{I} + \frac{\Delta L}{L}\right. \\[0.4em] \left. {} - \frac{\Delta E}{E} - \frac{\Delta S}{S}\right) \end{gathered}`}
        reads={p("model.warmth")}
        symbols={[
          symbol("T", "T", "s"),
          symbol("I", "I", "kg·m²"),
          symbol("L", "L", "m"),
          symbol("E", "E", "Pa"),
          symbol("S", "S", "m⁴"),
          symbol(String.raw`\Delta`, "delta"),
        ]}
      />
      <p>{p("model.warmth_numbers")}</p>
    </>
  );
}

export function WatchbalanceComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.motion_intro")}</p>
      <Equation
        tex={String.raw`I\,\ddot\theta = -\kappa\,\theta - b\,g\,\sin(\theta - \varphi)`}
        reads={p("computed.motion")}
        symbols={[
          symbol(String.raw`\theta`, "theta", "rad"),
          symbol("I", "I", "kg·m²"),
          symbol(String.raw`\kappa`, "kappa", "N·m"),
          symbol("b", "b", "kg·m"),
          symbol("g", "g", "m/s²"),
          symbol(String.raw`\varphi`, "phi", "°"),
        ]}
      />
      <p>{p("computed.first")}</p>
      <p>{p("computed.alloy")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function WatchbalanceTrick({ watch }: { watch: Watch | null }) {
  const { t, p } = useWords();
  const more = (key: string, exhibit: "escapement" | "gravitypendulum" | "quartz") => (
    <p>
      {p(`sweet.${key}`)}{" "}
      <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  );
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <p>{p("sweet.spot")}</p>
      <p>{p("sweet.cancel")}</p>
      <p>{p("sweet.warm")}</p>
      {watch && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <WarmthChart watch={watch} />
          <figcaption className="text-center text-caption text-muted">{p("chart.warmth_caption")}</figcaption>
        </figure>
      )}
      {more("push", "escapement")}
      {more("pendulum", "gravitypendulum")}
      {more("quartz", "quartz")}
    </>
  );
}
