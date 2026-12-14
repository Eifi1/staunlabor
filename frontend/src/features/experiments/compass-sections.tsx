/**
 * The text and the charts around the compass needles' disc: `EnergyChart`
 * (the needles' energy as they settle), `CompassNumbers`, `CompassModel`,
 * `CompassComputed`, `CompassTrick` (the arrangements against all north, over
 * the spacing).
 *
 * Apart from `compass-page.tsx`, as every page since the size limits (Marcel,
 * 2026-12-11): the page holds the state and the play, `compass-views.tsx` the
 * drawing.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { StaticLegend, seriesLegendEntries } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { HeldAnswer, type Held } from "./held";
import {
  MAX_SPACING_M,
  MIN_SPACING_M,
  NEEDLE_MOMENT_A_M2,
  arrangementEnergy,
  earthT,
  neighbourFieldT,
  type CompassFigures,
  type Disc,
  type Lattice,
} from "./simulate/compass";

/** The energy chart keeps the last this many seconds. */
export const TRACE_S = 20;
/** The trick's spacings, every this many cm. */
const TRICK_STEP_CM = 0.05;

/** One point of the energy chart: the time since the stir and the needles'
 *  energy among themselves per needle, in ε. */
export interface Sample {
  t: number;
  mutual: number;
}

/** The needles' energy among themselves over the last `TRACE_S`, against the
 *  endless lattice's lowest and this disc all to the north. */
export function EnergyChart({
  samples,
  clock,
  ground,
  north,
}: {
  samples: readonly Sample[];
  clock: number;
  ground: number;
  north: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const e = (key: string) => t(`experiments.compass.energy.${key}`);
  const from = Math.max(0, clock - TRACE_S);
  const rows = useMemo(() => samples.filter((s) => s.t >= from), [samples, from]);
  const series = [{ key: "mutual", label: e("mutual"), color: hue(0) }];
  return (
    <>
      <SeriesChart
        rows={rows}
        series={series}
        axes={[
          {
            id: "y",
            title: `${e("energy")} (ε)`,
            format: (v) => formatNumber(v, 1, locale),
          },
        ]}
        x={{ key: "t", title: `${e("time")} (s)`, format: (v) => formatNumber(v, Number.isInteger(v) ? 0 : 1, locale) }}
        references={[
          { axis: "y", value: ground, label: e("ground") },
          { axis: "y", value: north, label: e("north"), dash: 2 },
        ]}
        animationMs={0}
      />
      <StaticLegend entries={seriesLegendEntries(series)} />
    </>
  );
}

/** The disc in numbers, the answer to the page's question held back until
 *  the needles have come to rest once, or the reader asks. */
export function CompassNumbers({ disc, f, held }: { disc: Disc; f: CompassFigures; held: Held }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (key: string) => t(`experiments.compass.numbers.${key}`);
  const takeover = disc.lattice === "square" ? f.rows_takeover_cm : f.whirl_takeover_cm;
  const near = takeover !== null && disc.spacing_m * 100 < takeover;
  const verdict = t(`experiments.compass.numbers.${near ? "near" : "far"}_${disc.lattice}`, {
    spacing: formatNumber(disc.spacing_m * 100, 1, locale),
    neighbour: formatNumber(f.neighbour_ut, f.neighbour_ut < 10 ? 1 : 0, locale),
    earth: formatNumber(f.earth_ut, 1, locale),
    takeover: formatNumber(takeover ?? 0, 1, locale),
  });
  return (
    <WidgetCard title={n("title")} hint={n("hint")}>
      <Figures
        title={n("fields")}
        tiles={[
          { key: "needles", label: n("needles"), value: f.needles, digits: 0 },
          { key: "neighbour", label: n("neighbour"), value: f.neighbour_ut, digits: 1, unit: "µT" },
          { key: "earth", label: n("earth"), value: f.earth_ut, digits: 1, unit: "µT" },
          { key: "unit", label: n("unit"), value: f.unit_uj, digits: 3, unit: "µJ" },
          { key: "swing", label: n("swing"), value: f.swing_s, digits: 2, unit: "s" },
        ]}
      />
      <Figures
        title={n("orders")}
        tiles={[
          { key: "ground", label: n("ground"), value: f.ground_eps, digits: 3, unit: "ε" },
          { key: "north", label: n("north"), value: f.north_eps, digits: 2, unit: "ε" },
          { key: "rows", label: n("rows"), value: f.rows_eps, digits: 2, unit: "ε" },
          { key: "whirl", label: n("whirl"), value: f.whirl_eps, digits: 2, unit: "ε" },
          {
            key: "rows_takeover",
            label: n("rows_takeover"),
            value: f.rows_takeover_cm,
            digits: 1,
            unit: "cm",
            held: !held.shown,
          },
          {
            key: "whirl_takeover",
            label: n("whirl_takeover"),
            value: f.whirl_takeover_cm,
            digits: 1,
            unit: "cm",
            held: !held.shown,
          },
        ]}
      />
      <HeldAnswer held={held}>
        <p className="text-sm font-medium text-primary">{verdict}</p>
      </HeldAnswer>
    </WidgetCard>
  );
}

export function CompassModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.compass.model.${key}`);
  const s = (key: string) => t(`experiments.compass.symbols.${key}`);
  const r = { tex: "r", meaning: s("r"), unit: "m" };
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`\mathbf{B}(\mathbf{r}) = \frac{\mu_0}{4\pi}\,\frac{3\,(\mathbf{m}\cdot\hat{\mathbf{r}})\,\hat{\mathbf{r}} - \mathbf{m}}{r^3}`}
        reads={m("field")}
        symbols={[
          { tex: String.raw`\mathbf{B}`, meaning: s("B"), unit: "T" },
          { tex: String.raw`\mathbf{m}`, meaning: s("m"), unit: "A·m²" },
          r,
          { tex: String.raw`\hat{\mathbf{r}}`, meaning: s("rhat") },
          { tex: String.raw`\mu_0`, meaning: s("mu0"), unit: "T·m/A" },
        ]}
      />
      <p>{m("pair")}</p>
      <Equation
        tex={String.raw`U = \frac{\mu_0}{4\pi r^3}\Bigl(\mathbf{m}_1\cdot\mathbf{m}_2 - 3\,(\mathbf{m}_1\cdot\hat{\mathbf{r}})(\mathbf{m}_2\cdot\hat{\mathbf{r}})\Bigr), \qquad \varepsilon = \frac{\mu_0\,m^2}{4\pi a^3}`}
        reads={m("energy")}
        symbols={[
          { tex: "U", meaning: s("U"), unit: "J" },
          { tex: String.raw`\mathbf{m}_1, \mathbf{m}_2`, meaning: s("m12"), unit: "A·m²" },
          r,
          { tex: String.raw`\varepsilon`, meaning: s("eps"), unit: "J" },
          { tex: "a", meaning: s("a"), unit: "m" },
        ]}
      />
      <p>{m("lattices")}</p>
      <Equation
        tex={String.raw`\frac{E_{\square}}{N} = -2.54944\,\varepsilon, \qquad \frac{E_{\triangle}}{N} = -2.75854\,\varepsilon`}
        reads={m("ground")}
        symbols={[
          { tex: String.raw`E_{\square}, E_{\triangle}`, meaning: s("E"), unit: "J" },
          { tex: "N", meaning: s("N") },
          { tex: String.raw`\varepsilon`, meaning: s("eps"), unit: "J" },
        ]}
      />
      <p>{m("earth")}</p>
      <p>{m("which")}</p>
    </>
  );
}

export function CompassComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.compass.computed.${key}`);
  const s = (key: string) => t(`experiments.compass.symbols.${key}`);
  const inertia = { tex: "I", meaning: s("I"), unit: "kg·m²" };
  const gamma = { tex: String.raw`\gamma`, meaning: s("gamma"), unit: "N·m·s" };
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`I\,\ddot\theta_i = m\,(\hat{\mathbf{n}}_i \times \mathbf{B}_i)\cdot\hat{\mathbf{z}} - \gamma\,\dot\theta_i, \qquad \mathbf{B}_i = \mathbf{B}_E + \mathbf{B}_M(\mathbf{r}_i) + \sum_{j \neq i} \mathbf{B}_j(\mathbf{r}_i)`}
        reads={c("motion")}
        symbols={[
          inertia,
          { tex: String.raw`\theta_i`, meaning: s("theta"), unit: "rad" },
          { tex: "m", meaning: s("m"), unit: "A·m²" },
          { tex: String.raw`\hat{\mathbf{n}}_i`, meaning: s("n") },
          { tex: String.raw`\mathbf{B}_i`, meaning: s("Bi"), unit: "T" },
          { tex: String.raw`\hat{\mathbf{z}}`, meaning: s("z") },
          gamma,
          { tex: String.raw`\mathbf{B}_E`, meaning: s("BE"), unit: "T" },
          { tex: String.raw`\mathbf{B}_M`, meaning: s("BM"), unit: "T" },
        ]}
      />
      <p>{c("needle")}</p>
      <Equation
        tex={String.raw`T = \frac{2\pi}{\sqrt{m\,B_E/I - (\gamma/2I)^2}}`}
        reads={c("swing")}
        symbols={[
          { tex: "T", meaning: s("T"), unit: "s" },
          { tex: "B_E", meaning: s("BEh"), unit: "T" },
          inertia,
          gamma,
        ]}
      />
      <p>{c("magnet")}</p>
      <Equation
        tex={String.raw`B_M(\rho) = \frac{\mu_0}{4\pi}\,\frac{3\,M h\,\rho}{(\rho^2 + h^2)^{5/2}}`}
        reads={c("magnet_field")}
        symbols={[
          { tex: "B_M", meaning: s("BMrho"), unit: "T" },
          { tex: "M", meaning: s("M"), unit: "A·m²" },
          { tex: "h", meaning: s("h"), unit: "m" },
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "m" },
        ]}
      />
      <p>{c("step")}</p>
      <Equation
        tex={String.raw`\omega' = \frac{\bigl(1 - \tfrac{\Delta t\,\gamma}{2I}\bigr)\,\omega + \tfrac{\Delta t}{I}\,\tau}{1 + \tfrac{\Delta t\,\gamma}{2I}}, \qquad \tan\frac{\varphi}{2} = \frac{\omega'\,\Delta t}{2}`}
        reads={c("leapfrog")}
        symbols={[
          { tex: String.raw`\omega, \omega'`, meaning: s("omega"), unit: "rad/s" },
          { tex: String.raw`\Delta t`, meaning: s("dt"), unit: "s" },
          { tex: String.raw`\tau`, meaning: s("tau"), unit: "N·m" },
          { tex: String.raw`\varphi`, meaning: s("phi"), unit: "rad" },
        ]}
      />
      <p>{c("stir")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

/** How much lower an arrangement lies than all north on the reader's
 *  lattice, per needle in units of m·B_E, over the slider's spacings. */
function useTrickRows(lattice: Lattice) {
  return useMemo(() => {
    const north = arrangementEnergy(lattice, "north");
    const rows = arrangementEnergy(lattice, "rows");
    const whirl = arrangementEnergy(lattice, "whirl");
    const pull = NEEDLE_MOMENT_A_M2 * earthT();
    const lower = (other: typeof north, a: number) =>
      ((other.mutual_eps - north.mutual_eps) * neighbourFieldT(a)) / earthT() + (other.earth_j - north.earth_j) / pull;
    const count = Math.round(((MAX_SPACING_M - MIN_SPACING_M) * 100) / TRICK_STEP_CM);
    return Array.from({ length: count + 1 }, (_, k) => {
      const cm = MIN_SPACING_M * 100 + k * TRICK_STEP_CM;
      return { cm, rows: lower(rows, cm / 100), whirl: lower(whirl, cm / 100) };
    });
  }, [lattice]);
}

/** Who wins, the neighbours or the Earth: the disc's rows and whirl against
 *  all north, over the spacing. */
export function CompassTrick({ disc, f }: { disc: Disc; f: CompassFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const k = (key: string) => t(`experiments.compass.sweet.${key}`);
  const s = (key: string) => t(`experiments.compass.symbols.${key}`);
  const rows = useTrickRows(disc.lattice);
  const series = [
    { key: "rows", label: k("rows"), color: hue(0) },
    { key: "whirl", label: k("whirl"), color: hue(1), dashed: true },
  ];
  const takeover = disc.lattice === "square" ? f.rows_takeover_cm : f.whirl_takeover_cm;
  return (
    <>
      <p>{k("who")}</p>
      <p>{k("disc")}</p>
      <Equation
        tex={String.raw`a^* = \left(\frac{\mu_0\,m^2}{4\pi}\,\frac{A_N - A}{G - G_N}\right)^{1/3}`}
        reads={k("takeover")}
        symbols={[
          { tex: "a^*", meaning: s("astar"), unit: "m" },
          { tex: "A, A_N", meaning: s("A"), unit: "ε" },
          { tex: "G, G_N", meaning: s("G"), unit: "J" },
        ]}
      />
      <p>{k("edge")}</p>
      <p className="text-sm text-secondary">{k("chart_hint")}</p>
      <SeriesChart
        rows={rows}
        series={series}
        axes={[{ id: "y", title: `${k("lower")} (m·B_E)`, format: (v) => formatNumber(v, 1, locale) }]}
        x={{ key: "cm", title: `${k("spacing")} (cm)`, format: (v) => formatNumber(v, 1, locale) }}
        references={[
          { axis: "y", value: 0, label: k("north") },
          { axis: "x", value: disc.spacing_m * 100, label: k("yours") },
          ...(takeover === null ? [] : [{ axis: "x", value: takeover, label: k("turn"), dash: 2 }]),
        ]}
        animationMs={0}
      />
      <StaticLegend entries={seriesLegendEntries(series)} />
    </>
  );
}
