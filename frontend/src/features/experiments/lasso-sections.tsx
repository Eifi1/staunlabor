/**
 * The text below the lasso exhibit's play: `caseBuild`, `LassoBuild`, `LassoModel`, `LassoComputed`, `LassoTrick`.
 *
 * Apart from `lasso-page.tsx` since the size limits (Marcel, 2026-12-11): the page
 * holds the state and the play, `lasso-views.tsx` the drawings.
 */

import { useDeferredValue, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { StaticLegend, ToggleGroup, seriesLegendEntries } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { SliderField } from "@/shared/ui/slider-field";
import { WidgetCard } from "@/shared/ui/widget";
import { settingNumber, type CheckSetting } from "./check-setting";
import { HUE } from "./lasso-views";
import { rk4SecondOrder } from "./simulate/numerics";
import {
  BEADS,
  EARTH_M_S2,
  STEP_S,
  WHEEL_M,
  accelerations,
  hanging,
  linkN,
  pullN,
  spacingM,
  start,
  stepAt,
  type Lasso,
} from "./simulate/lasso";

/** The change card's sliders: the chain's mass per metre, kg/m, and the drag, 1/s. */
const DENSITY = { min: 0.05, max: 0.5 } as const;
const DRAG = { min: 0, max: 0.5 } as const;

/** The trick's hanging loop: how long it runs before its pulls are read, s. */
const TRICK_SETTLE_S = 0.5;

/** A check case's build: the wheel's speed, gravity and the drag. */
export function caseBuild(l: Lasso, setting: CheckSetting): Lasso {
  return {
    ...l,
    speed_m_s: settingNumber(setting, "speed_m_s", l.speed_m_s),
    gravity_m_s2: settingNumber(setting, "gravity_m_s2", l.gravity_m_s2),
    drag_per_s: settingNumber(setting, "drag_per_s", l.drag_per_s),
  };
}

export function LassoBuild({ lasso, onChange }: { lasso: Lasso; onChange: (next: Lasso) => void }) {
  const { t } = useTranslation();
  return (
    <WidgetCard title={t("experiments.lasso.change.title")} hint={t("experiments.lasso.change.hint")}>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <SliderField
          label={t("experiments.lasso.change.density")}
          unit="kg/m"
          value={lasso.density_kg_m}
          min={DENSITY.min}
          max={DENSITY.max}
          step={0.01}
          digits={2}
          onChange={(d) => onChange({ ...lasso, density_kg_m: d })}
        />
        <ToggleGroup
          label={t("experiments.lasso.change.gravity")}
          labelPlacement="above"
          size="sm"
          overflow="wrap"
          value={lasso.gravity_m_s2 > 0 ? "earth" : "none"}
          onChange={(v: string) => onChange({ ...lasso, gravity_m_s2: v === "earth" ? EARTH_M_S2 : 0 })}
          options={[
            { value: "earth", label: t("experiments.lasso.change.earth") },
            { value: "none", label: t("experiments.lasso.change.none") },
          ]}
        />
        <SliderField
          label={t("experiments.lasso.change.drag")}
          unit="1/s"
          value={lasso.drag_per_s}
          min={DRAG.min}
          max={DRAG.max}
          step={0.01}
          digits={2}
          onChange={(d) => onChange({ ...lasso, drag_per_s: d })}
        />
      </div>
    </WidgetCard>
  );
}

export function LassoModel() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.lasso.symbols.${key}`);
  return (
    <>
      <p>{t("experiments.lasso.model.intro")}</p>
      <Equation
        tex={String.raw`\frac{T}{r} = \frac{\lambda\,v^2}{r} \quad\Rightarrow\quad T = \lambda\,v^2`}
        reads={t("experiments.lasso.model.pull")}
        symbols={[
          { tex: "T", meaning: s("T"), unit: "N" },
          { tex: "r", meaning: s("r"), unit: "m" },
          { tex: String.raw`\lambda`, meaning: s("lambda"), unit: "kg/m" },
          { tex: "v", meaning: s("v"), unit: "m/s" },
        ]}
      />
      <Equation
        tex={String.raw`c = \sqrt{T/\lambda} = v, \qquad v - c = 0`}
        reads={t("experiments.lasso.model.wave")}
        symbols={[{ tex: "c", meaning: s("c"), unit: "m/s" }]}
      />
      <p>{t("experiments.lasso.model.hanging")}</p>
      <Equation
        tex={String.raw`T = \lambda\,v^2 + \lambda\,g\,(a + h)`}
        reads={t("experiments.lasso.model.weight")}
        symbols={[
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: "a", meaning: s("a"), unit: "m" },
          { tex: "h", meaning: s("h"), unit: "m" },
        ]}
      />
      <p>{t("experiments.lasso.model.thrown")}</p>
      <Equation
        tex={String.raw`x(t) = \frac{u_0}{\gamma}\,\bigl(1 - e^{-\gamma t}\bigr)`}
        reads={t("experiments.lasso.model.travel")}
        symbols={[
          { tex: "x", meaning: s("x"), unit: "m" },
          { tex: "u_0", meaning: s("u0"), unit: "m/s" },
          { tex: String.raw`\gamma`, meaning: s("gamma"), unit: "1/s" },
          { tex: "t", meaning: s("t"), unit: "s" },
        ]}
      />
      <p>{t("experiments.lasso.model.left")}</p>
    </>
  );
}

/** How the engine computes the chain: beads on springs, stepped together. */
export function LassoComputed() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.lasso.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`m\,\ddot{\vec x}_i = \vec F_{i,i+1} + \vec F_{i,i-1} - m\,g\,\hat y - m\,\gamma\,\dot{\vec x}_i + \vec W_i, \qquad \vec F_{i,j} = \max\bigl(0,\; k\,(\ell_{ij} - a_0) + d\,\dot\ell_{ij}\bigr)\,\hat e_{ij}`}
        reads={t("experiments.lasso.computed.chain")}
        symbols={[
          { tex: String.raw`\vec x_i`, meaning: s("xi"), unit: "m" },
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: String.raw`\vec F_{i,j}`, meaning: s("Fij"), unit: "N" },
          { tex: String.raw`\ell_{ij}`, meaning: s("lij"), unit: "m" },
          { tex: "a_0", meaning: s("a0"), unit: "m" },
          { tex: "k", meaning: s("k"), unit: "N/m" },
          { tex: "d", meaning: s("d"), unit: "N·s/m" },
          { tex: String.raw`\hat e_{ij}`, meaning: s("eij") },
          { tex: String.raw`\vec W_i`, meaning: s("Wi"), unit: "N" },
        ]}
      />
      <Equation
        tex={String.raw`W_{t} = -\,w\,m\,\kappa\,(u_t - v)`}
        reads={t("experiments.lasso.computed.wheel")}
        symbols={[
          { tex: "W_t", meaning: s("Wt"), unit: "N" },
          { tex: "w", meaning: s("w") },
          { tex: String.raw`\kappa`, meaning: s("kappa"), unit: "1/s" },
          { tex: "u_t", meaning: s("ut"), unit: "m/s" },
        ]}
      />
      <p>{t("experiments.lasso.computed.step")}</p>
    </>
  );
}

/** The pulls along the hanging loop's strand that runs down, model and
 *  formula, after the loop has run a while: what the shape needs, λv², and
 *  the weight below on top. */
function strandPulls(l: Lasso): { h: number; model: number; formula: number; pull: number }[] {
  let [x, u] = start(l);
  const a = accelerations(l, true);
  const steps = stepAt(TRICK_SETTLE_S) ?? 0;
  for (let k = 0; k < steps; k++) [x, u] = rk4SecondOrder(a, x, u, STEP_S);
  const shape = hanging(spacingM(l) * BEADS);
  const rows = [];
  for (let i = 0; i < BEADS; i++) {
    const j = i + 1 < BEADS ? i + 1 : 0;
    const mx = (x[2 * i] + x[2 * j]) / 2;
    const my = (x[2 * i + 1] + x[2 * j + 1]) / 2;
    if (mx <= 0 || my >= -WHEEL_M * Math.sin(shape.leave_rad)) continue;
    const h = my - shape.bottom_m;
    rows.push({
      h,
      model: linkN(l, x, i),
      formula: pullN(l) + l.density_kg_m * l.gravity_m_s2 * (shape.catenary_m + h),
      pull: pullN(l),
    });
  }
  return rows.sort((p, q) => p.h - q.h);
}

export function LassoTrick({ lasso }: { lasso: Lasso }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  // Keyed by value: the page hands a new object with every render.
  const key = useDeferredValue(JSON.stringify(lasso));
  const l = useMemo(() => JSON.parse(key) as Lasso, [key]);
  const rows = useMemo(() => strandPulls(l), [l]);
  const shape = hanging(spacingM(l) * BEADS);
  const series = [
    { key: "model", label: t("experiments.lasso.chart.model"), color: hue(HUE.model), dot: true },
    { key: "formula", label: t("experiments.lasso.chart.formula"), color: hue(HUE.formula), dashed: true },
    { key: "pull", label: t("experiments.lasso.chart.pull"), color: hue(HUE.pull) },
  ];
  const top = pullN(l) + l.density_kg_m * l.gravity_m_s2 * (shape.catenary_m + shape.depth_m);
  return (
    <>
      <p>{t("experiments.lasso.sweet.pull")}</p>
      <SeriesChart
        rows={rows}
        series={series}
        axes={[
          {
            id: "y",
            title: `${t("experiments.lasso.chart.tension")} (N)`,
            format: (v) => formatNumber(v, 2, locale),
            includeZero: true,
          },
        ]}
        x={{
          key: "h",
          title: `${t("experiments.lasso.chart.height")} (m)`,
          format: (v) => formatNumber(v, 1, locale),
        }}
      />
      <StaticLegend entries={seriesLegendEntries(series)} />
      <p>
        {t("experiments.lasso.sweet.numbers", {
          pull: formatNumber(pullN(l), 2, locale),
          top: formatNumber(top, 2, locale),
          share: formatNumber((100 * pullN(l)) / top, 0, locale),
        })}
      </p>
      <p>{t("experiments.lasso.sweet.faster")}</p>
    </>
  );
}
