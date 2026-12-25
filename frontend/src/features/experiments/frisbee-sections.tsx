/**
 * The text below the play of the disc that does not tip over: `FrisbeeModel`, `FrisbeeComputed`, `FrisbeeTrick`.
 *
 * Apart from `frisbee-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `frisbee-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { TrickView } from "./frisbee-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.frisbee.symbols.${key}`),
    unit,
  });
  return { t, p: (key: string) => t(`experiments.frisbee.${key}`), symbol };
}

const IS = String.raw`I_\mathrm{s}`;
const IQ = String.raw`I_\mathrm{q}`;
const CL = String.raw`C_\mathrm{L}`;
const CD = String.raw`C_\mathrm{D}`;
const CM = String.raw`C_\mathrm{M}`;
const AXIS = String.raw`\hat n`;

/** The air's forces, and the speed at which they carry the disc. */
function ForceEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered} L = \tfrac12\,\rho\,v^2 A\;${CL}(\alpha) \\ D = \tfrac12\,\rho\,v^2 A\;${CD}(\alpha) \end{gathered}`}
        reads={p("model.forces")}
        symbols={[
          symbol("L", "L", "N"),
          symbol("D", "D", "N"),
          symbol(String.raw`\rho`, "rho", "kg/m³"),
          symbol("v", "v", "m/s"),
          symbol("A", "A", "m²"),
          symbol(CL, "CL"),
          symbol(CD, "CD"),
          symbol(String.raw`\alpha`, "alpha", "°"),
        ]}
      />
      <Equation
        tex={String.raw`v_0 = \sqrt{\frac{2\,m\,g}{\rho\,A\,${CL}(\alpha)}}`}
        reads={p("model.level")}
        symbols={[symbol("v_0", "v0", "m/s"), symbol("m", "m", "kg"), symbol("g", "g", "m/s²")]}
      />
    </>
  );
}

/** The air's moment, and what the disc makes of it with a spin. */
function TurnEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`M = \tfrac12\,\rho\,v^2 A\,d\;${CM}(\alpha)`}
        reads={p("model.moment")}
        symbols={[symbol("M", "M", "N m"), symbol("d", "d", "m"), symbol(CM, "CM"), symbol("v", "v", "m/s")]}
      />
      <Equation
        tex={String.raw`\dot\varphi = \frac{-M}{${IS}\,\omega}`}
        reads={p("model.roll")}
        symbols={[
          symbol(String.raw`\dot\varphi`, "phidot", "rad/s"),
          symbol("M", "M", "N m"),
          symbol(IS, "Is", "kg m²"),
          symbol(String.raw`\omega`, "omega", "rad/s"),
        ]}
      />
      <p>{p("model.unspun")}</p>
    </>
  );
}

export function FrisbeeModel() {
  const { t, p } = useWords();
  const links = [
    ["gyroscope", "to_gyroscope"],
    ["boomerang", "to_boomerang"],
    ["spiralpass", "to_spiralpass"],
  ] as const;
  return (
    <>
      <ForceEquations />
      <TurnEquations />
      {links.map(([exhibit, key]) => (
        <p key={exhibit}>
          {p(`model.${key}`)}{" "}
          <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
        </p>
      ))}
    </>
  );
}

export function FrisbeeComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.steps")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \frac{\mathrm d \vec L}{\mathrm d t} = \vec M \\ \frac{\mathrm d ${AXIS}}{\mathrm d t} = \frac{\vec L \times ${AXIS}}{${IQ}} \end{gathered}`}
        reads={p("computed.turn")}
        symbols={[
          symbol(String.raw`\vec L`, "Lvec", "kg m²/s"),
          symbol(String.raw`\vec M`, "Mvec", "N m"),
          symbol(AXIS, "axis"),
          symbol(IQ, "Iq", "kg m²"),
          symbol("t", "t", "s"),
        ]}
      />
      <Equation
        tex={String.raw`M = \tfrac12\,\rho\,v^2 A\,d\,\big(${CM}(\alpha) + c\,q\big)`}
        reads={p("computed.damping")}
        symbols={[symbol("c", "c", "s"), symbol("q", "q", "rad/s"), symbol(CM, "CM")]}
      />
      <p>{p("computed.numbers")}</p>
      <p>{p("computed.compared")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function FrisbeeTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.push")}</p>
      <p>{p("sweet.sideways")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickView />
        <figcaption className="text-center text-caption text-muted">{p("trick.caption")}</figcaption>
      </figure>
      <p>{p("sweet.curve")}</p>
      <p>{p("sweet.carry")}</p>
    </>
  );
}
