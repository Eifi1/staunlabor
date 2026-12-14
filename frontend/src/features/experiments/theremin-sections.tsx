/**
 * The text below the theremin exhibit's play: `ThereminBuild`, `ThereminModel`,
 * `ThereminComputed`, `ThereminTrick`.
 *
 * Apart from `theremin-page.tsx` since the size limits (Marcel, 2026-12-11): the
 * page holds the state and the play, `theremin-views.tsx` the drawing.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { Equation } from "@eifi1/ui-kit/math";
import {
  FARTHEST_GAP_M,
  LARGEST_HAND_M,
  LEAST_ANTENNA_F,
  LEAST_COIL_H,
  LEAST_TANK_F,
  MOST_ANTENNA_F,
  MOST_COIL_H,
  MOST_TANK_F,
  NEAREST_GAP_M,
  SMALLEST_HAND_M,
  figures,
  fixedHz,
  type Theremin,
} from "./simulate/theremin";

/** The page's start, as the defaults carry it: the instrument and where the hand starts. */
export type ThereminStart = Theremin & { gap_m: number };
/** The charts' rows: gaps from the nearest to the farthest, evenly on a
 *  logarithmic scale, so the last centimetres get their share. */
const ROWS = 160;
const FIXED_HUE = 0;
const VARIABLE_HUE = 1;
const PF = 1e-12;

/** The gaps the charts are drawn at, m. */
export function chartGaps(): number[] {
  return Array.from({ length: ROWS + 1 }, (_, k) => FARTHEST_GAP_M * (NEAREST_GAP_M / FARTHEST_GAP_M) ** (k / ROWS));
}

export function ThereminBuild({
  theremin,
  onChange,
}: {
  theremin: ThereminStart;
  onChange: (next: ThereminStart) => void;
}) {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.theremin.change.${key}`);
  const far = figures(theremin, FARTHEST_GAP_M).tone_hz;
  const near = figures(theremin, NEAREST_GAP_M).tone_hz;
  const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));
  return (
    <WidgetCard title={c("title")} hint={c("hint")}>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <SliderField
          label={c("coil")}
          unit="mH"
          value={theremin.coil_h * 1000}
          min={LEAST_COIL_H * 1000}
          max={MOST_COIL_H * 1000}
          step={0.01}
          digits={3}
          log
          marks={[1.35]}
          hint={c("coil_hint")}
          onChange={(v) => onChange({ ...theremin, coil_h: clamp(v / 1000, LEAST_COIL_H, MOST_COIL_H) })}
        />
        <SliderField
          label={c("tank")}
          unit="pF"
          value={theremin.tank_f / PF}
          min={LEAST_TANK_F / PF}
          max={MOST_TANK_F / PF}
          step={1}
          digits={0}
          log
          marks={[220]}
          hint={c("tank_hint")}
          onChange={(v) => onChange({ ...theremin, tank_f: clamp(v * PF, LEAST_TANK_F, MOST_TANK_F) })}
        />
        <SliderField
          label={c("antenna")}
          unit="pF"
          value={theremin.antenna_f / PF}
          min={LEAST_ANTENNA_F / PF}
          max={MOST_ANTENNA_F / PF}
          step={0.5}
          digits={1}
          marks={[10, 15]}
          hint={c("antenna_hint")}
          onChange={(v) => onChange({ ...theremin, antenna_f: clamp(v * PF, LEAST_ANTENNA_F, MOST_ANTENNA_F) })}
        />
        <SliderField
          label={c("hand")}
          unit="cm"
          value={theremin.hand_m * 200}
          min={SMALLEST_HAND_M * 200}
          max={LARGEST_HAND_M * 200}
          step={0.5}
          digits={1}
          marks={[10]}
          hint={c("hand_hint")}
          onChange={(v) => onChange({ ...theremin, hand_m: clamp(v / 200, SMALLEST_HAND_M, LARGEST_HAND_M) })}
        />
      </div>
      <Figures
        tiles={[
          { key: "fixed", label: c("fixed"), value: fixedHz(theremin) / 1000, digits: 2, unit: "kHz" },
          { key: "far", label: c("far"), value: far, digits: 1, unit: "Hz" },
          { key: "near", label: c("near"), value: near, digits: 0, unit: "Hz" },
          { key: "octaves", label: c("octaves"), value: Math.log2(near / far), digits: 1 },
        ]}
      />
    </WidgetCard>
  );
}

export function ThereminModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.theremin.model.${key}`);
  const s = (key: string) => t(`experiments.theremin.symbols.${key}`);
  const f1 = { tex: "f_1", meaning: s("f1"), unit: "Hz" };
  const f2 = { tex: "f_2", meaning: s("f2"), unit: "Hz" };
  const ch = { tex: "C_h", meaning: s("C_h"), unit: "F" };
  const circuit = { tex: "C", meaning: s("C"), unit: "F" };
  const eps = { tex: String.raw`\varepsilon_0`, meaning: s("eps0"), unit: "F/m" };
  const b = { tex: "b", meaning: s("b"), unit: "m" };
  const gap = { tex: "s", meaning: s("s"), unit: "m" };
  return (
    <>
      <p>{m("oscillators")}</p>
      <Equation
        tex={String.raw`f_1 = \frac{1}{2\pi\sqrt{L\,C}}, \qquad f_2 = \frac{1}{2\pi\sqrt{L\,(C + C_h)}}`}
        reads={m("lc")}
        symbols={[f1, f2, { tex: "L", meaning: s("L"), unit: "H" }, circuit, ch]}
      />
      <p>{m("mixer")}</p>
      <Equation
        tex={String.raw`\cos(2\pi f_1 t)\cdot\cos(2\pi f_2 t) = \tfrac{1}{2}\cos\big(2\pi\,(f_1 - f_2)\,t\big) + \tfrac{1}{2}\cos\big(2\pi\,(f_1 + f_2)\,t\big)`}
        reads={m("product")}
        symbols={[f1, f2, { tex: "t", meaning: s("t"), unit: "s" }]}
      />
      <Equation
        tex={String.raw`f = f_1 - f_2 = f_1\left(1 - \frac{1}{\sqrt{1 + C_h/C}}\right) \approx f_1\,\frac{C_h}{2C}`}
        reads={m("tone")}
        symbols={[{ tex: "f", meaning: s("f"), unit: "Hz" }, f1, f2, ch, circuit]}
      />
      <p>{m("hand")}</p>
      <Equation
        tex={String.raw`C_h = 4\pi\varepsilon_0\,b\sum_{n=2}^{\infty}\frac{\sinh u}{\sinh n u}, \qquad \cosh u = 1 + \frac{s}{b}`}
        reads={m("series")}
        symbols={[ch, eps, b, gap, { tex: "u", meaning: s("u") }, { tex: "n", meaning: s("n") }]}
      />
      <Equation
        tex={String.raw`C_h \approx \frac{2\pi\varepsilon_0\,b^2}{b + s}`}
        reads={m("far")}
        symbols={[ch, eps, b, gap]}
      />
      <p>{m("numbers")}</p>
    </>
  );
}

export function ThereminComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.theremin.computed.${key}`);
  const s = (key: string) => t(`experiments.theremin.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`q = 69 + 12\,\log_2\frac{f}{440\ \text{Hz}}, \qquad c = 100\,\big(q - \operatorname{round}(q)\big)`}
        reads={c("note")}
        symbols={[
          { tex: "q", meaning: s("q") },
          { tex: "f", meaning: s("f"), unit: "Hz" },
          { tex: "c", meaning: s("c"), unit: "Cent" },
        ]}
      />
      <p>{c("sound")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

/** Both oscillators over the hand's distance, in kHz: the fixed one flat, the
 *  variable one falling as the hand nears, the tone the gap between them. */
function TwoOscillators({ theremin }: { theremin: Theremin }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const rows = useMemo(
    () =>
      chartGaps().map((gap) => {
        const f = figures(theremin, gap);
        return { cm: gap * 100, fixed: f.fixed_hz / 1000, variable: f.variable_hz / 1000 };
      }),
    [theremin],
  );
  return (
    <SeriesChart
      rows={rows}
      series={[
        { key: "fixed", label: t("experiments.theremin.trick.fixed"), color: hue(FIXED_HUE) },
        { key: "variable", label: t("experiments.theremin.trick.variable"), color: hue(VARIABLE_HUE) },
      ]}
      axes={[{ id: "y", title: `${t("experiments.theremin.trick.frequency")} (kHz)` }]}
      x={{
        key: "cm",
        title: `${t("experiments.theremin.chart.distance")} (cm)`,
        format: (v) => formatNumber(v, 0, locale),
      }}
      valueFormat={(v) => `${formatNumber(v, 2, locale)} kHz`}
      animationMs={0}
    />
  );
}

export function ThereminTrick({ theremin }: { theremin: Theremin }) {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.theremin.sweet.trick")}</p>
      <p>{t("experiments.theremin.sweet.numbers")}</p>
      <figure className="space-y-1">
        <TwoOscillators theremin={theremin} />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.theremin.trick.caption")}
        </figcaption>
      </figure>
      <p>{t("experiments.theremin.sweet.sources")}</p>
    </>
  );
}
