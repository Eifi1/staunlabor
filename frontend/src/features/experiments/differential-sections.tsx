/**
 * The text below the differential's play: `DifferentialModel`, `DifferentialComputed`, `DifferentialTrick`.
 *
 * Apart from `differential-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `differential-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { ClimbChart, SmallGearView } from "./differential-views";
import type { Drive } from "./simulate/differential";

/** The sentences and the symbols of the page, by key. */
function useWords() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.differential.symbols.${key}`);
  return {
    m: (key: string) => t(`experiments.differential.model.${key}`),
    c: (key: string) => t(`experiments.differential.computed.${key}`),
    /** A symbol of a legend: its sign, its word's key and its unit. */
    sym: (tex: string, key: string, unit?: string) => ({ tex, meaning: s(key), unit }),
  };
}

/** The wheels' ways, and the front wheels' angles. */
function BendEquations() {
  const { m, sym } = useWords();
  return (
    <>
      <p>{m("bend_intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered} s_o - s_i = \varphi\left(R + \tfrac{w}{2}\right) - \varphi\left(R - \tfrac{w}{2}\right) \\ = \varphi\,w \end{gathered}`}
        reads={m("ways")}
        symbols={[
          sym("s_o, s_i", "s", "m"),
          sym(String.raw`\varphi`, "phi", "rad"),
          sym("R", "R", "m"),
          sym("w", "w", "m"),
        ]}
      />
      <p>{m("bend_numbers")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \tan\delta = \frac{L}{R} \\ \tan\delta_i = \frac{L}{R - w/2} \\ \tan\delta_o = \frac{L}{R + w/2} \end{gathered}`}
        reads={m("ackermann")}
        symbols={[
          sym(String.raw`\delta`, "delta", "rad"),
          sym(String.raw`\delta_i, \delta_o`, "delta_io", "rad"),
          sym("L", "L", "m"),
          sym("R", "R", "m"),
          sym("w", "w", "m"),
        ]}
      />
    </>
  );
}

/** The gears: the average, the small gears on their pin, the equal torques. */
function GearEquations() {
  const { m, sym } = useWords();
  return (
    <>
      <p>{m("gears_intro")}</p>
      <Equation
        tex={String.raw`\omega_L + \omega_R = 2\,\omega_K`}
        reads={m("average")}
        symbols={[
          sym(String.raw`\omega_L, \omega_R`, "omega_lr", "rad/s"),
          sym(String.raw`\omega_K`, "omega_k", "rad/s"),
        ]}
      />
      <Equation
        tex={String.raw`\omega_z = \frac{\omega_L - \omega_R}{2}\cdot\frac{Z}{z}`}
        reads={m("small")}
        symbols={[
          sym(String.raw`\omega_z`, "omega_z", "rad/s"),
          sym(String.raw`\omega_L, \omega_R`, "omega_lr", "rad/s"),
          sym("Z", "Z"),
          sym("z", "z"),
        ]}
      />
      <Equation
        tex={String.raw`M_L = M_R = \frac{M_K}{2}`}
        reads={m("torque")}
        symbols={[sym("M_L, M_R", "M_lr", "N·m"), sym("M_K", "M_k", "N·m")]}
      />
    </>
  );
}

/** The wheel on ice: what the open and the locked axle can push with. */
function IceEquations() {
  const { m, sym } = useWords();
  return (
    <>
      <p>{m("ice_intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered} F_\text{open} = 2\,\min(\mu_L, \mu_R)\,N \\ F_\text{locked} = (\mu_L + \mu_R)\,N \end{gathered}`}
        reads={m("push")}
        symbols={[
          sym(String.raw`F_\text{open}, F_\text{locked}`, "F", "N"),
          sym(String.raw`\mu_L, \mu_R`, "mu"),
          sym("N", "N", "N"),
        ]}
      />
      <p>{m("ice_numbers")}</p>
      <p>{m("remedies")}</p>
    </>
  );
}

export function DifferentialModel() {
  return (
    <>
      <BendEquations />
      <GearEquations />
      <IceEquations />
    </>
  );
}

export function DifferentialComputed() {
  const { c, sym } = useWords();
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\begin{gathered} F \ge m g \sin\theta \\ N = \tfrac14\,m g \cos\theta \\ \Rightarrow\ \tan\theta \le \begin{cases} \tfrac12 \min(\mu_L, \mu_R) \\ \tfrac14 (\mu_L + \mu_R) \end{cases} \end{gathered}`}
        reads={c("slope")}
        symbols={[
          sym("F", "F_any", "N"),
          sym("m", "m", "kg"),
          sym("g", "g", "m/s²"),
          sym(String.raw`\theta`, "theta", "rad"),
          sym("N", "N", "N"),
          sym(String.raw`\mu_L, \mu_R`, "mu"),
        ]}
      />
      <p>{c("solved")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function DifferentialTrick({ drive }: { drive: Drive | null }) {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.differential.${key}`);
  return (
    <>
      <p>{w("sweet.trick")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <SmallGearView />
        <figcaption className="text-center text-caption text-muted">{w("trick.caption")}</figcaption>
      </figure>
      <p>{w("sweet.price")}</p>
      {drive && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <ClimbChart drive={drive} />
          <figcaption className="text-center text-caption text-muted">{w("chart.caption")}</figcaption>
        </figure>
      )}
    </>
  );
}
