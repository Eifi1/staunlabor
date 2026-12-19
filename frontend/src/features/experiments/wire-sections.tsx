/**
 * The text below the wire through the ice's play: `WireModel`, `WireComputed`, `WireTrick`.
 *
 * Apart from `wire-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `wire-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { figures, type Wire } from "./simulate/wire";
import { CutView } from "./wire-views";

/** Why pressure melts ice, and how hard the wire presses at its foot. */
function MeltingEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.wire.model.${key}`);
  const s = (key: string) => t(`experiments.wire.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`C = \frac{T_m\,(\rho_w - \rho_i)}{\rho_i\,\rho_w\,L}`}
        reads={m("clapeyron")}
        symbols={[
          { tex: "C", meaning: s("C"), unit: "K/Pa" },
          { tex: "T_m", meaning: s("Tm"), unit: "K" },
          { tex: String.raw`\rho_w`, meaning: s("rho_w"), unit: "kg/m³" },
          { tex: String.raw`\rho_i`, meaning: s("rho_i"), unit: "kg/m³" },
          { tex: "L", meaning: s("L"), unit: "J/kg" },
        ]}
      />
      <p>{m("clapeyron_numbers")}</p>
      <p>{m("stress_intro")}</p>
      <Equation
        tex={String.raw`\sigma = \sigma_0 - \tau\cos\theta, \qquad \tau = \frac{F}{\pi r\,\ell} = \frac{2}{\pi}\,p, \qquad p = \frac{F}{d\,\ell}`}
        reads={m("stress")}
        symbols={[
          { tex: String.raw`\sigma`, meaning: s("sigma"), unit: "Pa" },
          { tex: String.raw`\sigma_0`, meaning: s("sigma0"), unit: "Pa" },
          { tex: String.raw`\tau`, meaning: s("tau"), unit: "Pa" },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "rad" },
          { tex: "F", meaning: s("F"), unit: "N" },
          { tex: "r", meaning: s("r"), unit: "m" },
          { tex: "d", meaning: s("d"), unit: "m" },
          { tex: String.raw`\ell`, meaning: s("ell"), unit: "m" },
          { tex: "p", meaning: s("p"), unit: "Pa" },
        ]}
      />
      <p>{m("stress_numbers")}</p>
      <Equation
        tex={String.raw`\Delta T = C\,\tau`}
        reads={m("drop")}
        symbols={[{ tex: String.raw`\Delta T`, meaning: s("dT"), unit: "K" }]}
      />
      <p>{m("drop_numbers")}</p>
    </>
  );
}

/** The heat that must cross the wire, and the speed it allows. */
function HeatEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.wire.model.${key}`);
  const s = (key: string) => t(`experiments.wire.symbols.${key}`);
  return (
    <>
      <p>{m("heat_intro")}</p>
      <Equation
        tex={String.raw`P = \rho_i\,L\,v\,d\,\ell, \qquad \Delta T = \frac{\rho_i\,L\,v\,r}{2k}, \qquad k = \frac{k_D + k_E}{2}`}
        reads={m("heat")}
        symbols={[
          { tex: "P", meaning: s("P"), unit: "W" },
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: "k", meaning: s("k"), unit: "W/(m·K)" },
          { tex: "k_D", meaning: s("kD"), unit: "W/(m·K)" },
          { tex: "k_E", meaning: s("kE"), unit: "W/(m·K)" },
        ]}
      />
      <Equation
        tex={String.raw`v = \frac{2k\,\Delta T}{\rho_i\,L\,r} = \frac{2k\,C\,F}{\pi r^2\,\ell\,\rho_i\,L}`}
        reads={m("speed")}
        symbols={[
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: "k", meaning: s("k"), unit: "W/(m·K)" },
        ]}
      />
      <p>{m("speed_numbers")}</p>
      <p>{m("measured")}</p>
      <p>{m("cold")}</p>
      <p>{m("skating")}</p>
    </>
  );
}

export function WireModel() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.wire.model.intro")}</p>
      <MeltingEquations />
      <HeatEquations />
    </>
  );
}

export function WireComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.wire.computed.${key}`);
  const s = (key: string) => t(`experiments.wire.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`y(t) = \min(v\,t,\ H), \qquad t_H = \frac{H}{v}`}
        reads={c("motion")}
        symbols={[
          { tex: "y", meaning: s("y"), unit: "m" },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: "H", meaning: s("H"), unit: "m" },
          { tex: "t_H", meaning: s("tH"), unit: "s" },
        ]}
      />
      <p>{c("solved")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function WireTrick({ wire }: { wire: Wire | null }) {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.wire.sweet.trick")}</p>
      <p>{t("experiments.wire.sweet.numbers")}</p>
      {wire && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <CutView dropK={figures(wire).drop_k} />
          <figcaption className="text-center text-caption text-muted">{t("experiments.wire.trick.caption")}</figcaption>
        </figure>
      )}
    </>
  );
}
