/**
 * The text below the rollers exhibit's play: `RollersBuildCard`, `RollersModel`, `RollersTrick`, `RollersComputed`.
 *
 * Apart from `rollers-page.tsx` since the size limits (Marcel, 2026-12-11): the page
 * holds the state and the play, `rollers-views.tsx` the drawings.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BOARD_HUE, TRACE_HUE } from "./rollers-views";
import { figures, pose, type Roller, type Shape } from "./simulate/rollers";
import { Equation } from "@eifi1/ui-kit/math";

/** The rollers' width on the page, cm: up to where the rear one still carries the board pushed all the way. */
const WIDTH_CM = { min: 10, max: 30 } as const;
const ROUND_HUE = 4;
const CHART_ROWS = 241;

export function RollersBuildCard({ roller, onBuild }: { roller: Roller; onBuild: (next: Roller) => void }) {
  const { t } = useTranslation();
  const shown = figures(roller);
  const tiles: Tile[] = [
    {
      key: "perimeter",
      label: t("experiments.rollers.figures.perimeter"),
      value: shown.perimeter_m * 100,
      digits: 1,
      unit: "cm",
    },
    { key: "area", label: t("experiments.rollers.figures.area"), value: shown.area_m2 * 1e4, digits: 1, unit: "cm²" },
    {
      key: "centre_bob",
      label: t("experiments.rollers.figures.centre_bob"),
      value: shown.centre_bob_m * 100,
      digits: 1,
      unit: "cm",
    },
    {
      key: "board_bob",
      label: t("experiments.rollers.figures.board_bob"),
      value: shown.board_bob_m * 100,
      digits: 1,
      unit: "cm",
    },
    {
      key: "per_turn",
      label: t("experiments.rollers.figures.per_turn"),
      value: shown.board_per_turn_m * 100,
      digits: 1,
      unit: "cm",
    },
  ];
  if (shown.corner_m !== null) {
    tiles.splice(2, 0, {
      key: "corner",
      label: t("experiments.rollers.figures.corner"),
      value: shown.corner_m * 100,
      digits: 1,
      unit: "cm",
    });
  }
  return (
    <WidgetCard title={t("experiments.rollers.change.title")} hint={t("experiments.rollers.change.hint")}>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <SliderField
          label={t("experiments.rollers.change.width")}
          unit="cm"
          value={roller.width_m * 100}
          min={WIDTH_CM.min}
          max={WIDTH_CM.max}
          step={0.5}
          digits={1}
          hint={t("experiments.rollers.change.width_hint")}
          onChange={(v) => onBuild({ ...roller, width_m: Math.min(WIDTH_CM.max, Math.max(WIDTH_CM.min, v)) / 100 })}
        />
      </div>
      <Figures tiles={tiles} />
    </WidgetCard>
  );
}

export function RollersModel() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.rollers.symbols.${key}`);
  return (
    <>
      <p>{t("experiments.rollers.model.intro")}</p>
      <Equation
        tex={String.raw`b(\theta) = h(\theta) + h(\theta + 180^\circ) = w`}
        reads={t("experiments.rollers.model.width")}
        symbols={[
          { tex: "b", meaning: s("b"), unit: "m" },
          { tex: "h", meaning: s("h"), unit: "m" },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "°" },
          { tex: "w", meaning: s("w"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`R = \frac{w}{2\cos(90^\circ/n)}, \qquad R_3 = \frac{w}{\sqrt3}`}
        reads={t("experiments.rollers.model.reuleaux")}
        symbols={[
          { tex: "R", meaning: s("R"), unit: "m" },
          { tex: "n", meaning: s("n") },
        ]}
      />
      <Equation
        tex={String.raw`w - R \;\le\; y_M \;\le\; R, \qquad \Delta y_M = 2R - w`}
        reads={t("experiments.rollers.model.centre")}
        symbols={[
          { tex: "y_M", meaning: s("yM"), unit: "m" },
          { tex: String.raw`\Delta y_M`, meaning: s("dyM"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`U = \pi\,w`}
        reads={t("experiments.rollers.model.barbier")}
        symbols={[{ tex: "U", meaning: s("U"), unit: "m" }]}
      />
      <Equation
        tex={String.raw`A_3 = \tfrac12\,\bigl(\pi - \sqrt3\bigr)\,w^2`}
        reads={t("experiments.rollers.model.area")}
        symbols={[{ tex: "A_3", meaning: s("A3"), unit: "m²" }]}
      />
      <Equation
        tex={String.raw`X = w\,\psi`}
        reads={t("experiments.rollers.model.roll")}
        symbols={[
          { tex: "X", meaning: s("X"), unit: "m" },
          { tex: String.raw`\psi`, meaning: s("psi"), unit: "rad" },
        ]}
      />
      <Equation
        tex={String.raw`h(\theta) = \frac{w}{2} + d\cos 2\theta, \qquad b(\theta) = w + 2d\cos 2\theta`}
        reads={t("experiments.rollers.model.oval")}
        symbols={[{ tex: "d", meaning: s("d"), unit: "m" }]}
      />
    </>
  );
}

/** Over one turn of the roller: the board's height on it, its centre's, and a round roller's centre. */
function trickRows(roller: Roller): Record<string, number>[] {
  const turn = 2 * Math.PI * roller.width_m;
  return Array.from({ length: CHART_ROWS }, (_, i) => {
    const push = (turn * i) / (CHART_ROWS - 1);
    const p = pose(roller, push);
    return {
      x: push * 100,
      board: p.board_m * 100,
      centre: p.centre_m * 100,
      round: (roller.width_m / 2) * 100,
    };
  });
}

export function RollersTrick({ roller }: { roller: Roller }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const rows = useMemo(() => trickRows(roller), [roller]);
  const shown = useMemo(() => figures(roller), [roller]);
  const area = (shape: Shape) => formatNumber(figures({ ...roller, shape }).area_m2 * 1e4, 1, locale);
  const cm = (m: number) => formatNumber(m * 100, 1, locale);
  const share = formatNumber(shown.centre_bob_share * 100, 1, locale);
  return (
    <>
      <p>
        {shown.constant
          ? t("experiments.rollers.sweet.width", { width: cm(roller.width_m) })
          : t("experiments.rollers.sweet.width_oval", { low: cm(shown.board_low_m), high: cm(shown.board_high_m) })}
      </p>
      <p>
        {roller.shape === "circle"
          ? t("experiments.rollers.sweet.centre_circle", { centre: cm(shown.centre_low_m) })
          : roller.shape === "oval"
            ? t("experiments.rollers.sweet.centre_oval", { low: cm(shown.centre_low_m), high: cm(shown.centre_high_m) })
            : t("experiments.rollers.sweet.centre", {
                high: cm(shown.centre_high_m),
                low: cm(shown.centre_low_m),
                bob: cm(shown.centre_bob_m),
                share,
              })}
      </p>
      <p className="text-sm text-secondary">{t("experiments.rollers.chart.hint")}</p>
      <SeriesChart
        rows={rows}
        series={[
          { key: "board", label: t("experiments.rollers.chart.board"), color: hue(BOARD_HUE) },
          { key: "centre", label: t("experiments.rollers.chart.centre"), color: hue(TRACE_HUE) },
          { key: "round", label: t("experiments.rollers.chart.round"), color: hue(ROUND_HUE), dashed: true },
        ]}
        axes={[
          {
            id: "y",
            title: `${t("experiments.rollers.chart.height")} (cm)`,
            format: (v) => formatNumber(v, 0, locale),
            includeZero: true,
          },
        ]}
        x={{
          key: "x",
          title: `${t("experiments.rollers.chart.push")} (cm)`,
          format: (v) => formatNumber(v, 0, locale),
        }}
      />
      <p>
        {t("experiments.rollers.sweet.barbier", {
          width: cm(roller.width_m),
          perimeter: cm(shown.perimeter_m),
          board: cm(shown.board_per_turn_m),
        })}
      </p>
      <p>
        {t("experiments.rollers.sweet.area", {
          triangle: area("triangle"),
          pentagon: area("pentagon"),
          circle: area("circle"),
        })}
      </p>
      <p>{t("experiments.rollers.sweet.oval", { perimeter: cm(shown.perimeter_m) })}</p>
    </>
  );
}

export function RollersComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.rollers.computed.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <p>{c("drawing")}</p>
      <p>{c("check")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}
