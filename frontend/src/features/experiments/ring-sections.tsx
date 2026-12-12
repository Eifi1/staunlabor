/**
 * The text below the ring exhibit's play: `RingBuild`, `RingModel`, `RingComputed`, `RingTrick`.
 *
 * Apart from `ring-page.tsx` since the size limits (Marcel, 2026-12-11): the page
 * holds the state and the play, `ring-views.tsx` the drawings.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { StaticLegend, seriesLegendEntries } from "@eifi1/ui-kit";
import { logAxis } from "@eifi1/ui-kit/chart";
import { Equation } from "@eifi1/ui-kit/math";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { HUE, KINDS, type Kind } from "./ring-views";
import { G } from "./simulate/constants";
import { figures, massKg, steady, type Coil, type Ring } from "./simulate/ring";

/** The voltage slider, V. */
const VOLTS = { min: 20, max: 230 } as const;

/** The trick's chart: heights from the coil's top, cm, and the rings that
 *  feel a push (the slit ring feels none, nothing a logarithmic axis can draw). */
const CHART_CM = Array.from({ length: 81 }, (_, k) => k * 0.2);
const LIFTING = ["aluminium", "copper", "cold"] as const;

export function RingBuild({
  coil,
  ring,
  kind,
  onVoltage,
}: {
  coil: Coil;
  ring: Ring;
  kind: Kind;
  onVoltage: (next: number) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const shown = useMemo(() => figures(coil, ring), [coil, ring]);
  return (
    <WidgetCard title={t("experiments.ring.change.title")} hint={t("experiments.ring.change.hint")}>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <SliderField
          label={t("experiments.ring.change.voltage")}
          unit="V"
          value={coil.voltage_v}
          min={VOLTS.min}
          max={VOLTS.max}
          step={5}
          digits={0}
          hint={t("experiments.ring.change.voltage_hint")}
          onChange={onVoltage}
        />
      </div>
      <p className="text-sm font-medium text-primary" role="status">
        {shown.float_height_m === null
          ? t(kind === "slit" ? "experiments.ring.change.slit" : "experiments.ring.change.heavy", {
              ring: t(`experiments.ring.kinds.${kind}`),
            })
          : t("experiments.ring.change.status", {
              ring: t(`experiments.ring.kinds.${kind}`),
              m: formatNumber(shown.launch_height_m, 2, locale),
              cm: formatNumber(shown.float_height_m * 100, 1, locale),
            })}
      </p>
      <Figures
        tiles={[
          { key: "mass", label: t("experiments.ring.figures.mass"), value: shown.mass_kg * 1000, digits: 0, unit: "g" },
          {
            key: "resistance",
            label: t("experiments.ring.figures.resistance"),
            value: shown.resistance_ohm === null ? null : shown.resistance_ohm * 1e6,
            digits: 1,
            unit: "µΩ",
          },
          {
            key: "inductance",
            label: t("experiments.ring.figures.inductance"),
            value: shown.self_inductance_h * 1e6,
            digits: 3,
            unit: "µH",
          },
          { key: "lag", label: t("experiments.ring.figures.lag"), value: shown.lag_deg, digits: 1, unit: "°" },
          {
            key: "push",
            label: t("experiments.ring.figures.push"),
            value: shown.push_per_weight,
            digits: 0,
            unit: "×",
          },
          {
            key: "float",
            label: t("experiments.ring.figures.float"),
            value: shown.float_height_m === null ? null : shown.float_height_m * 100,
            digits: 1,
            unit: "cm",
          },
          {
            key: "launch",
            label: t("experiments.ring.figures.launch"),
            value: shown.launch_height_m,
            digits: 2,
            unit: "m",
          },
          {
            key: "tau",
            label: t("experiments.ring.figures.tau"),
            value: shown.time_constant_s === null ? null : shown.time_constant_s * 1000,
            digits: 1,
            unit: "ms",
          },
        ]}
      />
    </WidgetCard>
  );
}

export function RingModel() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.ring.symbols.${key}`);
  return (
    <>
      <p>{t("experiments.ring.model.intro")}</p>
      <Equation
        tex={String.raw`L_2\,\frac{dI_2}{dt} + R\,I_2 = -M\,\frac{dI_1}{dt}`}
        reads={t("experiments.ring.model.ring")}
        symbols={[
          { tex: "I_1", meaning: s("i1"), unit: "A" },
          { tex: "I_2", meaning: s("i2"), unit: "A" },
          { tex: "L_2", meaning: s("l2"), unit: "H" },
          { tex: "R", meaning: s("r"), unit: "Ω" },
          { tex: "M", meaning: s("m_mutual"), unit: "H" },
          { tex: "t", meaning: s("t"), unit: "s" },
        ]}
      />
      <Equation
        tex={String.raw`\varphi = \arctan\frac{\omega\,L_2}{R}`}
        reads={t("experiments.ring.model.lag")}
        symbols={[
          { tex: String.raw`\varphi`, meaning: s("phi"), unit: "°" },
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "1/s" },
        ]}
      />
      <Equation
        tex={String.raw`F = I_1\,I_2\,\frac{dM}{dz}`}
        reads={t("experiments.ring.model.force")}
        symbols={[
          { tex: "F", meaning: s("f"), unit: "N" },
          { tex: "z", meaning: s("z"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`\langle F\rangle = I_1^2\,\frac{\omega^2 L_2\,M\,\left(-\frac{dM}{dz}\right)}{R^2 + \omega^2 L_2^2}`}
        reads={t("experiments.ring.model.mean")}
        symbols={[
          { tex: String.raw`\langle F\rangle`, meaning: s("mean"), unit: "N" },
          { tex: "I_1", meaning: s("i1_rms"), unit: "A" },
        ]}
      />
      <Equation
        tex={String.raw`M(z) = k\,\sqrt{L_1 L_2}\;e^{-z/\ell}, \qquad \langle F\rangle(z_s) = m\,g`}
        reads={t("experiments.ring.model.float")}
        symbols={[
          { tex: "k", meaning: s("k"), unit: "1" },
          { tex: "L_1", meaning: s("l1"), unit: "H" },
          { tex: String.raw`\ell`, meaning: s("ell"), unit: "m" },
          { tex: "z_s", meaning: s("zs"), unit: "m" },
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
        ]}
      />
      <Equation
        tex={String.raw`R = \rho\,\frac{2\pi a}{w\,h}`}
        reads={t("experiments.ring.model.cold")}
        symbols={[
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "Ω·m" },
          { tex: "a", meaning: s("a"), unit: "m" },
          { tex: "w", meaning: s("w"), unit: "m" },
          { tex: "h", meaning: s("h"), unit: "m" },
        ]}
      />
    </>
  );
}

/** How the engine computes the press: both circuits and the ring as one system. */
export function RingComputed() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.ring.symbols.${key}`);
  return (
    <>
      <p>{t("experiments.ring.computed.intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned} L_1\dot I_1 + M\dot I_2 &= u(t) - R_1 I_1 - M'\,v\,I_2 \\ M\dot I_1 + L_2\dot I_2 &= -R\,I_2 - M'\,v\,I_1 \end{aligned}`}
        reads={t("experiments.ring.computed.circuits")}
        symbols={[
          { tex: "u", meaning: s("u"), unit: "V" },
          { tex: "R_1", meaning: s("r1"), unit: "Ω" },
          { tex: "M'", meaning: s("m_prime"), unit: "H/m" },
          { tex: "v", meaning: s("v"), unit: "m/s" },
        ]}
      />
      <Equation
        tex={String.raw`\dot z = v, \qquad m\,\dot v = I_1 I_2\,M'(z) - m\,g - \mu\,m\,g\,\operatorname{sgn} v`}
        reads={t("experiments.ring.computed.motion")}
        symbols={[
          { tex: "z", meaning: s("z"), unit: "m" },
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: String.raw`\mu`, meaning: s("mu"), unit: "1" },
        ]}
      />
      <p>{t("experiments.ring.computed.switch")}</p>
      <p>{t("experiments.ring.computed.build")}</p>
      <p>{t("experiments.ring.computed.left_out")}</p>
    </>
  );
}

/** The trick: the held ring's average push over its weight against its height,
 *  on a logarithmic scale; where a line crosses 1 the ring floats. */
export function RingTrick({ coil, rings }: { coil: Coil; rings: Ring[] }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const rows = useMemo(
    () =>
      CHART_CM.map((cm) => {
        const row: Record<string, number | null> = { cm };
        for (const k of LIFTING) {
          const ring = rings[KINDS.indexOf(k)];
          // The kit's logarithmic axis takes the logarithm: 0 is the weight.
          const share = steady(coil, ring, cm / 100).force_n / (massKg(ring) * G);
          row[k] = share > 0 ? Math.log10(share) : null;
        }
        return row;
      }),
    [coil, rings],
  );
  const series = LIFTING.map((k) => ({ key: k, label: t(`experiments.ring.kinds.${k}`), color: hue(HUE[k]) }));
  return (
    <>
      <p>{t("experiments.ring.sweet.lag")}</p>
      <p>{t("experiments.ring.sweet.copper")}</p>
      <p>{t("experiments.ring.sweet.cold")}</p>
      <figure className="space-y-1">
        <SeriesChart
          rows={rows}
          series={series}
          axes={[logAxis({ id: "y", title: t("experiments.ring.chart.push"), locale })]}
          x={{
            key: "cm",
            title: `${t("experiments.ring.chart.height")} (cm)`,
            format: (v) => formatNumber(v, 0, locale),
          }}
          references={[{ axis: "y", value: 0, label: t("experiments.ring.chart.weight") }]}
        />
        <StaticLegend entries={seriesLegendEntries(series)} />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.ring.chart.caption", { v: formatNumber(coil.voltage_v, 0, locale) })}
        </figcaption>
      </figure>
    </>
  );
}
