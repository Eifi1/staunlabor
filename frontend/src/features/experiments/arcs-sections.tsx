/**
 * The text below the jumping water arcs' play: `ArcsModel`, `ArcsComputed`, `ArcsTrick`.
 *
 * Apart from `arcs-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `arcs-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./arcs-views";
import { figures, type Jet } from "./simulate/arcs";

const useSymbols = () => {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.arcs.symbols.${key}`);
};

/** The throw: Torricelli's speed, each parcel's path, where it lands. */
function ThrowEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.arcs.model.${key}`);
  const s = useSymbols();
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`v_0 = \sqrt{2 g h}`}
        reads={m("torricelli")}
        symbols={[
          { tex: "v_0", meaning: s("v0"), unit: "m/s" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: "h", meaning: s("h"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`x(t) = v_0 \cos\theta\; t, \qquad y(t) = v_0 \sin\theta\; t - \tfrac12\, g\, t^2`}
        reads={m("path")}
        symbols={[
          { tex: "x, y", meaning: s("xy"), unit: "m" },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "°" },
        ]}
      />
      <Equation
        tex={String.raw`R = \frac{v_0^2 \sin 2\theta}{g}, \qquad H = \frac{v_0^2 \sin^2\theta}{2g}, \qquad T = \frac{2 v_0 \sin\theta}{g}`}
        reads={m("range")}
        symbols={[
          { tex: "R", meaning: s("R"), unit: "m" },
          { tex: "H", meaning: s("H"), unit: "m" },
          { tex: "T", meaning: s("T"), unit: "s" },
        ]}
      />
      <p>{m("range_numbers")}</p>
    </>
  );
}

/** The jet along its arc and a piece's centre. */
function PieceEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.arcs.model.${key}`);
  const s = useSymbols();
  return (
    <>
      <Equation
        tex={String.raw`Q = \pi a^2 v = \pi a_0^2 v_0, \quad v^2 = v_0^2 - 2 g y \ \Rightarrow\ a = a_0 \sqrt{\frac{v_0}{v}}`}
        reads={m("thicker")}
        symbols={[
          { tex: "Q", meaning: s("Q"), unit: "m³/s" },
          { tex: "a, a_0", meaning: s("a"), unit: "m" },
          { tex: "v", meaning: s("v"), unit: "m/s" },
        ]}
      />
      <p>{m("thicker_numbers")}</p>
      <Equation
        tex={String.raw`\bar x = v_0 \cos\theta\; \tau, \quad \bar y = v_0 \sin\theta\; \tau - \tfrac12\, g \left(\tau^2 + \frac{\Delta t^2}{12}\right), \quad \tau = t - \frac{\Delta t}{2} \ \Rightarrow\ y(\bar x) - \bar y = \frac{g\,\Delta t^2}{24}`}
        reads={m("centre")}
        symbols={[
          { tex: String.raw`\bar x, \bar y`, meaning: s("centre"), unit: "m" },
          { tex: String.raw`\Delta t`, meaning: s("dt"), unit: "s" },
          { tex: String.raw`\tau`, meaning: s("tau"), unit: "s" },
        ]}
      />
      <p>{m("centre_numbers")}</p>
    </>
  );
}

/** Why the jet is smooth, and how long it stays so. */
function SmoothEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.arcs.model.${key}`);
  const s = useSymbols();
  return (
    <>
      <Equation
        tex={String.raw`\mathrm{Re} = \frac{v_0 D}{\nu}, \qquad \mathrm{Re}_\text{straw} = \frac{Q}{\pi D_T^2/4}\,\frac{d}{\nu}`}
        reads={m("reynolds")}
        symbols={[
          { tex: String.raw`\mathrm{Re}`, meaning: s("Re") },
          { tex: "D", meaning: s("D"), unit: "m" },
          { tex: String.raw`\nu`, meaning: s("nu"), unit: "m²/s" },
          { tex: "D_T", meaning: s("DT"), unit: "m" },
          { tex: "d", meaning: s("d"), unit: "m" },
        ]}
      />
      <p>{m("reynolds_numbers")}</p>
      <Equation
        tex={String.raw`\omega^2 = \frac{\sigma k}{\rho a^2}\,\frac{I_1(ka)}{I_0(ka)}\,\left(1 - k^2 a^2\right), \qquad \lambda \approx 9.02\, a, \qquad d_\text{drop} = \left(6 a^2 \lambda\right)^{1/3}`}
        reads={m("rayleigh")}
        symbols={[
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "1/s" },
          { tex: "k", meaning: s("k"), unit: "1/m" },
          { tex: String.raw`\sigma`, meaning: s("sigma"), unit: "N/m" },
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "kg/m³" },
          { tex: "I_0, I_1", meaning: s("bessel") },
          { tex: String.raw`\lambda`, meaning: s("lambda"), unit: "m" },
          { tex: String.raw`d_\text{drop}`, meaning: s("drop"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`t_b = \ln\frac{a_0}{\delta_0}\,\sqrt{\frac{\rho D^3}{\sigma}}\,(1 + 3Z), \quad \delta_0 = \sqrt{\frac{k_B T}{\sqrt{8}\,\pi^2 \sigma}}, \quad Z = \frac{\mu}{\sqrt{\rho \sigma D}}`}
        reads={m("breakup")}
        symbols={[
          { tex: "t_b", meaning: s("tb"), unit: "s" },
          { tex: String.raw`\delta_0`, meaning: s("delta0"), unit: "m" },
          { tex: "Z", meaning: s("Z") },
          { tex: "k_B", meaning: s("kB"), unit: "J/K" },
          { tex: "T", meaning: s("Troom"), unit: "K" },
          { tex: String.raw`\mu`, meaning: s("mu"), unit: "Pa·s" },
        ]}
      />
      <p>{m("breakup_numbers")}</p>
    </>
  );
}

export function ArcsModel() {
  return (
    <>
      <ThrowEquations />
      <PieceEquations />
      <SmoothEquations />
    </>
  );
}

export function ArcsComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.arcs.computed.${key}`);
  const s = useSymbols();
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\ddot x = 0, \quad \ddot y = -g; \qquad \dot\delta = \Omega\,\delta \ \Rightarrow\ \delta(t) = \delta_0\, e^{\Omega t}, \quad t_b = \frac{1}{\Omega} \ln\frac{a_0}{\delta_0}, \quad \frac{1}{\Omega} \approx \sqrt{\frac{\rho D^3}{\sigma}}\,(1 + 3Z)`}
        reads={c("equations")}
        symbols={[
          { tex: String.raw`\delta`, meaning: s("delta"), unit: "m" },
          { tex: String.raw`\Omega`, meaning: s("Omega"), unit: "1/s" },
        ]}
      />
      <p>{c("solved")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function ArcsTrick({ jet }: { jet: Jet | null }) {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.arcs.sweet.trick")}</p>
      <p>{t("experiments.arcs.sweet.numbers")}</p>
      {jet && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView jet={jet} shown={figures(jet)} />
          <figcaption className="text-center text-caption text-muted">{t("experiments.arcs.trick.caption")}</figcaption>
        </figure>
      )}
    </>
  );
}
