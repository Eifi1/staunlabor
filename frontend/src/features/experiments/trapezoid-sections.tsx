/**
 * The text below the trapezoid exhibit's play: `TrapezoidBuild`, `TrapezoidModel`, `TrapezoidTrick`, `TrapezoidComputed`.
 *
 * Apart from `trapezoid-page.tsx` since the size limits (Marcel, 2026-12-11): the page
 * holds the state and the play, `trapezoid-views.tsx` the drawings.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { radians } from "./simulate/python";
import { figures, picture, type Trapezoid } from "./simulate/trapezoid";
import { TALL_HUE } from "./trapezoid-views";

/** The page's sliders. */
const TAPER = { min: 0.3, max: 1.0 };
const DISTANCE_M = { min: 0.5, max: 4.0 };
/** The trick's chart: points round one turn. */
const TURN_POINTS = 360;

export const clamp = (v: number, { min, max }: { min: number; max: number }) => Math.min(max, Math.max(min, v));

export function TrapezoidBuild({ w, onBuild }: { w: Trapezoid; onBuild: (next: Trapezoid) => void }) {
  const { t } = useTranslation();
  const shown = figures(w);
  const tiles: Tile[] = [
    {
      key: "limit",
      label: t("experiments.trapezoid.figures.limit"),
      value: shown.turning_distance_m,
      digits: 2,
      unit: "m",
    },
    {
      key: "slant",
      label: t("experiments.trapezoid.figures.slant"),
      value: shown.square_on_deg,
      digits: 1,
      unit: "°",
    },
    { key: "period", label: t("experiments.trapezoid.figures.period"), value: shown.period_s, digits: 1, unit: "s" },
  ];
  return (
    <WidgetCard title={t("experiments.trapezoid.change.title")} hint={t("experiments.trapezoid.change.hint")}>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <SliderField
          label={t("experiments.trapezoid.change.taper")}
          unit=""
          value={w.taper}
          min={TAPER.min}
          max={TAPER.max}
          step={0.05}
          digits={2}
          hint={t("experiments.trapezoid.change.taper_hint")}
          onChange={(v) => onBuild({ ...w, taper: clamp(v, TAPER) })}
        />
        <SliderField
          label={t("experiments.trapezoid.change.distance")}
          unit="m"
          value={w.distance_m}
          min={DISTANCE_M.min}
          max={DISTANCE_M.max}
          step={0.05}
          digits={2}
          hint={t("experiments.trapezoid.change.distance_hint")}
          onChange={(v) => onBuild({ ...w, distance_m: clamp(v, DISTANCE_M) })}
        />
      </div>
      <div className="mt-4">
        <Figures tiles={tiles} />
      </div>
    </WidgetCard>
  );
}

export function TrapezoidModel() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.trapezoid.symbols.${key}`);
  return (
    <>
      <p>{t("experiments.trapezoid.model.intro")}</p>
      <Equation
        tex={String.raw`y = \frac{f\,h}{z}, \qquad u = \frac{f\,x}{z}`}
        reads={t("experiments.trapezoid.model.projection")}
        symbols={[
          { tex: "y", meaning: s("y"), unit: "m" },
          { tex: "u", meaning: s("u"), unit: "m" },
          { tex: "f", meaning: s("f"), unit: "m" },
          { tex: "h", meaning: s("h"), unit: "m" },
          { tex: "x", meaning: s("x"), unit: "m" },
          { tex: "z", meaning: s("z"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} z_{1,2} = D \mp \frac{w}{2}\cos\alpha, \\ x_{1,2} = \pm\frac{w}{2}\sin\alpha \end{gathered}`}
        reads={t("experiments.trapezoid.model.ends")}
        symbols={[
          { tex: String.raw`z_1, z_2`, meaning: s("z12"), unit: "m" },
          { tex: String.raw`x_1, x_2`, meaning: s("x12"), unit: "m" },
          { tex: "D", meaning: s("D"), unit: "m" },
          { tex: "w", meaning: s("w"), unit: "m" },
          { tex: String.raw`\alpha`, meaning: s("alpha"), unit: "°" },
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} z' = \frac{f\,H}{y}, \\ \tan\beta = \frac{\sin\alpha}{\cos\alpha + D/D_0} \end{gathered}`}
        reads={t("experiments.trapezoid.model.rectangle")}
        symbols={[
          { tex: "z'", meaning: s("z_believed"), unit: "m" },
          { tex: "H", meaning: s("H"), unit: "m" },
          { tex: "y", meaning: s("y"), unit: "m" },
          { tex: String.raw`\beta`, meaning: s("beta"), unit: "°" },
          { tex: String.raw`\alpha`, meaning: s("alpha"), unit: "°" },
          { tex: "D", meaning: s("D"), unit: "m" },
          { tex: "D_0", meaning: s("D0"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`D_0 = \frac{w}{2}\,\frac{h_1 + h_2}{h_1 - h_2}`}
        reads={t("experiments.trapezoid.model.limit")}
        symbols={[
          { tex: "D_0", meaning: s("D0"), unit: "m" },
          { tex: "w", meaning: s("w"), unit: "m" },
          { tex: "h_1", meaning: s("h1"), unit: "m" },
          { tex: "h_2", meaning: s("h2"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} \sin\beta_{\max} = \frac{D_0}{D}, \\ \cos\alpha_{\mathrm{u}} = -\frac{D_0}{D} \end{gathered}`}
        reads={t("experiments.trapezoid.model.swing")}
        symbols={[
          { tex: String.raw`\beta_{\max}`, meaning: s("beta_max"), unit: "°" },
          { tex: String.raw`\alpha_{\mathrm{u}}`, meaning: s("alpha_u"), unit: "°" },
          { tex: "D_0", meaning: s("D0"), unit: "m" },
          { tex: "D", meaning: s("D"), unit: "m" },
        ]}
      />
      <p>{t("experiments.trapezoid.model.numbers")}</p>
    </>
  );
}

/** How much taller the tall end appears than the short end over a turn, for
 *  the reader's window and for a rectangle as wide, as tall and as far. */
function ratioRows(w: Trapezoid): Record<string, number>[] {
  const rectangle = { ...w, taper: 1 };
  return Array.from({ length: TURN_POINTS + 1 }, (_, i) => {
    const turn = (360 * i) / TURN_POINTS;
    const a = picture(w, radians(turn));
    const b = picture(rectangle, radians(turn));
    return { turn, window: a.tall_h / a.short_h, rectangle: b.tall_h / b.short_h };
  });
}

export function TrapezoidTrick({ w }: { w: Trapezoid }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const rows = useMemo(() => ratioRows(w), [w]);
  return (
    <>
      <p>{t("experiments.trapezoid.sweet.rule")}</p>
      <p>{t("experiments.trapezoid.sweet.never")}</p>
      <p>{t("experiments.trapezoid.sweet.near")}</p>
      <p className="text-sm text-secondary">{t("experiments.trapezoid.sweet.chart_hint")}</p>
      <SeriesChart
        rows={rows}
        series={[
          { key: "window", label: t("experiments.trapezoid.sweet.window"), color: hue(TALL_HUE) },
          { key: "rectangle", label: t("experiments.trapezoid.sweet.rectangle"), color: hue(1), dashed: true },
        ]}
        axes={[
          {
            id: "y",
            title: t("experiments.trapezoid.sweet.ratio"),
            format: (v) => formatNumber(v, 1, locale),
            includeZero: true,
          },
        ]}
        x={{
          key: "turn",
          title: `${t("experiments.trapezoid.chart.turn")} (°)`,
          format: (v) => formatNumber(v, 0, locale),
        }}
        references={[{ key: "equal", value: 1, label: t("experiments.trapezoid.sweet.equal") }]}
      />
    </>
  );
}

export function TrapezoidComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.trapezoid.computed.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <p>{c("drawing")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}
