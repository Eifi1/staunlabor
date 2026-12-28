/**
 * The text below the play of the ton of stone on water: `GranitefountainModel`, `GranitefountainComputed`, `GranitefountainTrick`.
 *
 * Apart from `granitefountain-page.tsx` from the first line (the size limits): the page holds the state and the play,
 * `granitefountain-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { FadeChart } from "./granitefountain-views";
import type { Fountain } from "./simulate/granitefountain";

/** What carries the ball: the weight on the socket's opening, the pressure round it and the film. */
function FilmEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.granitefountain.model.${key}`);
  const s = (key: string) => t(`experiments.granitefountain.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`\begin{gathered} W = \tfrac{4}{3}\pi R^3\,\rho\,g \\ \bar p = \frac{W}{\pi\,(R\,\sin\theta_m)^2} \end{gathered}`}
        reads={m("mean")}
        symbols={[
          { tex: "W", meaning: s("W"), unit: "N" },
          { tex: "R", meaning: s("R"), unit: "m" },
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "kg/m³" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: String.raw`\bar p`, meaning: s("mean"), unit: "Pa" },
          { tex: String.raw`\theta_m`, meaning: s("theta_m"), unit: "rad" },
        ]}
      />
      <p>{m("mean_numbers")}</p>
      <Equation
        tex={String.raw`\begin{gathered} p(\theta) = \frac{6\,\mu\,Q}{\pi\,h^3}\,\ln L(\theta) \\ L(\theta) = \frac{(1 - \cos\theta_m)\,\sin\theta}{(1 - \cos\theta)\,\sin\theta_m} \end{gathered}`}
        reads={m("pressure")}
        symbols={[
          { tex: "p", meaning: s("p"), unit: "Pa" },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "rad" },
          { tex: String.raw`\mu`, meaning: s("mu"), unit: "Pa·s" },
          { tex: "Q", meaning: s("Q"), unit: "m³/s" },
          { tex: "h", meaning: s("h"), unit: "m" },
          { tex: "L", meaning: s("L") },
        ]}
      />
      <Equation
        tex={String.raw`h^3 = \frac{9\,(1 - \cos\theta_m)}{2\pi}\cdot\frac{\mu\,Q}{R\,g\,\rho}`}
        reads={m("film")}
        symbols={[
          { tex: "h", meaning: s("h"), unit: "m" },
          { tex: "Q", meaning: s("Q"), unit: "m³/s" },
        ]}
      />
      <p>{m("film_numbers")}</p>
      <p>{m("size")}</p>
    </>
  );
}

export function GranitefountainModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.granitefountain.model.${key}`);
  const s = (key: string) => t(`experiments.granitefountain.symbols.${key}`);
  return (
    <>
      <p>{m("float")}</p>
      <p>{m("intro")}</p>
      <FilmEquations />
      <Equation
        tex={String.raw`I\,\frac{\mathrm{d}\omega}{\mathrm{d}t} = F R - c\,\omega, \quad I = \tfrac{2}{5} M R^2`}
        reads={m("turning")}
        symbols={[
          { tex: "I", meaning: s("I"), unit: "kg·m²" },
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "rad/s" },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: "F", meaning: s("F"), unit: "N" },
          { tex: "c", meaning: s("c"), unit: "N·m·s" },
          { tex: "M", meaning: s("M"), unit: "kg" },
        ]}
      />
      <p>{m("turning_numbers")}</p>
      <p>
        {m("stone")} <TextLink href={exhibitEntry("stone").path}>{t("experiments.exhibits.stone.title")}</TextLink>
      </p>
    </>
  );
}

export function GranitefountainComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.granitefountain.computed.${key}`);
  const s = (key: string) => t(`experiments.granitefountain.symbols.${key}`);
  return (
    <>
      <p>{c("source")}</p>
      <Equation
        tex={String.raw`\begin{gathered} c = \frac{\mu R^4}{h}\,k \\ K = \tfrac{2}{3} - \cos\theta_m + \tfrac{1}{3}\cos^3\theta_m \\ k_{\uparrow} = 2\pi K \\ k_{\rightarrow} = 2\pi\,(1 - \cos\theta_m) - \pi K \end{gathered}`}
        reads={c("drag")}
        symbols={[
          { tex: "c", meaning: s("c"), unit: "N·m·s" },
          { tex: String.raw`k_{\uparrow}, k_{\rightarrow}`, meaning: s("k") },
          { tex: "K", meaning: s("K") },
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} W h^3 + B\,Q^2 h = A\,Q \\ A = 6\,\mu R^2\,(1 - \cos\theta_m) \\ B = \frac{27\,\rho_w}{140\,\pi}\left(2\ln\frac{s_m}{s_0} - 1 + \frac{s_0^2}{s_m^2}\right) \end{gathered}`}
        reads={c("inertia")}
        symbols={[
          { tex: "A", meaning: s("A"), unit: "N·s" },
          { tex: "B", meaning: s("B"), unit: "kg/m³" },
          { tex: String.raw`\rho_w`, meaning: s("rho_w"), unit: "kg/m³" },
          { tex: "s_0, s_m", meaning: s("s0sm") },
        ]}
      />
      <p>{c("inertia_numbers")}</p>
      <p>{c("solved")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function GranitefountainTrick({ ball }: { ball: Fountain | null }) {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.granitefountain.sweet.trick")}</p>
      <p>{t("experiments.granitefountain.sweet.measured")}</p>
      {ball && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <FadeChart ball={ball} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.granitefountain.trick.caption")}
          </figcaption>
        </figure>
      )}
    </>
  );
}
