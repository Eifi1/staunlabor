/**
 * The text below the slot exhibit's play: `SlotBuildCard`, `SlotModel`, `SlotTrick`, `SlotComputed`.
 *
 * Apart from `slot-page.tsx` since the size limits (Marcel, 2026-12-11): the page
 * holds the state and the play, `slot-views.tsx` the drawings.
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
import { TO_DEG } from "./simulate/python";
import { roomM, throughRad, type Rod, type Slot, type SlotFigures } from "./simulate/slot";
import { ARC_HUE, GUIDE_HUE } from "./slot-views";

/** The rod's sliders on the page, cm and degrees: every rod they make has a slot inside the pane, without a fold. */
const DISTANCE_CM = { min: 5, max: 15 } as const;
const SLANT_DEG = { min: 15, max: 55 } as const;
const THICKNESS_CM = { min: 0.5, max: 3 } as const;
/** The trick's chart: rows across the rod's way through the pane, kept just inside its edges. */
const CHART_ROWS = 97;

export function SlotBuildCard({ rod, shown, onBuild }: { rod: Rod; shown: SlotFigures; onBuild: (next: Rod) => void }) {
  const { t } = useTranslation();
  const tiles: Tile[] = [
    {
      key: "semi_axis",
      label: t("experiments.slot.figures.semi_axis"),
      value: shown.semi_axis_m * 100,
      digits: 1,
      unit: "cm",
    },
    { key: "edge", label: t("experiments.slot.figures.edge"), value: shown.edge_m * 100, digits: 1, unit: "cm" },
    { key: "bend", label: t("experiments.slot.figures.bend"), value: shown.bend_m * 100, digits: 1, unit: "cm" },
    {
      key: "through",
      label: t("experiments.slot.figures.through"),
      value: 2 * shown.through_deg,
      digits: 0,
      unit: "°",
    },
    { key: "width", label: t("experiments.slot.figures.width"), value: shown.width_m * 100, digits: 1, unit: "cm" },
    {
      key: "arc_radius",
      label: t("experiments.slot.figures.arc_radius"),
      value: shown.arc_radius_m * 100,
      digits: 1,
      unit: "cm",
    },
    {
      key: "arc_room",
      label: t("experiments.slot.figures.arc_room"),
      value: shown.arc_room_m * 1000,
      digits: 1,
      unit: "mm",
      tone: shown.arc_room_m < 0 ? "danger" : undefined,
    },
  ];
  const clamp = (v: number, { min, max }: { min: number; max: number }) => Math.min(max, Math.max(min, v));
  return (
    <WidgetCard title={t("experiments.slot.change.title")} hint={t("experiments.slot.change.hint")}>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <SliderField
          label={t("experiments.slot.change.distance")}
          unit="cm"
          value={rod.distance_m * 100}
          min={DISTANCE_CM.min}
          max={DISTANCE_CM.max}
          step={0.5}
          digits={1}
          hint={t("experiments.slot.change.distance_hint")}
          onChange={(v) => onBuild({ ...rod, distance_m: clamp(v, DISTANCE_CM) / 100 })}
        />
        <SliderField
          label={t("experiments.slot.change.slant")}
          unit="°"
          value={rod.slant_deg}
          min={SLANT_DEG.min}
          max={SLANT_DEG.max}
          step={1}
          digits={0}
          hint={t("experiments.slot.change.slant_hint")}
          onChange={(v) => onBuild({ ...rod, slant_deg: clamp(v, SLANT_DEG) })}
        />
        <SliderField
          label={t("experiments.slot.change.thickness")}
          unit="cm"
          value={rod.thickness_m * 100}
          min={THICKNESS_CM.min}
          max={THICKNESS_CM.max}
          step={0.1}
          digits={1}
          hint={t("experiments.slot.change.thickness_hint")}
          onChange={(v) => onBuild({ ...rod, thickness_m: clamp(v, THICKNESS_CM) / 100 })}
        />
      </div>
      <Figures tiles={tiles} />
    </WidgetCard>
  );
}

export function SlotModel() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.slot.symbols.${key}`);
  return (
    <>
      <p>{t("experiments.slot.model.intro")}</p>
      <Equation
        tex={String.raw`\rho^2 = a^2 + z^2 \tan^2\varphi`}
        reads={t("experiments.slot.model.rod")}
        symbols={[
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "m" },
          { tex: "a", meaning: s("a"), unit: "m" },
          { tex: "z", meaning: s("z"), unit: "m" },
          { tex: String.raw`\varphi`, meaning: s("phi"), unit: "°" },
        ]}
      />
      <Equation
        tex={String.raw`\frac{x^2 + y^2}{a^2} - \frac{z^2}{c^2} = 1, \qquad c = \frac{a}{\tan\varphi}`}
        reads={t("experiments.slot.model.hyperboloid")}
        symbols={[
          { tex: "x, y", meaning: s("xy"), unit: "m" },
          { tex: "c", meaning: s("c"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`\frac{x^2}{a^2} - \frac{z^2}{c^2} = 1, \qquad x = \frac{a}{\cos\theta}, \quad z = -c\,\tan\theta`}
        reads={t("experiments.slot.model.hyperbola")}
        symbols={[
          { tex: "x", meaning: s("x"), unit: "m" },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "°" },
        ]}
      />
      <Equation
        tex={String.raw`x = \pm z \tan\varphi`}
        reads={t("experiments.slot.model.asymptotes")}
        symbols={[
          { tex: "x", meaning: s("x"), unit: "m" },
          { tex: "z", meaning: s("z"), unit: "m" },
          { tex: String.raw`\varphi`, meaning: s("phi"), unit: "°" },
        ]}
      />
      <Equation
        tex={String.raw`b_1 = r, \qquad b_2 = \frac{r}{\sin\varphi\,\cos\theta}`}
        reads={t("experiments.slot.model.section")}
        symbols={[
          { tex: "r", meaning: s("r"), unit: "m" },
          { tex: "b_1", meaning: s("b1"), unit: "m" },
          { tex: "b_2", meaning: s("b2"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`R_T = \frac{c^2}{a}, \qquad r + s < R_T`}
        reads={t("experiments.slot.model.slot")}
        symbols={[
          { tex: "R_T", meaning: s("RT"), unit: "m" },
          { tex: "s", meaning: s("s"), unit: "m" },
        ]}
      />
    </>
  );
}

/** Across the rod's way through the pane: the room each slot leaves it, mm. */
function trickRows(rod: Rod): Record<string, number | null>[] {
  const edge = throughRad(rod) * 0.999;
  return Array.from({ length: CHART_ROWS }, (_, i) => {
    const turn = -edge + (2 * edge * i) / (CHART_ROWS - 1);
    const room = (slot: Slot) => {
      const r = roomM(rod, slot, turn);
      return r === null ? null : r * 1000;
    };
    return { x: turn * TO_DEG, hyperbola: room("hyperbola"), arc: room("arc") };
  });
}

export function SlotTrick({ rod, shown }: { rod: Rod; shown: SlotFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const rows = useMemo(() => trickRows(rod), [rod]);
  const cm = (m: number) => formatNumber(m * 100, 1, locale);
  const mm = (m: number) => formatNumber(m * 1000, 1, locale);
  return (
    <>
      <p>{t("experiments.slot.sweet.straight", { waist: cm(shown.waist_m), edge: cm(shown.edge_m) })}</p>
      <p>
        {t("experiments.slot.sweet.hyperbola", {
          bend: cm(shown.bend_m),
          slant: formatNumber(shown.asymptote_deg, 0, locale),
        })}
      </p>
      <p>{t("experiments.slot.sweet.room", { room: mm(shown.hyperbola_room_m) })}</p>
      <p className="text-sm text-secondary">{t("experiments.slot.chart.hint")}</p>
      <SeriesChart
        rows={rows}
        series={[
          { key: "hyperbola", label: t("experiments.slot.chart.hyperbola"), color: hue(GUIDE_HUE) },
          { key: "arc", label: t("experiments.slot.chart.arc"), color: hue(ARC_HUE) },
        ]}
        axes={[
          {
            id: "y",
            title: `${t("experiments.slot.chart.room")} (mm)`,
            format: (v) => formatNumber(v, 0, locale),
            includeZero: true,
          },
        ]}
        x={{
          key: "x",
          title: `${t("experiments.slot.chart.turn")} (°)`,
          format: (v) => formatNumber(v, 0, locale),
        }}
      />
      <p>
        {shown.arc_room_m < 0
          ? t("experiments.slot.sweet.arc", {
              radius: cm(shown.arc_radius_m),
              height: cm(shown.arc_tight_z_m),
              depth: mm(-shown.arc_room_m),
            })
          : t("experiments.slot.sweet.arc_fits", { radius: cm(shown.arc_radius_m), room: mm(shown.arc_room_m) })}
      </p>
    </>
  );
}

export function SlotComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.slot.computed.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <p>{c("drawing")}</p>
      <p>{c("check")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}
