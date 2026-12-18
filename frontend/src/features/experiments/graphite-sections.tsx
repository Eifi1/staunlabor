/**
 * The text below the floating-over-graphite play: `GraphiteModel`,
 * `GraphiteComputed`, and `GraphiteTrick` with its chart, the floor's
 * stiffness against the ring's instability over the cube's height.
 *
 * Apart from `graphite-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `graphite-views.tsx` the
 * drawings and the play's charts.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { StaticLegend, seriesLegendEntries } from "@eifi1/ui-kit";
import { log10Value, logAxis } from "@eifi1/ui-kit/chart";
import { Equation } from "@eifi1/ui-kit/math";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import type { Scene } from "./graphite-views";
import {
  BOX_M,
  FLOORS,
  WATER_CHI,
  WATER_DENSITY_KG_M3,
  curvatureTM2,
  floorStiffnessNM,
  levitationProductT2M,
  momentAM2,
  turningM,
} from "./simulate/graphite";

/** The trick's rows across the box, from the floor to the lid. */
const STIFF_ROWS = 240;
/** What lifts a frog (Berry & Geim): water's `B·|B′|`, T²/m, the port's. */
const FROG_T2_M = levitationProductT2M(WATER_DENSITY_KG_M3, WATER_CHI);

export function GraphiteModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.graphite.model.${key}`);
  const s = (key: string) => t(`experiments.graphite.symbols.${key}`);
  const M = { tex: "M", meaning: s("M"), unit: "A·m²" };
  const B = { tex: "B", meaning: s("B"), unit: "T" };
  const mu0 = { tex: String.raw`\mu_0`, meaning: s("mu0"), unit: "N/A²" };
  const a = { tex: "a", meaning: s("a"), unit: "m" };
  const chi = { tex: String.raw`\chi`, meaning: s("chi"), unit: "1" };
  return (
    <>
      <p>{m("earnshaw")}</p>
      <Equation
        tex={String.raw`U = -M\,B + m\,g\,z, \qquad M = \frac{B_r\,s^3}{\mu_0}, \qquad m = \rho\,s^3`}
        reads={m("energy")}
        symbols={[
          { tex: "U", meaning: s("U"), unit: "J" },
          M,
          B,
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: "z", meaning: s("z"), unit: "m" },
          { tex: "B_r", meaning: s("Br"), unit: "T" },
          { tex: "s", meaning: s("s"), unit: "m" },
          mu0,
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "kg/m³" },
        ]}
      />
      <p>{m("ring_intro")}</p>
      <Equation
        tex={String.raw`B(H) = \frac{B_R}{2}\left[\frac{H + l}{\sqrt{(H + l)^2 + R_o^2}} - \frac{H}{\sqrt{H^2 + R_o^2}}\right] - \left(R_o \to R_i\right)`}
        reads={m("ring")}
        symbols={[
          { tex: "H", meaning: s("H"), unit: "m" },
          { tex: "B_R", meaning: s("BR"), unit: "T" },
          { tex: "l", meaning: s("l"), unit: "m" },
          { tex: "R_o, R_i", meaning: s("R"), unit: "m" },
        ]}
      />
      <p>{m("ring_numbers")}</p>
      <p>{m("image_intro")}</p>
      <Equation
        tex={String.raw`\frac{\mu - 1}{\mu + 1} \approx \frac{\chi}{2}, \qquad F_f = \frac{3\mu_0\,M^2\,|\chi|}{4\pi\,(2a)^4}, \qquad k_f = -\frac{dF_f}{da} = \frac{6\mu_0\,M^2\,|\chi|}{\pi\,(2a)^5}`}
        reads={m("image")}
        symbols={[
          { tex: String.raw`\mu`, meaning: s("mu"), unit: "1" },
          chi,
          { tex: "F_f", meaning: s("Ff"), unit: "N" },
          a,
          { tex: "k_f", meaning: s("kf"), unit: "N/m" },
        ]}
      />
      <p>{m("graphite_numbers")}</p>
      <Equation
        tex={String.raw`F(a) = -M\,B'(h - a) + F_f(a) - m\,g = 0, \qquad B' = \frac{dB}{dH}`}
        reads={m("balance")}
        symbols={[
          { tex: "F", meaning: s("F"), unit: "N" },
          { tex: "h", meaning: s("h"), unit: "m" },
          { tex: "B'", meaning: s("B1"), unit: "T/m" },
        ]}
      />
      <p>{m("stability_intro")}</p>
      <Equation
        tex={String.raw`k_v = k_f - M\,B'' > 0, \qquad k_h = \frac{M}{2}\left(B'' - \frac{B'^2}{2B}\right) > 0`}
        reads={m("stability")}
        symbols={[
          { tex: "k_v", meaning: s("kv"), unit: "N/m" },
          { tex: "k_h", meaning: s("kh"), unit: "N/m" },
          { tex: "B''", meaning: s("B2"), unit: "T/m²" },
        ]}
      />
      <p>{m("no_floor")}</p>
      <p>{m("frog_intro")}</p>
      <Equation
        tex={String.raw`B\,|B'| = \frac{\mu_0\,\rho\,g}{|\chi|}, \qquad \frac{\mu_0 \cdot ${WATER_DENSITY_KG_M3}\ \text{kg/m}^3 \cdot g}{${(WATER_CHI * 1e6).toFixed(1)} \cdot 10^{-6}} = ${Math.round(FROG_T2_M)}\ \text{T}^2/\text{m}`}
        reads={m("frog")}
        symbols={[B, { tex: String.raw`\rho`, meaning: s("rho_d"), unit: "kg/m³" }, chi, mu0]}
      />
    </>
  );
}

export function GraphiteComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.graphite.computed.${key}`);
  const s = (key: string) => t(`experiments.graphite.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <p>{c("rest")}</p>
      <Equation
        tex={String.raw`m\,\ddot z = -k_v\,z, \quad m\,\ddot x = -k_h\,x \qquad\Rightarrow\qquad f_v = \frac{1}{2\pi}\sqrt{\frac{k_v}{m}}, \quad f_h = \frac{1}{2\pi}\sqrt{\frac{k_h}{m}}`}
        reads={c("bounce")}
        symbols={[
          { tex: "z, x", meaning: s("zx"), unit: "m" },
          { tex: "f_v, f_h", meaning: s("f"), unit: "Hz" },
        ]}
      />
      <p>{c("window_intro")}</p>
      <Equation
        tex={String.raw`h(a) = a + H(a), \quad -M\,B'\big(H(a)\big) = m\,g - F_f(a) \qquad\Rightarrow\qquad \frac{dh}{da} = -\frac{k_v}{M\,B''}`}
        reads={c("window")}
        symbols={[
          { tex: "h(a)", meaning: s("ha"), unit: "m" },
          { tex: "H(a)", meaning: s("Ha"), unit: "m" },
        ]}
      />
      <p>{c("stuck")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

/** The floor's stiffness against the ring's instability over the cube's height, at the reader's ring. */
function StiffnessChart({ scene }: { scene: Scene }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const k = (key: string) => t(`experiments.graphite.sweet.${key}`);
  const { lev, ringM } = scene;
  const rows = useMemo(() => {
    const moment = momentAM2(lev.edge_m);
    const half = lev.edge_m / 2;
    const chi = FLOORS[lev.floor];
    return Array.from({ length: STIFF_ROWS + 1 }, (_, i) => {
      const gap = ((BOX_M - lev.edge_m) * i) / STIFF_ROWS;
      const floor = floorStiffnessNM(moment, half + gap, chi);
      return {
        gap: gap * 1000,
        floor: floor > 0 ? log10Value(floor) : null,
        ring: log10Value(moment * curvatureTM2(ringM - half - gap)),
      };
    });
  }, [lev, ringM]);
  const turn = turningM(lev, ringM);
  const series = [
    { key: "floor", label: k("floor"), color: hue(2) },
    { key: "ring", label: k("ring"), color: hue(0), dashed: true },
  ];
  const turning = turn === null ? [] : [{ axis: "x", value: (turn - lev.edge_m / 2) * 1000, label: k("turning") }];
  return (
    <>
      <SeriesChart
        rows={rows}
        series={series}
        axes={[logAxis({ id: "y", title: `${k("stiffness")} (N/m)`, locale })]}
        x={{ key: "gap", title: `${k("gap")} (mm)`, format: (v) => formatNumber(v, 0, locale) }}
        valueFormat={(v) => formatNumber(10 ** v, 3, locale)}
        references={turning}
        animationMs={0}
      />
      <StaticLegend entries={seriesLegendEntries(series)} />
    </>
  );
}

export function GraphiteTrick({ scene }: { scene: Scene }) {
  const { t } = useTranslation();
  const k = (key: string) => t(`experiments.graphite.sweet.${key}`);
  return (
    <>
      <p>{k("trick")}</p>
      <p>{k("numbers")}</p>
      <p className="text-sm text-secondary">{k("chart_hint")}</p>
      <StiffnessChart scene={scene} />
    </>
  );
}
