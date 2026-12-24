/**
 * The text below the shooting star's play: `MeteorModel`, `MeteorComputed`, `MeteorTrick`.
 *
 * The page holds the state and the play, `meteor-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { EnergyChart } from "./meteor-views";

/** The braking and the wear, the two equations everything follows from. */
function BodyEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.meteor.model.${key}`);
  const s = (key: string) => t(`experiments.meteor.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`m\,\frac{\mathrm{d}v}{\mathrm{d}t} = -\Gamma\,\varrho\,v^2 S, \qquad \varrho = \varrho_0\,e^{-h/H}`}
        reads={m("brake")}
        symbols={[
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: String.raw`\Gamma`, meaning: s("Gamma") },
          { tex: String.raw`\varrho`, meaning: s("rho"), unit: "kg/m³" },
          { tex: "S", meaning: s("S"), unit: "m²" },
          { tex: String.raw`\varrho_0`, meaning: s("rho0"), unit: "kg/m³" },
          { tex: "h", meaning: s("h"), unit: "m" },
          { tex: "H", meaning: s("H"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`\frac{\mathrm{d}m}{\mathrm{d}t} = -\sigma\,\Gamma\,\varrho\,v^3 S`}
        reads={m("wear")}
        symbols={[{ tex: String.raw`\sigma`, meaning: s("sigma"), unit: "s²/m²" }]}
      />
      <p>{m("kinds")}</p>
      <Equation
        tex={String.raw`\begin{gathered} I = \tau\,\left|\frac{\mathrm{d}m}{\mathrm{d}t}\right|\,\frac{v^2}{2} \\ M = 6.8 - 1.086\,\ln I \end{gathered}`}
        reads={m("light")}
        symbols={[
          { tex: "I", meaning: s("I"), unit: "W" },
          { tex: String.raw`\tau`, meaning: s("tau") },
          { tex: "M", meaning: s("M") },
        ]}
      />
    </>
  );
}

export function MeteorModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.meteor.model.${key}`);
  const s = (key: string) => t(`experiments.meteor.symbols.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <BodyEquations />
      <p>{m("size")}</p>
      <Equation
        tex={String.raw`\mathit{Kn} = \frac{\lambda}{r}`}
        reads={m("single")}
        symbols={[
          { tex: String.raw`\mathit{Kn}`, meaning: s("Kn") },
          { tex: String.raw`\lambda`, meaning: s("lambda"), unit: "m" },
          { tex: "r", meaning: s("r"), unit: "m" },
        ]}
      />
      <p>{m("shock")}</p>
      <p>
        {m("piston")} <TextLink href={exhibitEntry("piston").path}>{t("experiments.exhibits.piston.title")}</TextLink>
      </p>
      <p>{m("seen")}</p>
      <p>{m("stone")}</p>
    </>
  );
}

export function MeteorComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.meteor.computed.${key}`);
  const s = (key: string) => t(`experiments.meteor.symbols.${key}`);
  return (
    <>
      <p>{c("two")}</p>
      <Equation
        tex={String.raw`\begin{aligned} s &= e^{-\beta\,(1 - v^2/V^2)}, \quad m = m_0\,s^3 \\ X &= 2\alpha\beta\,e^{-h/H} = \int_s^1 \frac{V^2}{v^2}\,\mathrm{d}s' \end{aligned}`}
        reads={c("solved")}
        symbols={[
          { tex: "s", meaning: s("s") },
          { tex: "V", meaning: s("V"), unit: "m/s" },
          { tex: "m_0", meaning: s("m0"), unit: "kg" },
          { tex: "X", meaning: s("X") },
          { tex: String.raw`\alpha`, meaning: s("alpha") },
          { tex: String.raw`\beta`, meaning: s("beta") },
        ]}
      />
      <Equation
        tex={String.raw`\begin{aligned} s &= 1 - X, \quad I \sim s^2 X \\ X &= \tfrac13:\ \ \frac{m}{m_0} = \frac{8}{27} \end{aligned}`}
        reads={c("unbraked")}
        symbols={[
          { tex: "s", meaning: s("s") },
          { tex: "X", meaning: s("X") },
          { tex: "I", meaning: s("I"), unit: "W" },
          { tex: "m/m_0", meaning: s("left") },
        ]}
      />
      <p>{c("path")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function MeteorTrick() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.meteor.sweet.answer")}</p>
      <p>{t("experiments.meteor.sweet.speed")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <EnergyChart />
        <figcaption className="text-center text-caption text-muted">{t("experiments.meteor.sweet.caption")}</figcaption>
      </figure>
    </>
  );
}
