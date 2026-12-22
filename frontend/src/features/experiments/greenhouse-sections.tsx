/**
 * The text below the earth's play: `GreenhouseModel`, `GreenhouseComputed`,
 * `GreenhouseTrick`.
 *
 * Apart from `greenhouse-page.tsx` from the first line (the size limits,
 * Marcel, 2026-12-11): the page holds the state and the play,
 * `greenhouse-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./greenhouse-views";
import type { Planet } from "./simulate/greenhouse";

/** The sunlight kept and the bare ground that radiates it. */
function SunEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.greenhouse.model.${key}`);
  const s = (key: string) => t(`experiments.greenhouse.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`Q = \frac{S\,(1 - \alpha)}{4}`}
        reads={m("sun")}
        symbols={[
          { tex: "Q", meaning: s("Q"), unit: "W/m²" },
          { tex: "S", meaning: s("S"), unit: "W/m²" },
          { tex: String.raw`\alpha`, meaning: s("alpha") },
        ]}
      />
      <p>{m("sun_numbers")}</p>
      <Equation
        tex={String.raw`\sigma\,T_e^4 = Q \quad\Rightarrow\quad T_e = \Bigl(\frac{Q}{\sigma}\Bigr)^{1/4}`}
        reads={m("bare")}
        symbols={[
          { tex: String.raw`\sigma`, meaning: s("sigma"), unit: "W/(m²·K⁴)" },
          { tex: "T_e", meaning: s("Te"), unit: "K" },
        ]}
      />
      <p>{m("bare_numbers")}</p>
    </>
  );
}

/** The layer's balance and the ground's under it. */
function LayerEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.greenhouse.model.${key}`);
  const s = (key: string) => t(`experiments.greenhouse.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`2\,\varepsilon\sigma T_a^4 = \varepsilon\sigma T_s^4 \quad\Rightarrow\quad T_a = \frac{T_s}{2^{1/4}}`}
        reads={m("layer")}
        symbols={[
          { tex: String.raw`\varepsilon`, meaning: s("eps") },
          { tex: "T_a", meaning: s("Ta"), unit: "K" },
          { tex: "T_s", meaning: s("Ts"), unit: "K" },
        ]}
      />
      <Equation
        tex={String.raw`Q + \varepsilon\sigma T_a^4 = \sigma T_s^4 \quad\Rightarrow\quad T_s = \frac{T_e}{(1 - \varepsilon/2)^{1/4}}`}
        reads={m("ground")}
        symbols={[
          { tex: "T_s", meaning: s("Ts"), unit: "K" },
          { tex: String.raw`\varepsilon\sigma T_a^4`, meaning: s("back"), unit: "W/m²" },
        ]}
      />
      <p>{m("ground_numbers")}</p>
    </>
  );
}

/** The CO₂'s step and the greenhouse effect in W/m². */
function AirEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.greenhouse.model.${key}`);
  const s = (key: string) => t(`experiments.greenhouse.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`\Delta F = 5.35\ \mathrm{W/m^2}\cdot\ln\frac{C}{C_0}, \qquad \Delta\varepsilon = \frac{\Delta F}{\sigma T_s^4 - \sigma T_a^4} = \frac{\Delta F\,(2 - \varepsilon)}{Q}`}
        reads={m("co2")}
        symbols={[
          { tex: String.raw`\Delta F`, meaning: s("dF"), unit: "W/m²" },
          { tex: "C", meaning: s("C"), unit: "ppm" },
          { tex: "C_0", meaning: s("C0"), unit: "ppm" },
          { tex: String.raw`\Delta\varepsilon`, meaning: s("deps") },
        ]}
      />
      <p>{m("co2_numbers")}</p>
      <Equation
        tex={String.raw`G = \sigma T_s^4 - Q, \qquad \frac{G}{\sigma T_s^4} = \frac{\varepsilon}{2}`}
        reads={m("effect")}
        symbols={[{ tex: "G", meaning: s("G"), unit: "W/m²" }]}
      />
      <p>{m("effect_numbers")}</p>
    </>
  );
}

export function GreenhouseModel() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.greenhouse.model.intro")}</p>
      <SunEquations />
      <p>{t("experiments.greenhouse.model.air")}</p>
      <LayerEquations />
      <AirEquations />
      <p>{t("experiments.greenhouse.model.earth")}</p>
    </>
  );
}

export function GreenhouseComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.greenhouse.computed.${key}`);
  const s = (key: string) => t(`experiments.greenhouse.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`C\,\frac{\mathrm{d}T_s}{\mathrm{d}t} = Q - \Bigl(1 - \frac{\varepsilon}{2}\Bigr)\sigma T_s^4, \qquad \tau = \frac{C}{4\,(1 - \varepsilon/2)\,\sigma T_s^3}, \qquad C = f\rho c h`}
        reads={c("equations")}
        symbols={[
          { tex: "C", meaning: s("cap"), unit: "J/(m²·K)" },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: String.raw`\tau`, meaning: s("tau"), unit: "s" },
          { tex: "f", meaning: s("f") },
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "kg/m³" },
          { tex: "c", meaning: s("c"), unit: "J/(kg·K)" },
          { tex: "h", meaning: s("h"), unit: "m" },
        ]}
      />
      <p>{c("solved")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function GreenhouseTrick({ planet }: { planet: Planet | null }) {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.greenhouse.sweet.trick")}</p>
      <p>{t("experiments.greenhouse.sweet.numbers")}</p>
      {planet && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView planet={planet} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.greenhouse.trick.caption")}
          </figcaption>
        </figure>
      )}
    </>
  );
}
