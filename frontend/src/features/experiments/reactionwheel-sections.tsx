/**
 * The text below the play of the telescope that turns by turning a wheel: `ReactionwheelModel`,
 * `ReactionwheelComputed`, `ReactionwheelTrick`.
 *
 * Apart from `reactionwheel-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the
 * state and the play, `reactionwheel-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { TorqueChart } from "./reactionwheel-views";
import type { Setup } from "./simulate/reactionwheel";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.reactionwheel.symbols.${key}`),
    unit,
  });
  return { t, p: (key: string) => t(`experiments.reactionwheel.${key}`), symbol };
}

/** Nothing from outside: the rates and the angles in one ratio, and how long a turn takes. */
function TurnEquations() {
  const { p, symbol } = useWords();
  const inertias = [symbol("I", "I", "kg·m²"), symbol("J", "J", "kg·m²")];
  return (
    <>
      <p>{p("model.kept")}</p>
      <Equation
        tex={String.raw`\begin{gathered} I\,\omega + J\,(\omega + \Omega) = 0 \\ \omega = -\frac{J}{I + J}\,\Omega \end{gathered}`}
        reads={p("model.rates")}
        symbols={[
          ...inertias,
          symbol(String.raw`\omega`, "omega", "rad/s"),
          symbol(String.raw`\Omega`, "Omega", "rad/s"),
        ]}
      />
      <Equation
        tex={String.raw`N = \frac{I + J}{J} \cdot \frac{\theta}{2\pi}`}
        reads={p("model.turns")}
        symbols={[symbol("N", "N"), ...inertias, symbol(String.raw`\theta`, "theta", "rad")]}
      />
      <p>{p("model.numbers")}</p>
      <Equation
        tex={String.raw`\begin{gathered} T = \frac{\theta}{\omega_\mathrm{max}} + \frac{\omega_\mathrm{max}}{\alpha} \\ \alpha = \frac{\tau}{I} \end{gathered}`}
        reads={p("model.duration")}
        symbols={[
          symbol("T", "T", "s"),
          symbol(String.raw`\theta`, "theta", "rad"),
          symbol(String.raw`\omega_\mathrm{max}`, "omax", "rad/s"),
          symbol(String.raw`\alpha`, "alpha", "rad/s²"),
          symbol(String.raw`\tau`, "tau", "N·m"),
          symbol("I", "I", "kg·m²"),
        ]}
      />
      <p>{p("model.minutes")}</p>
    </>
  );
}

/** Something pushes from outside: into the wheel, until it is full; and out again by the rods. */
function HoldEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.outside")}</p>
      <Equation
        tex={String.raw`\begin{gathered} J\,\frac{\mathrm{d}\Omega}{\mathrm{d}t} = D \\ t_\mathrm{full} = \frac{J\,\Omega_\mathrm{max}}{D} \end{gathered}`}
        reads={p("model.fills")}
        symbols={[
          symbol("J", "J", "kg·m²"),
          symbol(String.raw`\Omega`, "Omega", "rad/s"),
          symbol("D", "D", "N·m"),
          symbol(String.raw`t_\mathrm{full}`, "tfull", "s"),
          symbol(String.raw`\Omega_\mathrm{max}`, "Omax", "rad/s"),
        ]}
      />
      <p>{p("model.rods")}</p>
    </>
  );
}

export function ReactionwheelModel() {
  const { t, p } = useWords();
  const links = [
    ["swivel", "to_swivel"],
    ["cat", "to_cat"],
    ["rocket", "to_rocket"],
  ] as const;
  return (
    <>
      <TurnEquations />
      <HoldEquations />
      {links.map(([exhibit, key]) => (
        <p key={exhibit}>
          {p(`model.${key}`)}{" "}
          <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
        </p>
      ))}
    </>
  );
}

export function ReactionwheelComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.system")}</p>
      <Equation
        tex={String.raw`\begin{aligned} \frac{\mathrm{d}\theta}{\mathrm{d}t} &= \omega \\ I\,\frac{\mathrm{d}\omega}{\mathrm{d}t} &= D + m \\ J\,\frac{\mathrm{d}(\omega + \Omega)}{\mathrm{d}t} &= -m \end{aligned}`}
        reads={p("computed.equations")}
        symbols={[
          symbol(String.raw`\theta`, "theta", "rad"),
          symbol(String.raw`\omega`, "omega", "rad/s"),
          symbol(String.raw`\Omega`, "Omega", "rad/s"),
          symbol("I", "I", "kg·m²"),
          symbol("J", "J", "kg·m²"),
          symbol("D", "D", "N·m"),
          symbol("m", "m", "N·m"),
        ]}
      />
      <Equation
        tex={String.raw`\theta(t) = \frac{D\,(t - t_\mathrm{full})^2}{2\,(I + J)}`}
        reads={p("computed.lost")}
        symbols={[
          symbol(String.raw`\theta`, "theta", "rad"),
          symbol("D", "D", "N·m"),
          symbol("t", "t", "s"),
          symbol(String.raw`t_\mathrm{full}`, "tfull", "s"),
          symbol("I", "I", "kg·m²"),
          symbol("J", "J", "kg·m²"),
        ]}
      />
      <p>{p("computed.sources")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function ReactionwheelTrick({ setup }: { setup: Setup | null }) {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.count")}</p>
      <p>{p("sweet.area")}</p>
      {setup && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TorqueChart setup={setup} />
          <figcaption className="text-center text-caption text-muted">{p("chart.torques_caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.outside")}</p>
    </>
  );
}
