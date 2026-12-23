/**
 * The text below the play of the wind that goes round: `LowsModel`,
 * `LowsComputed`, `LowsTrick`.
 *
 * Apart from `lows-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `lows-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickLegend, TrickView } from "./lows-views";
import type { Weather } from "./simulate/lows";

/** The three pushes at a kilogram of air, and the wind along straight isobars. */
function ForceEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.lows.model.${key}`);
  const s = (key: string) => t(`experiments.lows.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`a_p = \frac{1}{\rho}\,\frac{\Delta p}{\Delta n}, \qquad a_C = f\,v, \qquad f = 2\,\Omega\,\sin\varphi`}
        reads={m("forces")}
        symbols={[
          { tex: "a_p", meaning: s("ap"), unit: "m/s²" },
          { tex: "a_C", meaning: s("aC"), unit: "m/s²" },
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "kg/m³" },
          { tex: String.raw`\frac{\Delta p}{\Delta n}`, meaning: s("slope"), unit: "Pa/m" },
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: "f", meaning: s("f"), unit: "1/s" },
          { tex: String.raw`\Omega`, meaning: s("Omega"), unit: "1/s" },
          { tex: String.raw`\varphi`, meaning: s("phi"), unit: "°" },
        ]}
      />
      <p>{m("numbers")}</p>
      <Equation
        tex={String.raw`v_g = \frac{1}{\rho\,f}\,\frac{\Delta p}{\Delta n}`}
        reads={m("straight")}
        symbols={[
          { tex: "v_g", meaning: s("vg"), unit: "m/s" },
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "kg/m³" },
          { tex: "f", meaning: s("f"), unit: "1/s" },
          { tex: String.raw`\frac{\Delta p}{\Delta n}`, meaning: s("slope"), unit: "Pa/m" },
        ]}
      />
    </>
  );
}

/** Round the low and round a high, across the isobars near the ground, and how near one gets without drag. */
function RoundEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.lows.model.${key}`);
  const s = (key: string) => t(`experiments.lows.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`f\,v_g = f\,v \pm \frac{v^2}{r}`}
        reads={m("round")}
        symbols={[
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: "v_g", meaning: s("vg"), unit: "m/s" },
          { tex: "f", meaning: s("f"), unit: "1/s" },
          { tex: "r", meaning: s("r"), unit: "m" },
        ]}
      />
      <p>{m("high")}</p>
      <Equation
        tex={String.raw`a_R = K\,v, \qquad \tan\alpha = \frac{K}{f}`}
        reads={m("drag")}
        symbols={[
          { tex: "a_R", meaning: s("aR"), unit: "m/s²" },
          { tex: "K", meaning: s("K"), unit: "1/s" },
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: String.raw`\alpha`, meaning: s("alpha"), unit: "°" },
          { tex: "f", meaning: s("f"), unit: "1/s" },
        ]}
      />
      <p>{m("rising")}</p>
      <Equation
        tex={String.raw`v_\theta = \frac{f\,(R^2 - r^2)}{2\,r}`}
        reads={m("turning")}
        symbols={[
          { tex: String.raw`v_\theta`, meaning: s("vtheta"), unit: "m/s" },
          { tex: "R", meaning: s("R"), unit: "m" },
          { tex: "r", meaning: s("r"), unit: "m" },
          { tex: "f", meaning: s("f"), unit: "1/s" },
        ]}
      />
      <p>{m("turning_numbers")}</p>
    </>
  );
}

export function LowsModel() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.lows.model.intro")}</p>
      <ForceEquations />
      <RoundEquations />
      <p>{t("experiments.lows.model.bath")}</p>
    </>
  );
}

export function LowsComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.lows.computed.${key}`);
  const s = (key: string) => t(`experiments.lows.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \dot x = u, \qquad \dot y = w \\[4pt] \dot u = -P\,x + f\,w - K\,u \\[4pt] \dot w = -P\,y - f\,u - K\,w \\[4pt] P = \frac{\Delta p_0}{\rho\,a^2}\,e^{-(x^2 + y^2)/2a^2} \end{gathered}`}
        reads={c("motion")}
        symbols={[
          { tex: "x, y", meaning: s("xy"), unit: "m" },
          { tex: "u, w", meaning: s("uw"), unit: "m/s" },
          { tex: "f", meaning: s("f"), unit: "1/s" },
          { tex: "K", meaning: s("K"), unit: "1/s" },
          { tex: "P", meaning: s("P"), unit: "1/s²" },
          { tex: String.raw`\Delta p_0`, meaning: s("dp"), unit: "Pa" },
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "kg/m³" },
          { tex: "a", meaning: s("a"), unit: "m" },
        ]}
      />
      <p>{c("solved")}</p>
      <p>{c("swing")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function LowsTrick({ weather }: { weather: Weather | null }) {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.lows.sweet.trick")}</p>
      <p>{t("experiments.lows.sweet.numbers")}</p>
      {weather && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView weather={weather} />
          <TrickLegend />
          <figcaption className="text-center text-caption text-muted">{t("experiments.lows.trick.caption")}</figcaption>
        </figure>
      )}
      <p>{t("experiments.lows.sweet.rule")}</p>
    </>
  );
}
