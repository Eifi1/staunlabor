/**
 * The text below the play of the ball that does not tumble: `SpiralpassModel`, `SpiralpassComputed`, `SpiralpassTrick`.
 *
 * Apart from `spiralpass-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the
 * state and the play, `spiralpass-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { TrickView } from "./spiralpass-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.spiralpass.symbols.${key}`),
    unit,
  });
  return { t, p: (key: string) => t(`experiments.spiralpass.${key}`), symbol };
}

const IS = String.raw`I_\mathrm{s}`;
const IT = String.raw`I_\mathrm{t}`;
const AXIS = String.raw`\hat s`;

/** What the air does to the ball: the torque, and how the axis answers it. */
function TurnEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \tau = \tfrac12\,\rho\,v^2\,S\,d\;C \sin 2\delta \\ C = 0.165 \end{gathered}`}
        reads={p("model.torque")}
        symbols={[
          symbol(String.raw`\tau`, "tau", "N m"),
          symbol(String.raw`\rho`, "rho", "kg/m³"),
          symbol("v", "v", "m/s"),
          symbol("S", "S", "m²"),
          symbol("d", "d", "m"),
          symbol("C", "C"),
          symbol(String.raw`\delta`, "delta", "°"),
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} \frac{\mathrm d \vec L}{\mathrm d t} = \vec\tau \\ \frac{\mathrm d ${AXIS}}{\mathrm d t} = \frac{\vec L \times ${AXIS}}{${IT}} \end{gathered}`}
        reads={p("model.turn")}
        symbols={[
          symbol(String.raw`\vec L`, "L", "kg m²/s"),
          symbol(String.raw`\vec\tau`, "tau_vec", "N m"),
          symbol(AXIS, "axis"),
          symbol(IT, "It", "kg m²"),
          symbol("t", "t", "s"),
        ]}
      />
    </>
  );
}

/** How much spin it takes, and how the nose then follows the way. */
function SpinEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`\begin{gathered} \omega > \frac{2\sqrt{${IT}\,k}}{${IS}} \\ k = \rho\,v^2\,S\,d\,C \end{gathered}`}
        reads={p("model.needed")}
        symbols={[
          symbol(String.raw`\omega`, "omega", "rad/s"),
          symbol(IS, "Is", "kg m²"),
          symbol(IT, "It", "kg m²"),
          symbol("k", "k", "N m"),
        ]}
      />
      <Equation
        tex={String.raw`\beta = \frac{g\,\cos\varphi}{v} \cdot \frac{${IS}\,\omega}{k}`}
        reads={p("model.lean")}
        symbols={[
          symbol(String.raw`\beta`, "beta", "rad"),
          symbol("g", "g", "m/s²"),
          symbol(String.raw`\varphi`, "phi", "°"),
          symbol("v", "v", "m/s"),
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} F = \tfrac12\,\rho\,v^2\,S\,C_\mathrm{D} \\ C_\mathrm{D} = 0.19 + 0.585\,\sin^2\delta \end{gathered}`}
        reads={p("model.drag")}
        symbols={[
          symbol("F", "F", "N"),
          symbol(String.raw`C_\mathrm{D}`, "CD"),
          symbol(String.raw`\delta`, "delta", "°"),
        ]}
      />
    </>
  );
}

export function SpiralpassModel() {
  const { t, p } = useWords();
  const links = [
    ["gyroscope", "to_gyroscope"],
    ["golfball", "to_golfball"],
  ] as const;
  return (
    <>
      <TurnEquations />
      <SpinEquations />
      <p>{p("model.rugby")}</p>
      {links.map(([exhibit, key]) => (
        <p key={exhibit}>
          {p(`model.${key}`)}{" "}
          <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
        </p>
      ))}
    </>
  );
}

export function SpiralpassComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.steps")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \Omega = \frac{h \pm \sqrt{h^2 - 4M}}{2} \\ h = \frac{${IS}\,\omega}{${IT}}, \quad M = \frac{k}{${IT}} \end{gathered}`}
        reads={p("computed.circles")}
        symbols={[symbol(String.raw`\Omega`, "Omega", "rad/s"), symbol("h", "h", "rad/s"), symbol("M", "M", "1/s²")]}
      />
      <p>{p("computed.numbers")}</p>
      <p>{p("computed.disputed")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function SpiralpassTrick() {
  const { t, p } = useWords();
  return (
    <>
      <p>{p("sweet.push")}</p>
      <p>{p("sweet.circle")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickView />
        <figcaption className="text-center text-caption text-muted">{p("trick.caption")}</figcaption>
      </figure>
      <p>{p("sweet.follow")}</p>
      <p>{p("sweet.amount")}</p>
      <p>
        {p("sweet.arrow")} <TextLink href={exhibitEntry("bow").path}>{t("experiments.exhibits.bow.title")}</TextLink>
      </p>
    </>
  );
}
