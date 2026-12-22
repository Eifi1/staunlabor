/**
 * The text below the play of "The shadow of another world": `TransitModel`,
 * `TransitComputed`, `TransitTrick`.
 *
 * `transit-page.tsx` holds the state and the play, `transit-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { INSTRUMENTS, world } from "./simulate/transit";
import { FoldChart } from "./transit-views";

function useWords() {
  const { t } = useTranslation();
  return {
    m: (key: string) => t(`experiments.transit.model.${key}`),
    c: (key: string) => t(`experiments.transit.computed.${key}`),
    s: (key: string) => t(`experiments.transit.symbols.${key}`),
  };
}

/** The planet of the trick's chart: an earth before a sun, measured by Kepler. */
const EARTH = world("earth", INSTRUMENTS.kepler);

/** From the dip to the planet's size, the star darker towards its edge. */
function DipEquations() {
  const { m, s } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`\delta \approx p^2 = \left(\frac{R_p}{R_*}\right)^2`}
        reads={m("shadow")}
        symbols={[
          { tex: String.raw`\delta`, meaning: s("delta") },
          { tex: "p", meaning: s("p") },
          { tex: "R_p", meaning: s("Rp"), unit: "km" },
          { tex: "R_*", meaning: s("Rs"), unit: "km" },
        ]}
      />
      <p>{m("shadow_numbers")}</p>
      <Equation
        tex={String.raw`\begin{gathered} I(r) = 1 - \gamma_1 (1 - \mu) - \gamma_2 (1 - \mu)^2 \\ \mu = \sqrt{1 - r^2} \end{gathered}`}
        reads={m("limb")}
        symbols={[
          { tex: "I", meaning: s("I") },
          { tex: "r", meaning: s("r") },
          { tex: String.raw`\mu`, meaning: s("mu") },
          { tex: String.raw`\gamma_1, \gamma_2`, meaning: s("gamma") },
        ]}
      />
      <p>{m("limb_numbers")}</p>
    </>
  );
}

/** From the year to the distance, how long a transit lasts, and who sees one. */
function OrbitEquations() {
  const { m, s } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`a^3 = \frac{G M}{4\pi^2}\,P^2`}
        reads={m("kepler")}
        symbols={[
          { tex: "a", meaning: s("a"), unit: "m" },
          { tex: "P", meaning: s("P"), unit: "s" },
          { tex: "M", meaning: s("M"), unit: "kg" },
          { tex: "G", meaning: s("G"), unit: "m³/(kg·s²)" },
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} T = \frac{P}{\pi}\,\arcsin\frac{R_*\sqrt{(1 + p)^2 - b^2}}{a\,\cos j} \\ b = \frac{a}{R_*}\,\sin j \end{gathered}`}
        reads={m("duration")}
        symbols={[
          { tex: "T", meaning: s("T"), unit: "h" },
          { tex: "P", meaning: s("P"), unit: "h" },
          { tex: "a", meaning: s("a"), unit: "km" },
          { tex: "R_*", meaning: s("Rs"), unit: "km" },
          { tex: "p", meaning: s("p") },
          { tex: "b", meaning: s("b") },
          { tex: "j", meaning: s("j"), unit: "°" },
        ]}
      />
      <p>{m("duration_numbers")}</p>
      <Equation
        tex={String.raw`W = \frac{R_* + R_p}{a}`}
        reads={m("chance")}
        symbols={[
          { tex: "W", meaning: s("W") },
          { tex: "R_*, R_p", meaning: s("radii"), unit: "km" },
          { tex: "a", meaning: s("a"), unit: "km" },
        ]}
      />
      <p>{m("chance_numbers")}</p>
    </>
  );
}

/** The noise of many transits, and the star's wobble. */
function MeasureEquations() {
  const { m, s } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`S = \frac{\bar\delta}{\sigma}\,\sqrt{N\,T}`}
        reads={m("signal")}
        symbols={[
          { tex: "S", meaning: s("S") },
          { tex: String.raw`\bar\delta`, meaning: s("mean") },
          { tex: String.raw`\sigma`, meaning: s("sigma"), unit: "√h" },
          { tex: "N", meaning: s("N") },
          { tex: "T", meaning: s("T"), unit: "h" },
        ]}
      />
      <p>{m("signal_numbers")}</p>
      <Equation
        tex={String.raw`K = \frac{2\pi a}{P}\,\frac{m}{M + m}\,\cos j`}
        reads={m("wobble")}
        symbols={[
          { tex: "K", meaning: s("K"), unit: "m/s" },
          { tex: "a", meaning: s("a"), unit: "m" },
          { tex: "P", meaning: s("P"), unit: "s" },
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: "M", meaning: s("M"), unit: "kg" },
          { tex: "j", meaning: s("j"), unit: "°" },
        ]}
      />
      <p>{m("wobble_numbers")}</p>
      <p>{m("both")}</p>
    </>
  );
}

export function TransitModel() {
  const { m } = useWords();
  return (
    <>
      <p>{m("intro")}</p>
      <DipEquations />
      <OrbitEquations />
      <MeasureEquations />
      <p>{m("more")}</p>
    </>
  );
}

export function TransitComputed() {
  const { c, s } = useWords();
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\begin{gathered} z(t) = \frac{a}{R_*}\sqrt{\sin^2\omega t + (\sin j\,\cos\omega t)^2} \\ \omega = \frac{2\pi}{P} \end{gathered}`}
        reads={c("way")}
        symbols={[
          { tex: "z", meaning: s("z") },
          { tex: "t", meaning: s("t"), unit: "h" },
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "1/h" },
          { tex: "P", meaning: s("P"), unit: "h" },
          { tex: "a", meaning: s("a"), unit: "km" },
          { tex: "R_*", meaning: s("Rs"), unit: "km" },
          { tex: "j", meaning: s("j"), unit: "°" },
        ]}
      />
      <Equation
        tex={String.raw`\delta(z) = \frac{\displaystyle\int I(r)\,2\arccos\!\frac{r^2 + z^2 - p^2}{2 r z}\;r\,dr}{\displaystyle\int_0^1 I(r)\,2\pi r\,dr}`}
        reads={c("rings")}
        symbols={[
          { tex: String.raw`\delta`, meaning: s("delta") },
          { tex: "r", meaning: s("r") },
          { tex: "I", meaning: s("I") },
          { tex: "z", meaning: s("z") },
          { tex: "p", meaning: s("p") },
        ]}
      />
      <p>{c("noise")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function TransitTrick() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.transit.sweet.trick")}</p>
      <p>{t("experiments.transit.sweet.numbers")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <FoldChart trial={EARTH} />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.transit.sweet.caption")}
        </figcaption>
      </figure>
    </>
  );
}
