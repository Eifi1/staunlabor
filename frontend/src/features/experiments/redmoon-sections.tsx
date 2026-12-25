/**
 * The text below the play of the red moon: `RedmoonModel`, `RedmoonComputed`, `RedmoonTrick`.
 *
 * Apart from `redmoon-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `redmoon-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { TrickView } from "./redmoon-views";

/** The bend, the air crossed, and the one from the other. */
function RayEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.redmoon.model.${key}`);
  const s = (key: string) => t(`experiments.redmoon.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`\begin{aligned} m &= \sqrt{\frac{2\pi R}{H}}\;e^{-h/H} \\ \delta &= (n_0 - 1)\,m \end{aligned}`}
        reads={m("bend")}
        symbols={[
          { tex: "m", meaning: s("m") },
          { tex: String.raw`\delta`, meaning: s("delta"), unit: "rad" },
          { tex: "h", meaning: s("h"), unit: "km" },
          { tex: "R", meaning: s("R"), unit: "km" },
          { tex: "H", meaning: s("H"), unit: "km" },
          { tex: "n_0", meaning: s("n0") },
        ]}
      />
      <p>{m("bend_numbers")}</p>
      <Equation
        tex={String.raw`a = (R + h)\left(\frac{1}{D} + \frac{1}{D_s}\right) - \delta`}
        reads={m("lands")}
        symbols={[
          { tex: "a", meaning: s("a"), unit: "rad" },
          { tex: "D", meaning: s("D"), unit: "km" },
          { tex: "D_s", meaning: s("Ds"), unit: "km" },
        ]}
      />
      <p>{m("lands_numbers")}</p>
    </>
  );
}

/** What comes through the air, and the moon's way. */
function LightEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.redmoon.model.${key}`);
  const s = (key: string) => t(`experiments.redmoon.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`\begin{aligned} T &= e^{-m\,(\tau_R + \tau_h)\,-\,w\,\tau_3\,-\,v\,\tau_d} \\ \tau_R &= 0.097\left(\frac{550\ \text{nm}}{\lambda}\right)^{4} \end{aligned}`}
        reads={m("through")}
        symbols={[
          { tex: "T", meaning: s("T") },
          { tex: String.raw`\lambda`, meaning: s("lambda"), unit: "nm" },
          { tex: String.raw`\tau_R`, meaning: s("tauR") },
          { tex: String.raw`\tau_h`, meaning: s("tauh") },
          { tex: String.raw`\tau_3`, meaning: s("tau3") },
          { tex: String.raw`\tau_d`, meaning: s("taud") },
          { tex: "w", meaning: s("w") },
          { tex: "v", meaning: s("v") },
        ]}
      />
      <p>{m("through_numbers")}</p>
      <p>{m("dust")}</p>
      <p>{m("clouds")}</p>
      <Equation
        tex={String.raw`\eta = \sqrt{b^2 + (\omega t)^2}, \qquad \omega = \frac{360^\circ}{29.53\ \text{d}}`}
        reads={m("way")}
        symbols={[
          { tex: String.raw`\eta`, meaning: s("eta"), unit: "′" },
          { tex: "b", meaning: s("b"), unit: "′" },
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "′/h" },
          { tex: "t", meaning: s("t"), unit: "h" },
        ]}
      />
      <p>{m("way_numbers")}</p>
    </>
  );
}

export function RedmoonModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.redmoon.model.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <RayEquations />
      <LightEquations />
      <p>
        {m("neighbours")} <TextLink href={exhibitEntry("sky").path}>{t("experiments.exhibits.sky.title")}</TextLink>,{" "}
        <TextLink href={exhibitEntry("phases").path}>{t("experiments.exhibits.phases.title")}</TextLink>,{" "}
        <TextLink href={exhibitEntry("eclipse").path}>{t("experiments.exhibits.eclipse.title")}</TextLink>.
      </p>
    </>
  );
}

export function RedmoonComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.redmoon.computed.${key}`);
  const s = (key: string) => t(`experiments.redmoon.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\begin{aligned} \frac{E}{E_0} &= \frac{1}{\pi s^2}\int T\;2\varphi\,\frac{R + h}{D^2}\,\mathrm{d}h \\ \cos\varphi &= \frac{a^2 + \eta^2 - s^2}{2\,a\,\eta} \end{aligned}`}
        reads={c("sum")}
        symbols={[
          { tex: "E", meaning: s("E") },
          { tex: "E_0", meaning: s("E0") },
          { tex: "s", meaning: s("s"), unit: "rad" },
          { tex: String.raw`\varphi`, meaning: s("phi"), unit: "rad" },
        ]}
      />
      <p>{c("solved")}</p>
      <p>{c("compared")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function RedmoonTrick() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.redmoon.sweet.trick")}</p>
      <p>{t("experiments.redmoon.sweet.numbers")}</p>
      <figure className="mx-auto w-full max-w-2xl space-y-1">
        <TrickView />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.redmoon.trick.caption")}
        </figcaption>
      </figure>
    </>
  );
}
