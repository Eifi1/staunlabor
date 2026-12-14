/**
 * The text below the hollow face's play: `MaskBuild`, `MaskModel`, `MaskTrick`, `MaskComputed`.
 *
 * Apart from `mask-page.tsx` from the first line, as every page since the size
 * limits (Marcel, 2026-12-11): the page holds the state and the play,
 * `mask-views.tsx` the drawings.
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
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BELIEVED_HUE } from "./mask-views";
import { LIGHTS, figures, gapPathArcmin, seen, type Light, type Mask } from "./simulate/mask";

/** The page's slider for the eye's distance, m. */
export const DISTANCE_M = { min: 1, max: 5 };

export const clamp = (v: number, { min, max }: { min: number; max: number }) => Math.min(max, Math.max(min, v));

/** "Change the light and the distance": the eye's distance and the lamp, and
 *  what perspective adds at the visitor's place. */
export function MaskBuild({ m, viewDeg, onBuild }: { m: Mask; viewDeg: number; onBuild: (next: Mask) => void }) {
  const { t } = useTranslation();
  const shown = figures(m);
  const now = seen(m, viewDeg);
  const tiles: Tile[] = [
    { key: "gap", label: t("experiments.mask.figures.gap"), value: now.gap_arcmin, digits: 1, unit: "′" },
    { key: "share", label: t("experiments.mask.figures.share"), value: 100 * now.gap_share, digits: 1, unit: "%" },
    { key: "width", label: t("experiments.mask.figures.width"), value: shown.width_deg, digits: 1, unit: "°" },
    { key: "widest", label: t("experiments.mask.figures.widest"), value: shown.widest_deg, digits: 1, unit: "°" },
  ];
  return (
    <WidgetCard title={t("experiments.mask.change.title")} hint={t("experiments.mask.change.hint")}>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <SliderField
          label={t("experiments.mask.change.distance")}
          unit="m"
          value={m.distance_m}
          min={DISTANCE_M.min}
          max={DISTANCE_M.max}
          step={0.1}
          digits={1}
          hint={t("experiments.mask.change.distance_hint")}
          onChange={(v) => onBuild({ ...m, distance_m: clamp(v, DISTANCE_M) })}
        />
        <ToggleGroup
          label={t("experiments.mask.change.light")}
          labelPlacement="above"
          size="sm"
          overflow="wrap"
          value={m.light}
          onChange={(light: Light) => onBuild({ ...m, light })}
          options={LIGHTS.map((v) => ({ value: v, label: t(`experiments.mask.change.lights.${v}`) }))}
        />
      </div>
      <div className="mt-4">
        <Figures tiles={tiles} />
      </div>
    </WidgetCard>
  );
}

export function MaskModel() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.mask.symbols.${key}`);
  const theta = { tex: String.raw`\theta`, meaning: s("theta"), unit: "°" };
  return (
    <>
      <p>{t("experiments.mask.model.intro")}</p>
      <Equation
        tex={String.raw`u = x\cos\theta - z\sin\theta, \qquad v = y`}
        reads={t("experiments.mask.model.parallel")}
        symbols={[
          { tex: "u, v", meaning: s("uv"), unit: "m" },
          { tex: "x, y", meaning: s("xy"), unit: "m" },
          { tex: "z", meaning: s("z"), unit: "m" },
          theta,
        ]}
      />
      <Equation
        tex={String.raw`u(-z,\ \theta) = x\cos\theta + z\sin\theta = u(z,\ -\theta)`}
        reads={t("experiments.mask.model.reversal")}
        symbols={[
          { tex: String.raw`u(-z,\ \theta)`, meaning: s("u_hollow"), unit: "m" },
          { tex: String.raw`u(z,\ -\theta)`, meaning: s("u_other"), unit: "m" },
          { tex: "x", meaning: s("x"), unit: "m" },
          { tex: "z", meaning: s("z"), unit: "m" },
          theta,
        ]}
      />
      <Equation
        tex={String.raw`\varphi = \theta - (-\theta) = 2\theta`}
        reads={t("experiments.mask.model.turn")}
        symbols={[{ tex: String.raw`\varphi`, meaning: s("phi"), unit: "°" }, theta]}
      />
      <Equation
        tex={String.raw`u = \frac{f\,(x\cos\theta - z\sin\theta)}{D - x\sin\theta - z\cos\theta}, \qquad v = \frac{f\,y}{D - x\sin\theta - z\cos\theta}`}
        reads={t("experiments.mask.model.perspective")}
        symbols={[
          { tex: "u, v", meaning: s("uv_pane"), unit: "m" },
          { tex: "f", meaning: s("f"), unit: "m" },
          { tex: "D", meaning: s("D"), unit: "m" },
          { tex: "x, y, z", meaning: s("xyz"), unit: "m" },
          theta,
        ]}
      />
      <Equation
        tex={String.raw`B = \max(0,\ \mathbf n\cdot\mathbf L), \qquad \mathbf n' = (-n_x,\ -n_y,\ n_z)`}
        reads={t("experiments.mask.model.shading")}
        symbols={[
          { tex: "B", meaning: s("B") },
          { tex: String.raw`\mathbf n`, meaning: s("n") },
          { tex: String.raw`\mathbf n'`, meaning: s("n_hollow") },
          { tex: String.raw`\mathbf L`, meaning: s("L") },
        ]}
      />
      <p>{t("experiments.mask.model.numbers")}</p>
    </>
  );
}

/** The trick: one picture for two faces, and how far perspective parts them
 *  at the visitor's place as the eye steps back. */
export function MaskTrick({ viewDeg }: { viewDeg: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const rows = useMemo(() => {
    const [distances, gaps] = gapPathArcmin(viewDeg);
    return distances.map((distance, i) => ({ distance, gap: gaps[i] }));
  }, [viewDeg]);
  return (
    <>
      <p>{t("experiments.mask.sweet.same")}</p>
      <p>{t("experiments.mask.sweet.convex")}</p>
      <p>{t("experiments.mask.sweet.light")}</p>
      <p className="text-sm text-secondary">
        {t("experiments.mask.sweet.chart_hint", { view: formatNumber(viewDeg, 0, locale) })}
      </p>
      <SeriesChart
        rows={rows}
        series={[{ key: "gap", label: t("experiments.mask.sweet.gap"), color: hue(BELIEVED_HUE) }]}
        axes={[
          {
            id: "y",
            title: `${t("experiments.mask.sweet.gap")} (′)`,
            format: (v) => formatNumber(v, 1, locale),
            includeZero: true,
          },
        ]}
        x={{
          key: "distance",
          title: `${t("experiments.mask.sweet.distance")} (m)`,
          format: (v) => formatNumber(v, 1, locale),
        }}
      />
    </>
  );
}

export function MaskComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.mask.computed.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\begin{gathered} (c, s) = \arg\min \sum_i \bigl(x_i\,c - z_i\,s - u_i\bigr)^2, \\ \varphi = \theta - \operatorname{atan2}(s, c) \end{gathered}`}
        reads={c("fit")}
        symbols={[
          { tex: "c, s", meaning: t("experiments.mask.symbols.cs") },
          { tex: String.raw`x_i, z_i`, meaning: t("experiments.mask.symbols.xz_i"), unit: "m" },
          { tex: String.raw`u_i`, meaning: t("experiments.mask.symbols.u_i"), unit: "m" },
          { tex: String.raw`\varphi`, meaning: t("experiments.mask.symbols.phi"), unit: "°" },
          { tex: String.raw`\theta`, meaning: t("experiments.mask.symbols.theta"), unit: "°" },
        ]}
      />
      <p>{c("drawing")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}
