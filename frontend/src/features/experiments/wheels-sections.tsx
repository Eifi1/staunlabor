/**
 * The text below the wheels exhibit's play: `WheelsBuildCard`, `WheelsModel`, `WheelsTrick`, `WheelsComputed`.
 *
 * Apart from `wheels-page.tsx` since the size limits (Marcel, 2026-12-11): the page
 * holds the state and the play, `wheels-views.tsx` the drawings.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { bumpM, figures, pose, reachM, roadM, type Wheel } from "./simulate/wheels";
import { Equation } from "@eifi1/ui-kit/math";
import { ROAD_HUE, TRACE_HUE, WHEEL_HUE, type WheelsBuild } from "./wheels-views";

/** The wheel's size on the page, cm: up to where two triangles still clear each other. */
const INRADIUS_CM = { min: 10, max: 25 } as const;
const FLAT_HUE = 4;
const CHART_ROWS = 241;

export function WheelsBuildCard({ build, onBuild }: { build: WheelsBuild; onBuild: (next: WheelsBuild) => void }) {
  const { t } = useTranslation();
  const shown = figures(build.wheel);
  return (
    <WidgetCard title={t("experiments.wheels.change.title")} hint={t("experiments.wheels.change.hint")}>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <SliderField
          label={t("experiments.wheels.change.inradius")}
          unit="cm"
          value={build.wheel.inradius_m * 100}
          min={INRADIUS_CM.min}
          max={INRADIUS_CM.max}
          step={0.5}
          digits={1}
          hint={t("experiments.wheels.change.inradius_hint")}
          onChange={(v) =>
            onBuild({
              ...build,
              wheel: { ...build.wheel, inradius_m: Math.min(INRADIUS_CM.max, Math.max(INRADIUS_CM.min, v)) / 100 },
            })
          }
        />
      </div>
      <Figures
        tiles={[
          {
            key: "side",
            label: t("experiments.wheels.figures.side"),
            value: shown.side_m * 100,
            digits: 1,
            unit: "cm",
          },
          {
            key: "corner",
            label: t("experiments.wheels.figures.corner"),
            value: shown.corner_m * 100,
            digits: 1,
            unit: "cm",
          },
          {
            key: "bump_length",
            label: t("experiments.wheels.figures.bump_length"),
            value: shown.bump_length_m * 100,
            digits: 1,
            unit: "cm",
          },
          {
            key: "bump_height",
            label: t("experiments.wheels.figures.bump_height"),
            value: shown.bump_height_m * 100,
            digits: 1,
            unit: "cm",
          },
          { key: "arc", label: t("experiments.wheels.figures.arc"), value: shown.arc_m * 100, digits: 1, unit: "cm" },
          {
            key: "flat_bob",
            label: t("experiments.wheels.figures.flat_bob"),
            value: shown.flat_bob_m * 100,
            digits: 1,
            unit: "cm",
          },
          {
            key: "valley",
            label: t("experiments.wheels.figures.valley"),
            value: shown.valley_deg,
            digits: 0,
            unit: "°",
          },
        ]}
      />
    </WidgetCard>
  );
}

export function WheelsModel() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.wheels.symbols.${key}`);
  return (
    <>
      <p>{t("experiments.wheels.model.intro")}</p>
      <Equation
        tex={String.raw`r(\varphi) = \frac{a}{\cos\varphi}`}
        reads={t("experiments.wheels.model.reach")}
        symbols={[
          { tex: "r", meaning: s("r"), unit: "m" },
          { tex: "a", meaning: s("a"), unit: "m" },
          { tex: String.raw`\varphi`, meaning: s("phi"), unit: "°" },
        ]}
      />
      <Equation
        tex={String.raw`y(x) = -a\,\cosh\frac{x}{a}`}
        reads={t("experiments.wheels.model.road")}
        symbols={[
          { tex: "y", meaning: s("y"), unit: "m" },
          { tex: "x", meaning: s("x"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`a\,\tan\varphi = s(x) = a\,\sinh\frac{x}{a} \quad\Longrightarrow\quad \frac{a}{\cos\varphi} = a\,\cosh\frac{x}{a}`}
        reads={t("experiments.wheels.model.roll")}
        symbols={[{ tex: "s", meaning: s("s"), unit: "m" }]}
      />
      <Equation
        tex={String.raw`x_1 = a\,\operatorname{arsinh}\!\left(\tan\frac{180^\circ}{n}\right)`}
        reads={t("experiments.wheels.model.cut")}
        symbols={[
          { tex: "x_1", meaning: s("x1"), unit: "m" },
          { tex: "n", meaning: s("n") },
        ]}
      />
      <Equation
        tex={String.raw`h(x) = \sqrt{R^2 - (x - x_E)^2}, \qquad R = \frac{a}{\cos(180^\circ/n)}`}
        reads={t("experiments.wheels.model.flat")}
        symbols={[
          { tex: "h", meaning: s("h"), unit: "m" },
          { tex: "R", meaning: s("R"), unit: "m" },
          { tex: "x_E", meaning: s("xE"), unit: "m" },
        ]}
      />
    </>
  );
}

/** Over two bumps: how far the wheel reaches below its axle, the road under
 *  it, their sum (the axle on the bumps) and the axle on flat ground. */
function trickRows(wheel: Wheel): Record<string, number>[] {
  const bump = bumpM(wheel, "catenary");
  return Array.from({ length: CHART_ROWS }, (_, i) => {
    const x = (2 * bump * i) / (CHART_ROWS - 1);
    const p = pose(wheel, "catenary", x);
    return {
      x: x * 100,
      reach: reachM(wheel, p.turn_rad) * 100,
      road: roadM(wheel, "catenary", x) * 100,
      axle: p.axle_m * 100,
      flat: pose(wheel, "flat", x).axle_m * 100,
    };
  });
}

export function WheelsTrick({ wheel }: { wheel: Wheel }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const rows = useMemo(() => trickRows(wheel), [wheel]);
  const shown = useMemo(() => figures(wheel), [wheel]);
  const triangle = useMemo(() => figures({ ...wheel, sides: 3 }), [wheel]);
  const cm = (m: number) => formatNumber(m * 100, 1, locale);
  return (
    <>
      <p>
        {t("experiments.wheels.sweet.reach", {
          inradius: cm(wheel.inradius_m),
          corner: cm(shown.corner_m),
          bob: cm(shown.flat_bob_m),
        })}
      </p>
      <p>
        {t("experiments.wheels.sweet.road", {
          height: cm(shown.bump_height_m),
          length: cm(shown.bump_length_m),
          arc: cm(shown.arc_m),
        })}
      </p>
      <p className="text-sm text-secondary">{t("experiments.wheels.chart.hint")}</p>
      <SeriesChart
        rows={rows}
        series={[
          { key: "reach", label: t("experiments.wheels.chart.reach"), color: hue(WHEEL_HUE) },
          { key: "road", label: t("experiments.wheels.chart.road"), color: hue(ROAD_HUE) },
          { key: "axle", label: t("experiments.wheels.chart.axle"), color: hue(TRACE_HUE) },
          { key: "flat", label: t("experiments.wheels.chart.flat"), color: hue(FLAT_HUE), dashed: true },
        ]}
        axes={[
          {
            id: "y",
            title: `${t("experiments.wheels.chart.height")} (cm)`,
            format: (v) => formatNumber(v, 0, locale),
            includeZero: true,
          },
        ]}
        x={{
          key: "x",
          title: `${t("experiments.wheels.chart.along")} (cm)`,
          format: (v) => formatNumber(v, 0, locale),
        }}
      />
      <p>{t("experiments.wheels.sweet.same", { cut: cm(triangle.cut_m) })}</p>
    </>
  );
}

export function WheelsComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.wheels.computed.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <p>{c("drawing")}</p>
      <p>{c("check")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}
