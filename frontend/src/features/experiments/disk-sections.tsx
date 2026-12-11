/**
 * The text below the disk exhibit's play: `DiskBuildCard`, `DiskModel`, `DiskTrick`, `DiskComputed`.
 *
 * Apart from `disk-page.tsx` since the size limits (Marcel, 2026-12-11): the page
 * holds the state and the play, `disk-views.tsx` the drawings.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { log10Value, logAxis, logX } from "@eifi1/ui-kit/chart";
import { Equation } from "@eifi1/ui-kit/math";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber, formatSig } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { CONTACT_HUE } from "./disk-views";
import { endS, figures, scaled, stopS, tiltRad, whirrRadS, type Disc } from "./simulate/disk";

/** The sliders: start tilt, degrees, and the disc's radius, cm. */
const TILT_DEG = { min: 3, max: 15 } as const;
const RADIUS_CM = { min: 2, max: 5 } as const;
const TRICK_POINTS = 240;
const TILT_HUE = 4;

export function DiskBuildCard({ disc, onBuild }: { disc: Disc; onBuild: (next: Disc) => void }) {
  const { t } = useTranslation();
  const shown = useMemo(() => figures(disc), [disc]);
  const clamp = (v: number, range: { min: number; max: number }) => Math.min(range.max, Math.max(range.min, v));
  const tiles: Tile[] = [
    { key: "mass", label: t("experiments.disk.figures.mass"), value: shown.mass_kg * 1000, digits: 1, unit: "g" },
    { key: "stop", label: t("experiments.disk.figures.stop"), value: shown.stop_s, digits: 1, unit: "s" },
    { key: "start_hz", label: t("experiments.disk.figures.start_hz"), value: shown.start_hz, digits: 1, unit: "Hz" },
    { key: "end_hz", label: t("experiments.disk.figures.end_hz"), value: shown.end_hz, digits: 1, unit: "Hz" },
    { key: "lift", label: t("experiments.disk.figures.lift"), value: shown.lift_off_s * 1000, digits: 2, unit: "ms" },
    { key: "turns", label: t("experiments.disk.figures.turns"), value: shown.turns, digits: 0 },
  ];
  return (
    <WidgetCard title={t("experiments.disk.change.title")} hint={t("experiments.disk.change.hint")}>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <SliderField
          label={t("experiments.disk.change.tilt")}
          unit="°"
          value={disc.tilt_deg}
          min={TILT_DEG.min}
          max={TILT_DEG.max}
          step={0.5}
          digits={1}
          hint={t("experiments.disk.change.tilt_hint")}
          onChange={(v) => onBuild(scaled(disc.radius_m, clamp(v, TILT_DEG)))}
        />
        <SliderField
          label={t("experiments.disk.change.radius")}
          unit="cm"
          value={disc.radius_m * 100}
          min={RADIUS_CM.min}
          max={RADIUS_CM.max}
          step={0.25}
          digits={2}
          hint={t("experiments.disk.change.radius_hint")}
          onChange={(v) => onBuild(scaled(clamp(v, RADIUS_CM) / 100, disc.tilt_deg))}
        />
      </div>
      <Figures tiles={tiles} />
    </WidgetCard>
  );
}

export function DiskModel() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.disk.symbols.${key}`);
  return (
    <>
      <p>{t("experiments.disk.model.intro")}</p>
      <Equation
        tex={String.raw`\Omega^2 = \frac{4g}{a\,\alpha}`}
        reads={t("experiments.disk.model.steady")}
        symbols={[
          { tex: String.raw`\Omega`, meaning: s("Omega"), unit: "1/s" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: "a", meaning: s("a"), unit: "m" },
          { tex: String.raw`\alpha`, meaning: s("alpha"), unit: "rad" },
        ]}
      />
      <Equation
        tex={String.raw`\Omega_M = \Omega\,(1 - \cos\alpha) \approx \frac{\Omega\,\alpha^2}{2}`}
        reads={t("experiments.disk.model.face")}
        symbols={[{ tex: String.raw`\Omega_M`, meaning: s("OmegaM"), unit: "1/s" }]}
      />
      <Equation
        tex={String.raw`E = M g a\,\alpha + \frac12\cdot\frac{M a^2}{4}\,(\Omega\,\alpha)^2 = \frac32\,M g a\,\alpha`}
        reads={t("experiments.disk.model.energy")}
        symbols={[
          { tex: "E", meaning: s("E"), unit: "J" },
          { tex: "M", meaning: s("M"), unit: "kg" },
        ]}
      />
      <Equation
        tex={String.raw`\Phi = \frac{\pi\,\mu\,g\,a^2}{\alpha^2}`}
        reads={t("experiments.disk.model.air")}
        symbols={[
          { tex: String.raw`\Phi`, meaning: s("Phi"), unit: "W" },
          { tex: String.raw`\mu`, meaning: s("mu"), unit: "Pa·s" },
        ]}
      />
      <Equation
        tex={String.raw`\alpha^3 = \alpha_0^3 - \frac{2\pi\mu a}{M}\,t, \qquad t_0 = \frac{\alpha_0^3\,M}{2\pi\mu a}`}
        reads={t("experiments.disk.model.law")}
        symbols={[
          { tex: String.raw`\alpha_0`, meaning: s("alpha0"), unit: "rad" },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: "t_0", meaning: s("t0"), unit: "s" },
        ]}
      />
      <Equation
        tex={String.raw`\Omega = \sqrt{\frac{4g}{a A}}\,(t_0 - t)^{-1/6}, \qquad A = \Bigl(\frac{2\pi\mu a}{M}\Bigr)^{1/3}`}
        reads={t("experiments.disk.model.whirr")}
        symbols={[{ tex: "A", meaning: s("A"), unit: "rad/s^(1/3)" }]}
      />
      <Equation
        tex={String.raw`\tau = \Bigl(\frac{2a}{9g}\Bigr)^{3/5}\Bigl(\frac{2\pi\mu a}{M}\Bigr)^{1/5}`}
        reads={t("experiments.disk.model.lift")}
        symbols={[{ tex: String.raw`\tau`, meaning: s("tau"), unit: "s" }]}
      />
      <p>{t("experiments.disk.model.ring")}</p>
    </>
  );
}

/** Tilt and whirr against the time left, both on logarithmic axes, from the start to the lift-off. */
function trickRows(d: Disc): Record<string, number | undefined>[] {
  const t0 = stopS(d);
  const tau = t0 - endS(d);
  const lo = Math.log10(tau);
  const hi = Math.log10(t0);
  return Array.from({ length: TRICK_POINTS + 1 }, (_, k) => {
    const left = 10 ** (lo + ((hi - lo) * k) / TRICK_POINTS);
    const tilt = tiltRad(d, Math.max(0, t0 - left));
    return {
      x: Math.log10(left),
      tilt: log10Value((tilt * 180) / Math.PI),
      hz: log10Value(whirrRadS(d.radius_m, tilt) / (2 * Math.PI)),
    };
  });
}

export function DiskTrick({ disc }: { disc: Disc }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const shown = useMemo(() => figures(disc), [disc]);
  const rows = useMemo(() => trickRows(disc), [disc]);
  return (
    <>
      <p>
        {t("experiments.disk.sweet.energy", {
          energy: formatNumber(shown.energy_j * 1000, 1, locale),
          tilt: formatNumber(disc.tilt_deg, 1, locale),
        })}
      </p>
      <p>
        {t("experiments.disk.sweet.air", {
          stop: formatNumber(shown.stop_s, 1, locale),
          second_tilt: formatNumber(shown.second_tilt_deg, 2, locale),
          second_hz: formatNumber(shown.second_hz, 1, locale),
        })}
      </p>
      <p className="text-sm text-secondary">{t("experiments.disk.trick_chart.hint")}</p>
      <SeriesChart
        rows={rows}
        series={[
          { key: "tilt", label: t("experiments.disk.trick_chart.tilt"), color: hue(TILT_HUE), axis: "tilt" },
          { key: "hz", label: t("experiments.disk.trick_chart.hz"), color: hue(CONTACT_HUE), axis: "hz", dashed: true },
        ]}
        axes={[
          logAxis({ id: "tilt", title: `${t("experiments.disk.trick_chart.tilt")} (°)`, locale }),
          logAxis({ id: "hz", title: `${t("experiments.disk.trick_chart.hz")} (Hz)`, locale, orientation: "right" }),
        ]}
        x={logX({ key: "x", title: `${t("experiments.disk.trick_chart.left")} (s)`, locale })}
        valueFormat={(v) => formatSig(10 ** v, locale, 3)}
        animationMs={0}
      />
      <p>
        {t("experiments.disk.sweet.end", {
          lift: formatNumber(shown.lift_off_s * 1000, 2, locale),
          end_hz: formatNumber(shown.end_hz, 0, locale),
          end_tilt: formatNumber(shown.end_tilt_deg, 2, locale),
          turns: formatNumber(shown.turns, 0, locale),
          face: formatNumber(shown.face_turns, 0, locale),
        })}
      </p>
      <p>{t("experiments.disk.sweet.measured")}</p>
      <p>{t("experiments.disk.sweet.time")}</p>
    </>
  );
}

export function DiskComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.disk.computed.${key}`);
  const s = (key: string) => t(`experiments.disk.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\varphi = \frac65\,\Omega_0\,t_0\,\Bigl(1 - \bigl(1 - \tfrac{t}{t_0}\bigr)^{5/6}\Bigr)`}
        reads={c("angle")}
        symbols={[
          { tex: String.raw`\varphi`, meaning: s("phi"), unit: "rad" },
          { tex: String.raw`\Omega_0`, meaning: s("Omega0"), unit: "1/s" },
        ]}
      />
      <p>{c("drawing")}</p>
      <p>{c("data")}</p>
      <p>{c("check")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}
