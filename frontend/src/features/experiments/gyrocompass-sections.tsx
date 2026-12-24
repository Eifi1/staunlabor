/**
 * The text below the play of the compass without a magnet: `GyrocompassModel`, `GyrocompassComputed`,
 * `GyrocompassTrick`.
 *
 * Apart from `gyrocompass-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds
 * the state and the play, `gyrocompass-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { TurnsView } from "./gyrocompass-views";
import type { Setup } from "./simulate/gyrocompass";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.gyrocompass.symbols.${key}`),
    unit,
  });
  return { t, p: (key: string) => t(`experiments.gyrocompass.${key}`), symbol };
}

/** A sentence that ends in another exhibit's name, a link to it. */
function LinkLine({ text, to }: { text: string; to: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(to).path}>{t(`experiments.exhibits.${to}.title`)}</TextLink>
    </p>
  );
}

/** The part of the earth's turn along the ground, and the moment it gives a spinning wheel. */
function PullEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.turn_intro")}</p>
      <Equation
        tex={String.raw`\Omega_h = \Omega \cos\lambda`}
        reads={p("model.turn")}
        symbols={[
          symbol(String.raw`\Omega_h`, "Omegah", "rad/s"),
          symbol(String.raw`\Omega`, "Omega", "rad/s"),
          symbol(String.raw`\lambda`, "lambda", "rad"),
        ]}
      />
      <p>{p("model.turn_numbers")}</p>
      <p>{p("model.pull_intro")}</p>
      <Equation
        tex={String.raw`M = I\,\omega\,\Omega_h \sin\varphi, \qquad I = \tfrac{1}{2}\,m\,r^2`}
        reads={p("model.pull")}
        symbols={[
          symbol("M", "M", "N·m"),
          symbol("I", "I", "kg·m²"),
          symbol(String.raw`\omega`, "omega", "rad/s"),
          symbol(String.raw`\varphi`, "phi", "rad"),
          symbol("m", "m", "kg"),
          symbol("r", "r", "m"),
        ]}
      />
      <p>{p("model.pull_numbers")}</p>
      <LinkLine text={p("model.gyroscope")} to="gyroscope" />
    </>
  );
}

export function GyrocompassModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <PullEquations />
      <p>{p("model.period_intro")}</p>
      <Equation
        tex={String.raw`T = 2\pi \sqrt{\frac{I_\perp}{I\,\omega\,\Omega_h}} = 2\pi \sqrt{\frac{1}{2\,\omega\,\Omega \cos\lambda}}`}
        reads={p("model.period")}
        symbols={[
          symbol("T", "T", "s"),
          symbol(String.raw`I_\perp`, "Iperp", "kg·m²"),
          symbol(String.raw`\omega`, "omega", "rad/s"),
        ]}
      />
      <p>{p("model.period_numbers")}</p>
      <p>{p("model.travel_intro")}</p>
      <Equation
        tex={String.raw`\tan\delta = \frac{v \cos C}{\Omega\,R \cos\lambda + v \sin C}`}
        reads={p("model.travel")}
        symbols={[
          symbol(String.raw`\delta`, "delta", "rad"),
          symbol("v", "v", "m/s"),
          symbol("C", "C", "rad"),
          symbol("R", "R", "m"),
          symbol(String.raw`\lambda`, "lambda", "rad"),
        ]}
      />
      <p>{p("model.travel_numbers")}</p>
      <p>{p("model.real")}</p>
      <LinkLine text={p("model.foucault")} to="foucault" />
    </>
  );
}

export function GyrocompassComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.steps")}</p>
      <Equation
        tex={String.raw`I_\perp\,\ddot\varphi = -I\,\omega\,\Omega_h \sin\varphi - c\,\dot\varphi`}
        reads={p("computed.motion")}
        symbols={[
          symbol(String.raw`\varphi`, "phi", "rad"),
          symbol(String.raw`I_\perp`, "Iperp", "kg·m²"),
          symbol("I", "I", "kg·m²"),
          symbol(String.raw`\omega`, "omega", "rad/s"),
          symbol(String.raw`\Omega_h`, "Omegah", "rad/s"),
          symbol("c", "c", "N·m·s"),
        ]}
      />
      <p>{p("computed.chosen")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function GyrocompassTrick({ start }: { start: Setup | null }) {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      <p>{p("sweet.travel")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TurnsView start={start} />
          <figcaption className="text-center text-caption text-muted">{p("turns.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.history")}</p>
    </>
  );
}
