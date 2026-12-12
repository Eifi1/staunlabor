/**
 * The text below the oloid exhibit's play: `OloidBuildCard`, `OloidModel`, `OloidTrick`, `OloidComputed`.
 *
 * Apart from `oloid-page.tsx` since the size limits (Marcel, 2026-12-11): the page
 * holds the state and the play, `oloid-views.tsx` the drawings.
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
import { BODY_HUE, B_HUE, type Rolled } from "./oloid-views";
import { ROUND, figures, pose, track, type Body } from "./simulate/oloid";

/** The circles' radius on the page, cm: up to what the drawing holds. */
const RADIUS_CM = { min: 5, max: 15 } as const;
/** The trick's chart: every other node of a round. */
const CHART_EVERY = 2;

export function rolledOf(body: Body): Rolled {
  const t = track(body);
  const h = Math.PI / 2 / t.steps;
  return { track: t, nodes: t.states.map((_, k) => pose(t, k * h)), shown: figures(body, t) };
}

export function OloidBuildCard({ body, onBuild }: { body: Body; onBuild: (next: Body) => void }) {
  const { t } = useTranslation();
  const shown = useMemo(() => figures(body), [body]);
  const tiles: Tile[] = [
    { key: "area", label: t("experiments.oloid.figures.area"), value: shown.area_m2 * 1e4, digits: 1, unit: "cm²" },
    {
      key: "sphere_area",
      label: t("experiments.oloid.figures.sphere_area"),
      value: shown.sphere_area_m2 * 1e4,
      digits: 1,
      unit: "cm²",
    },
    {
      key: "volume",
      label: t("experiments.oloid.figures.volume"),
      value: shown.volume_m3 * 1e6,
      digits: 1,
      unit: "cm³",
    },
    {
      key: "line",
      label: t(
        shown.line_high_m - shown.line_low_m > 1e-9
          ? "experiments.oloid.figures.line_low"
          : "experiments.oloid.figures.line",
      ),
      value: shown.line_low_m * 100,
      digits: 1,
      unit: "cm",
    },
    { key: "low", label: t("experiments.oloid.figures.low"), value: shown.centre_low_m * 100, digits: 2, unit: "cm" },
    {
      key: "high",
      label: t("experiments.oloid.figures.high"),
      value: shown.centre_high_m * 100,
      digits: 2,
      unit: "cm",
    },
    {
      key: "advance",
      label: t("experiments.oloid.figures.advance"),
      value: shown.advance_m * 100,
      digits: 1,
      unit: "cm",
    },
  ];
  if (shown.line_high_m - shown.line_low_m > 1e-9) {
    tiles.splice(4, 0, {
      key: "line_high",
      label: t("experiments.oloid.figures.line_high"),
      value: shown.line_high_m * 100,
      digits: 1,
      unit: "cm",
    });
  }
  return (
    <WidgetCard title={t("experiments.oloid.change.title")} hint={t("experiments.oloid.change.hint")}>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <SliderField
          label={t("experiments.oloid.change.radius")}
          unit="cm"
          value={body.radius_m * 100}
          min={RADIUS_CM.min}
          max={RADIUS_CM.max}
          step={0.5}
          digits={1}
          hint={t("experiments.oloid.change.radius_hint")}
          onChange={(v) => onBuild({ ...body, radius_m: Math.min(RADIUS_CM.max, Math.max(RADIUS_CM.min, v)) / 100 })}
        />
      </div>
      <Figures tiles={tiles} />
    </WidgetCard>
  );
}

export function OloidModel() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.oloid.symbols.${key}`);
  return (
    <>
      <p>{t("experiments.oloid.model.intro")}</p>
      <Equation
        tex={String.raw`\cos t + \cos u + \frac{d}{r}\,\cos t\,\cos u = 0`}
        reads={t("experiments.oloid.model.pairs")}
        symbols={[
          { tex: "t", meaning: s("t"), unit: "rad" },
          { tex: "u", meaning: s("u"), unit: "rad" },
          { tex: "d", meaning: s("d"), unit: "m" },
          { tex: "r", meaning: s("r"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`\ell = \sqrt3\,r`}
        reads={t("experiments.oloid.model.line")}
        symbols={[{ tex: String.raw`\ell`, meaning: s("l"), unit: "m" }]}
      />
      <Equation
        tex={String.raw`A = 4\pi r^2`}
        reads={t("experiments.oloid.model.area")}
        symbols={[{ tex: "A", meaning: s("A"), unit: "m²" }]}
      />
      <Equation
        tex={String.raw`V = \tfrac23\Bigl(2E\bigl(\tfrac34\bigr) + K\bigl(\tfrac34\bigr)\Bigr)\,r^3 \approx 3.0524\,r^3`}
        reads={t("experiments.oloid.model.volume")}
        symbols={[
          { tex: "V", meaning: s("V"), unit: "m³" },
          { tex: "K, E", meaning: s("KE") },
        ]}
      />
      <Equation
        tex={String.raw`h = r\,\frac{2 + \cos t}{2\sqrt{2\,(1 + \cos t)}}, \qquad \frac{r}{\sqrt2} \le h \le \frac34\,r`}
        reads={t("experiments.oloid.model.height")}
        symbols={[{ tex: "h", meaning: s("h"), unit: "m" }]}
      />
      <Equation
        tex={String.raw`d = \sqrt2\,r: \qquad h = \frac{r}{\sqrt2}`}
        reads={t("experiments.oloid.model.two")}
        symbols={[
          { tex: "d", meaning: s("d"), unit: "m" },
          { tex: "h", meaning: s("h"), unit: "m" },
        ]}
      />
      <p>{t("experiments.oloid.model.roll")}</p>
    </>
  );
}

/** Over one round, at the same progress: the oloid's centre's height, and the two-circle roller's. */
function trickRows(oloid: Rolled, two: Rolled): Record<string, number>[] {
  return oloid.nodes
    .map((n, k) => ({
      x: (n.progress / ROUND) * 100,
      oloid: n.centre_m * 100,
      two: two.nodes[k].centre_m * 100,
    }))
    .filter((_, k) => k % CHART_EVERY === 0);
}

export function OloidTrick({ body }: { body: Body }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const oloid = useMemo(() => rolledOf({ shape: "oloid", radius_m: body.radius_m }), [body.radius_m]);
  const two = useMemo(() => rolledOf({ shape: "two_circle", radius_m: body.radius_m }), [body.radius_m]);
  const rows = useMemo(() => trickRows(oloid, two), [oloid, two]);
  const cm = (m: number, digits = 1) => formatNumber(m * 100, digits, locale);
  const o = oloid.shown;
  const w = two.shown;
  return (
    <>
      <p>
        {t("experiments.oloid.sweet.skin", {
          line: cm(o.line_low_m),
          area: formatNumber(o.area_m2 * 1e4, 1, locale),
          radius: cm(body.radius_m),
        })}
      </p>
      <p>{t("experiments.oloid.sweet.sphere")}</p>
      <p>
        {t("experiments.oloid.sweet.volume", {
          volume: formatNumber(o.volume_m3 * 1e6, 1, locale),
          sphere: formatNumber(o.sphere_volume_m3 * 1e6, 1, locale),
          share: formatNumber((o.volume_m3 / o.sphere_volume_m3) * 100, 1, locale),
        })}
      </p>
      <p>
        {t("experiments.oloid.sweet.centre", {
          low: cm(o.centre_low_m, 2),
          high: cm(o.centre_high_m, 2),
          bob: formatNumber(o.centre_bob_m * 1000, 1, locale),
        })}
      </p>
      <p className="text-sm text-secondary">{t("experiments.oloid.chart.hint")}</p>
      <SeriesChart
        rows={rows}
        series={[
          { key: "oloid", label: t("experiments.oloid.chart.oloid"), color: hue(BODY_HUE) },
          { key: "two", label: t("experiments.oloid.chart.two"), color: hue(B_HUE), dashed: true },
        ]}
        axes={[
          {
            id: "y",
            title: `${t("experiments.oloid.chart.height")} (cm)`,
            format: (v) => formatNumber(v, 2, locale),
          },
        ]}
        x={{
          key: "x",
          title: `${t("experiments.oloid.chart.progress")} (%)`,
          format: (v) => formatNumber(v, 0, locale),
        }}
      />
      <p>
        {t("experiments.oloid.sweet.two", {
          level: cm(w.centre_low_m, 2),
          area: formatNumber(w.area_m2 * 1e4, 1, locale),
          sphere: formatNumber(w.sphere_area_m2 * 1e4, 1, locale),
          low: cm(w.line_low_m),
          high: cm(w.line_high_m),
        })}
      </p>
      <p>{t("experiments.oloid.sweet.way", { advance: cm(o.advance_m), meander: cm(o.meander_m) })}</p>
    </>
  );
}

export function OloidComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.oloid.computed.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <p>{c("drawing")}</p>
      <p>{c("check")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}
