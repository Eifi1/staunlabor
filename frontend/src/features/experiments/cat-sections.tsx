/**
 * The text below the falling cat's play: `CatModel`, `CatComputed`, `CatTrick`.
 *
 * Apart from `cat-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `cat-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./cat-views";
import type { Fall } from "./simulate/cat";

/** The halves' moments, the joint that does not twist, and the connection that turns the body. */
function BodyEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.cat.model.${key}`);
  const s = (key: string) => t(`experiments.cat.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`A = \tfrac12\,m\,r^2, \qquad C = \tfrac1{12}\,m\,(3r^2 + h^2), \qquad \alpha = \frac{A}{C} = \frac{6}{3 + 4\lambda^2}, \quad \lambda = \frac{h}{2r}`}
        reads={m("halves")}
        symbols={[
          { tex: "A", meaning: s("A"), unit: "kg·m²" },
          { tex: "C", meaning: s("C"), unit: "kg·m²" },
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: "r", meaning: s("r"), unit: "m" },
          { tex: "h", meaning: s("h"), unit: "m" },
          { tex: String.raw`\alpha`, meaning: s("alpha") },
          { tex: String.raw`\lambda`, meaning: s("lambda") },
        ]}
      />
      <p>{m("halves_numbers")}</p>
      <Equation
        tex={String.raw`\omega_{3,f} = -\,\omega_{3,b}`}
        reads={m("twist")}
        symbols={[{ tex: String.raw`\omega_{3,f},\ \omega_{3,b}`, meaning: s("omega3"), unit: "rad/s" }]}
      />
      <Equation
        tex={String.raw`\begin{gathered} \mathrm{d}\beta = -\,\Gamma\,\mathrm{d}\rho, \qquad \mathrm{d}\chi = (1 - \Gamma)\,\mathrm{d}\rho, \qquad \Gamma = \frac{\alpha\,\cos\frac{\delta}{2}}{\sin^2\frac{\delta}{2} + \alpha\,\cos^2\frac{\delta}{2}} \\[1ex] \Delta = 360^\circ\,(1 - \Gamma) \end{gathered}`}
        reads={m("connection")}
        symbols={[
          { tex: String.raw`\delta`, meaning: s("delta"), unit: "°" },
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "rad" },
          { tex: String.raw`\beta`, meaning: s("beta"), unit: "rad" },
          { tex: String.raw`\chi`, meaning: s("chi"), unit: "rad" },
          { tex: String.raw`\Gamma`, meaning: s("Gamma") },
          { tex: String.raw`\Delta`, meaning: s("Delta"), unit: "°" },
        ]}
      />
      <p>{m("connection_numbers")}</p>
    </>
  );
}

/** The bend for a half turn, halves with α = 1, each half's angular momentum and the fall. */
function TurnEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.cat.model.${key}`);
  const s = (key: string) => t(`experiments.cat.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`\Gamma = \tfrac12: \qquad \cos\frac{\delta_{180}}{2} = \frac{\alpha - \sqrt{1 - \alpha + \alpha^2}}{\alpha - 1}`}
        reads={m("flip")}
        symbols={[{ tex: String.raw`\delta_{180}`, meaning: s("delta180"), unit: "°" }]}
      />
      <p>{m("flip_numbers")}</p>
      <Equation
        tex={String.raw`\alpha = 1: \qquad \Delta = 2\pi\,\Bigl(1 - \cos\frac{\delta}{2}\Bigr) = \Omega`}
        reads={m("spheres")}
        symbols={[{ tex: String.raw`\Omega`, meaning: s("Omega"), unit: "sr" }]}
      />
      <Equation
        tex={String.raw`\vec L_f = -\vec L_b = C\,\tan\frac{\delta}{2}\;\Gamma\;\dot\rho\;\vec n`}
        reads={m("momentum")}
        symbols={[
          { tex: String.raw`\vec L_f,\ \vec L_b`, meaning: s("L"), unit: "kg·m²/s" },
          { tex: String.raw`\dot\rho`, meaning: s("rhodot"), unit: "rad/s" },
          { tex: String.raw`\vec n`, meaning: s("n") },
        ]}
      />
      <p>{m("momentum_numbers")}</p>
      <Equation
        tex={String.raw`t_H = \sqrt{\frac{2H}{g}}, \qquad H_T = \tfrac12\,g\,T^2`}
        reads={m("fall")}
        symbols={[
          { tex: "t_H", meaning: s("tH"), unit: "s" },
          { tex: "H", meaning: s("H"), unit: "m" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: "H_T", meaning: s("HT"), unit: "m" },
          { tex: "T", meaning: s("T"), unit: "s" },
        ]}
      />
      <p>{m("fall_numbers")}</p>
    </>
  );
}

export function CatModel() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.cat.model.intro")}</p>
      <BodyEquations />
      <TurnEquations />
    </>
  );
}

export function CatComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.cat.computed.${key}`);
  const s = (key: string) => t(`experiments.cat.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\dot u = \frac{1}{T}, \qquad \dot\chi = \bigl(1 - \Gamma(\delta)\bigr)\,\dot\rho, \qquad \rho = 2\pi u - \sin(2\pi u)`}
        reads={c("equation")}
        symbols={[
          { tex: "u", meaning: s("u") },
          { tex: "T", meaning: s("T"), unit: "s" },
          { tex: String.raw`\chi`, meaning: s("chi"), unit: "rad" },
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "rad" },
        ]}
      />
      <p>{c("solved")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function CatTrick({ fall }: { fall: Fall | null }) {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.cat.sweet.trick")}</p>
      <p>{t("experiments.cat.sweet.numbers")}</p>
      {fall && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView fall={fall} />
          <figcaption className="text-center text-caption text-muted">{t("experiments.cat.trick.caption")}</figcaption>
        </figure>
      )}
    </>
  );
}
