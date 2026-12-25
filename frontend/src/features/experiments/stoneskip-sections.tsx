/**
 * The text below the play of the stone that skips over water: `StoneskipModel`, `StoneskipComputed`, `StoneskipTrick`.
 *
 * Apart from `stoneskip-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state
 * and the play, `stoneskip-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import type { Throw } from "./simulate/stoneskip";
import { ValleyChart } from "./stoneskip-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.stoneskip.symbols.${key}`),
    unit,
  });
  return { t, p: (key: string) => t(`experiments.stoneskip.${key}`), symbol };
}

/** The push of the water on the wet part of the disc. */
function PushEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.water")}</p>
      <Equation
        tex={String.raw`F = \tfrac{1}{2}\,C\,\rho\,S\,v_\perp^2`}
        reads={p("model.push")}
        symbols={[
          symbol("F", "F", "N"),
          symbol("C", "C"),
          symbol(String.raw`\rho`, "rho", "kg/m³"),
          symbol("S", "S", "m²"),
          symbol(String.raw`v_\perp`, "vperp", "m/s"),
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} S = R^2 \left[ \arccos u - u\sqrt{1 - u^2} \right] \\ u = 1 - \frac{h}{R \sin\alpha} \end{gathered}`}
        reads={p("model.wet")}
        symbols={[
          symbol("S", "S", "m²"),
          symbol("R", "R", "m"),
          symbol("u", "u"),
          symbol("h", "h", "m"),
          symbol(String.raw`\alpha`, "alpha", "rad"),
        ]}
      />
    </>
  );
}

/** What the push does: it carries, it brakes, and it gives back less than it took. */
function MotionEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`v_\mathrm{carry} = \sqrt{\frac{2\,M g}{C\,\rho\,\pi R^2 \sin^2\!\alpha\,\cos\alpha}}`}
        reads={p("model.carry")}
        symbols={[
          symbol(String.raw`v_\mathrm{carry}`, "vcarry", "m/s"),
          symbol("M", "M", "kg"),
          symbol("g", "g", "m/s²"),
          symbol("C", "C"),
          symbol(String.raw`\rho`, "rho", "kg/m³"),
          symbol("R", "R", "m"),
          symbol(String.raw`\alpha`, "alpha", "rad"),
        ]}
      />
      <Equation
        tex={String.raw`\frac{F_\mathrm{brake}}{F_\mathrm{lift}} = \tan\alpha`}
        reads={p("model.brake")}
        symbols={[
          symbol(String.raw`F_\mathrm{brake}`, "Fbrake", "N"),
          symbol(String.raw`F_\mathrm{lift}`, "Flift", "N"),
          symbol(String.raw`\alpha`, "alpha", "rad"),
        ]}
      />
      <p>{p("model.uneven")}</p>
      <Equation
        tex={String.raw`x = \frac{2\,v_x\,v_z}{g}`}
        reads={p("model.hop")}
        symbols={[
          symbol("x", "x", "m"),
          symbol("v_x", "vx", "m/s"),
          symbol("v_z", "vz", "m/s"),
          symbol("g", "g", "m/s²"),
        ]}
      />
    </>
  );
}

export function StoneskipModel() {
  const { t, p, symbol } = useWords();
  return (
    <>
      <PushEquations />
      <MotionEquations />
      <p>{p("model.gyro")}</p>
      <Equation
        tex={String.raw`N \approx \frac{R\,\omega^2}{g}`}
        reads={p("model.spin")}
        symbols={[
          symbol("N", "N"),
          symbol("R", "R", "m"),
          symbol(String.raw`\omega`, "omega", "rad/s"),
          symbol("g", "g", "m/s²"),
        ]}
      />
      <p>{p("model.real")}</p>
      <p>
        {p("model.to_gyroscope")}{" "}
        <TextLink href={exhibitEntry("gyroscope").path}>{t("experiments.exhibits.gyroscope.title")}</TextLink>
      </p>
    </>
  );
}

export function StoneskipComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.axes")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \dot v_\parallel = -g \sin\alpha \\ \dot v_\perp = \frac{C\,\rho\,S\,v_\perp^2}{2M} - g \cos\alpha \end{gathered}`}
        reads={p("computed.system")}
        symbols={[
          symbol(String.raw`v_\parallel`, "vpar", "m/s"),
          symbol(String.raw`v_\perp`, "vperp", "m/s"),
          symbol("g", "g", "m/s²"),
          symbol(String.raw`\alpha`, "alpha", "rad"),
          symbol("C", "C"),
          symbol(String.raw`\rho`, "rho", "kg/m³"),
          symbol("S", "S", "m²"),
          symbol("M", "M", "kg"),
        ]}
      />
      <p>{p("computed.steps")}</p>
      <p>{p("computed.ends")}</p>
      <p>{p("computed.chosen")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function StoneskipTrick({ thrown }: { thrown: Throw | null }) {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.push")}</p>
      <p>{p("sweet.tilt")}</p>
      {thrown && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <ValleyChart thrown={thrown} />
          <figcaption className="text-center text-caption text-muted">{p("trick.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.end")}</p>
    </>
  );
}
