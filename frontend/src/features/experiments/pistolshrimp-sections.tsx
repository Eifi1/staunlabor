/**
 * The text below the play of the shrimp with the bang: `PistolshrimpModel`, `PistolshrimpComputed`, `PistolshrimpTrick`.
 *
 * Apart from `pistolshrimp-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state
 * and the play, `pistolshrimp-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { FocusChart, LevelsView } from "./pistolshrimp-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.pistolshrimp.symbols.${key}`),
    unit,
  });
  return { t, p: (key: string) => t(`experiments.pistolshrimp.${key}`), symbol };
}

/** Why a jet makes a bubble: fast water has less pressure, for as long as the jet lasts. */
function JetEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.jet")}</p>
      <Equation
        tex={String.raw`P_a = \tfrac{1}{2}\,\rho\,v^2`}
        reads={p("model.drop")}
        symbols={[symbol("P_a", "Pa", "Pa"), symbol(String.raw`\rho`, "rho", "kg/m³"), symbol("v", "v", "m/s")]}
      />
      <p>{p("model.tension")}</p>
      <Equation
        tex={String.raw`\begin{gathered} P(t) = P_0 - P_a\,e^{-4 \ln 2 \, (t/\sigma)^2} \\ P_0 = 100\ \text{kPa} + \rho\,g\,z \end{gathered}`}
        reads={p("model.course")}
        symbols={[
          symbol("P(t)", "P", "Pa"),
          symbol("P_0", "P0", "Pa"),
          symbol("P_a", "Pa", "Pa"),
          symbol("t", "t", "s"),
          symbol(String.raw`\sigma`, "sigma", "s"),
          symbol(String.raw`\rho`, "rho", "kg/m³"),
          symbol("g", "g", "m/s²"),
          symbol("z", "z", "m"),
        ]}
      />
      <p>{p("model.depth")}</p>
    </>
  );
}

/** How the bubble falls in and what one hears of it. */
function FallEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.inertia")}</p>
      <Equation
        tex={String.raw`T = 0.9147\,R_m \sqrt{\frac{\rho}{P_0 - P_v}}`}
        reads={p("model.fall")}
        symbols={[
          symbol("T", "T", "s"),
          symbol("R_m", "Rm", "m"),
          symbol(String.raw`\rho`, "rho", "kg/m³"),
          symbol("P_0", "P0", "Pa"),
          symbol("P_v", "Pv", "Pa"),
        ]}
      />
      <Equation
        tex={String.raw`\dot R^2 = \frac{2}{3}\,\frac{P_0 - P_v}{\rho} \left( \frac{R_m^3}{R^3} - 1 \right)`}
        reads={p("model.wall")}
        symbols={[
          symbol(String.raw`\dot R`, "Rdot", "m/s"),
          symbol("R", "R", "m"),
          symbol("R_m", "Rm", "m"),
          symbol("P_0", "P0", "Pa"),
          symbol("P_v", "Pv", "Pa"),
          symbol(String.raw`\rho`, "rho", "kg/m³"),
        ]}
      />
      <Equation
        tex={String.raw`p_s = \frac{\rho R}{r} \left( 2 \dot R^2 + R \ddot R \right)`}
        reads={p("model.sound")}
        symbols={[
          symbol("p_s", "ps", "Pa"),
          symbol(String.raw`\rho`, "rho", "kg/m³"),
          symbol("R", "R", "m"),
          symbol("r", "r", "m"),
          symbol(String.raw`\dot R`, "Rdot", "m/s"),
          symbol(String.raw`\ddot R`, "Rddot", "m/s²"),
        ]}
      />
    </>
  );
}

export function PistolshrimpModel() {
  const { t, p, symbol } = useWords();
  return (
    <>
      <JetEquations />
      <FallEquations />
      <Equation
        tex={String.raw`L = 20 \lg \frac{p}{1\ \text{µPa}}`}
        reads={p("model.level")}
        symbols={[symbol("L", "L", "dB"), symbol("p", "p", "Pa")]}
      />
      <p>{p("model.film")}</p>
      <p>
        {p("model.to_bubbles")}{" "}
        <TextLink href={exhibitEntry("bubbles").path}>{t("experiments.exhibits.bubbles.title")}</TextLink>
      </p>
      <p>
        {p("model.to_boom")}{" "}
        <TextLink href={exhibitEntry("boom").path}>{t("experiments.exhibits.boom.title")}</TextLink>
      </p>
    </>
  );
}

export function PistolshrimpComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.balance")}</p>
      <Equation
        tex={String.raw`\begin{aligned} R \ddot R + \tfrac{3}{2} \dot R^2 &= \frac{1}{\rho} \left( p_g + P_v - P(t) \right) \\ &\quad - \frac{2S}{\rho R} - \frac{4 \nu \dot R}{R} \\ p_g &= p_{g0} \left( \frac{R_0}{R} \right)^{4.2} \end{aligned}`}
        reads={p("computed.system")}
        symbols={[
          symbol("R", "R", "m"),
          symbol(String.raw`\dot R`, "Rdot", "m/s"),
          symbol(String.raw`\ddot R`, "Rddot", "m/s²"),
          symbol(String.raw`\rho`, "rho", "kg/m³"),
          symbol("p_g", "pg", "Pa"),
          symbol("p_{g0}", "pg0", "Pa"),
          symbol("P_v", "Pv", "Pa"),
          symbol("P(t)", "P", "Pa"),
          symbol("S", "S", "N/m"),
          symbol(String.raw`\nu`, "nu", "m²/s"),
          symbol("R_0", "R0", "m"),
        ]}
      />
      <p>{p("computed.steps")}</p>
      <p>{p("computed.ends")}</p>
      <p>{p("computed.paper")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function PistolshrimpTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.store")}</p>
      <p>{p("sweet.focus")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <FocusChart />
        <figcaption className="text-center text-caption text-muted">{p("trick.caption")}</figcaption>
      </figure>
      <p>{p("sweet.loud")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <LevelsView />
        <figcaption className="text-center text-caption text-muted">{p("levels.caption")}</figcaption>
      </figure>
      <p>{p("sweet.air")}</p>
    </>
  );
}
