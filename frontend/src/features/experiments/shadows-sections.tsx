/**
 * The text below the coloured shadows' play: `ShadowsBuild` (the object, the
 * lamps' size and the object's distance), `ShadowsModel`, `ShadowsTrick`,
 * `ShadowsComputed`.
 *
 * Apart from `shadows-page.tsx` since the size limits: the page holds the
 * state and the play, `shadows-views.tsx` the drawings.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { css } from "./simulate/colour";
import { LAMP_HEIGHT_M, SHAPES, figures, light, onScreen, type Scene, type Shape } from "./simulate/shadows";
import { WALL } from "./shadows-views";

const RED_HUE = 4;
const GREEN_HUE = 0;
const BLUE_HUE = 2;
/** The lamps' size the page offers, cm across, and how near the lamps the object may come, m. */
const LAMP_CM = { min: 0, max: 20 } as const;
const GAP_M = 0.2;
/** The trick's line along the wall: every this many metres across the front view. */
const ROW_STEP_M = 0.0025;

/** The object, the lamps' size and the object's distance from the wall; the shadows' sizes. */
export function ShadowsBuild({ places, onPlaces }: { places: Scene; onPlaces: (next: Scene) => void }) {
  const { t } = useTranslation();
  const shown = figures(places);
  const nearest = Math.min(places.red.distance_m, places.green.distance_m, places.blue.distance_m);
  return (
    <WidgetCard title={t("experiments.shadows.change.title")} hint={t("experiments.shadows.change.hint")}>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <ToggleGroup
          label={t("experiments.shadows.change.shape")}
          labelPlacement="above"
          size="sm"
          value={places.shape}
          onChange={(v: Shape) => onPlaces({ ...places, shape: v })}
          options={SHAPES.map((v) => ({ value: v, label: t(`experiments.shadows.play.shapes.${v}`) }))}
        />
        <SliderField
          label={t("experiments.shadows.change.lamp")}
          unit="cm"
          value={100 * places.lamp_m}
          min={LAMP_CM.min}
          max={LAMP_CM.max}
          step={0.5}
          digits={1}
          hint={t("experiments.shadows.change.lamp_hint")}
          onChange={(v) => onPlaces({ ...places, lamp_m: Math.min(LAMP_CM.max, Math.max(LAMP_CM.min, v)) / 100 })}
        />
        <SliderField
          label={t("experiments.shadows.change.distance")}
          unit="m"
          value={places.object_distance_m}
          min={0.1}
          max={nearest - GAP_M}
          step={0.01}
          digits={2}
          hint={t("experiments.shadows.change.distance_hint")}
          onChange={(v) => onPlaces({ ...places, object_distance_m: Math.min(nearest - GAP_M, Math.max(0.1, v)) })}
        />
      </div>
      <Figures
        tiles={[
          { key: "scale", label: t("experiments.shadows.figures.scale"), value: shown.scales[1], digits: 2, unit: "×" },
          {
            key: "apart",
            label: t("experiments.shadows.figures.apart"),
            value: 100 * shown.red_to_blue_m,
            digits: 1,
            unit: "cm",
          },
          {
            key: "penumbra",
            label: t("experiments.shadows.figures.penumbra"),
            value: 1000 * shown.penumbrae_m[1],
            digits: 1,
            unit: "mm",
          },
        ]}
      />
    </WidgetCard>
  );
}

export function ShadowsModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.shadows.model.${key}`);
  const s = (key: string) => t(`experiments.shadows.symbols.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`x_S = x_L + (x_O - x_L)\,\frac{L}{L - d}`}
        reads={m("cast")}
        symbols={[
          { tex: "x_S", meaning: s("xs"), unit: "m" },
          { tex: "x_L", meaning: s("xl"), unit: "m" },
          { tex: "x_O", meaning: s("xo"), unit: "m" },
          { tex: "L", meaning: s("l"), unit: "m" },
          { tex: "d", meaning: s("d"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`p = D\,\frac{d}{L - d}`}
        reads={m("penumbra")}
        symbols={[
          { tex: "p", meaning: s("p"), unit: "m" },
          { tex: "D", meaning: s("lamp"), unit: "m" },
        ]}
      />
      <p>{m("adds")}</p>
      <Equation
        tex={String.raw`(R,\,G,\,B) = (b_R\,s_R,\; b_G\,s_G,\; b_B\,s_B)`}
        reads={m("sum")}
        symbols={[
          { tex: "R, G, B", meaning: s("rgb") },
          { tex: "b_R, b_G, b_B", meaning: s("b") },
          { tex: "s_R, s_G, s_B", meaning: s("s") },
        ]}
      />
      <Equation
        tex={String.raw`Y = 0.2126\,R + 0.7152\,G + 0.0722\,B, \qquad x = \frac{X}{X + Y + Z}, \quad y = \frac{Y}{X + Y + Z}`}
        reads={m("chart")}
        symbols={[
          { tex: "X, Y, Z", meaning: s("xyz") },
          { tex: "x, y", meaning: s("xy") },
        ]}
      />
      <Equation
        tex={String.raw`V = \begin{cases} 12.92\,C, & C \le 0.0031308 \\ 1.055\,C^{1/2.4} - 0.055, & C > 0.0031308 \end{cases}`}
        reads={m("curve")}
        symbols={[
          { tex: "C", meaning: s("c") },
          { tex: "V", meaning: s("v") },
        ]}
      />
    </>
  );
}

/** Each lamp's light along the wall at the lamps' height, across the front view: the shadows as gaps in it. */
export function ShadowsTrick({ scene }: { scene: Scene }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const rows = useMemo(() => {
    const count = Math.round((WALL.x1 - WALL.x0) / ROW_STEP_M);
    return Array.from({ length: count + 1 }, (_, k) => {
      const x = WALL.x0 + k * ROW_STEP_M;
      const [r, g, b] = light(scene, x, LAMP_HEIGHT_M);
      return { cm: 100 * x, red: 100 * r, green: 100 * g, blue: 100 * b, fill: css(onScreen([r, g, b])) };
    });
  }, [scene]);
  return (
    <>
      <p>{t("experiments.shadows.sweet.missing")}</p>
      <p>{t("experiments.shadows.sweet.bright")}</p>
      <p>{t("experiments.shadows.sweet.dim")}</p>
      <p className="text-sm text-secondary">{t("experiments.shadows.sweet.chart_hint")}</p>
      <SeriesChart
        rows={rows}
        series={[
          { key: "red", label: t("experiments.shadows.chart.red"), color: hue(RED_HUE), curve: "linear" },
          { key: "green", label: t("experiments.shadows.chart.green"), color: hue(GREEN_HUE), curve: "linear" },
          { key: "blue", label: t("experiments.shadows.chart.blue"), color: hue(BLUE_HUE), curve: "linear" },
        ]}
        axes={[
          {
            id: "y",
            title: `${t("experiments.shadows.chart.light")} (%)`,
            format: (v) => formatNumber(v, 0, locale),
            includeZero: true,
          },
        ]}
        x={{
          key: "cm",
          title: `${t("experiments.shadows.chart.along")} (cm)`,
          format: (v) => formatNumber(v, 0, locale),
        }}
        valueFormat={(v) => `${formatNumber(v, 0, locale)} %`}
        animationMs={0}
      />
      <svg
        viewBox={`0 0 ${rows.length} 12`}
        preserveAspectRatio="none"
        role="img"
        aria-label={t("experiments.shadows.chart.strip")}
        className="h-4 w-full rounded"
      >
        {rows.map((row, k) => (
          <rect key={k} x={k} y={0} width={1.05} height={12} fill={row.fill} />
        ))}
      </svg>
    </>
  );
}

export function ShadowsComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.shadows.computed.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <p>{c("colours")}</p>
      <p>{c("check")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}
