/**
 * The text below the play of the maple seed: `MapleseedModel`, `MapleseedComputed`, `MapleseedTrick`.
 *
 * Apart from `mapleseed-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state
 * and the play, `mapleseed-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { TrickView } from "./mapleseed-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.mapleseed.symbols.${key}`),
    unit,
  });
  return { t, p: (key: string) => t(`experiments.mapleseed.${key}`), symbol };
}

const RHO = String.raw`\rho`;
const OMEGA = String.raw`\Omega`;
const CL = String.raw`C_\mathrm{L}`;
const CD = String.raw`C_\mathrm{D}`;
const CW = String.raw`C_\mathrm{w}`;
const TF = String.raw`t_\mathrm{f}`;

/** The steady fall, and the air along the turning wing. */
function SteadyEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered} m g = \tfrac12\,\rho\,v^2\,S f \\ \Rightarrow\ v = \sqrt{\frac{2\,m g}{\rho\,S f}} \end{gathered}`}
        reads={p("model.steady")}
        symbols={[
          symbol("m", "m", "kg"),
          symbol("g", "g", "m/s²"),
          symbol(RHO, "rho", "kg/m³"),
          symbol("v", "v", "m/s"),
          symbol("S", "S", "m²"),
          symbol("f", "f"),
        ]}
      />
      <p>{p("model.wing")}</p>
      <Equation
        tex={String.raw`u = \sqrt{v^2 + (\Omega r)^2}`}
        reads={p("model.speed")}
        symbols={[
          symbol("u", "u", "m/s"),
          symbol("v", "v", "m/s"),
          symbol(OMEGA, "Omega", "1/s"),
          symbol("r", "r", "m"),
        ]}
      />
    </>
  );
}

/** What each strip lifts and turns, and where the turning force is naught. */
function WingEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`\begin{aligned} \mathrm d T &= \tfrac12\,\rho\,c\,u\,(${CL}\,\Omega r + ${CD}\,v)\,\mathrm d r \\ \mathrm d Q &= \tfrac12\,\rho\,c\,u\,r\,(${CL}\,v - ${CD}\,\Omega r)\,\mathrm d r \end{aligned}`}
        reads={p("model.forces")}
        symbols={[
          symbol("T", "T", "N"),
          symbol("Q", "Q", "N·m"),
          symbol(RHO, "rho", "kg/m³"),
          symbol("c", "c", "m"),
          symbol("u", "u", "m/s"),
          symbol(CL, "CL"),
          symbol(CD, "CD"),
          symbol(OMEGA, "Omega", "1/s"),
          symbol("r", "r", "m"),
          symbol("v", "v", "m/s"),
        ]}
      />
      <Equation
        tex={String.raw`Q = 0 \ \Rightarrow\ r_0 = \frac{${CL}}{${CD}}\,\frac{v}{\Omega} = 0.72\,R`}
        reads={p("model.zero")}
        symbols={[
          symbol("Q", "Q", "N·m"),
          symbol("r_0", "r0", "m"),
          symbol(CL, "CL"),
          symbol(CD, "CD"),
          symbol("v", "v", "m/s"),
          symbol(OMEGA, "Omega", "1/s"),
          symbol("R", "R", "m"),
        ]}
      />
      <p>{p("model.fitted")}</p>
    </>
  );
}

export function MapleseedModel() {
  const { t, p, symbol } = useWords();
  return (
    <>
      <SteadyEquations />
      <WingEquations />
      <p>{p("model.real")}</p>
      <Equation
        tex={String.raw`d = ${CW}\,w\,${TF}`}
        reads={p("model.drift")}
        symbols={[symbol("d", "d", "m"), symbol(CW, "Cw"), symbol("w", "w", "m/s"), symbol(TF, "tf", "s")]}
      />
      <p>
        {p("model.to_windturbine")}{" "}
        <TextLink href={exhibitEntry("windturbine").path}>{t("experiments.exhibits.windturbine.title")}</TextLink>
      </p>
      <p>
        {p("model.to_parachute")}{" "}
        <TextLink href={exhibitEntry("parachute").path}>{t("experiments.exhibits.parachute.title")}</TextLink>
      </p>
    </>
  );
}

export function MapleseedComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.steps")}</p>
      <Equation
        tex={String.raw`\begin{aligned} m\,\frac{\mathrm d v}{\mathrm d t} &= m g - T \\ I\,\frac{\mathrm d \Omega}{\mathrm d t} &= Q \end{aligned}`}
        reads={p("computed.system")}
        symbols={[
          symbol("m", "m", "kg"),
          symbol("v", "v", "m/s"),
          symbol("t", "t", "s"),
          symbol("g", "g", "m/s²"),
          symbol("T", "T", "N"),
          symbol("I", "I", "kg·m²"),
          symbol(OMEGA, "Omega", "1/s"),
          symbol("Q", "Q", "N·m"),
        ]}
      />
      <p>{p("computed.start")}</p>
      <p>{p("computed.flat")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function MapleseedTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.why")}</p>
      <p>{p("sweet.balance")}</p>
      <figure className="mx-auto w-full max-w-2xl space-y-1">
        <TrickView />
        <figcaption className="text-center text-caption text-muted">{p("trick.caption")}</figcaption>
      </figure>
      <p>{p("sweet.brake")}</p>
      <p>{p("sweet.tree")}</p>
    </>
  );
}
