/**
 * The text below the mill exhibit's play: `MillModel`, `MillTrick`, `MillComputed`.
 *
 * Apart from `mill-page.tsx` since the size limits (Marcel, 2026-12-11): the page
 * holds the state and the play, `mill-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { EXTRA_HUE, TAU, WHEEL_HUE } from "./mill-views";
import { figures, makeMill, type Mill, type Shape } from "./simulate/mill";

export const RADIUS_M = { min: 0.1, max: 1.0 } as const;
export const perMin = (rad: number) => (rad * 60) / TAU;

export function MillModel({ build }: { build: Mill | null }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string) => t(`experiments.mill.symbols.${key}`);
  const f = build ? figures(build) : null;
  return (
    <>
      <p>{t("experiments.mill.model.intro")}</p>
      <Equation
        tex={String.raw`\omega = \frac{\Omega\,R}{a}`}
        reads={t("experiments.mill.model.rolling")}
        symbols={[
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "1/s" },
          { tex: String.raw`\Omega`, meaning: s("Omega"), unit: "1/s" },
          { tex: "R", meaning: s("R"), unit: "m" },
          { tex: "a", meaning: s("a"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`L = I_s\,\omega, \qquad I_s = k\,m\,a^2`}
        reads={t("experiments.mill.model.spin")}
        symbols={[
          { tex: "L", meaning: s("L"), unit: "kg·m²/s" },
          { tex: "I_s", meaning: s("Is"), unit: "kg·m²" },
          { tex: "k", meaning: s("k") },
          { tex: "m", meaning: s("m"), unit: "kg" },
        ]}
      />
      <Equation
        tex={String.raw`M = L\,\Omega`}
        reads={t("experiments.mill.model.torque")}
        symbols={[{ tex: "M", meaning: s("M"), unit: "N·m" }]}
      />
      <Equation
        tex={String.raw`\Delta N\,R = L\,\Omega \quad\Rightarrow\quad \Delta N = \frac{I_s\,\Omega^2}{a}`}
        reads={t("experiments.mill.model.press")}
        symbols={[{ tex: String.raw`\Delta N`, meaning: s("dN"), unit: "N" }]}
      />
      <Equation
        tex={String.raw`F = m\,R\,\Omega^2`}
        reads={t("experiments.mill.model.hinge")}
        symbols={[{ tex: "F", meaning: s("F"), unit: "N" }]}
      />
      {f && build && (
        <p>
          {t("experiments.mill.model.numbers", {
            spin: formatNumber(Math.abs(perMin(f.spin_rad_s)), 0, locale),
            momentum: formatNumber(f.spin_momentum, 0, locale),
            torque: formatNumber(f.torque_n_m, 0, locale),
            track: formatNumber(build.track_m, 2, locale),
            extra: formatNumber(f.extra_n / 1000, 2, locale),
          })}
        </p>
      )}
      <p>{t("experiments.mill.model.left_out")}</p>
    </>
  );
}

/** The turn that doubles the weight against the wheel's radius, a disc's and a ring's. */
const TWICE_ROWS = Array.from({ length: 91 }, (_, j) => {
  const radius = Math.round((RADIUS_M.min + 0.01 * j) * 100) / 100;
  const at = (shape: Shape) =>
    figures(makeMill({ radius_m: radius, track_m: 1, mass_kg: 1000, shape, rpm: 0 })).twice_rpm;
  return { radius, disc: at("disc"), ring: at("ring") };
});

export function MillTrick({ build }: { build: Mill }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string) => t(`experiments.mill.symbols.${key}`);
  const share = (shape: Shape, next: Partial<Mill> = {}) => {
    const f = figures({ ...build, shape, ...next });
    return formatNumber((100 * f.extra_n) / f.weight_n, 1, locale);
  };
  const twice = (shape: Shape) => figures({ ...build, shape }).twice_rpm;
  const unit = t("experiments.mill.play.rpm_unit");
  return (
    <>
      <p>{t("experiments.mill.sweet.ratio")}</p>
      <Equation
        tex={String.raw`\frac{\Delta N}{m\,g} = \frac{k\,a\,\Omega^2}{g}`}
        reads={t("experiments.mill.sweet.formula")}
        symbols={[
          { tex: String.raw`\Delta N`, meaning: s("dN"), unit: "N" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: "k", meaning: s("k") },
        ]}
      />
      <p>
        {t("experiments.mill.sweet.numbers", {
          rpm: formatNumber(Math.abs(build.rpm), 0, locale),
          radius: formatNumber(build.radius_m, 2, locale),
          disc: share("disc"),
          ring: share("ring"),
        })}
      </p>
      <Equation
        tex={String.raw`\Omega_2 = \sqrt{\frac{g}{k\,a}}`}
        reads={t("experiments.mill.sweet.twice_formula")}
        symbols={[{ tex: String.raw`\Omega_2`, meaning: s("Omega2"), unit: "1/s" }]}
      />
      <p>
        {t("experiments.mill.sweet.twice", {
          disc: formatNumber(twice("disc"), 1, locale),
          ring: formatNumber(twice("ring"), 1, locale),
        })}
      </p>
      <p>{t("experiments.mill.sweet.magnus", { share: share("disc", { radius_m: 0.2, rpm: 100 }) })}</p>
      <p className="text-sm text-secondary">{t("experiments.mill.sweet.chart_hint")}</p>
      <SeriesChart
        rows={TWICE_ROWS}
        series={[
          { key: "disc", label: t("experiments.mill.play.shapes.disc"), color: hue(WHEEL_HUE), curve: "linear" },
          {
            key: "ring",
            label: t("experiments.mill.play.shapes.ring"),
            color: hue(EXTRA_HUE),
            dashed: true,
            curve: "linear",
          },
        ]}
        axes={[
          {
            id: "y",
            title: `${t("experiments.mill.figures.twice")} (${unit})`,
            format: (v) => formatNumber(v, 0, locale),
            includeZero: true,
          },
        ]}
        x={{
          key: "radius",
          title: `${t("experiments.mill.play.radius")} (m)`,
          format: (v) => formatNumber(v, 1, locale),
        }}
        valueFormat={(v) => formatNumber(v, 1, locale)}
        markers={[{ x: build.radius_m, y: twice(build.shape), label: t("experiments.mill.chart.now") }]}
        animationMs={0}
      />
    </>
  );
}

/** How the page computes the mill: closed forms, and the drawing's turn a frame at a time. */
export function MillComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.mill.computed.${key}`);
  const s = (key: string) => t(`experiments.mill.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\varphi' = \varphi + \Omega\,\Delta t, \qquad \psi' = \psi + \omega\,\Delta t`}
        reads={c("step")}
        symbols={[
          { tex: String.raw`\varphi`, meaning: s("phi"), unit: "rad" },
          { tex: String.raw`\psi`, meaning: s("psi"), unit: "rad" },
          { tex: String.raw`\Delta t`, meaning: s("dt"), unit: "s" },
        ]}
      />
      <p>{c("hand")}</p>
      <p>{c("check")}</p>
    </>
  );
}
