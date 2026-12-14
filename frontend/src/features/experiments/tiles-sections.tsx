/**
 * The text below the slanting mortar lines' play: `TilesBuild`, `TilesModel`,
 * `TilesTrick`, `TilesComputed`.
 *
 * Apart from `tiles-page.tsx` from the first line, as every page since the size
 * limits (Marcel, 2026-12-11): the page holds the state and the play,
 * `tiles-views.tsx` the drawings.
 */

import { useDeferredValue, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { MORTAR_MAX, MORTAR_MIN, arcmin, offsetPathDeg, widthPathDeg, type Wall } from "./simulate/tiles";
import { LEAN_HUE } from "./tiles-views";

export const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

/** A tilt chart: degrees against one of the wall's settings, the reader's marked. */
function TiltChart({
  rows,
  xTitle,
  digits,
  now,
}: {
  rows: { x: number; tilt: number }[];
  xTitle: string;
  digits: number;
  now: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  return (
    <SeriesChart
      rows={rows}
      series={[{ key: "tilt", label: t("experiments.tiles.chart.tilt"), color: hue(LEAN_HUE) }]}
      axes={[
        {
          id: "y",
          title: `${t("experiments.tiles.chart.tilt")} (°)`,
          format: (v) => formatNumber(v, 1, locale),
          includeZero: true,
        },
      ]}
      x={{ key: "x", title: xTitle, format: (v) => formatNumber(v, digits, locale) }}
      references={[{ key: "now", axis: "x", value: now, label: t("experiments.tiles.chart.now") }]}
    />
  );
}

/** "Change the wall": the mortar's width, what it is on Gregory and Heard's
 *  wall, and the tilt against it, which turns round for wide mortar. */
export function TilesBuild({ wall, onBuild }: { wall: Wall; onBuild: (next: Wall) => void }) {
  const { t } = useTranslation();
  const late = useDeferredValue(wall);
  const rows = useMemo(() => {
    const [widths, tilts] = widthPathDeg(late.offset, late.grey);
    return widths.map((w, i) => ({ x: 100 * w, tilt: tilts[i] }));
  }, [late.offset, late.grey]);
  const tiles: Tile[] = [
    { key: "arcmin", label: t("experiments.tiles.figures.arcmin"), value: arcmin(wall.mortar), digits: 1, unit: "′" },
  ];
  return (
    <WidgetCard title={t("experiments.tiles.change.title")} hint={t("experiments.tiles.change.hint")}>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <SliderField
          label={t("experiments.tiles.change.mortar")}
          unit="%"
          value={100 * wall.mortar}
          min={100 * MORTAR_MIN}
          max={100 * MORTAR_MAX}
          step={0.5}
          digits={1}
          hint={t("experiments.tiles.change.mortar_hint")}
          onChange={(v) => onBuild({ ...wall, mortar: clamp(v / 100, MORTAR_MIN, MORTAR_MAX) })}
        />
        <Figures tiles={tiles} />
      </div>
      <div className="mt-4 space-y-2">
        <p className="text-sm text-secondary">{t("experiments.tiles.change.chart_hint")}</p>
        <TiltChart
          rows={rows}
          xTitle={`${t("experiments.tiles.change.width")} (%)`}
          digits={1}
          now={100 * wall.mortar}
        />
      </div>
    </WidgetCard>
  );
}

export function TilesModel() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.tiles.symbols.${key}`);
  const sigmas = [
    { tex: String.raw`\sigma_c`, meaning: s("sigma_c") },
    { tex: String.raw`\sigma_s`, meaning: s("sigma_s") },
  ];
  return (
    <>
      <p>{t("experiments.tiles.model.intro")}</p>
      <Equation
        tex={String.raw`K(r) = \frac{e^{-r^2/2\sigma_c^2}}{2\pi\sigma_c^2} - \frac{e^{-r^2/2\sigma_s^2}}{2\pi\sigma_s^2}, \qquad \sigma_s = 1.6\,\sigma_c`}
        reads={t("experiments.tiles.model.dog")}
        symbols={[{ tex: "K", meaning: s("K") }, { tex: "r", meaning: s("r") }, ...sigmas]}
      />
      <Equation
        tex={String.raw`F = \sum_q L_q\,\bigl(B_{\sigma_c}(x)\,B_{\sigma_c}(y) - B_{\sigma_s}(x)\,B_{\sigma_s}(y)\bigr), \qquad B_\sigma(x) = \tfrac12\Bigl(\operatorname{erf}\tfrac{b - x}{\sqrt2\,\sigma} - \operatorname{erf}\tfrac{a - x}{\sqrt2\,\sigma}\Bigr)`}
        reads={t("experiments.tiles.model.blur")}
        symbols={[
          { tex: "F", meaning: s("F") },
          { tex: "L_q", meaning: s("L") },
          { tex: "B_\\sigma", meaning: s("B") },
          { tex: "x, y", meaning: s("xy") },
          { tex: "a, b", meaning: s("ab") },
          ...sigmas,
        ]}
      />
      <Equation
        tex={String.raw`F_0 = (g - L_d)\Bigl(\operatorname{erf}\frac{w}{2\sqrt2\,\sigma_c} - \operatorname{erf}\frac{w}{2\sqrt2\,\sigma_s}\Bigr)`}
        reads={t("experiments.tiles.model.middle")}
        symbols={[
          { tex: "F_0", meaning: s("F_middle") },
          { tex: "g", meaning: s("g") },
          { tex: "L_d", meaning: s("L_d") },
          { tex: "w", meaning: s("w") },
          ...sigmas,
        ]}
      />
      <p>{t("experiments.tiles.model.pieces")}</p>
      <Equation
        tex={String.raw`\theta = \frac{3\pi\,\operatorname{Im}(\bar D\,C)}{(2w)^2}, \qquad D = \sum_k s_k A_k\,e^{i\kappa x_k}, \quad C = \sum_k s_k A_k\,y_k\,e^{i\kappa x_k}`}
        reads={t("experiments.tiles.model.lean")}
        symbols={[
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "rad" },
          { tex: "D, C", meaning: s("DC") },
          { tex: "s_k", meaning: s("s_k") },
          { tex: "A_k", meaning: s("A_k") },
          { tex: "x_k, y_k", meaning: s("xy_k") },
          { tex: String.raw`\kappa`, meaning: s("kappa") },
          { tex: "w", meaning: s("w") },
        ]}
      />
      <p>{t("experiments.tiles.model.numbers")}</p>
    </>
  );
}

/** The trick: the pieces only grey mortar makes, and the tilt against the
 *  offset, from stripes to a chessboard, for the reader's grey and width. */
export function TilesTrick({ wall }: { wall: Wall }) {
  const { t } = useTranslation();
  const late = useDeferredValue(wall);
  const rows = useMemo(() => {
    const [offsets, tilts] = offsetPathDeg(late.grey, late.mortar);
    return offsets.map((x, i) => ({ x, tilt: tilts[i] }));
  }, [late.grey, late.mortar]);
  return (
    <>
      <p>{t("experiments.tiles.sweet.cords")}</p>
      <p>{t("experiments.tiles.sweet.grey")}</p>
      <p>{t("experiments.tiles.sweet.offset")}</p>
      <p className="text-sm text-secondary">{t("experiments.tiles.sweet.chart_hint")}</p>
      <TiltChart rows={rows} xTitle={t("experiments.tiles.sweet.offset_axis")} digits={2} now={wall.offset} />
    </>
  );
}

export function TilesComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.tiles.computed.${key}`);
  const s = (key: string) => t(`experiments.tiles.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\operatorname{erf} x = \frac{2}{\sqrt\pi}\,e^{-x^2}\sum_{n=0}^{\infty}\frac{2^n\,x^{2n+1}}{1\cdot3\cdots(2n+1)}`}
        reads={c("series")}
        symbols={[
          { tex: "x", meaning: s("x_erf") },
          { tex: "n", meaning: s("n") },
        ]}
      />
      <p>{c("grid")}</p>
      <Equation
        tex={String.raw`\theta \approx \Delta x\cdot w`}
        reads={c("even")}
        symbols={[
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "rad" },
          { tex: String.raw`\Delta x`, meaning: s("dx") },
          { tex: "w", meaning: s("w") },
        ]}
      />
      <p>{c("left_out")}</p>
    </>
  );
}
