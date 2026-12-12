/**
 * The text below the mirage exhibit's play: `MirageBuild`, `MirageModel`, `MirageTrick`, `MirageComputed`.
 *
 * Apart from `mirage-page.tsx` since the size limits (Marcel, 2026-12-11): the page
 * holds the state and the play, `mirage-views.tsx` the drawings.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { placed } from "./mirage-views";
import {
  SECOND,
  coinPoints,
  heightM,
  holeRimY,
  imageOf,
  mirrorImageY,
  rimM,
  type Coin,
  type Mirage,
} from "./simulate/mirage";
import { Equation } from "@eifi1/ui-kit/math";

/** The lift's slider, in the focal length; the chart's points over it. */
export const LIFT_MOST = 0.5;
const CHART_POINTS = 41;
const FIRST_HUE = 0;
const MIRROR_HUE = 3;
const SECOND_HUE = 1;

export function MirageBuild({
  mirage: m,
  coin,
  onMirage,
  onCoin,
}: {
  mirage: Mirage;
  coin: Coin;
  onMirage: (next: Mirage) => void;
  onCoin: (next: Coin) => void;
}) {
  const { t } = useTranslation();
  const f = m.focal_m;
  const paraxial = mirrorImageY(m, coinPoints(m, coin)[1][1]);
  return (
    <WidgetCard title={t("experiments.mirage.change.title")} hint={t("experiments.mirage.change.hint")}>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <SliderField
          label={t("experiments.mirage.change.hole")}
          unit="cm"
          value={m.hole_m * 100}
          min={Math.ceil(100 * f) / 10}
          max={Math.floor(1500 * f) / 10}
          step={0.1}
          digits={1}
          hint={t("experiments.mirage.change.hole_hint")}
          onChange={(v) => onMirage({ ...m, hole_m: Math.min(1.5 * f, Math.max(0.1 * f, v / 100)) })}
        />
        <SliderField
          label={t("experiments.mirage.change.width")}
          unit="mm"
          value={coin.width_m * 1000}
          min={5}
          max={Math.floor(500 * f)}
          step={0.5}
          digits={1}
          hint={t("experiments.mirage.change.width_hint")}
          onChange={(v) => {
            const width = Math.min(f / 2, Math.max(0.005, v / 1000));
            onCoin(placed(m, { ...coin, width_m: width }, coin.x_m));
          }}
        />
        <SliderField
          label={t("experiments.mirage.change.stand")}
          unit="cm"
          value={coin.raised_m * 100}
          min={0}
          max={Math.floor(50 * f * 10) / 10}
          step={0.1}
          digits={1}
          hint={t("experiments.mirage.change.stand_hint")}
          onChange={(v) => onCoin({ ...coin, raised_m: Math.min(f / 2, Math.max(0, v / 100)) })}
        />
      </div>
      <Figures
        tiles={[
          {
            key: "width",
            label: t("experiments.mirage.figures.width"),
            value: 2 * rimM(m) * 100,
            digits: 1,
            unit: "cm",
          },
          {
            key: "height",
            label: t("experiments.mirage.figures.height"),
            value: heightM(m) * 100,
            digits: 2,
            unit: "cm",
          },
          {
            key: "mirror",
            label: t("experiments.mirage.figures.mirror"),
            value: paraxial === null ? null : (paraxial - holeRimY(m)) * 1000,
            digits: 1,
            unit: "mm",
          },
        ]}
      />
    </WidgetCard>
  );
}

export function MirageModel() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.mirage.symbols.${key}`);
  return (
    <>
      <p>{t("experiments.mirage.model.intro")}</p>
      <Equation
        tex={String.raw`y = \frac{x^2}{4f}, \qquad y = d - \frac{x^2}{4f}, \qquad d = f`}
        reads={t("experiments.mirage.model.mirrors")}
        symbols={[
          { tex: "x", meaning: s("x"), unit: "m" },
          { tex: "y", meaning: s("y"), unit: "m" },
          { tex: "f", meaning: s("f"), unit: "m" },
          { tex: "d", meaning: s("d"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`f = \frac{c^2}{16\,h}`}
        reads={t("experiments.mirage.model.chord")}
        symbols={[
          { tex: "c", meaning: s("c"), unit: "m" },
          { tex: "h", meaning: s("h"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`\vec u\,' = \vec u - 2\,(\vec u\cdot\vec n)\,\vec n`}
        reads={t("experiments.mirage.model.reflection")}
        symbols={[
          { tex: String.raw`\vec u`, meaning: s("u"), unit: "1" },
          { tex: String.raw`\vec u\,'`, meaning: s("u_out"), unit: "1" },
          { tex: String.raw`\vec n`, meaning: s("n"), unit: "1" },
        ]}
      />
      <Equation
        tex={String.raw`\frac{1}{s} + \frac{1}{s'} = \frac{1}{f}`}
        reads={t("experiments.mirage.model.mirror_equation")}
        symbols={[
          { tex: "s", meaning: s("s"), unit: "m" },
          { tex: "s'", meaning: s("s_image"), unit: "m" },
        ]}
      />
    </>
  );
}

/** The image's height over the hole's edge as the upper mirror rises: traced, by the mirror equation, and the second image. */
export function MirageTrick({ mirage: m, coin }: { mirage: Mirage; coin: Coin }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { focal_m: focal, hole_m: hole } = m;
  const { width_m: width, raised_m: raised } = coin;
  const rows = useMemo(
    () =>
      Array.from({ length: CHART_POINTS }, (_, k) => {
        const lifted: Mirage = { focal_m: focal, hole_m: hole, lift_m: (LIFT_MOST * focal * k) / (CHART_POINTS - 1) };
        const middle = coinPoints(lifted, { x_m: 0, width_m: width, raised_m: raised })[1];
        const rim = holeRimY(lifted);
        const first = imageOf(lifted, ...middle);
        const second = imageOf(lifted, ...middle, SECOND);
        const paraxial = mirrorImageY(lifted, middle[1]);
        return {
          lift: lifted.lift_m * 100,
          first: first ? (first.y - rim) * 1000 : null,
          mirror: paraxial === null ? null : (paraxial - rim) * 1000,
          second: second ? (second.y - rim) * 1000 : null,
        };
      }),
    [focal, hole, width, raised],
  );
  return (
    <>
      <p>{t("experiments.mirage.sweet.focus")}</p>
      <p>{t("experiments.mirage.sweet.distance")}</p>
      <p className="text-sm text-secondary">{t("experiments.mirage.chart.hint")}</p>
      <SeriesChart
        rows={rows}
        series={[
          { key: "first", label: t("experiments.mirage.chart.first"), color: hue(FIRST_HUE) },
          { key: "mirror", label: t("experiments.mirage.chart.mirror"), color: hue(MIRROR_HUE), dashed: true },
          { key: "second", label: t("experiments.mirage.chart.second"), color: hue(SECOND_HUE) },
        ]}
        axes={[
          {
            id: "y",
            title: `${t("experiments.mirage.chart.above")} (mm)`,
            format: (v) => formatNumber(v, 0, locale),
            includeZero: true,
          },
        ]}
        x={{
          key: "lift",
          title: `${t("experiments.mirage.chart.lift")} (cm)`,
          format: (v) => formatNumber(v, 1, locale),
        }}
      />
    </>
  );
}

export function MirageComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.mirage.computed.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <p>{c("image")}</p>
      <p>{c("check")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}
