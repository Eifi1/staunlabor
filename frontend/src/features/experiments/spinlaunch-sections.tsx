/**
 * The text below the play of the sling into space: `SpinlaunchModel`, `SpinlaunchComputed`, `SpinlaunchTrick`.
 *
 * Apart from `spinlaunch-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state
 * and the play, `spinlaunch-views.tsx` the drawings.
 */

import { Fragment } from "react";
import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import type { Sling } from "./simulate/spinlaunch";
import { LengthView } from "./spinlaunch-views";

/** The exhibits that tell the neighbouring stories: other throws, another arm that must carry itself, the way back. */
const NEIGHBOURS = ["orbit", "staging", "spaceelevator", "trebuchet", "heatshield"] as const;

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.spinlaunch.symbols.${key}`),
    unit,
  });
  return { t, p: (key: string) => t(`experiments.spinlaunch.${key}`), symbol };
}

/** The turning, and why the arm thickens towards the axle. */
function TurningEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`n = \frac{v}{2\pi R}, \qquad a = \frac{v^2}{R}`}
        reads={p("model.turning")}
        symbols={[symbol("n", "n", "1/s"), symbol("v", "v", "m/s"), symbol("R", "R", "m"), symbol("a", "a", "m/s²")]}
      />
      <p>{p("model.weight")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \frac{\sigma}{S}\,\frac{\mathrm{d}A}{\mathrm{d}r} = -\rho\,A\,\omega^2 r \\ \Rightarrow\ A(r) = A(R)\;e^{(v^2 - \omega^2 r^2)/v_c^2} \end{gathered}`}
        reads={p("model.taper")}
        symbols={[
          symbol(String.raw`\sigma`, "sigma", "Pa"),
          symbol("S", "S"),
          symbol("A", "A", "m²"),
          symbol("r", "r", "m"),
          symbol(String.raw`\rho`, "rho", "kg/m³"),
          symbol(String.raw`\omega`, "omega", "rad/s"),
          symbol("v_c", "vc", "m/s"),
        ]}
      />
    </>
  );
}

/** The material's own speed, and what the arm weighs, tapered and as thick all along. */
function ArmEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`v_c = \sqrt{\frac{2\sigma}{S\rho}}`}
        reads={p("model.limit")}
        symbols={[
          symbol("v_c", "vc", "m/s"),
          symbol(String.raw`\sigma`, "sigma", "Pa"),
          symbol("S", "S"),
          symbol(String.raw`\rho`, "rho", "kg/m³"),
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} \frac{M}{m} = \sqrt{\pi}\;u\,e^{u^2} \operatorname{erf}(u) \\ u = \frac{v}{v_c} \end{gathered}`}
        reads={p("model.mass")}
        symbols={[
          symbol("M", "M", "kg"),
          symbol("m", "m", "kg"),
          symbol("u", "u"),
          symbol(String.raw`\operatorname{erf}`, "erf"),
        ]}
      />
      <p>{p("model.materials")}</p>
      <Equation
        tex={String.raw`\frac{M_0}{m} = \frac{2u^2}{1 - u^2}, \qquad u < 1`}
        reads={p("model.even")}
        symbols={[symbol("M_0", "M0", "kg"), symbol("m", "m", "kg"), symbol("u", "u")]}
      />
    </>
  );
}

export function SpinlaunchModel() {
  const { t, p } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <TurningEquations />
      <ArmEquations />
      <p>{p("model.air")}</p>
      <p>{p("model.small")}</p>
      <p>{p("model.real")}</p>
      <p>
        {p("model.see_also")}{" "}
        {NEIGHBOURS.map((exhibit, k) => (
          <Fragment key={exhibit}>
            {k > 0 && ", "}
            <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
          </Fragment>
        ))}
      </p>
    </>
  );
}

export function SpinlaunchComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.arm")}</p>
      <Equation
        tex={String.raw`\begin{aligned} \ddot{\vec r} &= -\frac{GM}{r^3}\,\vec r - \frac{\rho_L\,v}{2B}\,\vec v \\ \rho_L &= \rho_0\,e^{-h/H} \\ B &= \frac{m}{c_d\,A_L} \end{aligned}`}
        reads={p("computed.system")}
        symbols={[
          symbol(String.raw`\vec r`, "place", "m"),
          symbol(String.raw`\vec v`, "way", "m/s"),
          symbol("GM", "GM", "m³/s²"),
          symbol(String.raw`\rho_L`, "rhoL", "kg/m³"),
          symbol(String.raw`\rho_0`, "rho0", "kg/m³"),
          symbol("h", "h", "m"),
          symbol("H", "H", "m"),
          symbol("B", "B", "kg/m²"),
          symbol("c_d", "cd"),
          symbol("A_L", "AL", "m²"),
        ]}
      />
      <p>{p("computed.steps")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function SpinlaunchTrick({ start }: { start: Sling | null }) {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <p>{p("sweet.orbit")}</p>
      <p>{p("sweet.length")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <LengthView start={start} />
          <figcaption className="text-center text-caption text-muted">{p("trick.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.speed")}</p>
    </>
  );
}
