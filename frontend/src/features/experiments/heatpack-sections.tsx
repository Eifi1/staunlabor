/**
 * The text below the heat pad's play: `HeatpackModel`, `HeatpackComputed`, `HeatpackTrick`.
 *
 * Apart from `heatpack-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `heatpack-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./heatpack-views";
import type { Pad } from "./simulate/heatpack";

/** The click's share, the plateau and the cooling after it. */
function ClickEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.heatpack.model.${key}`);
  const s = (key: string) => t(`experiments.heatpack.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`f\,L = c_l\,(T_m - T_0) \ \Rightarrow\ f = \frac{c_l\,(T_m - T_0)}{L}`}
        reads={m("share")}
        symbols={[
          { tex: "f", meaning: s("f") },
          { tex: "L", meaning: s("L"), unit: "J/kg" },
          { tex: "c_l", meaning: s("cl"), unit: "J/(kg·K)" },
          { tex: "T_m", meaning: s("Tm"), unit: "°C" },
          { tex: "T_0", meaning: s("T0"), unit: "°C" },
        ]}
      />
      <p>{m("share_numbers")}</p>
      <Equation
        tex={String.raw`m\,L\,\frac{\mathrm{d}s}{\mathrm{d}t} = UA\,(T_m - T_a) \ \Rightarrow\ t_p = \frac{(1 - f)\,m\,L}{UA\,(T_m - T_a)}`}
        reads={m("plateau")}
        symbols={[
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: "s", meaning: s("s") },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: "UA", meaning: s("UA"), unit: "W/K" },
          { tex: "T_a", meaning: s("Ta"), unit: "°C" },
          { tex: "t_p", meaning: s("tp"), unit: "s" },
        ]}
      />
      <p>{m("plateau_numbers")}</p>
      <Equation
        tex={String.raw`T = T_a + (T_m - T_a)\,e^{-(t - t_p)/\tau}, \qquad \tau = \frac{m\,c_s}{UA}`}
        reads={m("newton")}
        symbols={[
          { tex: "T", meaning: s("T"), unit: "°C" },
          { tex: "c_s", meaning: s("cs"), unit: "J/(kg·K)" },
          { tex: String.raw`\tau`, meaning: s("tau"), unit: "s" },
        ]}
      />
      <p>{m("newton_numbers")}</p>
    </>
  );
}

/** The heat loss through the wool, the heat given in all, the recharge. */
function HeatEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.heatpack.model.${key}`);
  const s = (key: string) => t(`experiments.heatpack.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`UA = \frac{A}{1/h + d/k}`}
        reads={m("loss")}
        symbols={[
          { tex: "A", meaning: s("A"), unit: "m²" },
          { tex: "h", meaning: s("h"), unit: "W/(m²·K)" },
          { tex: "d", meaning: s("d"), unit: "m" },
          { tex: "k", meaning: s("k"), unit: "W/(m·K)" },
        ]}
      />
      <p>{m("loss_numbers")}</p>
      <Equation
        tex={String.raw`E = L - (T_m - T_a)\,(c_l - c_s)`}
        reads={m("content")}
        symbols={[{ tex: "E", meaning: s("E"), unit: "J/kg" }]}
      />
      <p>{m("content_numbers")}</p>
      <Equation
        tex={String.raw`Q = m\,\bigl(c_s\,(T_m - T_a) + L + c_l\,(T_b - T_m)\bigr)`}
        reads={m("recharge")}
        symbols={[
          { tex: "Q", meaning: s("Q"), unit: "J" },
          { tex: "T_b", meaning: s("Tb"), unit: "°C" },
        ]}
      />
      <p>{m("recharge_numbers")}</p>
    </>
  );
}

export function HeatpackModel() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.heatpack.model.intro")}</p>
      <p>{t("experiments.heatpack.model.salt")}</p>
      <ClickEquations />
      <HeatEquations />
    </>
  );
}

export function HeatpackComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.heatpack.computed.${key}`);
  const s = (key: string) => t(`experiments.heatpack.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`m\,\frac{\mathrm{d}H}{\mathrm{d}t} = -UA\,\bigl(T(H) - T_a\bigr), \quad T(H) = T_m + \frac{\min(H,\,0)}{c_s}, \quad H(0) = L - c_l\,(T_m - T_0)`}
        reads={c("enthalpy")}
        symbols={[
          { tex: "H", meaning: s("H"), unit: "J/kg" },
          { tex: "T(H)", meaning: s("TH"), unit: "°C" },
        ]}
      />
      <p>{c("solved")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function HeatpackTrick({ pad }: { pad: Pad | null }) {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.heatpack.sweet.trick")}</p>
      <p>{t("experiments.heatpack.sweet.numbers")}</p>
      {pad && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView pad={pad} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.heatpack.trick.caption")}
          </figcaption>
        </figure>
      )}
    </>
  );
}
