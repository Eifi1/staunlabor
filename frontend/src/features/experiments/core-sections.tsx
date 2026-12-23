/**
 * The text below the play of the shadow of the earth's core: `CoreModel`,
 * `CoreComputed`, `CoreTrick`.
 *
 * Apart from `core-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `core-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { DepthView } from "./core-views";
import type { Listening } from "./simulate/core";

function useTexts() {
  const { t } = useTranslation();
  return {
    m: (key: string) => t(`experiments.core.model.${key}`),
    s: (key: string) => t(`experiments.core.symbols.${key}`),
  };
}

/** How the layers bend a wave, and why no shear wave crosses the core. */
function BendingEquations() {
  const { m, s } = useTexts();
  return (
    <>
      <Equation
        tex={String.raw`p = \frac{r \sin i}{v}`}
        reads={m("snell")}
        symbols={[
          { tex: "p", meaning: s("p"), unit: "s" },
          { tex: "r", meaning: s("r"), unit: "km" },
          { tex: "i", meaning: s("i"), unit: "°" },
          { tex: "v", meaning: s("v"), unit: "km/s" },
        ]}
      />
      <p>{m("snell_numbers")}</p>
      <Equation
        tex={String.raw`v_S = \sqrt{\frac{\mu}{\rho}}, \qquad \mu = 0 \;\Rightarrow\; v_S = 0`}
        reads={m("shear")}
        symbols={[
          { tex: "v_S", meaning: s("vS"), unit: "km/s" },
          { tex: String.raw`\mu`, meaning: s("mu"), unit: "Pa" },
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "kg/m³" },
        ]}
      />
    </>
  );
}

/** The shadow worked out in Lehmann's sketch: two speeds, straight ways, both edges by hand. */
function SketchEquations() {
  const { m, s } = useTexts();
  return (
    <>
      <p>{m("sketch_intro")}</p>
      <Equation
        tex={String.raw`\Delta_1 = 2 \arccos\frac{r_K}{R} = 112.5^\circ`}
        reads={m("near")}
        symbols={[
          { tex: String.raw`\Delta_1`, meaning: s("D1"), unit: "°" },
          { tex: "r_K", meaning: s("rK"), unit: "km" },
          { tex: "R", meaning: s("R"), unit: "km" },
        ]}
      />
      <Equation
        tex={String.raw`\begin{aligned} \Delta_2 &= \min_{\alpha}\,\bigl[180^\circ + 2\,(\beta - \alpha - \gamma)\bigr] \\ &= 153.9^\circ \\ \sin\beta &= \tfrac{9}{5}\sin\alpha, \quad \sin\gamma = \tfrac{8}{10}\sin\beta \end{aligned}`}
        reads={m("far")}
        symbols={[
          { tex: String.raw`\Delta_2`, meaning: s("D2"), unit: "°" },
          { tex: String.raw`\alpha`, meaning: s("alpha"), unit: "°" },
          { tex: String.raw`\beta`, meaning: s("beta"), unit: "°" },
          { tex: String.raw`\gamma`, meaning: s("gamma"), unit: "°" },
        ]}
      />
    </>
  );
}

export function CoreModel() {
  const { m } = useTexts();
  return (
    <>
      <p>{m("intro")}</p>
      <BendingEquations />
      <SketchEquations />
      <p>{m("inner")}</p>
      <p>{m("warning")}</p>
    </>
  );
}

export function CoreComputed() {
  const { t } = useTranslation();
  const { s } = useTexts();
  const c = (key: string) => t(`experiments.core.computed.${key}`);
  return (
    <>
      <p>{c("shells")}</p>
      <Equation
        tex={String.raw`\begin{aligned} \Delta\theta &= \frac{\arccos\frac{p}{u_1} - \arccos\frac{p}{u_2}}{1-b} \\[4pt] \Delta t &= \frac{\sqrt{u_1^2 - p^2} - \sqrt{u_2^2 - p^2}}{1-b} \\[4pt] u &= \frac{r}{v}, \quad v = a\,r^b \end{aligned}`}
        reads={c("shell")}
        symbols={[
          { tex: String.raw`\Delta\theta`, meaning: s("dtheta"), unit: "rad" },
          { tex: String.raw`\Delta t`, meaning: s("dt"), unit: "s" },
          { tex: "p", meaning: s("p"), unit: "s" },
          { tex: "u_1,\\, u_2", meaning: s("u"), unit: "s" },
          { tex: "r", meaning: s("r"), unit: "km" },
          { tex: "v", meaning: s("v"), unit: "km/s" },
          { tex: "a,\\, b", meaning: s("ab") },
        ]}
      />
      <p>{c("solved")}</p>
      <p>{c("earths")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function CoreTrick({ asked }: { asked: Listening | null }) {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.core.sweet.trick")}</p>
      <p>{t("experiments.core.sweet.numbers")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <DepthView asked={asked} />
        <figcaption className="text-center text-caption text-muted">{t("experiments.core.depth.caption")}</figcaption>
      </figure>
      <p>{t("experiments.core.sweet.far")}</p>
    </>
  );
}
