/**
 * The text below the mountain's play: `MountainModel`, `MountainComputed`,
 * `MountainTrick`.
 *
 * Apart from `mountain-page.tsx` from the first line (the size limits,
 * Marcel, 2026-12-11): the page holds the state and the play,
 * `mountain-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./mountain-views";
import type { Climb } from "./simulate/mountain";

/** Clear air cooling as it rises, and the pressure it rises into. */
function DryEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.mountain.model.${key}`);
  const s = (key: string) => t(`experiments.mountain.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`\Gamma_d = -\frac{\mathrm{d}T}{\mathrm{d}z} = \frac{g}{c_{pd}}`}
        reads={m("dry")}
        symbols={[
          { tex: String.raw`\Gamma_d`, meaning: s("Gd"), unit: "K/m" },
          { tex: "T", meaning: s("T"), unit: "K" },
          { tex: "z", meaning: s("z"), unit: "m" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: String.raw`c_{pd}`, meaning: s("cpd"), unit: "J/(kg·K)" },
        ]}
      />
      <p>{m("dry_numbers")}</p>
      <Equation
        tex={String.raw`p = p_0\,\Bigl(1 - \frac{L\,z}{T_0}\Bigr)^{g M/(R^* L)}`}
        reads={m("pressure")}
        symbols={[
          { tex: "p", meaning: s("p"), unit: "Pa" },
          { tex: "p_0", meaning: s("p0"), unit: "Pa" },
          { tex: "L", meaning: s("L"), unit: "K/m" },
          { tex: "T_0", meaning: s("T0"), unit: "K" },
          { tex: "M", meaning: s("M"), unit: "kg/kmol" },
          { tex: "R^*", meaning: s("Rstar"), unit: "J/(kmol·K)" },
        ]}
      />
      <p>{m("pressure_numbers")}</p>
    </>
  );
}

/** The vapour the air holds, and where it saturates. */
function VapourEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.mountain.model.${key}`);
  const s = (key: string) => t(`experiments.mountain.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`e_s = a\,\exp\frac{b\,\vartheta}{\vartheta + c}, \qquad e = \varphi\,e_s, \qquad r = \frac{\varepsilon\,e}{p - e}`}
        reads={m("vapour")}
        symbols={[
          { tex: "e_s", meaning: s("es"), unit: "Pa" },
          { tex: String.raw`\vartheta`, meaning: s("theta"), unit: "°C" },
          { tex: "a, b, c", meaning: s("abc") },
          { tex: "e", meaning: s("e"), unit: "Pa" },
          { tex: String.raw`\varphi`, meaning: s("phi") },
          { tex: "r", meaning: s("r"), unit: "kg/kg" },
          { tex: String.raw`\varepsilon`, meaning: s("eps") },
        ]}
      />
      <Equation
        tex={String.raw`r = r_s\bigl(T(z_B),\,p(z_B)\bigr), \qquad z_B - z_0 \approx 125\ \tfrac{\mathrm{m}}{\mathrm{K}}\cdot(T - T_d)`}
        reads={m("base")}
        symbols={[
          { tex: "z_B", meaning: s("zB"), unit: "m" },
          { tex: "z_0", meaning: s("z0"), unit: "m" },
          { tex: "r_s", meaning: s("rs"), unit: "kg/kg" },
          { tex: "T_d", meaning: s("Td"), unit: "°C" },
        ]}
      />
      <p>{m("base_numbers")}</p>
    </>
  );
}

/** The cloud's slower cooling and the Föhn's warmth. */
function CloudEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.mountain.model.${key}`);
  const s = (key: string) => t(`experiments.mountain.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`\Gamma_w = g\,\frac{1 + \dfrac{L_v\,r}{R_{sd}\,T}}{c_{pd} + \dfrac{L_v^2\,r}{R_{sw}\,T^2}}`}
        reads={m("moist")}
        symbols={[
          { tex: String.raw`\Gamma_w`, meaning: s("Gw"), unit: "K/m" },
          { tex: "L_v", meaning: s("Lv"), unit: "J/kg" },
          { tex: String.raw`R_{sd}`, meaning: s("Rsd"), unit: "J/(kg·K)" },
          { tex: String.raw`R_{sw}`, meaning: s("Rsw"), unit: "J/(kg·K)" },
        ]}
      />
      <p>{m("moist_numbers")}</p>
      <Equation
        tex={String.raw`c_{pd}\,\Delta T \approx L_v\,\Delta r`}
        reads={m("foehn")}
        symbols={[
          { tex: String.raw`\Delta T`, meaning: s("dT"), unit: "K" },
          { tex: String.raw`\Delta r`, meaning: s("dr"), unit: "kg/kg" },
        ]}
      />
      <p>{m("foehn_numbers")}</p>
    </>
  );
}

export function MountainModel() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.mountain.model.intro")}</p>
      <DryEquations />
      <p>{t("experiments.mountain.model.cloud")}</p>
      <VapourEquations />
      <CloudEquations />
      <p>{t("experiments.mountain.model.earth")}</p>
    </>
  );
}

export function MountainComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.mountain.computed.${key}`);
  const s = (key: string) => t(`experiments.mountain.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\uparrow\ \frac{\mathrm{d}T}{\mathrm{d}z} = \begin{cases} -\Gamma_d & z < z_B \\ -\Gamma_w\bigl(T, p(z)\bigr) & z_B \le z \le z_K \end{cases}, \qquad \downarrow\ \frac{\mathrm{d}T}{\mathrm{d}z} = -\Gamma_d`}
        reads={c("equations")}
        symbols={[
          { tex: "T", meaning: s("T"), unit: "K" },
          { tex: "z", meaning: s("z"), unit: "m" },
          { tex: "z_B", meaning: s("zB"), unit: "m" },
          { tex: "z_K", meaning: s("zK"), unit: "m" },
        ]}
      />
      <p>{c("solved")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function MountainTrick({ climb }: { climb: Climb | null }) {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.mountain.sweet.trick")}</p>
      <p>{t("experiments.mountain.sweet.numbers")}</p>
      {climb && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView climb={climb} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.mountain.trick.caption")}
          </figcaption>
        </figure>
      )}
    </>
  );
}
