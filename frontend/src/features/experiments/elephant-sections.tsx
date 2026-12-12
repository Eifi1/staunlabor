/**
 * The text below the elephant exhibit's play: `ElephantBuild`, `ElephantModel`, `ElephantComputed`, `ElephantTrick`.
 *
 * Apart from `elephant-page.tsx` since the size limits (Marcel, 2026-12-11): the page
 * holds the state and the play.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { AlertBanner, LoadingState, StaticLegend, seriesLegendEntries, useDebounce } from "@eifi1/ui-kit";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import type { ElephantFigures, ElephantRequest } from "@/shared/types";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { axes, displacedKg, run } from "./simulate/elephant";
import { Equation } from "@eifi1/ui-kit/math";

/** How long the rise from the trunk is drawn, seconds: long enough for the bob to die away. */
const RISE_S = 8;

/** The lightest ball of a size the air does not lift on its own, in grams: a
 *  little more than the air it displaces. */
function lightest(diameterM: number): number {
  return Math.ceil(displacedKg({ diameter_m: diameterM, mass_kg: 1 }) * 1000 * 1.2) + 1;
}

export function ElephantBuild({
  exhibit,
  onChange,
}: {
  exhibit: ElephantRequest;
  onChange: (next: ElephantRequest) => void;
}) {
  const { t } = useTranslation();
  const { jet, ball } = exhibit;
  // Kept an exhibit at every step: the ball wider than the opening, heavier than its air.
  const withBall = (diameterM: number, massKg: number): ElephantRequest => {
    const diameter = Math.max(diameterM, jet.opening_m + 0.01);
    return { ...exhibit, ball: { diameter_m: diameter, mass_kg: Math.max(massKg, lightest(diameter) / 1000) } };
  };
  return (
    <WidgetCard title={t("experiments.elephant.change.title")} hint={t("experiments.elephant.change.hint")}>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <SliderField
          label={t("experiments.elephant.change.opening")}
          unit="cm"
          value={jet.opening_m * 100}
          min={4}
          max={15}
          step={0.5}
          digits={1}
          onChange={(v) => {
            const opening = v / 100;
            const next = { ...exhibit, jet: { ...jet, opening_m: opening } };
            const diameter = Math.max(ball.diameter_m, opening + 0.01);
            onChange({
              ...next,
              ball: { diameter_m: diameter, mass_kg: Math.max(ball.mass_kg, lightest(diameter) / 1000) },
            });
          }}
        />
        <SliderField
          label={t("experiments.elephant.change.diameter")}
          unit="cm"
          value={ball.diameter_m * 100}
          min={8}
          max={30}
          step={0.5}
          digits={1}
          onChange={(v) => onChange(withBall(v / 100, ball.mass_kg))}
        />
        <SliderField
          label={t("experiments.elephant.change.mass")}
          unit="g"
          value={ball.mass_kg * 1000}
          min={5}
          max={100}
          step={1}
          digits={0}
          onChange={(v) => onChange(withBall(ball.diameter_m, v / 1000))}
        />
        <SliderField
          label={t("experiments.elephant.change.coanda")}
          unit=""
          value={exhibit.coanda}
          min={0}
          max={2}
          step={0.1}
          digits={1}
          hint={t("experiments.elephant.change.coanda_hint")}
          onChange={(v) => onChange({ ...exhibit, coanda: v })}
        />
      </div>
    </WidgetCard>
  );
}

export function ElephantModel() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.elephant.symbols.${key}`);
  return (
    <>
      <p>{t("experiments.elephant.model.intro")}</p>
      <Equation
        tex={String.raw`u(r, s) = u_c(s)\, e^{-r^2/b^2}, \qquad b = \frac{D}{\sqrt2} + k\, s, \qquad u_c = \frac{U_0\, D}{\sqrt2\, b}`}
        reads={t("experiments.elephant.model.jet")}
        symbols={[
          { tex: "u", meaning: s("u"), unit: "m/s" },
          { tex: "r", meaning: s("r"), unit: "m" },
          { tex: "s", meaning: s("s"), unit: "m" },
          { tex: "b", meaning: s("b"), unit: "m" },
          { tex: "u_c", meaning: s("uc"), unit: "m/s" },
          { tex: "U_0", meaning: s("u0"), unit: "m/s" },
          { tex: "D", meaning: s("d"), unit: "m" },
          { tex: "k", meaning: s("k") },
        ]}
      />
      <Equation
        tex={String.raw`\int \rho\, u^2\, dA = \rho\, U_0^2\, \frac{\pi D^2}{4}`}
        reads={t("experiments.elephant.model.momentum")}
        symbols={[{ tex: String.raw`\rho`, meaning: s("rho"), unit: "kg/m³" }]}
      />
      <Equation
        tex={String.raw`F = \tfrac12\, \rho\, C_d \int_{\text{ball}} u^2\, dA = \tfrac12\, \rho\, C_d\, A\, \bar u^2`}
        reads={t("experiments.elephant.model.lift")}
        symbols={[
          { tex: "F", meaning: s("f"), unit: "N" },
          { tex: "C_d", meaning: s("cd") },
          { tex: "A", meaning: s("area"), unit: "m²" },
          { tex: String.raw`\bar u`, meaning: s("mean"), unit: "m/s" },
        ]}
      />
      <Equation
        tex={String.raw`\left(m - \rho\, V\right) g`}
        reads={t("experiments.elephant.model.weight")}
        symbols={[
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: "V", meaning: s("v"), unit: "m³" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
        ]}
      />
      <Equation
        tex={String.raw`F(s^*) = \left(m - \rho\, V\right) g`}
        reads={t("experiments.elephant.model.balance")}
        symbols={[]}
      />
      <Equation
        tex={String.raw`F_s = C_B\, \tfrac12\, \rho \int_{\text{ball}} u^2 \cos\varphi\; dA`}
        reads={t("experiments.elephant.model.side")}
        symbols={[
          { tex: "F_s", meaning: s("fs"), unit: "N" },
          { tex: "C_B", meaning: s("cb") },
          { tex: String.raw`\varphi`, meaning: s("phi"), unit: "rad" },
        ]}
      />
      <Equation
        tex={String.raw`F = \left(m - \rho V\right) g \cos\beta, \qquad F_s = \left(m - \rho V\right) g \sin\beta`}
        reads={t("experiments.elephant.model.tilt")}
        symbols={[{ tex: String.raw`\beta`, meaning: s("beta"), unit: "°" }]}
      />
    </>
  );
}

/** How the engine computes the ball's flight: one vector equation, four first-order ones. */
export function ElephantComputed() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.elephant.symbols.${key}`);
  return (
    <Equation
      tex={String.raw`\left(m + \tfrac12 \rho V\right) \ddot{\mathbf p} = \tfrac12\, \rho\, C_d\, A\, |\mathbf w|\, \mathbf w + F_s\, \mathbf n - \left(m - \rho V\right) g\, \hat{\mathbf y}, \qquad \mathbf w = \bar u\, \mathbf a - \dot{\mathbf p}`}
      reads={t("experiments.elephant.computed.system")}
      symbols={[
        { tex: String.raw`m + \tfrac12 \rho V`, meaning: t("experiments.elephant.computed.inertia"), unit: "kg" },
        { tex: String.raw`\mathbf p`, meaning: s("p"), unit: "m" },
        { tex: String.raw`\mathbf w`, meaning: s("w"), unit: "m/s" },
        { tex: String.raw`\mathbf a`, meaning: s("a") },
        { tex: String.raw`\mathbf n`, meaning: s("n") },
        { tex: String.raw`\hat{\mathbf y}`, meaning: s("y") },
      ]}
    />
  );
}

export function ElephantTrick({
  figures,
  exhibit,
}: {
  figures: ElephantFigures | null;
  exhibit: ElephantRequest | null;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const net = figures ? figures.weight_n - figures.buoyancy_n : 0;
  const liftRows = useMemo(
    () => (figures ? figures.lift_curve.map((p) => ({ h: p.height_m * 100, lift: p.lift_n, weight: net })) : []),
    [figures, net],
  );
  const sideRows = useMemo(
    () => (figures ? figures.side_curve.map((p) => ({ off: p.offset_m * 100, side: p.side_n })) : []),
    [figures],
  );
  const tiltRows = useMemo(
    () =>
      figures
        ? figures.tilt_curve.map((p) => ({ tilt: p.tilt_deg, sag: p.offset_m * 100, sink: p.height_m * 100 }))
        : [],
    [figures],
  );
  // The ball from the trunk, as the engine's run has it for the build on screen:
  // up, past its height, and back, the bob dying away. Once the sliders hold still.
  const settledBuild = useDebounce(exhibit, 300, { key: JSON.stringify(exhibit) });
  const riseRows = useMemo(() => {
    if (!settledBuild) return [];
    const r = run(settledBuild, [], RISE_S);
    const [[ax, ay]] = axes(0);
    return r.t.map((time, j) => ({ t: time, h: (r.x_m[j] * ax + r.y_m[j] * ay) * 100 }));
  }, [settledBuild]);
  if (!figures) return <LoadingState className="py-6" label={t("common.loading")} />;
  const n = (value: number, digits: number) => formatNumber(value, digits, locale);
  const strongest = figures.side_curve.reduce(
    (best, p) => (p.side_n > best.side_n ? p : best),
    figures.side_curve[0] ?? { offset_m: 0, side_n: 0, lift_n: 0 },
  );
  const force = `${t("experiments.elephant.chart.force")} (N)`;
  // Two lines in one plot each, so each says which is which beneath it.
  const liftSeries = [
    { key: "lift", label: t("experiments.elephant.chart.lift"), color: hue(2) },
    { key: "weight", label: t("experiments.elephant.chart.weight"), color: hue(6), dash: 1 },
  ];
  const tiltSeries = [
    { key: "sink", label: t("experiments.elephant.chart.sink"), color: hue(2) },
    { key: "sag", label: t("experiments.elephant.chart.sag"), color: hue(4), dash: 1 },
  ];
  return (
    <>
      {figures.float_height_m === null ? (
        <AlertBanner tone="info">
          {t("experiments.elephant.sweet.none", { speed: n(figures.lift_off_m_s, 1) })}
        </AlertBanner>
      ) : (
        <>
          <p>
            {t("experiments.elephant.sweet.height", {
              height: n(figures.float_height_m * 100, 0),
              bob: n(figures.bob_hz ?? 0, 1),
            })}
          </p>
          <SeriesChart
            rows={liftRows}
            series={liftSeries}
            axes={[{ id: "y", title: force, format: (v) => n(v, 2), includeZero: true }]}
            x={{ key: "h", title: `${t("experiments.elephant.chart.height")} (cm)`, format: (v) => n(v, 0) }}
          />
          <StaticLegend entries={seriesLegendEntries(liftSeries)} />
          <p>{t("experiments.elephant.sweet.middle", { offset: n(strongest.offset_m * 100, 0) })}</p>
          <SeriesChart
            rows={sideRows}
            series={[{ key: "side", label: t("experiments.elephant.chart.side"), color: hue(3) }]}
            axes={[{ id: "y", title: force, format: (v) => n(v, 2), includeZero: true }]}
            x={{ key: "off", title: `${t("experiments.elephant.chart.offset")} (cm)`, format: (v) => n(v, 0) }}
          />
          <p>{t("experiments.elephant.sweet.rise")}</p>
          <SeriesChart
            rows={riseRows}
            series={[{ key: "h", label: t("experiments.elephant.chart.height"), color: hue(2) }]}
            axes={[{ id: "y", title: `${t("experiments.elephant.chart.height")} (cm)`, format: (v) => n(v, 0) }]}
            x={{ key: "t", title: `${t("experiments.elephant.chart.time")} (s)`, format: (v) => n(v, 0) }}
          />
          {figures.tilt_limit_deg !== null && (
            <p>{t("experiments.elephant.sweet.tilt", { limit: n(figures.tilt_limit_deg, 0) })}</p>
          )}
          <SeriesChart
            rows={tiltRows}
            series={tiltSeries}
            axes={[{ id: "y", title: "cm", format: (v) => n(v, 0), includeZero: true }]}
            x={{ key: "tilt", title: `${t("experiments.elephant.chart.tilt")} (°)`, format: (v) => n(v, 0) }}
          />
          <StaticLegend entries={seriesLegendEntries(tiltSeries)} />
        </>
      )}
      <p>{t("experiments.elephant.sweet.lift_off", { speed: n(figures.lift_off_m_s, 1) })}</p>
      <p>{t("experiments.elephant.sweet.buoyancy", { share: n((100 * figures.buoyancy_n) / figures.weight_n, 0) })}</p>
      <Figures
        tiles={[
          {
            key: "height",
            label: t("experiments.elephant.figures.height"),
            value: figures.float_height_m === null ? null : figures.float_height_m * 100,
            digits: 0,
            unit: "cm",
          },
          {
            key: "lift_off",
            label: t("experiments.elephant.figures.lift_off"),
            value: figures.lift_off_m_s,
            digits: 1,
            unit: "m/s",
          },
          { key: "air", label: t("experiments.elephant.figures.air"), value: figures.air_m_s, digits: 1, unit: "m/s" },
          {
            key: "limit",
            label: t("experiments.elephant.figures.limit"),
            value: figures.tilt_limit_deg,
            digits: 0,
            unit: "°",
          },
          { key: "bob", label: t("experiments.elephant.figures.bob"), value: figures.bob_hz, digits: 2, unit: "Hz" },
          {
            key: "flow",
            label: t("experiments.elephant.figures.flow"),
            value: figures.flow_m3_s * 3600,
            digits: 0,
            unit: "m³/h",
          },
        ]}
      />
      <p className="text-caption text-muted">{t("experiments.elephant.sweet.assumed")}</p>
    </>
  );
}
