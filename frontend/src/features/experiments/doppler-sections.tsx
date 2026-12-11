/**
 * The text below the doppler exhibit's play: `DopplerBuild`, `DopplerModel`, `DopplerTrick`, `DopplerComputed`.
 *
 * Apart from `doppler-page.tsx` since the size limits (Marcel, 2026-12-11): the page
 * holds the state and the play, `doppler-views.tsx` the drawings.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { MOST_DISTANCE_M } from "./doppler-views";
import { figures, heard, type Pass } from "./simulate/doppler";
import { Equation } from "@eifi1/ui-kit/math";

/** The trick's three listeners, m from the road. */
const TRICK_DISTANCES = [5, 20, 80];
const TRICK_HUES = [4, 0, 2];

export function DopplerBuild({ pass, onPass }: { pass: Pass; onPass: (next: Pass) => void }) {
  const { t } = useTranslation();
  const shown = figures(pass);
  return (
    <WidgetCard title={t("experiments.doppler.change.title")} hint={t("experiments.doppler.change.hint")}>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <SliderField
          label={t("experiments.doppler.change.distance")}
          unit="m"
          value={pass.distance_m}
          min={0}
          max={MOST_DISTANCE_M}
          step={1}
          digits={0}
          hint={t("experiments.doppler.change.distance_hint")}
          onChange={(v) => onPass({ ...pass, distance_m: Math.min(MOST_DISTANCE_M, Math.max(0, v)) })}
        />
      </div>
      <Figures
        tiles={[
          {
            key: "approach",
            label: shown.approach_reversed
              ? t("experiments.doppler.figures.approach_reversed")
              : t("experiments.doppler.figures.approach"),
            value: shown.approach_hz,
            digits: 1,
            unit: "Hz",
          },
          {
            key: "recede",
            label: t("experiments.doppler.figures.recede"),
            value: shown.recede_hz,
            digits: 1,
            unit: "Hz",
          },
          { key: "cents", label: t("experiments.doppler.figures.cents"), value: shown.cents, digits: 0, unit: "ct" },
          {
            key: "own_m",
            label: t("experiments.doppler.figures.own_m"),
            value: shown.own_pitch_m,
            digits: 1,
            unit: "m",
          },
          { key: "cone", label: t("experiments.doppler.figures.cone"), value: shown.cone_deg, digits: 1, unit: "°" },
          { key: "boom", label: t("experiments.doppler.figures.boom"), value: shown.boom_s, digits: 3, unit: "s" },
        ]}
      />
    </WidgetCard>
  );
}

export function DopplerModel() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.doppler.symbols.${key}`);
  const f = { tex: "f", meaning: s("f"), unit: "Hz" };
  const c = { tex: "c", meaning: s("c"), unit: "m/s" };
  const v = { tex: "v", meaning: s("v"), unit: "m/s" };
  return (
    <>
      <p>{t("experiments.doppler.model.intro")}</p>
      <Equation
        tex={String.raw`f' = f\,\frac{c}{c - v\cos\theta}`}
        reads={t("experiments.doppler.model.pitch")}
        symbols={[
          { tex: "f'", meaning: s("f_heard"), unit: "Hz" },
          f,
          c,
          v,
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "°" },
        ]}
      />
      <Equation
        tex={String.raw`f_+ = f\,\frac{c}{c - v}, \qquad f_- = f\,\frac{c}{c + v}`}
        reads={t("experiments.doppler.model.far")}
        symbols={[
          { tex: "f_+", meaning: s("f_coming"), unit: "Hz" },
          { tex: "f_-", meaning: s("f_going"), unit: "Hz" },
        ]}
      />
      <Equation
        tex={String.raw`t = \tau + \frac{\sqrt{(v\tau)^2 + d^2}}{c}`}
        reads={t("experiments.doppler.model.arrival")}
        symbols={[
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: String.raw`\tau`, meaning: s("tau"), unit: "s" },
          { tex: "d", meaning: s("d"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`\sin\alpha = \frac{c}{v} = \frac{1}{M}`}
        reads={t("experiments.doppler.model.cone")}
        symbols={[
          { tex: String.raw`\alpha`, meaning: s("alpha"), unit: "°" },
          { tex: "M", meaning: s("M"), unit: "1" },
        ]}
      />
    </>
  );
}

export function DopplerTrick({ start }: { start: Pass }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const rows = useMemo(
    () =>
      Array.from({ length: 241 }, (_, k) => {
        const s = -6 + (12 * k) / 240;
        const row: Record<string, number> = { s };
        TRICK_DISTANCES.forEach((d) => {
          row[`d${d}`] = heard({ ...start, distance_m: d }, s)[0].hz;
        });
        return row;
      }),
    [start],
  );
  return (
    <>
      <p>{t("experiments.doppler.sweet.later")}</p>
      <p>{t("experiments.doppler.sweet.near")}</p>
      <p>{t("experiments.doppler.sweet.cone")}</p>
      <p className="text-sm text-secondary">{t("experiments.doppler.chart.hint")}</p>
      <SeriesChart
        rows={rows}
        series={TRICK_DISTANCES.map((d, i) => ({
          key: `d${d}`,
          label: `${formatNumber(d, 0, locale)} m`,
          color: hue(TRICK_HUES[i]),
        }))}
        axes={[
          { id: "y", title: `${t("experiments.doppler.chart.pitch")} (Hz)`, format: (v) => formatNumber(v, 0, locale) },
        ]}
        x={{ key: "s", title: `${t("experiments.doppler.chart.time")} (s)`, format: (v) => formatNumber(v, 0, locale) }}
      />
    </>
  );
}

export function DopplerComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.doppler.computed.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <p>{c("check")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}
