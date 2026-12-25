/**
 * The text below the play of the free kick round the wall: `FreekickModel`, `FreekickComputed`, `FreekickTrick`.
 *
 * Apart from `freekick-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the
 * state and the play, `freekick-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { TrickView } from "./freekick-views";

/** The two forces of the air, and the circle the one across the flight bends the ball on. */
function ForceEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.freekick.model.${key}`);
  const s = (key: string) => t(`experiments.freekick.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`\begin{aligned} L &= \tfrac{1}{2}\,\rho\,C_L\,A\,v^2 \\ D &= \tfrac{1}{2}\,\rho\,C_D\,A\,v^2 \end{aligned}`}
        reads={m("forces")}
        symbols={[
          { tex: "L", meaning: s("L"), unit: "N" },
          { tex: "D", meaning: s("D"), unit: "N" },
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "kg/m³" },
          { tex: "C_L", meaning: s("CL") },
          { tex: "C_D", meaning: s("CD") },
          { tex: "A", meaning: s("A"), unit: "m²" },
          { tex: "v", meaning: s("v"), unit: "m/s" },
        ]}
      />
      <Equation
        tex={String.raw`R = \frac{m\,v^2}{L} = \frac{2\,m}{\rho\,C_L\,A}`}
        reads={m("circle")}
        symbols={[
          { tex: "R", meaning: s("R"), unit: "m" },
          { tex: "m", meaning: s("m"), unit: "kg" },
        ]}
      />
    </>
  );
}

/** The two coefficients, both fits to measurements in wind tunnels. */
function CoefficientEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.freekick.model.${key}`);
  const s = (key: string) => t(`experiments.freekick.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`\begin{aligned} C_L &= 0.35\left(1 - e^{-0.000\,0239\,\mathrm{Re}\,S}\right) \\ S &= \frac{r\,\omega}{v}\,, \quad \mathrm{Re} = \frac{2\,r\,v}{\nu} \end{aligned}`}
        reads={m("lift")}
        symbols={[
          { tex: "S", meaning: s("S") },
          { tex: "r", meaning: s("r"), unit: "m" },
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "rad/s" },
          { tex: String.raw`\mathrm{Re}`, meaning: s("Re") },
          { tex: String.raw`\nu`, meaning: s("nu"), unit: "m²/s" },
        ]}
      />
      <Equation
        tex={String.raw`\begin{aligned} C_D &= C_0(v) + 0.533\,S \\ C_0 &= 0.166 + \frac{0.380}{1 + e^{(v - v_k)/w}} + h(v) \end{aligned}`}
        reads={m("drag")}
        symbols={[
          { tex: "C_0", meaning: s("C0") },
          { tex: "v_k", meaning: s("vk"), unit: "m/s" },
          { tex: "w", meaning: s("w"), unit: "m/s" },
          { tex: "h", meaning: s("h") },
        ]}
      />
      <p>
        {m("crisis")}{" "}
        <TextLink href={exhibitEntry("golfball").path}>{t("experiments.exhibits.golfball.title")}</TextLink>
      </p>
      <p>{m("measured")}</p>
    </>
  );
}

export function FreekickModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.freekick.model.${key}`);
  const s = (key: string) => t(`experiments.freekick.symbols.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`s = \left(\frac{n\,b}{2} + r\right)\frac{d}{9.15\ \text{m}}`}
        reads={m("shade")}
        symbols={[
          { tex: "s", meaning: s("s"), unit: "m" },
          { tex: "n", meaning: s("n") },
          { tex: "b", meaning: s("b"), unit: "m" },
          { tex: "r", meaning: s("r"), unit: "m" },
          { tex: "d", meaning: s("d"), unit: "m" },
        ]}
      />
      <ForceEquations />
      <p>{m("numbers")}</p>
      <CoefficientEquations />
    </>
  );
}

export function FreekickComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.freekick.computed.${key}`);
  const s = (key: string) => t(`experiments.freekick.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`m\,\dot{\vec v} = m\,\vec g - D\,\hat v + L\,\hat s \times \hat v`}
        reads={c("motion")}
        symbols={[
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: String.raw`\vec v`, meaning: s("vec_v"), unit: "m/s" },
          { tex: String.raw`\vec g`, meaning: s("g"), unit: "m/s²" },
          { tex: "D", meaning: s("D"), unit: "N" },
          { tex: "L", meaning: s("L"), unit: "N" },
          { tex: String.raw`\hat v`, meaning: s("vhat") },
          { tex: String.raw`\hat s`, meaning: s("shat") },
        ]}
      />
      <p>{c("solved")}</p>
      <p>{c("range")}</p>
      <p>{c("disagree")}</p>
      <p>
        {c("left_out")}{" "}
        <TextLink href={exhibitEntry("launcher").path}>{t("experiments.exhibits.launcher.title")}</TextLink>
      </p>
    </>
  );
}

export function FreekickTrick() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.freekick.sweet.answer")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickView />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.freekick.sweet.caption")}
        </figcaption>
      </figure>
      <p>{t("experiments.freekick.sweet.wide")}</p>
      <p>{t("experiments.freekick.sweet.myth")}</p>
    </>
  );
}
