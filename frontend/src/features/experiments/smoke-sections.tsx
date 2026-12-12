/**
 * The text below the smoke exhibit's play: `SmokeBuild`, `SmokeModel`, `SmokeComputed`, `SmokeTrick`.
 *
 * Apart from `smoke-page.tsx` since the size limits (Marcel, 2026-12-11): the page
 * holds the state and the play.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { AlertBanner, LoadingState, StaticLegend, seriesLegendEntries } from "@eifi1/ui-kit";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import type { SmokeExhibitRequest, SmokeFigures } from "@/shared/types";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { Equation } from "@eifi1/ui-kit/math";

export function SmokeBuild({
  exhibit,
  onChange,
}: {
  exhibit: SmokeExhibitRequest;
  onChange: (next: SmokeExhibitRequest) => void;
}) {
  const { t } = useTranslation();
  const { drum, room } = exhibit;
  // Kept a drum at every step: the hole inside the ring, the ring inside the drum.
  const withDrum = (next: Partial<SmokeExhibitRequest["drum"]>) => {
    const d = { ...drum, ...next };
    const ring = Math.min(Math.max(d.ring_m, d.hole_m + 0.02), d.diameter_m - 0.1);
    const hole = Math.min(d.hole_m, ring - 0.02);
    onChange({
      ...exhibit,
      drum: { ...d, ring_m: ring, hole_m: hole, stroke_m: Math.min(d.stroke_m, d.depth_m - 0.01) },
    });
  };
  return (
    <WidgetCard title={t("experiments.smoke.change.title")} hint={t("experiments.smoke.change.hint")}>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <SliderField
          label={t("experiments.smoke.change.diameter")}
          unit="m"
          value={drum.diameter_m}
          min={0.8}
          max={3}
          step={0.05}
          digits={2}
          onChange={(v) => withDrum({ diameter_m: v })}
        />
        <SliderField
          label={t("experiments.smoke.change.hole")}
          unit="cm"
          value={drum.hole_m * 100}
          min={8}
          max={50}
          step={1}
          digits={0}
          onChange={(v) => withDrum({ hole_m: v / 100, ring_m: Math.max(drum.ring_m, v / 100 + 0.1) })}
        />
        <SliderField
          label={t("experiments.smoke.change.ring")}
          unit="cm"
          value={drum.ring_m * 100}
          min={10}
          max={70}
          step={1}
          digits={0}
          onChange={(v) => withDrum({ ring_m: v / 100 })}
        />
        <SliderField
          label={t("experiments.smoke.change.stroke")}
          unit="cm"
          value={drum.stroke_m * 100}
          min={2}
          max={15}
          step={0.5}
          digits={1}
          onChange={(v) => withDrum({ stroke_m: v / 100 })}
        />
        <SliderField
          label={t("experiments.smoke.change.tension")}
          unit="N/m"
          value={drum.tension_n_m}
          min={0}
          max={600}
          step={10}
          digits={0}
          hint={t("experiments.smoke.change.tension_hint")}
          onChange={(v) => withDrum({ tension_n_m: v })}
        />
        <SliderField
          label={t("experiments.smoke.change.draught")}
          unit="m/s"
          value={room.draught_m_s}
          min={0}
          max={1.5}
          step={0.05}
          digits={2}
          hint={t("experiments.smoke.change.draught_hint")}
          onChange={(v) => onChange({ ...exhibit, room: { ...room, draught_m_s: v } })}
        />
        <SliderField
          label={t("experiments.smoke.change.turbulent")}
          unit=""
          value={room.turbulent_reynolds}
          min={2e4}
          max={1e6}
          step={1000}
          digits={0}
          log
          hint={t("experiments.smoke.change.turbulent_hint")}
          onChange={(v) => onChange({ ...exhibit, room: { ...room, turbulent_reynolds: v } })}
        />
      </div>
    </WidgetCard>
  );
}

export function SmokeModel() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.smoke.symbols.${key}`);
  return (
    <>
      <p>{t("experiments.smoke.model.intro")}</p>
      <Equation
        tex={String.raw`V = A_{\text{eff}}\, x, \qquad A_{\text{eff}} = 2\pi\left(\frac{R^2 - a^2}{4\ln(R/a)} - \frac{a^2}{2}\right) + \pi\left(a^2 - r_h^2\right)`}
        reads={t("experiments.smoke.model.area")}
        symbols={[
          { tex: "V", meaning: s("v"), unit: "m³" },
          { tex: "x", meaning: s("x"), unit: "m" },
          { tex: String.raw`A_{\text{eff}}`, meaning: s("aeff"), unit: "m²" },
          { tex: "R", meaning: s("rbig"), unit: "m" },
          { tex: "a", meaning: s("a"), unit: "m" },
          { tex: "r_h", meaning: s("rh"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`u = \left(\frac{A_{\text{eff}}}{A_h} + 1\right) \dot x`}
        reads={t("experiments.smoke.model.jet")}
        symbols={[
          { tex: "u", meaning: s("u"), unit: "m/s" },
          { tex: "A_h", meaning: s("ah"), unit: "m²" },
        ]}
      />
      <Equation
        tex={String.raw`\Gamma = \tfrac12 \int \left(u^2 - \dot x^2\right) dt`}
        reads={t("experiments.smoke.model.circulation")}
        symbols={[
          { tex: String.raw`\Gamma`, meaning: s("gamma"), unit: "m²/s" },
          { tex: "t", meaning: s("t"), unit: "s" },
        ]}
      />
      <Equation
        tex={String.raw`L = \int u\, dt \;\le\; 4\, D`}
        reads={t("experiments.smoke.model.formation")}
        symbols={[
          { tex: "L", meaning: s("l"), unit: "m" },
          { tex: "D", meaning: s("d"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`U = \frac{\Gamma}{4\pi R_r}\left(\ln\frac{8 R_r}{a_c} - \frac14\right)`}
        reads={t("experiments.smoke.model.speed")}
        symbols={[
          { tex: "U", meaning: s("uring"), unit: "m/s" },
          { tex: "R_r", meaning: s("rring"), unit: "m" },
          { tex: "a_c", meaning: s("core"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`Re = \frac{\Gamma}{\nu}`}
        reads={t("experiments.smoke.model.reynolds")}
        symbols={[
          { tex: "Re", meaning: s("re") },
          { tex: String.raw`\nu`, meaning: s("nu"), unit: "m²/s" },
        ]}
      />
      <Equation
        tex={String.raw`F = k\, x + \tfrac12\, \rho\, u^2 A_{\text{eff}}, \qquad k = \frac{2\pi T}{\ln(R/a)}`}
        reads={t("experiments.smoke.model.hand")}
        symbols={[
          { tex: "F", meaning: s("f"), unit: "N" },
          { tex: "k", meaning: s("k"), unit: "N/m" },
          { tex: "T", meaning: s("tension"), unit: "N/m" },
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "kg/m³" },
        ]}
      />
    </>
  );
}

/** How the engine computes the ring's flight: two first-order equations. */
export function SmokeComputed() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.smoke.symbols.${key}`);
  return (
    <Equation
      tex={String.raw`\frac{dz}{dt} = U(t, R_r), \qquad \frac{dR_r}{dt} = \alpha\, U \;\;(\text{turbulent}), \qquad a_c^2 = a_0^2 + 4\,\nu\, t \;\;(\text{laminar})`}
      reads={t("experiments.smoke.computed.system")}
      symbols={[
        { tex: "z", meaning: s("z"), unit: "m" },
        { tex: String.raw`\alpha`, meaning: s("alpha") },
        { tex: "a_0", meaning: t("experiments.smoke.computed.a0"), unit: "m" },
      ]}
    />
  );
}

export function SmokeTrick({
  figures,
  exhibit,
}: {
  figures: SmokeFigures | null;
  exhibit: SmokeExhibitRequest | null;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const rows = useMemo(
    () =>
      figures
        ? figures.presses.map((p) => ({
            d: p.duration_s,
            re: p.reynolds / 1000,
            threshold: (exhibit?.room.turbulent_reynolds ?? 0) / 1000,
            speed: p.speed_m_s,
            draught: exhibit?.room.draught_m_s ?? 0,
            force: p.peak_force_n,
          }))
        : [],
    [figures, exhibit],
  );
  if (!figures) return <LoadingState className="py-6" label={t("common.loading")} />;
  const n = (value: number, digits: number) => formatNumber(value, digits, locale);
  const nearest = (target: number) =>
    figures.presses.reduce((best, p) =>
      Math.abs(Math.log(p.duration_s / target)) < Math.abs(Math.log(best.duration_s / target)) ? p : best,
    );
  // Each curve beside the threshold it crosses: where they meet is the window's end.
  const reSeries = [
    { key: "re", label: t("experiments.smoke.chart.reynolds"), color: hue(4) },
    { key: "threshold", label: t("experiments.smoke.chart.threshold"), color: hue(6), dash: 1 },
  ];
  const speedSeries = [
    { key: "speed", label: t("experiments.smoke.chart.speed"), color: hue(2) },
    { key: "draught", label: t("experiments.smoke.chart.draught"), color: hue(6), dash: 1 },
  ];
  const x = {
    key: "d" as const,
    title: `${t("experiments.smoke.chart.duration")} (s)`,
    format: (v: number) => n(v, 1),
  };
  return (
    <>
      <SmokeWindow figures={figures} n={n} />
      <p>{t("experiments.smoke.sweet.fast")}</p>
      <SeriesChart
        rows={rows}
        series={reSeries}
        axes={[
          {
            id: "y",
            title: `${t("experiments.smoke.chart.reynolds")} (×1000)`,
            format: (v) => n(v, 0),
            includeZero: true,
          },
        ]}
        x={x}
      />
      <StaticLegend entries={seriesLegendEntries(reSeries)} />
      <p>{t("experiments.smoke.sweet.slow")}</p>
      <SeriesChart
        rows={rows}
        series={speedSeries}
        axes={[
          { id: "y", title: `${t("experiments.smoke.chart.speed")} (m/s)`, format: (v) => n(v, 1), includeZero: true },
        ]}
        x={x}
      />
      <StaticLegend entries={seriesLegendEntries(speedSeries)} />
      <p>{t("experiments.smoke.sweet.both")}</p>
      <p>
        {t("experiments.smoke.sweet.force", {
          fast: n(nearest(0.1).peak_force_n, 0),
          slow: n(nearest(2).peak_force_n, 0),
        })}
      </p>
      <SeriesChart
        rows={rows}
        series={[{ key: "force", label: t("experiments.smoke.chart.force"), color: hue(6) }]}
        axes={[
          { id: "y", title: `${t("experiments.smoke.chart.force")} (N)`, format: (v) => n(v, 0), includeZero: true },
        ]}
        x={x}
      />
      <Figures
        tiles={[
          {
            key: "fastest",
            label: t("experiments.smoke.figures.fastest"),
            value: figures.fastest_s,
            digits: 2,
            unit: "s",
          },
          { key: "best", label: t("experiments.smoke.figures.best"), value: figures.best_s, digits: 2, unit: "s" },
          {
            key: "slowest",
            label: t("experiments.smoke.figures.slowest"),
            value: figures.slowest_s,
            digits: 2,
            unit: "s",
          },
          {
            key: "ratio",
            label: t("experiments.smoke.figures.ratio"),
            value: figures.area_ratio,
            digits: 1,
            unit: "×",
          },
          { key: "stroke", label: t("experiments.smoke.figures.stroke"), value: figures.stroke_ratio, digits: 1 },
        ]}
      />
      <p className="text-caption text-muted">{t("experiments.smoke.sweet.assumed")}</p>
    </>
  );
}

/** The window a full press makes a ring in: both ends, one end open (a draught
 *  of a few cm/s carries nothing off, a high threshold lets every jab through),
 *  both open, or none. */
function SmokeWindow({ figures, n }: { figures: SmokeFigures; n: (v: number, digits: number) => string }) {
  const { t } = useTranslation();
  if (figures.fastest_s !== null && figures.slowest_s !== null && figures.best_s !== null)
    return (
      <p>
        {t("experiments.smoke.sweet.window", {
          fastest: n(figures.fastest_s, 2),
          slowest: n(figures.slowest_s, 1),
          best: n(figures.best_s, 1),
        })}
      </p>
    );
  if (figures.open_slow && figures.fastest_s !== null)
    return <p>{t("experiments.smoke.sweet.open_slow", { fastest: n(figures.fastest_s, 2) })}</p>;
  if (figures.open_fast && figures.slowest_s !== null)
    return <p>{t("experiments.smoke.sweet.open_fast", { slowest: n(figures.slowest_s, 1) })}</p>;
  if (figures.open_fast && figures.open_slow) return <p>{t("experiments.smoke.sweet.open_both")}</p>;
  return <AlertBanner tone="info">{t("experiments.smoke.sweet.none")}</AlertBanner>;
}
