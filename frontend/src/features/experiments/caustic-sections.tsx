/**
 * The text below the caustic exhibit's play: `CausticBuild`, `CausticModel`, `CausticTrick`, `CausticComputed`.
 *
 * Apart from `caustic-page.tsx` since the size limits (Marcel, 2026-12-11): the page
 * holds the state and the play.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { SliderField } from "@/shared/ui/slider-field";
import { WidgetCard } from "@/shared/ui/widget";
import { LAMP_FARTHEST, LAMP_NEAREST, crossing, meets, type Caustic } from "./simulate/caustic";
import { Equation } from "@eifi1/ui-kit/math";

const SUN_HUE = 4;
const LAMP_HUE = 1;
/** The trick's chart: rays from the middle to this far off it, in the radius. */
const TRICK_OFFSET = 0.7;
const CHART_POINTS = 71;
/** The change card's chart: the lamp from the rim to this far, in the radius. */
const FARTHEST_SHOWN = 10;

export function CausticBuild({ setup, onSetup }: { setup: Caustic; onSetup: (next: Caustic) => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const sun = meets({ ...setup, light: "sun", reflections: 1 })[0];
  const rows = useMemo(
    () =>
      Array.from({ length: (FARTHEST_SHOWN - 1) * 10 + 1 }, (_, k) => {
        const distance = 1 + k / 10;
        return { distance, lamp: meets({ light: "lamp", from_deg: 0, distance, reflections: 1 })[0], sun };
      }),
    [sun],
  );
  return (
    <WidgetCard title={t("experiments.caustic.change.title")} hint={t("experiments.caustic.change.hint")}>
      <SliderField
        label={t("experiments.caustic.change.distance")}
        unit="R"
        value={setup.distance}
        min={LAMP_NEAREST}
        max={FARTHEST_SHOWN}
        step={0.05}
        digits={2}
        hint={t("experiments.caustic.change.distance_hint")}
        onChange={(v) =>
          onSetup({ ...setup, light: "lamp", distance: Math.min(LAMP_FARTHEST, Math.max(LAMP_NEAREST, v)) })
        }
      />
      <p className="text-sm text-secondary">{t("experiments.caustic.change.chart_hint")}</p>
      <SeriesChart
        rows={rows}
        series={[
          { key: "lamp", label: t("experiments.caustic.change.chart.lamp"), color: hue(LAMP_HUE) },
          { key: "sun", label: t("experiments.caustic.change.chart.sun"), color: hue(SUN_HUE) },
        ]}
        axes={[
          {
            id: "y",
            title: `${t("experiments.caustic.change.chart.meet")} (R)`,
            format: (v) => formatNumber(v, 2, locale),
            includeZero: true,
          },
        ]}
        x={{
          key: "distance",
          title: `${t("experiments.caustic.change.chart.distance")} (R)`,
          format: (v) => formatNumber(v, 0, locale),
        }}
      />
    </WidgetCard>
  );
}

export function CausticModel() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.caustic.symbols.${key}`);
  return (
    <>
      <p>{t("experiments.caustic.model.intro")}</p>
      <Equation
        tex={String.raw`\vec r = \vec d - 2\,(\vec d\cdot\vec n)\,\vec n`}
        reads={t("experiments.caustic.model.reflect")}
        symbols={[
          { tex: String.raw`\vec d`, meaning: s("d"), unit: "1" },
          { tex: String.raw`\vec r`, meaning: s("r_out"), unit: "1" },
          { tex: String.raw`\vec n`, meaning: s("n"), unit: "1" },
        ]}
      />
      <p>{t("experiments.caustic.model.cross")}</p>
      <Equation
        tex={String.raw`\frac{1}{s} + \frac{1}{s'} = \frac{2}{R\cos\theta}`}
        reads={t("experiments.caustic.model.touch")}
        symbols={[
          { tex: "s", meaning: s("s"), unit: "m" },
          { tex: "s'", meaning: s("s_touch"), unit: "m" },
          { tex: "R", meaning: s("R"), unit: "m" },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "°" },
        ]}
      />
      <Equation
        tex={String.raw`s' = \frac{R}{2}\,\cos\theta`}
        reads={t("experiments.caustic.model.sun")}
        symbols={[{ tex: "s'", meaning: s("s_touch"), unit: "m" }]}
      />
      <Equation
        tex={String.raw`x = \frac{R}{4}\,(3\cos\varphi - \cos 3\varphi), \qquad y = \frac{R}{4}\,(3\sin\varphi - \sin 3\varphi)`}
        reads={t("experiments.caustic.model.nephroid")}
        symbols={[
          { tex: "x, y", meaning: s("xy"), unit: "m" },
          { tex: String.raw`\varphi`, meaning: s("phi"), unit: "°" },
        ]}
      />
      <Equation
        tex={String.raw`s' = \frac{2R}{3}\,\cos\theta, \qquad r = \frac{2R}{3}\,(1 + \cos\psi)`}
        reads={t("experiments.caustic.model.lamp")}
        symbols={[
          { tex: "r", meaning: s("r"), unit: "m" },
          { tex: String.raw`\psi`, meaning: s("psi"), unit: "°" },
        ]}
      />
      <p>{t("experiments.caustic.model.twice")}</p>
    </>
  );
}

export function CausticTrick() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const rows = useMemo(() => {
    const sun: Caustic = { light: "sun", from_deg: 180, distance: 1, reflections: 1 };
    const lamp: Caustic = { ...sun, light: "lamp" };
    return Array.from({ length: CHART_POINTS }, (_, k) => {
      const b = (TRICK_OFFSET * k) / (CHART_POINTS - 1);
      return { b: b * 100, sun: crossing(sun, Math.asin(b)), lamp: crossing(lamp, Math.asin(b)) };
    });
  }, []);
  return (
    <>
      <p>{t("experiments.caustic.sweet.near")}</p>
      <p>{t("experiments.caustic.sweet.arcs")}</p>
      <p>{t("experiments.caustic.sweet.lamp")}</p>
      <p className="text-sm text-secondary">{t("experiments.caustic.sweet.chart_hint")}</p>
      <SeriesChart
        rows={rows}
        series={[
          { key: "sun", label: t("experiments.caustic.sweet.chart.sun"), color: hue(SUN_HUE) },
          { key: "lamp", label: t("experiments.caustic.sweet.chart.lamp"), color: hue(LAMP_HUE) },
        ]}
        axes={[
          {
            id: "y",
            title: `${t("experiments.caustic.sweet.chart.crossing")} (R)`,
            format: (v) => formatNumber(v, 2, locale),
            includeZero: true,
          },
        ]}
        x={{
          key: "b",
          title: `${t("experiments.caustic.sweet.chart.offset")} (%)`,
          format: (v) => formatNumber(v, 0, locale),
        }}
      />
    </>
  );
}

export function CausticComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.caustic.computed.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <p>{c("curve")}</p>
      <p>{c("check")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}
