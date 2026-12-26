/**
 * The text below the play of the ball that drops into the court: `TopspinModel`, `TopspinComputed`, `TopspinTrick`.
 *
 * Apart from `topspin-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `topspin-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { TrickView } from "./topspin-views";

/** The two forces of the air and their coefficients. */
function AirEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.topspin.model.${key}`);
  const s = (key: string) => t(`experiments.topspin.symbols.${key}`);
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
        tex={String.raw`C_L = \frac{1}{2 + v/u}\,, \quad u = r\,\omega`}
        reads={m("lift")}
        symbols={[
          { tex: "u", meaning: s("u"), unit: "m/s" },
          { tex: "r", meaning: s("r"), unit: "m" },
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "rad/s" },
        ]}
      />
      <Equation
        tex={String.raw`\begin{aligned} C_D &= 0.55 \\ &+ \frac{1}{\left(22.5 + 4.2\,(v/u)^{2.5}\right)^{0.4}} \end{aligned}`}
        reads={m("drag")}
        symbols={[
          { tex: "C_D", meaning: s("CD") },
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: "u", meaning: s("u"), unit: "m/s" },
        ]}
      />
      <p>{m("measured")}</p>
    </>
  );
}

export function TopspinModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.topspin.model.${key}`);
  const s = (key: string) => t(`experiments.topspin.symbols.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <AirEquations />
      <Equation
        tex={String.raw`\begin{aligned} s &= v_x - u \\ \Delta v &= \tfrac{2}{5}\,(1 + e_x)\,s \\ |\Delta v| &\le \mu\,(1 + e_y)\,w \end{aligned}`}
        reads={m("bounce")}
        symbols={[
          { tex: "s", meaning: s("s"), unit: "m/s" },
          { tex: "v_x", meaning: s("vx"), unit: "m/s" },
          { tex: "u", meaning: s("u"), unit: "m/s" },
          { tex: String.raw`\Delta v`, meaning: s("dv"), unit: "m/s" },
          { tex: "e_x", meaning: s("ex") },
          { tex: String.raw`\mu`, meaning: s("mu") },
          { tex: "e_y", meaning: s("ey") },
          { tex: "w", meaning: s("w"), unit: "m/s" },
        ]}
      />
      <p>
        {m("courts")}{" "}
        <TextLink href={exhibitEntry("superball").path}>{t("experiments.exhibits.superball.title")}</TextLink>
      </p>
    </>
  );
}

export function TopspinComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.topspin.computed.${key}`);
  const s = (key: string) => t(`experiments.topspin.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`m\,\dot{\vec v} = m\,\vec g - D\,\hat v + L\,\hat n`}
        reads={c("motion")}
        symbols={[
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: String.raw`\vec v`, meaning: s("vec_v"), unit: "m/s" },
          { tex: String.raw`\vec g`, meaning: s("g"), unit: "m/s²" },
          { tex: "D", meaning: s("D"), unit: "N" },
          { tex: "L", meaning: s("L"), unit: "N" },
          { tex: String.raw`\hat v`, meaning: s("vhat") },
          { tex: String.raw`\hat n`, meaning: s("nhat") },
        ]}
      />
      <p>{c("solved")}</p>
      <p>{c("ground")}</p>
      <p>{c("disagree")}</p>
      <p>
        {c("left_out")}{" "}
        <TextLink href={exhibitEntry("freekick").path}>{t("experiments.exhibits.freekick.title")}</TextLink>
      </p>
    </>
  );
}

export function TopspinTrick() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.topspin.sweet.answer")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickView />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.topspin.sweet.caption")}
        </figcaption>
      </figure>
      <p>{t("experiments.topspin.sweet.window")}</p>
      <p>{t("experiments.topspin.sweet.kick")}</p>
    </>
  );
}
