/**
 * The text below the roundabout's play: `RoundaboutModel`, `RoundaboutComputed`, `RoundaboutTrick`.
 *
 * Apart from `roundabout-page.tsx` (the size limits): the page holds the state and the play, `roundabout-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { RateChart } from "./roundabout-views";
import type { Ride } from "./simulate/roundabout";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.roundabout.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.roundabout.${key}`), symbol };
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

export function RoundaboutModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered}I\,\omega_0 + m\,R\,u = (I + m\,R^2)\,\omega \\ I = \tfrac12\,M\,R^2\end{gathered}`}
        reads={p("model.jump")}
        symbols={[
          symbol("I", "I", "kg·m²"),
          symbol("M", "M", "kg"),
          symbol("R", "R", "m"),
          symbol(String.raw`\omega_0`, "omega0", "rad/s"),
          symbol(String.raw`\omega`, "omega", "rad/s"),
          symbol("m", "m", "kg"),
          symbol("u", "u", "m/s"),
        ]}
      />
      <p>{p("model.numbers")}</p>
      <p>{p("model.walk_intro")}</p>
      <Equation
        tex={String.raw`\omega(r) = \frac{L}{I + m\,r^2}`}
        reads={p("model.walk")}
        symbols={[
          symbol("L", "L", "kg·m²/s"),
          symbol("r", "r", "m"),
          symbol(String.raw`\omega(r)`, "omega_r", "rad/s"),
        ]}
      />
      <p>{p("model.walk_numbers")}</p>
      <Linked text={p("model.to_platform")} exhibit="platform" />
      <p>{p("model.energy_intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned}\Delta E ={}& \frac12\,\frac{I\,m\,R^2}{I + m\,R^2}\left(\omega_0 - \frac{u}{R}\right)^2 \\ &+ \frac12\,m\,w^2\end{aligned}`}
        reads={p("model.energy")}
        symbols={[symbol(String.raw`\Delta E`, "dE", "J"), symbol("w", "w", "m/s")]}
      />
      <p>{p("model.energy_numbers")}</p>
      <Linked text={p("model.to_spinup")} exhibit="spinup" />
      <p>{p("model.left_out")}</p>
    </>
  );
}

export function RoundaboutComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.system")}</p>
      <Equation
        tex={String.raw`\omega = \frac{I\cdot\omega_0 + m\,R^2\cdot\dfrac{u}{R}}{I + m\,R^2}`}
        reads={p("computed.mean")}
        symbols={[symbol(String.raw`u/R`, "own", "rad/s")]}
      />
      <p>{p("computed.solved")}</p>
    </>
  );
}

export function RoundaboutTrick({ ride }: { ride: Ride | null }) {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      <p>{p("sweet.numbers")}</p>
      {ride && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <RateChart ride={ride} />
          <figcaption className="text-center text-caption text-muted">{p("chart.caption")}</figcaption>
        </figure>
      )}
    </>
  );
}
