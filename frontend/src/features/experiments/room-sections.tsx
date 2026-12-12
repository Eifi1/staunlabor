/**
 * The text below the room exhibit's play: `RoomBuild`, `RoomModel`, `RoomTrick`, `RoomComputed`.
 *
 * Apart from `room-page.tsx` since the size limits (Marcel, 2026-12-11): the page
 * holds the state and the play, `room-views.tsx` the drawings.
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
import { ADULT_HUE, type Build, CHILD_HUE, RATIO, clamp, realRoom } from "./room-views";
import { figures, makeRoom, seen } from "./simulate/room";

/** The trick's chart: points along the back wall. */
const CHART_POINTS = 81;

export function RoomBuild({ b, onBuild }: { b: Build; onBuild: (next: Build) => void }) {
  const { t } = useTranslation();
  const shown = figures(realRoom(b));
  const tiles: Tile[] = [
    { key: "far", label: t("experiments.room.figures.far"), value: shown.far_distance_m, digits: 2, unit: "m" },
    { key: "near", label: t("experiments.room.figures.near"), value: shown.near_distance_m, digits: 2, unit: "m" },
    { key: "wall", label: t("experiments.room.figures.wall"), value: shown.wall_deg, digits: 1, unit: "°" },
    { key: "floor", label: t("experiments.room.figures.floor"), value: shown.floor_deg, digits: 1, unit: "°" },
    {
      key: "far_height",
      label: t("experiments.room.figures.far_height"),
      value: shown.far_height_m,
      digits: 2,
      unit: "m",
    },
    {
      key: "near_height",
      label: t("experiments.room.figures.near_height"),
      value: shown.near_height_m,
      digits: 2,
      unit: "m",
    },
  ];
  return (
    <WidgetCard title={t("experiments.room.change.title")} hint={t("experiments.room.change.hint")}>
      <SliderField
        label={t("experiments.room.change.ratio")}
        unit="×"
        value={b.room.ratio}
        min={RATIO.min}
        max={RATIO.max}
        step={RATIO.step}
        digits={2}
        hint={t("experiments.room.change.ratio_hint")}
        onChange={(v) => {
          const room = makeRoom({ ...b.room, ratio: clamp(v, RATIO.min, RATIO.max) });
          onBuild({ ...b, room, distorted: true });
        }}
      />
      <div className="mt-4">
        <Figures tiles={tiles} />
      </div>
    </WidgetCard>
  );
}

export function RoomModel() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.room.symbols.${key}`);
  return (
    <>
      <p>{t("experiments.room.model.intro")}</p>
      <Equation
        tex={String.raw`u = \frac{f\,x}{z}, \qquad v = \frac{f\,y}{z}`}
        reads={t("experiments.room.model.projection")}
        symbols={[
          { tex: "u", meaning: s("u"), unit: "m" },
          { tex: "v", meaning: s("v"), unit: "m" },
          { tex: "f", meaning: s("f"), unit: "m" },
          { tex: "x", meaning: s("x"), unit: "m" },
          { tex: "y", meaning: s("y"), unit: "m" },
          { tex: "z", meaning: s("z"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`P' = \lambda\,P, \qquad \lambda = \frac{1}{1 + a\,x}`}
        reads={t("experiments.room.model.slide")}
        symbols={[
          { tex: "P", meaning: s("P"), unit: "m" },
          { tex: "P'", meaning: s("P_real"), unit: "m" },
          { tex: String.raw`\lambda`, meaning: s("lambda"), unit: "1" },
          { tex: "a", meaning: s("a"), unit: "1/m" },
          { tex: "x", meaning: s("x"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} a = \frac{2}{W}\,\frac{\rho - 1}{\rho + 1}, \\ \lambda_{\mathrm{far}} = \frac{\rho + 1}{2}, \quad \lambda_{\mathrm{near}} = \frac{\rho + 1}{2\rho} \end{gathered}`}
        reads={t("experiments.room.model.slant")}
        symbols={[
          { tex: "a", meaning: s("a"), unit: "1/m" },
          { tex: "W", meaning: s("W"), unit: "m" },
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "1" },
          { tex: String.raw`\lambda_{\mathrm{far}}, \lambda_{\mathrm{near}}`, meaning: s("lambda_corners"), unit: "1" },
        ]}
      />
      <Equation
        tex={String.raw`p = \frac{f\,h}{z'}, \qquad z' = \lambda\,D`}
        reads={t("experiments.room.model.picture")}
        symbols={[
          { tex: "p", meaning: s("p"), unit: "m" },
          { tex: "h", meaning: s("h"), unit: "m" },
          { tex: "z'", meaning: s("z_real"), unit: "m" },
          { tex: "D", meaning: s("D"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`h_{\mathrm{s}} = \frac{p\,D}{f} = \frac{h}{\lambda}`}
        reads={t("experiments.room.model.seems")}
        symbols={[
          { tex: String.raw`h_{\mathrm{s}}`, meaning: s("h_s"), unit: "m" },
          { tex: "p", meaning: s("p"), unit: "m" },
          { tex: "D", meaning: s("D"), unit: "m" },
          { tex: "f", meaning: s("f"), unit: "m" },
          { tex: "h", meaning: s("h"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`\frac{h_{\mathrm{s,near}}}{h_{\mathrm{s,far}}} = \frac{h_{\mathrm{near}}}{h_{\mathrm{far}}}\,\rho`}
        reads={t("experiments.room.model.ratio")}
        symbols={[
          { tex: String.raw`h_{\mathrm{s,near}}, h_{\mathrm{s,far}}`, meaning: s("h_s_corners"), unit: "m" },
          { tex: String.raw`h_{\mathrm{near}}, h_{\mathrm{far}}`, meaning: s("h_corners"), unit: "m" },
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "1" },
        ]}
      />
      <p>{t("experiments.room.model.numbers")}</p>
    </>
  );
}

/** How tall the adult and the child seem at each place along the back wall of
 *  the room as the reader distorted it, from the far corner to the near one,
 *  as the eye sees the places. */
function trickRows(b: Build): Record<string, number>[] {
  const room = b.room;
  const half = room.width_m / 2;
  return Array.from({ length: CHART_POINTS }, (_, i) => {
    const x = -half + (room.width_m * i) / (CHART_POINTS - 1);
    const adult = seen(room, { ...b.adult, along_m: x });
    const child = seen(room, { ...b.child, along_m: x });
    return { place: x + half, adult: adult.apparent_m, child: child.apparent_m };
  });
}

export function RoomTrick({ b }: { b: Build }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const rows = useMemo(() => trickRows(b), [b]);
  return (
    <>
      <p>{t("experiments.room.sweet.rule")}</p>
      <p>{t("experiments.room.sweet.broken")}</p>
      <p>{t("experiments.room.sweet.knowing")}</p>
      <p className="text-sm text-secondary">{t("experiments.room.sweet.chart_hint")}</p>
      <SeriesChart
        rows={rows}
        series={[
          { key: "adult", label: t("experiments.room.sweet.adult"), color: hue(ADULT_HUE) },
          { key: "child", label: t("experiments.room.sweet.child"), color: hue(CHILD_HUE) },
        ]}
        axes={[
          {
            id: "y",
            title: `${t("experiments.room.sweet.seems")} (m)`,
            format: (v) => formatNumber(v, 1, locale),
            includeZero: true,
          },
        ]}
        x={{
          key: "place",
          title: `${t("experiments.room.sweet.place")} (m)`,
          format: (v) => formatNumber(v, 1, locale),
        }}
        references={[{ key: "cross", axis: "x", value: b.room.width_m / 2, label: t("experiments.room.sweet.cross") }]}
      />
    </>
  );
}

export function RoomComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.room.computed.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <p>{c("drawing")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}
