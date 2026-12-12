/**
 * The text below the buckling exhibit's play: `BucklingBuild`, `BucklingModel`, `BucklingComputed`, `BucklingTrick`.
 *
 * Apart from `buckling-page.tsx` since the size limits (Marcel, 2026-12-11): the page
 * holds the state and the play, `buckling-views.tsx` the drawings.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { RULER_HUE } from "./buckling-views";
import { type Held } from "./held";
import { ENDS, MOST_RATIO, criticalKg, figures, posture, type Ends, type Ruler } from "./simulate/buckling";
import { G } from "./simulate/constants";
import { Equation } from "@eifi1/ui-kit/math";

/** The slider's end: the first of these round numbers (times a power of ten)
 *  at or past 1.6 times the critical load, so the critical load stands at 50
 *  to 63 % of the track and the ruler can bend far past it. */
const ROUND = [1, 1.2, 1.5, 1.6, 2, 2.5, 3, 3.5, 4, 5, 6, 7, 8, 10];
const REACH = 1.6;
/** The trick's chart: loads from nothing to the slider's end. */
const CHART_STEPS = 100;
const LEFT_HUE = 3;
const STRAIGHT_HUE = 4;

/** The load slider's end, kg, for a ruler held one way. */
export function topKg(ruler: Ruler, ends: Ends): number {
  const critical = criticalKg(ruler, ends);
  const want = REACH * critical;
  const decade = 10 ** Math.floor(Math.log10(want));
  const round = ROUND.find((r) => r * decade >= want * (1 - 1e-12)) ?? 10;
  return Math.min(round * decade, MOST_RATIO * critical);
}

/** Change the exhibit: the ruler's size; the steel stays. */
export function BucklingBuild({
  ruler,
  held,
  onChange,
}: {
  ruler: Ruler;
  held: Held;
  onChange: (ruler: Ruler) => void;
}) {
  const { t } = useTranslation();
  const f = figures(ruler);
  return (
    <WidgetCard title={t("experiments.buckling.change.title")} hint={t("experiments.buckling.change.hint")}>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <SliderField
          label={t("experiments.buckling.change.length")}
          unit="cm"
          value={ruler.length_m * 100}
          min={10}
          max={50}
          step={1}
          digits={0}
          hint={t("experiments.buckling.change.length_hint")}
          onChange={(cm) => onChange({ ...ruler, length_m: Math.round(cm) / 100 })}
        />
        <SliderField
          label={t("experiments.buckling.change.width")}
          unit="mm"
          value={ruler.width_m * 1000}
          min={10}
          max={40}
          step={1}
          digits={0}
          hint={t("experiments.buckling.change.width_hint")}
          onChange={(mm) => onChange({ ...ruler, width_m: Math.round(mm) / 1000 })}
        />
        <SliderField
          label={t("experiments.buckling.change.thickness")}
          unit="mm"
          value={ruler.thickness_m * 1000}
          min={0.3}
          max={2}
          step={0.1}
          digits={1}
          hint={t("experiments.buckling.change.thickness_hint")}
          onChange={(mm) => onChange({ ...ruler, thickness_m: Math.round(mm * 10) / 10000 })}
        />
      </div>
      <Figures
        tiles={[
          {
            key: "moment",
            label: t("experiments.buckling.change.moment"),
            value: f.second_moment_m4 * 1e12,
            digits: 2,
            unit: "mm⁴",
          },
          {
            key: "stiffness",
            label: t("experiments.buckling.change.stiffness"),
            value: f.stiffness_n_m2,
            digits: 3,
            unit: "N·m²",
          },
          ...ENDS.map((e, i) => ({
            key: e,
            label: t(`experiments.buckling.ends.${e}`),
            value: f.critical_kg[i] * 1000,
            digits: 0,
            unit: "g",
            held: !held.shown,
          })),
        ]}
      />
    </WidgetCard>
  );
}

export function BucklingModel() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.buckling.symbols.${key}`);
  return (
    <>
      <p>{t("experiments.buckling.model.intro")}</p>
      <p>{t("experiments.buckling.model.balance")}</p>
      <Equation
        tex={String.raw`P_\text{cr} = \frac{\pi^2 E I}{(K L)^2}`}
        reads={t("experiments.buckling.model.euler")}
        symbols={[
          { tex: String.raw`P_\text{cr}`, meaning: s("p_cr"), unit: "N" },
          { tex: "E", meaning: s("e"), unit: "Pa" },
          { tex: "I", meaning: s("i"), unit: "m⁴" },
          { tex: "K", meaning: s("k_factor"), unit: "1" },
          { tex: "L", meaning: s("l"), unit: "m" },
        ]}
      />
      <p>{t("experiments.buckling.model.factor")}</p>
      <Equation
        tex={String.raw`I = \frac{b\,h^3}{12}`}
        reads={t("experiments.buckling.model.moment")}
        symbols={[
          { tex: "b", meaning: s("b"), unit: "m" },
          { tex: "h", meaning: s("h"), unit: "m" },
        ]}
      />
      <p>{t("experiments.buckling.model.beyond")}</p>
      <Equation
        tex={String.raw`\frac{P}{P_\text{cr}} = \left(\frac{2\,K(k)}{\pi}\right)^2, \qquad k = \sin\frac{\alpha}{2}`}
        reads={t("experiments.buckling.model.elastica")}
        symbols={[
          { tex: "P", meaning: s("p"), unit: "N" },
          { tex: "K(k)", meaning: s("k_integral"), unit: "1" },
          { tex: "k", meaning: s("k_modulus"), unit: "1" },
          { tex: String.raw`\alpha`, meaning: s("alpha"), unit: "°" },
        ]}
      />
    </>
  );
}

export function BucklingComputed() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.buckling.symbols.${key}`);
  return (
    <>
      <p>{t("experiments.buckling.computed.system")}</p>
      <Equation
        tex={String.raw`E I\,\frac{d^4 w}{dx^4} + P\,\frac{d^2 w}{dx^2} = 0`}
        reads={t("experiments.buckling.computed.beam")}
        symbols={[
          { tex: "w", meaning: s("w"), unit: "m" },
          { tex: "x", meaning: s("x"), unit: "m" },
          { tex: "EI", meaning: s("ei"), unit: "N·m²" },
          { tex: "P", meaning: s("p"), unit: "N" },
        ]}
      />
      <p>{t("experiments.buckling.computed.grid")}</p>
      <Equation
        tex={String.raw`A\,\mathbf{w} = P\,B\,\mathbf{w}`}
        reads={t("experiments.buckling.computed.matrix")}
        symbols={[
          { tex: String.raw`\mathbf{w}`, meaning: s("w_nodes"), unit: "m" },
          { tex: "A", meaning: s("a_matrix"), unit: "N·m" },
          { tex: "B", meaning: s("b_matrix"), unit: "1/m" },
          { tex: "P", meaning: s("p"), unit: "N" },
        ]}
      />
      <p>{t("experiments.buckling.computed.gap")}</p>
      <p>{t("experiments.buckling.computed.elastica")}</p>
      <p>{t("experiments.buckling.computed.left_out")}</p>
    </>
  );
}

export function BucklingTrick({ ruler, ends }: { ruler: Ruler; ends: Ends }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const top = topKg(ruler, ends);
  const critical = criticalKg(ruler, ends);
  const rows = useMemo(
    () =>
      Array.from({ length: CHART_STEPS + 1 }, (_, i) => {
        const kg = (top * i) / CHART_STEPS;
        const out = posture(ruler, ends, kg * G).sideways_m * 100;
        return { g: kg * 1000, right: out, left: -out, straight: 0 };
      }),
    [ruler, ends, top],
  );
  return (
    <>
      <p>{t("experiments.buckling.sweet.straight")}</p>
      <p>{t("experiments.buckling.sweet.far")}</p>
      <p className="text-sm text-secondary">{t("experiments.buckling.sweet.chart_hint")}</p>
      <SeriesChart
        rows={rows}
        series={[
          { key: "right", label: t("experiments.buckling.sweet.right"), color: hue(RULER_HUE) },
          { key: "left", label: t("experiments.buckling.sweet.left"), color: hue(LEFT_HUE) },
          {
            key: "straight",
            label: t("experiments.buckling.sweet.straight_line"),
            color: hue(STRAIGHT_HUE),
            dashed: true,
          },
        ]}
        axes={[
          {
            id: "y",
            title: `${t("experiments.buckling.sweet.sideways")} (cm)`,
            format: (v) => formatNumber(v, 0, locale),
          },
        ]}
        references={[{ axis: "x", value: critical * 1000, label: t("experiments.buckling.play.mark") }]}
        x={{
          key: "g",
          title: `${t("experiments.buckling.play.load")} (g)`,
          format: (v) => formatNumber(v, 0, locale),
        }}
      />
      <p>{t("experiments.buckling.sweet.stiff")}</p>
    </>
  );
}
