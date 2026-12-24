/**
 * The text below the play of the light that pushes: `LightsailModel`, `LightsailComputed`,
 * `LightsailTrick`.
 *
 * Apart from `lightsail-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the
 * page holds the state and the play, `lightsail-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { PartsChart } from "./lightsail-views";

/** What light pushes with, on a mirror facing the Sun and on a tilted one. */
function PushEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.lightsail.model.${key}`);
  const s = (key: string) => t(`experiments.lightsail.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`P = \frac{2\,I}{c\,R^2}`}
        reads={m("pressure")}
        symbols={[
          { tex: "P", meaning: s("P"), unit: "Pa" },
          { tex: "I", meaning: s("I"), unit: "W/m²" },
          { tex: "c", meaning: s("c"), unit: "m/s" },
          { tex: "R", meaning: s("R") },
        ]}
      />
      <p>{m("pressure_numbers")}</p>
      <Equation
        tex={String.raw`F = \eta\,P\,A\cos^2\alpha`}
        reads={m("force")}
        symbols={[
          { tex: "F", meaning: s("F"), unit: "N" },
          { tex: String.raw`\eta`, meaning: s("eta") },
          { tex: "P", meaning: s("P"), unit: "Pa" },
          { tex: "A", meaning: s("A"), unit: "m²" },
          { tex: String.raw`\alpha`, meaning: s("alpha"), unit: "rad" },
        ]}
      />
    </>
  );
}

/** The two parts of the push and the number that decides the way. */
function WayEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.lightsail.model.${key}`);
  const s = (key: string) => t(`experiments.lightsail.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`F_r = \eta\,P\,A\cos^3\alpha\,, \qquad F_t = \eta\,P\,A\cos^2\alpha\,\sin\alpha`}
        reads={m("parts")}
        symbols={[
          { tex: "F_r", meaning: s("Fr"), unit: "N" },
          { tex: "F_t", meaning: s("Ft"), unit: "N" },
          { tex: String.raw`\eta`, meaning: s("eta") },
          { tex: "P", meaning: s("P"), unit: "Pa" },
          { tex: "A", meaning: s("A"), unit: "m²" },
          { tex: String.raw`\alpha`, meaning: s("alpha"), unit: "rad" },
        ]}
      />
      <Equation
        tex={String.raw`\beta = \frac{\eta\,P\,A}{m\,g_\odot}`}
        reads={m("lightness")}
        symbols={[
          { tex: String.raw`\beta`, meaning: s("beta") },
          { tex: String.raw`\eta`, meaning: s("eta") },
          { tex: "P", meaning: s("P"), unit: "Pa" },
          { tex: "A", meaning: s("A"), unit: "m²" },
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: String.raw`g_\odot`, meaning: s("gsun"), unit: "m/s²" },
        ]}
      />
      <p>{m("lightness_numbers")}</p>
      <p>{m("slower")}</p>
    </>
  );
}

export function LightsailModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.lightsail.model.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <PushEquations />
      <WayEquations />
      <p>{m("ikaros")}</p>
      <p>{m("radiometer")}</p>
    </>
  );
}

export function LightsailComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.lightsail.computed.${key}`);
  const s = (key: string) => t(`experiments.lightsail.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`\ddot{\vec r} = \frac{GM}{r^2}\left[(\beta\cos^3\alpha - 1)\,\vec e_r + \beta\cos^2\alpha\,\sin\alpha\;\vec e_t\right]`}
        reads={c("system")}
        symbols={[
          { tex: String.raw`\vec r`, meaning: s("r"), unit: "m" },
          { tex: "GM", meaning: s("GM"), unit: "m³/s²" },
          { tex: String.raw`\beta`, meaning: s("beta") },
          { tex: String.raw`\alpha`, meaning: s("alpha"), unit: "rad" },
          { tex: String.raw`\vec e_r`, meaning: s("er") },
          { tex: String.raw`\vec e_t`, meaning: s("et") },
        ]}
      />
      <p>{c("solved")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function LightsailTrick() {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.lightsail.sweet.${key}`);
  return (
    <>
      <p>{w("brake")}</p>
      <p>{w("orbit")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <PartsChart />
        <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
      </figure>
      <p>{w("best")}</p>
    </>
  );
}
