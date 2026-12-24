/**
 * The text below the play of the golf ball with dents: `GolfballModel`, `GolfballComputed`,
 * `GolfballTrick`.
 *
 * Apart from `golfball-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `golfball-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";

/** The forces and the number that decides about the wake. */
function AirEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.golfball.model.${key}`);
  const s = (key: string) => t(`experiments.golfball.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`D = \tfrac{1}{2}\,\rho\,C_D\,A\,v^2\,, \qquad L = \tfrac{1}{2}\,\rho\,C_L\,A\,v^2\,, \qquad A = \tfrac{\pi}{4}\,d^2`}
        reads={m("forces")}
        symbols={[
          { tex: "D", meaning: s("D"), unit: "N" },
          { tex: "L", meaning: s("L"), unit: "N" },
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "kg/m³" },
          { tex: "C_D", meaning: s("CD") },
          { tex: "C_L", meaning: s("CL") },
          { tex: "A", meaning: s("A"), unit: "m²" },
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: "d", meaning: s("d"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`\mathrm{Re} = \frac{v\,d}{\nu}\,, \qquad v_k = \frac{\mathrm{Re}_k\,\nu}{d}`}
        reads={m("reynolds")}
        symbols={[
          { tex: String.raw`\mathrm{Re}`, meaning: s("Re") },
          { tex: String.raw`\nu`, meaning: s("nu"), unit: "m²/s" },
          { tex: String.raw`\mathrm{Re}_k`, meaning: s("Rek") },
          { tex: "v_k", meaning: s("vk"), unit: "m/s" },
        ]}
      />
      <p>{m("crisis_numbers")}</p>
    </>
  );
}

/** The dimpled ball's two coefficients, a fit to wind-tunnel measurements. */
function FitEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.golfball.model.${key}`);
  const s = (key: string) => t(`experiments.golfball.symbols.${key}`);
  return (
    <>
      <p>{m("fit_intro")}</p>
      <Equation
        tex={String.raw`C_D = 0.24 + 0.18\,S + 0.06\,\sin\!\left(\pi\,\frac{\mathrm{Re} - 90\,000}{200\,000}\right), \qquad S = \frac{r\,\omega}{v}`}
        reads={m("drag_fit")}
        symbols={[
          { tex: "S", meaning: s("S") },
          { tex: "r", meaning: s("r"), unit: "m" },
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "rad/s" },
        ]}
      />
      <Equation
        tex={String.raw`C_L = 0.54\,S^{0.4}`}
        reads={m("lift_fit")}
        symbols={[
          { tex: "C_L", meaning: s("CL") },
          { tex: "S", meaning: s("S") },
        ]}
      />
      <p>{m("start_numbers")}</p>
      <p>{m("smooth")}</p>
    </>
  );
}

export function GolfballModel() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.golfball.model.intro")}</p>
      <AirEquations />
      <FitEquations />
      <p>{t("experiments.golfball.model.measured")}</p>
    </>
  );
}

export function GolfballComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.golfball.computed.${key}`);
  const s = (key: string) => t(`experiments.golfball.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`m\,\dot{\vec v} = m\,\vec g - D\,\hat v + L\,\hat n`}
        reads={c("motion")}
        symbols={[
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: "D", meaning: s("D"), unit: "N" },
          { tex: "L", meaning: s("L"), unit: "N" },
          { tex: String.raw`\vec v`, meaning: s("vec_v"), unit: "m/s" },
          { tex: String.raw`\vec g`, meaning: s("g"), unit: "m/s²" },
          { tex: String.raw`\hat v`, meaning: s("vhat") },
          { tex: String.raw`\hat n`, meaning: s("nhat") },
        ]}
      />
      <Equation
        tex={String.raw`\dot\omega = -0.000\,02\,\frac{v}{r}\,\omega`}
        reads={c("spin")}
        symbols={[
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "rad/s" },
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: "r", meaning: s("r"), unit: "m" },
        ]}
      />
      <p>{c("solved")}</p>
      <p>{c("range")}</p>
      <p>
        {c("left_out")}{" "}
        <TextLink href={exhibitEntry("launcher").path}>{t("experiments.exhibits.launcher.title")}</TextLink>
      </p>
    </>
  );
}

export function GolfballTrick() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.golfball.sweet.answer")}</p>
      <p>{t("experiments.golfball.sweet.between")}</p>
      <p>{t("experiments.golfball.sweet.lift")}</p>
    </>
  );
}
