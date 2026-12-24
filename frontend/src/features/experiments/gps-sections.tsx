/**
 * The text below the satellites' play: `GpsModel`, `GpsComputed`, `GpsTrick`.
 *
 * Apart from `gps-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `gps-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { MissChart } from "./gps-views";
import type { Sky } from "./simulate/gps";

/** The symbols' words. */
function useSymbols() {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.gps.symbols.${key}`);
}

/** The satellites' orbit and what their clocks gain. */
function OrbitEquations() {
  const { t } = useTranslation();
  const s = useSymbols();
  const m = (key: string) => t(`experiments.gps.model.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`a = \sqrt[3]{\frac{GM\,T^2}{4\pi^2}}`}
        reads={m("orbit")}
        symbols={[
          { tex: "a", meaning: s("a"), unit: "m" },
          { tex: "GM", meaning: s("GM"), unit: "m³/s²" },
          { tex: "T", meaning: s("T"), unit: "s" },
        ]}
      />
      <p>{m("orbit_numbers")}</p>
      <Equation
        tex={String.raw`g = \frac{|\Phi_0|}{c^2} - \frac{3\,GM}{2\,a\,c^2}`}
        reads={m("gain")}
        symbols={[
          { tex: "g", meaning: s("g") },
          { tex: String.raw`\Phi_0`, meaning: s("Phi"), unit: "m²/s²" },
          { tex: "GM", meaning: s("GM"), unit: "m³/s²" },
          { tex: "a", meaning: s("a"), unit: "m" },
          { tex: "c", meaning: s("c"), unit: "m/s" },
        ]}
      />
      <p>{m("gain_numbers")}</p>
      <p>{m("gain_sober")}</p>
    </>
  );
}

export function GpsModel() {
  const { t } = useTranslation();
  const s = useSymbols();
  const m = (key: string) => t(`experiments.gps.model.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`\sqrt{(x - x_j)^2 + (y - y_j)^2} = c\,(t_j - b)`}
        reads={m("ring")}
        symbols={[
          { tex: "x,\\, y", meaning: s("xy"), unit: "m" },
          { tex: "x_j,\\, y_j", meaning: s("xyj"), unit: "m" },
          { tex: "c", meaning: s("c"), unit: "m/s" },
          { tex: "t_j", meaning: s("tj"), unit: "s" },
          { tex: "b", meaning: s("b"), unit: "s" },
        ]}
      />
      <p>{m("ring_numbers")}</p>
      <p>{m("space")}</p>
      <Equation
        tex={String.raw`\sigma = D\,c\,\tau`}
        reads={m("blur")}
        symbols={[
          { tex: String.raw`\sigma`, meaning: s("sigma"), unit: "m" },
          { tex: "D", meaning: s("D") },
          { tex: "c", meaning: s("c"), unit: "m/s" },
          { tex: String.raw`\tau`, meaning: s("tau"), unit: "s" },
        ]}
      />
      <p>{m("blur_numbers")}</p>
      <OrbitEquations />
    </>
  );
}

export function GpsComputed() {
  const { t } = useTranslation();
  const s = useSymbols();
  const c = (key: string) => t(`experiments.gps.computed.${key}`);
  return (
    <>
      <p>{c("closed")}</p>
      <Equation
        tex={String.raw`u_j\,\Delta x + v_j\,\Delta y + c\,\Delta b = p_j - r_j - c\,b`}
        reads={c("newton")}
        symbols={[
          { tex: "u_j,\\, v_j", meaning: s("uv") },
          { tex: String.raw`\Delta x,\, \Delta y`, meaning: s("dxy"), unit: "m" },
          { tex: String.raw`\Delta b`, meaning: s("db"), unit: "s" },
          { tex: "p_j", meaning: s("pj"), unit: "m" },
          { tex: "r_j", meaning: s("rj"), unit: "m" },
          { tex: "b", meaning: s("b_so_far"), unit: "s" },
          { tex: "c", meaning: s("c"), unit: "m/s" },
        ]}
      />
      <p>{c("newton_numbers")}</p>
      <Equation
        tex={String.raw`D = \sqrt{Q_{11} + Q_{22}}\,,\qquad Q = \left(G^{\mathsf T} G\right)^{-1}`}
        reads={c("dilution")}
        symbols={[
          { tex: "D", meaning: s("D") },
          { tex: "Q", meaning: s("Q") },
          { tex: "G", meaning: s("G") },
        ]}
      />
      <p>{c("cloud")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function GpsTrick({ sky }: { sky: Sky | null }) {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.gps.sweet.${key}`);
  return (
    <>
      <p>{w("trick")}</p>
      {sky && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <MissChart sky={sky} />
          <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
        </figure>
      )}
      <p>{w("clock")}</p>
    </>
  );
}
