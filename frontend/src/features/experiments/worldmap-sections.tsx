/**
 * The text below the world map's play: `WorldmapModel`, `WorldmapComputed`, `WorldmapTrick`.
 *
 * Apart from `worldmap-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `worldmap-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./worldmap-views";

/** The symbols' words. */
function useSymbols() {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.worldmap.symbols.${key}`);
}

/** The two ways from Zurich to Los Angeles. */
function FlightEquations() {
  const { t } = useTranslation();
  const s = useSymbols();
  const m = (key: string) => t(`experiments.worldmap.model.${key}`);
  return (
    <>
      <p>{m("flight")}</p>
      <Equation
        tex={String.raw`\sin^2\frac{c}{2} = \sin^2\frac{\varphi_2 - \varphi_1}{2} + \cos\varphi_1\cos\varphi_2\sin^2\frac{\lambda_2 - \lambda_1}{2}, \qquad d = R\,c`}
        reads={m("great")}
        symbols={[
          { tex: "d", meaning: s("d"), unit: "km" },
          { tex: "c", meaning: s("c"), unit: "rad" },
          { tex: String.raw`\varphi_1,\ \varphi_2`, meaning: s("phi12"), unit: "rad" },
          { tex: String.raw`\lambda_1,\ \lambda_2`, meaning: s("lam12"), unit: "rad" },
          { tex: "R", meaning: s("R"), unit: "km" },
        ]}
      />
      <Equation
        tex={String.raw`\tan\beta = \frac{\lambda_2 - \lambda_1}{y_2 - y_1}, \qquad \ell = \frac{R\,\lvert\varphi_2 - \varphi_1\rvert}{\lvert\cos\beta\rvert}`}
        reads={m("rhumb")}
        symbols={[
          { tex: String.raw`\ell`, meaning: s("l"), unit: "km" },
          { tex: String.raw`\beta`, meaning: s("beta"), unit: "°" },
          { tex: "y_1,\\ y_2", meaning: s("y12") },
          { tex: String.raw`\varphi_1,\ \varphi_2`, meaning: s("phi12"), unit: "rad" },
          { tex: String.raw`\lambda_1,\ \lambda_2`, meaning: s("lam12"), unit: "rad" },
          { tex: "R", meaning: s("R"), unit: "km" },
        ]}
      />
      <p>{m("flight_numbers")}</p>
    </>
  );
}

export function WorldmapModel() {
  const { t } = useTranslation();
  const s = useSymbols();
  const m = (key: string) => t(`experiments.worldmap.model.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`x = \lambda, \qquad y = \ln\tan\!\left(\frac{\pi}{4} + \frac{\varphi}{2}\right)`}
        reads={m("mercator")}
        symbols={[
          { tex: "x,\\ y", meaning: s("xy") },
          { tex: String.raw`\lambda`, meaning: s("lam"), unit: "rad" },
          { tex: String.raw`\varphi`, meaning: s("phi"), unit: "rad" },
        ]}
      />
      <Equation
        tex={String.raw`k = \frac{1}{\cos\varphi}, \qquad s = k^2 = \frac{1}{\cos^2\varphi}`}
        reads={m("scale")}
        symbols={[
          { tex: "k", meaning: s("k") },
          { tex: "s", meaning: s("s") },
          { tex: String.raw`\varphi`, meaning: s("phi"), unit: "rad" },
        ]}
      />
      <p>{m("scale_numbers")}</p>
      <Equation
        tex={String.raw`\frac{\partial x}{\partial\lambda}\cdot\frac{\partial y}{\partial\varphi} = \cos\varphi`}
        reads={m("equal")}
        symbols={[
          { tex: "x,\\ y", meaning: s("xy") },
          { tex: String.raw`\lambda`, meaning: s("lam"), unit: "rad" },
          { tex: String.raw`\varphi`, meaning: s("phi"), unit: "rad" },
        ]}
      />
      <p>{m("equal_numbers")}</p>
      <p>{m("winkel")}</p>
      <FlightEquations />
      <p>{m("which")}</p>
    </>
  );
}

export function WorldmapComputed() {
  const { t } = useTranslation();
  const s = useSymbols();
  const c = (key: string) => t(`experiments.worldmap.computed.${key}`);
  return (
    <>
      <p>{c("land")}</p>
      <Equation
        tex={String.raw`\sin\varphi' = \sin\varphi_0\cos\delta + \cos\varphi_0\sin\delta\cos\alpha`}
        reads={c("moved")}
        symbols={[
          { tex: String.raw`\varphi'`, meaning: s("phi_new"), unit: "rad" },
          { tex: String.raw`\varphi_0`, meaning: s("phi0"), unit: "rad" },
          { tex: String.raw`\delta`, meaning: s("delta"), unit: "rad" },
          { tex: String.raw`\alpha`, meaning: s("alpha"), unit: "rad" },
        ]}
      />
      <Equation
        tex={String.raw`M = \begin{pmatrix} \dfrac{1}{\cos\varphi}\dfrac{\partial x}{\partial\lambda} & \dfrac{\partial x}{\partial\varphi} \\[1.5ex] \dfrac{1}{\cos\varphi}\dfrac{\partial y}{\partial\lambda} & \dfrac{\partial y}{\partial\varphi} \end{pmatrix}, \qquad a\,b = \det M`}
        reads={c("ellipse")}
        symbols={[
          { tex: "M", meaning: s("M") },
          { tex: "a,\\ b", meaning: s("ab") },
          { tex: "x,\\ y", meaning: s("xy") },
          { tex: String.raw`\lambda`, meaning: s("lam"), unit: "rad" },
          { tex: String.raw`\varphi`, meaning: s("phi"), unit: "rad" },
        ]}
      />
      <p>{c("area")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function WorldmapTrick() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.worldmap.sweet.trick")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickView />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.worldmap.sweet.caption")}
        </figcaption>
      </figure>
      <p>{t("experiments.worldmap.sweet.why")}</p>
    </>
  );
}
