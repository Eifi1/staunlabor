/**
 * The text below the satellite's play: `ExplorerModel`, `ExplorerComputed`, `ExplorerTrick`.
 *
 * `explorer-page.tsx` holds the state and the play, `explorer-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./explorer-views";

/** The body's two moments and the energy at a tilt. */
function EnergyEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.explorer.model.${key}`);
  const s = (key: string) => t(`experiments.explorer.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`\lambda = \frac{I_t}{I_a} = \frac{1}{2} + \frac{2}{3}\left(\frac{h}{d}\right)^2`}
        reads={m("moments")}
        symbols={[
          { tex: String.raw`\lambda`, meaning: s("lambda") },
          { tex: "I_t", meaning: s("It"), unit: "kg·m²" },
          { tex: "I_a", meaning: s("Ia"), unit: "kg·m²" },
          { tex: "h", meaning: s("h"), unit: "m" },
          { tex: "d", meaning: s("d"), unit: "m" },
        ]}
      />
      <p>{m("moments_numbers")}</p>
      <Equation
        tex={String.raw`E = \frac{L^2}{2}\left(\frac{\cos^2\theta}{I_a} + \frac{\sin^2\theta}{I_t}\right)`}
        reads={m("energy")}
        symbols={[
          { tex: "E", meaning: s("E"), unit: "J" },
          { tex: "L", meaning: s("L"), unit: "kg·m²/s" },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "°" },
        ]}
      />
    </>
  );
}

/** How the tilt grows, and how fast the length goes round. */
function DriftEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.explorer.model.${key}`);
  const s = (key: string) => t(`experiments.explorer.symbols.${key}`);
  return (
    <>
      <p>{m("leak")}</p>
      <Equation
        tex={String.raw`\begin{aligned} \tan\theta &= \tan\theta_0\; e^{k t} \\ k &= \frac{\ln 2}{T}\left(1 - \frac{1}{\lambda}\right) \end{aligned}`}
        reads={m("drift")}
        symbols={[
          { tex: String.raw`\theta_0`, meaning: s("theta0"), unit: "°" },
          { tex: "t", meaning: s("t"), unit: "min" },
          { tex: "k", meaning: s("k"), unit: "1/min" },
          { tex: "T", meaning: s("T"), unit: "min" },
        ]}
      />
      <p>{m("drift_numbers")}</p>
      <p>{m("third")}</p>
      <Equation
        tex={String.raw`f_\text{r} = \frac{L}{2\pi I_t} = \frac{f}{\lambda}`}
        reads={m("round")}
        symbols={[
          { tex: String.raw`f_\text{r}`, meaning: s("fr"), unit: "1/s" },
          { tex: "f", meaning: s("f"), unit: "1/s" },
        ]}
      />
      <p>{m("round_numbers")}</p>
    </>
  );
}

export function ExplorerModel() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.explorer.model.intro")}</p>
      <EnergyEquations />
      <DriftEquations />
      <p>{t("experiments.explorer.model.history")}</p>
    </>
  );
}

export function ExplorerComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.explorer.computed.${key}`);
  const s = (key: string) => t(`experiments.explorer.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\dot{\vec L} = \vec L \times \vec\omega + \alpha\,\vec L \times (\vec L \times \vec\omega)`}
        reads={c("bracket")}
        symbols={[
          { tex: String.raw`\vec L`, meaning: s("Lvec"), unit: "kg·m²/s" },
          { tex: String.raw`\vec\omega`, meaning: s("omega"), unit: "rad/s" },
          { tex: String.raw`\alpha`, meaning: s("alpha"), unit: "s/(kg·m²)" },
        ]}
      />
      <Equation
        tex={String.raw`\dot\theta = k\,\sin\theta\,\cos\theta, \qquad k = \alpha L^2\left(\frac{1}{I_a} - \frac{1}{I_t}\right)`}
        reads={c("angle")}
        symbols={[
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "rad" },
          { tex: "k", meaning: s("k"), unit: "1/s" },
        ]}
      />
      <p>{c("solved")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function ExplorerTrick() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.explorer.sweet.trick")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickView />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.explorer.trick.caption")}
        </figcaption>
      </figure>
      <p>{t("experiments.explorer.sweet.numbers")}</p>
      <p>{t("experiments.explorer.sweet.use")}</p>
    </>
  );
}
