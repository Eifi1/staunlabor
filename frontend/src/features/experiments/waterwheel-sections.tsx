/**
 * The text below the waterwheel exhibit's play: `WaterwheelModel`, `WaterwheelTrick`, `WaterwheelComputed`.
 *
 * Apart from `waterwheel-page.tsx` since the size limits (Marcel, 2026-12-11): the page
 * holds the state and the play, `waterwheel-views.tsx` the drawings.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { LoadingState } from "@eifi1/ui-kit";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { steadyX, type Behaviour, type WaterWheel, type WheelTurns } from "./simulate/waterwheel";
import { Equation } from "@eifi1/ui-kit/math";
import { RPM, WHEEL_HUE } from "./waterwheel-views";

export function WaterwheelModel() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.waterwheel.symbols.${key}`);
  return (
    <>
      <p>{t("experiments.waterwheel.model.intro")}</p>
      <Equation
        tex={String.raw`\dot A = \Omega B - K A, \quad \dot B = -\Omega A + q - K B, \quad I\dot\Omega = -\nu\Omega + \pi g r A`}
        reads={t("experiments.waterwheel.model.wheel")}
        symbols={[
          { tex: "A, B", meaning: s("ab"), unit: "kg/rad" },
          { tex: String.raw`\Omega`, meaning: s("omega"), unit: "1/s" },
          { tex: "K", meaning: s("k"), unit: "1/s" },
          { tex: "q", meaning: s("q"), unit: "kg/(rad·s)" },
          { tex: String.raw`\nu`, meaning: s("nu"), unit: "N·m·s" },
          { tex: "I", meaning: s("i"), unit: "kg·m²" },
          { tex: "r", meaning: s("r"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`\dot x = \sigma(y - x), \quad \dot y = x(\rho - z) - y, \quad \dot z = x y - z`}
        reads={t("experiments.waterwheel.model.lorenz")}
        symbols={[
          { tex: "x", meaning: s("x") },
          { tex: "y, z", meaning: s("yz") },
          { tex: String.raw`\sigma = \frac{\nu}{K I}`, meaning: s("sigma") },
          { tex: String.raw`\rho = \frac{\pi g r q}{\nu K^2}`, meaning: s("rho") },
        ]}
      />
      <Equation
        tex={String.raw`\rho_H = \frac{\sigma(\sigma + 4)}{\sigma - 2}`}
        reads={t("experiments.waterwheel.model.hopf")}
        symbols={[]}
      />
    </>
  );
}

export function WaterwheelTrick({
  w,
  shown,
  kind,
}: {
  w: WaterWheel | null;
  shown: WheelTurns | null;
  kind: Behaviour | null;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const runs = useMemo(
    () =>
      shown && {
        rows: shown.t.flatMap((time, i) => (i % 2 === 0 ? [{ t: time, rate: shown.rate_rad_s[i] * RPM }] : [])),
        reversals: shown.reversals_s.length,
      },
    [shown],
  );
  if (!w || !runs || !kind) return <LoadingState className="py-6" label={t("common.loading")} />;
  const steady = steadyX(w);
  return (
    <>
      <p>{t("experiments.waterwheel.sweet.lorenz")}</p>
      <SeriesChart
        rows={runs.rows}
        series={[{ key: "rate", label: t("experiments.waterwheel.play.rate"), color: hue(WHEEL_HUE) }]}
        axes={[
          {
            id: "y",
            title: `${t("experiments.waterwheel.play.rate")} (${t("experiments.waterwheel.play.rpm")})`,
            format: (v) => formatNumber(v, 0, locale),
          },
        ]}
        x={{
          key: "t",
          title: `${t("experiments.waterwheel.chart.time")} (s)`,
          format: (v) => formatNumber(v, 0, locale),
        }}
      />
      <p>
        {kind === "steady"
          ? t("experiments.waterwheel.sweet.steady", {
              rpm: formatNumber((steady ?? 0) * w.leak_per_s * RPM, 1, locale),
            })
          : t(`experiments.waterwheel.sweet.${kind}`, { reversals: runs.reversals })}
      </p>
    </>
  );
}

export function WaterwheelComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.waterwheel.computed.${key}`);
  return (
    <Equation
      tex={String.raw`\tau = K t, \quad x = \frac{\Omega}{K}, \quad y = c A, \quad z = \rho - c B, \quad c = \frac{\pi g r}{\nu K}`}
      reads={c("system")}
      symbols={[{ tex: String.raw`\tau`, meaning: c("tau") }]}
    />
  );
}
