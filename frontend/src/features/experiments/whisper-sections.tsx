/**
 * The text below the whisper exhibit's play: `WhisperBuild`, `WhisperModel`, `WhisperComputed`, `WhisperTrick`.
 *
 * Apart from `whisper-page.tsx` since the size limits (Marcel, 2026-12-11): the page
 * holds the state and the play, `whisper-views.tsx` the drawings.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { StaticLegend, seriesLegendEntries } from "@eifi1/ui-kit";
import { logX } from "@eifi1/ui-kit/chart";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import {
  SOUNDS,
  airDbPerM,
  farFieldM,
  focalM,
  gain,
  heardGain,
  lift,
  openDb,
  pointEfficiency,
  rayleighM,
  reachM,
  realLift,
  sound,
  type Dishes,
  type Mouth,
  type SoundName,
} from "./simulate/whisper";
import { Equation } from "@eifi1/ui-kit/math";
import { BAND_HUE, RAY_HUE } from "./whisper-views";

export const NAMES: readonly SoundName[] = ["whisper", "speech", "hum"];
export const FOCUS: Mouth = { forward_m: 0, aside_m: 0 };
/** The trick's charts: pitches from 50 Hz to 10 kHz, and offsets across the reach. */
const SWEEP = { low: 50, high: 10000, points: 61 } as const;
/** Fine enough for the whisper's lobes, some 4 cm apart: a step of 3 mm. */
const OFFSETS = 161;
const IDEAL_HUE = 1;
const SOUND_HUES: Record<SoundName, number> = { whisper: 0, speech: 2, hum: 4 };

export function WhisperBuild({ dishes: d, onDishes }: { dishes: Dishes; onDishes: (next: Dishes) => void }) {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.whisper.change.${key}`);
  const [hz] = sound("whisper");
  return (
    <WidgetCard title={c("title")} hint={c("hint")}>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <SliderField
          label={c("diameter")}
          unit="m"
          value={d.diameter_m}
          min={0.3}
          max={4}
          step={0.05}
          digits={2}
          hint={c("diameter_hint")}
          onChange={(v) => onDishes({ ...d, diameter_m: Math.min(4, Math.max(0.3, v)) })}
        />
        <SliderField
          label={c("depth")}
          unit="cm"
          value={d.depth_m * 100}
          min={(d.diameter_m / 16) * 100}
          max={(d.diameter_m / 4) * 100}
          step={0.5}
          digits={1}
          hint={c("depth_hint")}
          onChange={(v) => onDishes({ ...d, depth_m: v / 100 })}
        />
        <SliderField
          label={c("efficiency")}
          unit=""
          value={d.efficiency}
          min={0.1}
          max={1}
          step={0.01}
          digits={2}
          marks={[0.55, 0.7]}
          hint={c("efficiency_hint")}
          onChange={(v) => onDishes({ ...d, efficiency: Math.min(1, Math.max(0.1, v)) })}
        />
      </div>
      <Figures
        tiles={[
          { key: "focal", label: c("focal"), value: focalM(d) * 100, digits: 1, unit: "cm" },
          { key: "gain", label: c("gain"), value: 10 * Math.log10(gain(d, hz)), digits: 1, unit: "dB" },
          { key: "point", label: c("point"), value: pointEfficiency(d), digits: 2 },
          {
            key: "real_gain",
            label: c("real_gain"),
            value: 10 * Math.log10(Math.max(1, heardGain(d, hz))),
            digits: 1,
            unit: "dB",
          },
          { key: "rayleigh", label: c("rayleigh"), value: rayleighM(d, hz), digits: 1, unit: "m" },
          { key: "far", label: c("far"), value: farFieldM(d, hz), digits: 1, unit: "m" },
        ]}
      />
    </WidgetCard>
  );
}

export function WhisperModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.whisper.model.${key}`);
  const s = (key: string) => t(`experiments.whisper.symbols.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`x = \frac{y^2}{4f}, \qquad f = \frac{D^2}{16\,s}`}
        reads={m("focus")}
        symbols={[
          { tex: "x", meaning: s("x"), unit: "m" },
          { tex: "y", meaning: s("y"), unit: "m" },
          { tex: "f", meaning: s("f"), unit: "m" },
          { tex: "D", meaning: s("d_dish"), unit: "m" },
          { tex: "s", meaning: s("s"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`\vec u\,' = \vec u - 2\,(\vec u\cdot\vec n)\,\vec n`}
        reads={m("reflection")}
        symbols={[
          { tex: String.raw`\vec u`, meaning: s("u"), unit: "1" },
          { tex: String.raw`\vec u\,'`, meaning: s("u_out"), unit: "1" },
          { tex: String.raw`\vec n`, meaning: s("n"), unit: "1" },
        ]}
      />
      <p>{m("waves")}</p>
      <Equation
        tex={String.raw`G = e\left(\frac{\pi D}{\lambda}\right)^2, \qquad \lambda = \frac{c}{\nu}`}
        reads={m("gain")}
        symbols={[
          { tex: "G", meaning: s("g"), unit: "1" },
          { tex: "e", meaning: s("e"), unit: "1" },
          { tex: String.raw`\lambda`, meaning: s("lambda"), unit: "m" },
          { tex: "c", meaning: s("c"), unit: "m/s" },
          { tex: String.raw`\nu`, meaning: s("nu"), unit: "Hz" },
        ]}
      />
      <p>{m("gain_numbers")}</p>
      <Equation
        tex={String.raw`\frac{P_r}{P_t} = G_t\,G_r\left(\frac{\lambda}{4\pi d}\right)^2, \qquad \Delta L = 10\,\log_{10}\left(G_t\,G_r\right)`}
        reads={m("friis")}
        symbols={[
          { tex: String.raw`P_r/P_t`, meaning: s("share"), unit: "1" },
          { tex: "G_t, G_r", meaning: s("g_tr"), unit: "1" },
          { tex: "d", meaning: s("d"), unit: "m" },
          { tex: String.raw`\Delta L`, meaning: s("delta_l"), unit: "dB" },
        ]}
      />
      <p>{m("level_numbers")}</p>
      <Equation
        tex={String.raw`\Delta L \le 20\,\log_{10}\frac{e\,4\pi d}{\lambda} \quad \text{for} \quad d < \frac{A}{\lambda} = \frac{\pi D^2}{4\,\lambda}`}
        reads={m("near")}
        symbols={[
          { tex: "A", meaning: s("a"), unit: "m²" },
          { tex: String.raw`A/\lambda`, meaning: s("rayleigh"), unit: "m" },
        ]}
      />
      <p>{m("near_numbers")}</p>
      <Equation
        tex={String.raw`L(d) = L_1 - 20\,\log_{10}\frac{d}{1\ \text{m}}`}
        reads={m("open")}
        symbols={[
          { tex: "L(d)", meaning: s("l_d"), unit: "dB" },
          { tex: "L_1", meaning: s("l_1"), unit: "dB" },
        ]}
      />
      <p>{m("real")}</p>
      <Equation
        tex={String.raw`e_P = \frac{\ln^2(1 + U)}{U}, \qquad U = \left(\frac{D}{4f}\right)^2`}
        reads={m("point")}
        symbols={[
          { tex: "e_P", meaning: s("e_p"), unit: "1" },
          { tex: "U", meaning: s("u_ratio"), unit: "1" },
        ]}
      />
      <Equation
        tex={String.raw`L_{\text{real}} = L(d) - \alpha\,d + 10\,\log_{10}\Big[\max\big(1,\ \eta\,e_P\,G_0\big)\cdot\max\big(1,\ \eta_O\,e_P\,G_0\big)\Big], \qquad G_0 = \left(\frac{\pi D}{\lambda}\right)^2`}
        reads={m("real_level")}
        symbols={[
          { tex: String.raw`L_{\text{real}}`, meaning: s("l_real"), unit: "dB" },
          { tex: String.raw`\alpha`, meaning: s("alpha"), unit: "dB/m" },
          { tex: String.raw`\eta`, meaning: s("eta_mouth"), unit: "1" },
          { tex: String.raw`\eta_O`, meaning: s("eta_ear"), unit: "1" },
          { tex: "G_0", meaning: s("g0"), unit: "1" },
        ]}
      />
      <p>{m("real_numbers")}</p>
      <p>{m("practice")}</p>
    </>
  );
}

export function WhisperComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.whisper.computed.${key}`);
  const s = (key: string) => t(`experiments.whisper.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <p>{c("rays")}</p>
      <p>{c("aim")}</p>
      <Equation
        tex={String.raw`\eta = \frac{\left|\sum_Q w_Q\,e^{\,i k \Delta_Q}\right|^2}{\left(\sum_Q w_Q\right)^2}, \qquad \Delta_Q = |MQ| - x_Q - 2f, \qquad k = \frac{2\pi}{\lambda}`}
        reads={c("aim_reads")}
        symbols={[
          { tex: String.raw`\eta`, meaning: s("eta"), unit: "1" },
          { tex: "Q", meaning: s("q") },
          { tex: "w_Q", meaning: s("w"), unit: "m" },
          { tex: String.raw`\Delta_Q`, meaning: s("delta"), unit: "m" },
          { tex: "|MQ|", meaning: s("mq"), unit: "m" },
          { tex: "x_Q", meaning: s("x_q"), unit: "m" },
          { tex: "k", meaning: s("k"), unit: "1/m" },
        ]}
      />
      <p>{c("spot")}</p>
      <p>{c("drawing")}</p>
      <p>{c("sound")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

/** The dishes' lift over the open air by pitch, at the distance set; and the
 *  level at the far ear as the mouth moves aside, for each sound. */
export function WhisperTrick({ dishes: d }: { dishes: Dishes }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { diameter_m: diameter, depth_m: depth, efficiency, distance_m: distance } = d;
  const pitches = useMemo(() => {
    const dishes = { diameter_m: diameter, depth_m: depth, efficiency, distance_m: distance };
    const step = Math.log10(SWEEP.high / SWEEP.low) / (SWEEP.points - 1);
    return Array.from({ length: SWEEP.points }, (_, k) => {
      const hz = SWEEP.low * 10 ** (k * step);
      const g = Math.max(1, gain(dishes, hz));
      return {
        x: Math.log10(hz),
        real: 10 * Math.log10(realLift(dishes, hz, FOCUS)),
        lift: 10 * Math.log10(lift(dishes, hz, FOCUS)),
        friis: 10 * Math.log10(g * g),
      };
    });
  }, [diameter, depth, efficiency, distance]);
  const offsets = useMemo(() => {
    const dishes = { diameter_m: diameter, depth_m: depth, efficiency, distance_m: distance };
    const reach = reachM(dishes);
    return Array.from({ length: OFFSETS }, (_, k) => {
      const aside = -reach + (2 * reach * k) / (OFFSETS - 1);
      const row: Record<string, number> = { aside: aside * 100 };
      const mouth = { forward_m: 0, aside_m: aside };
      for (const n of NAMES) {
        const [hz, level] = SOUNDS[n];
        row[n] = openDb(level, distance) - airDbPerM(hz) * distance + 10 * Math.log10(realLift(dishes, hz, mouth));
      }
      const [hz, level] = SOUNDS.whisper;
      row.whisper_ideal = openDb(level, distance) + 10 * Math.log10(lift(dishes, hz, mouth));
      return row;
    });
  }, [diameter, depth, efficiency, distance]);
  const markers = NAMES.map((n) => {
    const hz = SOUNDS[n][0];
    return {
      x: Math.log10(hz),
      y: 10 * Math.log10(realLift(d, hz, FOCUS)),
      label: t(`experiments.whisper.play.sounds.${n}`),
    };
  });
  const liftSeries = [
    { key: "real", label: t("experiments.whisper.chart.real"), color: hue(RAY_HUE) },
    { key: "lift", label: t("experiments.whisper.chart.ideal"), color: hue(IDEAL_HUE) },
    { key: "friis", label: t("experiments.whisper.chart.friis"), color: hue(BAND_HUE), dashed: true },
  ];
  const soundSeries = [
    ...NAMES.map((n) => ({
      key: n,
      label: t(`experiments.whisper.play.sounds.${n}`),
      color: hue(SOUND_HUES[n]),
    })),
    {
      key: "whisper_ideal",
      label: t("experiments.whisper.chart.whisper_ideal"),
      color: hue(SOUND_HUES.whisper),
      dashed: true,
    },
  ];
  return (
    <>
      <p>{t("experiments.whisper.sweet.trick")}</p>
      <p>{t("experiments.whisper.sweet.numbers")}</p>
      <figure className="space-y-1">
        <SeriesChart
          rows={pitches}
          series={liftSeries}
          axes={[
            {
              id: "y",
              title: `${t("experiments.whisper.chart.lift")} (dB)`,
              format: (v) => formatNumber(v, 0, locale),
              includeZero: true,
            },
          ]}
          x={logX({ key: "x", title: `${t("experiments.whisper.chart.pitch")} (Hz)`, locale })}
          markers={markers}
        />
        <StaticLegend entries={seriesLegendEntries(liftSeries)} />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.whisper.chart.caption", { distance: formatNumber(distance, 0, locale) })}
        </figcaption>
      </figure>
      <p>{t("experiments.whisper.sweet.spot")}</p>
      <figure className="space-y-1">
        <SeriesChart
          rows={offsets}
          series={soundSeries}
          axes={[
            {
              id: "y",
              title: `${t("experiments.whisper.chart.level")} (dB)`,
              format: (v) => formatNumber(v, 0, locale),
            },
          ]}
          x={{
            key: "aside",
            title: `${t("experiments.whisper.chart.aside")} (cm)`,
            format: (v) => formatNumber(v, 0, locale),
          }}
        />
        <StaticLegend entries={seriesLegendEntries(soundSeries)} />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.whisper.chart.aside_caption")}
        </figcaption>
      </figure>
    </>
  );
}
