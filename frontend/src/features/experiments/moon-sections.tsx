/**
 * The text below the moon exhibit's play: `MoonBuild`, `MoonModel`, `MoonComputed`, `MoonTrick`.
 *
 * Apart from `moon-page.tsx` since the size limits (Marcel, 2026-12-11): the page
 * holds the state and the play, `moon-views.tsx` the drawings.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { StaticLegend, seriesLegendEntries } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { TRAIL_HUE } from "./moon-views";
import { degrees } from "./simulate/python";
import {
  WALK_SWEEP_RAD,
  WORLDS,
  changeSpeedMS,
  energiesJKg,
  figures,
  limitSpeedMS,
  type Walker,
  type World,
} from "./simulate/moon";

/** The page's sliders. */
export const GRAVITY = { min: 1.0, max: 10.0 };
const LEG = { min: 0.5, max: 1.1 };
const PUSH = { min: 0.5, max: 2.5 };
/** The trick's chart: gravities from its lowest to its highest at this step. */
const CHART_STEP = 0.05;
/** The energy chart: points over a step. */
const STEP_POINTS = 81;
const WORLD_ORDER: readonly World[] = ["earth", "mars", "moon"];
const CHANGE_HUE = 0;
const LIMIT_HUE = 3;

export const clamp = (v: number, { min, max }: { min: number; max: number }) => Math.min(max, Math.max(min, v));

export function MoonBuild({ w, onBuild }: { w: Walker; onBuild: (next: Walker) => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const shown = figures(w);
  const rows = useMemo(
    () =>
      Array.from({ length: STEP_POINTS }, (_, i) => {
        const angle = -WALK_SWEEP_RAD + (2 * WALK_SWEEP_RAD * i) / (STEP_POINTS - 1);
        const [kinetic, potential] = energiesJKg(w, angle);
        return { angle: degrees(angle), kinetic, potential, total: kinetic + potential };
      }),
    [w],
  );
  const series = [
    { key: "kinetic", label: t("experiments.moon.chart.kinetic"), color: hue(CHANGE_HUE) },
    { key: "potential", label: t("experiments.moon.chart.potential"), color: hue(LIMIT_HUE) },
    { key: "total", label: t("experiments.moon.chart.total"), color: hue(TRAIL_HUE), dashed: true },
  ];
  // Past the limit no step can be walked: its time and pace are left empty,
  // where the engine would still integrate an arc nobody can stay on.
  const walkable = shown.gait !== "beyond";
  const tiles: Tile[] = [
    {
      key: "step_length",
      label: t("experiments.moon.figures.step_length"),
      value: shown.step_length_m,
      digits: 2,
      unit: "m",
    },
    {
      key: "step_time",
      label: t("experiments.moon.figures.step_time"),
      value: walkable ? shown.step_time_s : null,
      digits: 2,
      unit: "s",
    },
    {
      key: "mean_speed",
      label: t("experiments.moon.figures.mean_speed"),
      value: walkable ? shown.mean_speed_m_s : null,
      digits: 2,
      unit: "m/s",
    },
    { key: "swap", label: t("experiments.moon.figures.swap"), value: shown.swap_j_kg, digits: 3, unit: "J/kg" },
  ];
  return (
    <WidgetCard title={t("experiments.moon.change.title")} hint={t("experiments.moon.change.hint")}>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <SliderField
          label={t("experiments.moon.change.leg")}
          unit="m"
          value={w.leg_m}
          min={LEG.min}
          max={LEG.max}
          step={0.01}
          digits={2}
          hint={t("experiments.moon.change.leg_hint")}
          onChange={(v) => onBuild({ ...w, leg_m: clamp(v, LEG) })}
        />
        <SliderField
          label={t("experiments.moon.change.jump")}
          unit="m/s"
          value={w.jump_m_s}
          min={PUSH.min}
          max={PUSH.max}
          step={0.05}
          digits={2}
          hint={t("experiments.moon.change.jump_hint")}
          onChange={(v) => onBuild({ ...w, jump_m_s: clamp(v, PUSH) })}
        />
      </div>
      <Figures tiles={tiles} />
      {shown.gait === "beyond" ? (
        <p className="text-sm text-secondary">{t("experiments.moon.change.beyond_note")}</p>
      ) : (
        <>
          <p className="text-sm text-secondary">{t("experiments.moon.change.energy_hint")}</p>
          <SeriesChart
            rows={rows}
            series={series}
            axes={[
              {
                id: "y",
                title: `${t("experiments.moon.chart.energy")} (J/kg)`,
                format: (v) => formatNumber(v, 2, locale),
                includeZero: true,
              },
            ]}
            x={{
              key: "angle",
              title: `${t("experiments.moon.chart.angle")} (°)`,
              format: (v) => formatNumber(v, 0, locale),
            }}
          />
          <StaticLegend entries={seriesLegendEntries(series)} />
        </>
      )}
    </WidgetCard>
  );
}

export function MoonModel() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.moon.symbols.${key}`);
  const fr = { tex: String.raw`\mathrm{Fr}`, meaning: s("Fr"), unit: "1" };
  const v = { tex: "v", meaning: s("v"), unit: "m/s" };
  const g = { tex: "g", meaning: s("g"), unit: "m/s²" };
  const leg = { tex: "L", meaning: s("L"), unit: "m" };
  return (
    <>
      <p>{t("experiments.moon.model.intro")}</p>
      <Equation
        tex={String.raw`\mathrm{Fr} = \frac{v^2/L}{g} = \frac{v^2}{g\,L}`}
        reads={t("experiments.moon.model.froude")}
        symbols={[fr, v, leg, g]}
      />
      <Equation
        tex={String.raw`\begin{gathered} \frac{v^2}{L} \le g, \\ v_{\max} = \sqrt{g\,L} \end{gathered}`}
        reads={t("experiments.moon.model.limit")}
        symbols={[v, leg, g, { tex: String.raw`v_{\max}`, meaning: s("vmax"), unit: "m/s" }]}
      />
      <Equation
        tex={String.raw`\begin{gathered} \mathrm{Fr}^* = \min\!\left(1,\; C\left(\frac{g}{g_0}\right)^{k}\right), \\ v^* = \sqrt{\mathrm{Fr}^*\,g\,L} \end{gathered}`}
        reads={t("experiments.moon.model.change")}
        symbols={[
          { tex: String.raw`\mathrm{Fr}^*`, meaning: s("Frstar"), unit: "1" },
          { tex: "C", meaning: s("C"), unit: "1" },
          { tex: "k", meaning: s("k"), unit: "1" },
          { tex: "g_0", meaning: s("g0"), unit: "m/s²" },
          { tex: "v^*", meaning: s("vstar"), unit: "m/s" },
          g,
          leg,
        ]}
      />
      <p>{t("experiments.moon.model.numbers")}</p>
      <Equation
        tex={String.raw`\tfrac12\,v(\theta)^2 + g\,L\cos\theta = \tfrac12\,v^2 + g\,L`}
        reads={t("experiments.moon.model.energy")}
        symbols={[
          { tex: String.raw`v(\theta)`, meaning: s("vtheta"), unit: "m/s" },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "°" },
          v,
          g,
          leg,
        ]}
      />
      <p>{t("experiments.moon.model.energy_numbers")}</p>
      <Equation
        tex={String.raw`h = \frac{w^2}{2\,g}, \qquad t = \frac{2\,w}{g}`}
        reads={t("experiments.moon.model.jump")}
        symbols={[
          { tex: "h", meaning: s("h"), unit: "m" },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: "w", meaning: s("w"), unit: "m/s" },
          g,
        ]}
      />
      <p>{t("experiments.moon.model.jump_numbers")}</p>
      <p>{t("experiments.moon.model.suit")}</p>
    </>
  );
}

export function MoonComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.moon.computed.${key}`);
  const s = (key: string) => t(`experiments.moon.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\begin{gathered} T = \int_{-\theta_0}^{\theta_0} \frac{L\,d\theta}{v(\theta)}, \\ s = 2\,L\sin\theta_0 \end{gathered}`}
        reads={c("step")}
        symbols={[
          { tex: "T", meaning: s("T"), unit: "s" },
          { tex: "s", meaning: s("s"), unit: "m" },
          { tex: String.raw`\theta_0`, meaning: s("theta0"), unit: "°" },
          { tex: String.raw`v(\theta)`, meaning: s("vtheta"), unit: "m/s" },
          { tex: "L", meaning: s("L"), unit: "m" },
        ]}
      />
      <p>{c("drawing")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

/** The change and the limit against gravity for the walker's leg, the three
 *  worlds marked, the walker's speed across. */
export function MoonTrick({ w }: { w: Walker }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const rows = useMemo(() => {
    const count = Math.round((GRAVITY.max - GRAVITY.min) / CHART_STEP);
    return Array.from({ length: count + 1 }, (_, i) => {
      const g = GRAVITY.min + i * CHART_STEP;
      return { g, change: changeSpeedMS(g, w.leg_m), limit: limitSpeedMS(g, w.leg_m) };
    });
  }, [w.leg_m]);
  const series = [
    { key: "change", label: t("experiments.moon.chart.change"), color: hue(CHANGE_HUE) },
    { key: "limit", label: t("experiments.moon.chart.limit"), color: hue(LIMIT_HUE) },
  ];
  return (
    <>
      <p>{t("experiments.moon.sweet.pull")}</p>
      <p>{t("experiments.moon.sweet.root")}</p>
      <p>{t("experiments.moon.sweet.moon")}</p>
      <p>{t("experiments.moon.sweet.jump")}</p>
      <p>{t("experiments.moon.sweet.harness")}</p>
      <p className="text-sm text-secondary">{t("experiments.moon.chart.change_hint")}</p>
      <SeriesChart
        rows={rows}
        series={series}
        axes={[
          {
            id: "y",
            title: `${t("experiments.moon.chart.speed")} (m/s)`,
            format: (v) => formatNumber(v, 1, locale),
            includeZero: true,
          },
        ]}
        x={{
          key: "g",
          title: `${t("experiments.moon.chart.gravity")} (m/s²)`,
          format: (v) => formatNumber(v, 1, locale),
        }}
        markers={WORLD_ORDER.map((world) => ({
          key: world,
          x: WORLDS[world],
          y: changeSpeedMS(WORLDS[world], w.leg_m),
          label: t(`experiments.moon.worlds.${world}`),
          color: hue(CHANGE_HUE),
        }))}
        references={[{ key: "you", value: w.speed_m_s, label: t("experiments.moon.chart.you") }]}
      />
      <StaticLegend entries={seriesLegendEntries(series)} />
    </>
  );
}
