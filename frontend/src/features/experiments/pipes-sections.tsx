/**
 * The text below the pipes exhibit's play: `PipesBuild`, `PipesModel`, `PipesComputed`, `PipesTrick`.
 *
 * Apart from `pipes-page.tsx` since the size limits (Marcel, 2026-12-11): the page
 * holds the state and the play, `pipes-views.tsx` the drawings.
 */

import { useId } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { CHART, CHART_POINTS, LEAST_PA, MOST_SLIDER_PA, logPressures } from "./pipes-views";
import {
  COLDEST_C,
  CUT_UP,
  HIGHEST_CUT_UP,
  LOWEST_CUT_UP,
  MODES,
  NARROWEST_M,
  WARMEST_C,
  WIDEST_M,
  mouthEndM,
  openEndM,
  partial,
  soundMS,
  speaking,
  waves,
  windowPa,
  type Pipe,
} from "./simulate/pipes";
import { STAGE, VIEW_FRAME } from "./stage";
import { Equation } from "@eifi1/ui-kit/math";

/** The standing wave drawn slowed down to this many swings a second, as a
 *  strobe lamp a little off the tone would show it. */
export const STROBE_HZ = 0.5;
/** The trick's count of wavelengths on the cut-up, and its resonances drawn. */
const TRICK_WAVES = [0.05, 5] as const;
const TRICK_MODES = 4;

export function PipesBuild({ pipe, onChange }: { pipe: Pipe; onChange: (next: Pipe) => void }) {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.pipes.change.${key}`);
  const [from, to] = windowPa(pipe, 1);
  return (
    <WidgetCard title={c("title")} hint={c("hint")}>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <SliderField
          label={c("diameter")}
          unit="cm"
          value={pipe.diameter_m * 100}
          min={NARROWEST_M * 100}
          max={WIDEST_M * 100}
          step={0.1}
          digits={1}
          marks={[6]}
          hint={c("diameter_hint")}
          onChange={(v) => onChange({ ...pipe, diameter_m: v / 100 })}
        />
        <SliderField
          label={c("cut_up")}
          unit="%"
          value={pipe.cut_up * 100}
          min={LOWEST_CUT_UP * 100}
          max={HIGHEST_CUT_UP * 100}
          step={1}
          digits={0}
          marks={[CUT_UP * 100]}
          hint={c("cut_up_hint")}
          onChange={(v) => onChange({ ...pipe, cut_up: v / 100 })}
        />
        <SliderField
          label={c("air")}
          unit="°C"
          value={pipe.air_c}
          min={COLDEST_C}
          max={WARMEST_C}
          step={1}
          digits={0}
          marks={[20]}
          hint={c("air_hint")}
          onChange={(v) => onChange({ ...pipe, air_c: v })}
        />
      </div>
      <Figures
        tiles={[
          { key: "mouth", label: c("mouth_end"), value: mouthEndM(pipe) * 100, digits: 1, unit: "cm" },
          { key: "top", label: c("open_end"), value: openEndM(pipe) * 100, digits: 1, unit: "cm" },
          { key: "sound", label: c("sound"), value: soundMS(pipe.air_c), digits: 1, unit: "m/s" },
          { key: "from", label: c("from"), value: from, digits: 0, unit: "Pa" },
          { key: "to", label: c("to"), value: to, digits: 0, unit: "Pa" },
        ]}
      />
    </WidgetCard>
  );
}

export function PipesModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.pipes.model.${key}`);
  const s = (key: string) => t(`experiments.pipes.symbols.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <p>{m("open")}</p>
      <Equation
        tex={String.raw`f_n = n\,\frac{c}{2L'}, \qquad L' = l + M + \Delta`}
        reads={m("open_eq")}
        symbols={[
          { tex: "f_n", meaning: s("f_n"), unit: "Hz" },
          { tex: "n", meaning: s("n") },
          { tex: "c", meaning: s("c"), unit: "m/s" },
          { tex: "L'", meaning: s("L_prime"), unit: "m" },
          { tex: "l", meaning: s("l"), unit: "m" },
          { tex: "M", meaning: s("M"), unit: "m" },
          { tex: String.raw`\Delta`, meaning: s("Delta"), unit: "m" },
        ]}
      />
      <p>{m("stopped")}</p>
      <Equation
        tex={String.raw`f_n = (2n - 1)\,\frac{c}{4L'}, \qquad L' = l + M`}
        reads={m("stopped_eq")}
        symbols={[
          { tex: "f_n", meaning: s("f_n"), unit: "Hz" },
          { tex: "n", meaning: s("n") },
          { tex: "c", meaning: s("c"), unit: "m/s" },
          { tex: "L'", meaning: s("L_prime"), unit: "m" },
        ]}
      />
      <p>{m("ends")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \Delta = 0.6133\,r \\ M = \frac{0.6\,d^2}{\sqrt{w\,h}} \end{gathered}`}
        reads={m("ends_eq")}
        symbols={[
          { tex: String.raw`\Delta`, meaning: s("Delta"), unit: "m" },
          { tex: "r", meaning: s("r"), unit: "m" },
          { tex: "M", meaning: s("M"), unit: "m" },
          { tex: "d", meaning: s("d"), unit: "m" },
          { tex: "w", meaning: s("w"), unit: "m" },
          { tex: "h", meaning: s("h"), unit: "m" },
        ]}
      />
      <p>{m("jet")}</p>
      <Equation
        tex={String.raw`U = \sqrt{\frac{2p}{\rho}}`}
        reads={m("jet_eq")}
        symbols={[
          { tex: "U", meaning: s("U"), unit: "m/s" },
          { tex: "p", meaning: s("p"), unit: "Pa" },
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "kg/m³" },
        ]}
      />
      <p>{m("window")}</p>
      <Equation
        tex={String.raw`\frac{1}{4} \le N_n = \frac{h\,f_n}{U/2} \le \frac{3}{4}`}
        reads={m("window_eq")}
        symbols={[
          { tex: "N_n", meaning: s("N") },
          { tex: "h", meaning: s("h"), unit: "m" },
          { tex: "f_n", meaning: s("f_n"), unit: "Hz" },
          { tex: "U", meaning: s("U"), unit: "m/s" },
        ]}
      />
      <p>{m("jump")}</p>
      <Equation
        tex={String.raw`\begin{gathered} p_n^{\text{from}} = \frac{\rho}{2}\left(\frac{8\,h\,f_n}{3}\right)^2 \\ p_n^{\text{to}} = \frac{\rho}{2}\,(8\,h\,f_n)^2 = 9\,p_n^{\text{from}} \end{gathered}`}
        reads={m("jump_eq")}
        symbols={[
          { tex: String.raw`p_n^{\text{from}}`, meaning: s("p_from"), unit: "Pa" },
          { tex: String.raw`p_n^{\text{to}}`, meaning: s("p_to"), unit: "Pa" },
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "kg/m³" },
          { tex: "h", meaning: s("h"), unit: "m" },
          { tex: "f_n", meaning: s("f_n"), unit: "Hz" },
        ]}
      />
    </>
  );
}

export function PipesComputed() {
  const { t } = useTranslation();
  const locale = useLocale();
  const c = (key: string) => t(`experiments.pipes.computed.${key}`);
  const s = (key: string) => t(`experiments.pipes.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\begin{gathered} c = 331.3\ \tfrac{\text{m}}{\text{s}}\,\sqrt{1 + \frac{\theta}{273.15\ \text{°C}}} \\ \rho = \frac{p_0}{R\,(\theta + 273.15\ \text{K})} \end{gathered}`}
        reads={c("air")}
        symbols={[
          { tex: "c", meaning: s("c"), unit: "m/s" },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "°C" },
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "kg/m³" },
          { tex: "p_0", meaning: s("p0"), unit: "Pa" },
          { tex: "R", meaning: s("R"), unit: "J/(kg·K)" },
        ]}
      />
      <p>{c("rule")}</p>
      <Equation
        tex={String.raw`q = 69 + 12\,\log_2\frac{f}{440\ \text{Hz}}, \qquad c_q = 100\,\big(q - \operatorname{round}(q)\big)`}
        reads={c("note")}
        symbols={[
          { tex: "q", meaning: s("q") },
          { tex: "f", meaning: s("f"), unit: "Hz" },
          { tex: "c_q", meaning: s("cents"), unit: "Cent" },
        ]}
      />
      <p>{c("sound")}</p>
      <p>{t("experiments.pipes.computed.drawing", { seconds: formatNumber(1 / STROBE_HZ, 0, locale) })}</p>
      <p>{t("experiments.pipes.computed.left_out", { modes: MODES })}</p>
    </>
  );
}

/** The wavelengths on the cut-up over the bellows' pressure, both
 *  logarithmic: each of the first resonances a falling line, the window from a
 *  quarter to three quarters shaded, the stretch where each sounds thick. */
function WindowLines({ pipe }: { pipe: Pipe }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const plot = useId();
  const x = (pa: number) =>
    CHART.left + ((CHART.right - CHART.left) * Math.log(pa / LEAST_PA)) / Math.log(MOST_SLIDER_PA / LEAST_PA);
  const y = (n: number) =>
    CHART.base - ((CHART.base - CHART.top) * Math.log(n / TRICK_WAVES[0])) / Math.log(TRICK_WAVES[1] / TRICK_WAVES[0]);
  const sampled = logPressures(CHART_POINTS).map((pa) => ({ pa, mode: speaking(pipe, pa) }));
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.pipes.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <clipPath id={plot}>
          <rect x={CHART.left} y={CHART.top} width={CHART.right - CHART.left} height={CHART.base - CHART.top} />
        </clipPath>
      </defs>
      <rect
        x={CHART.left}
        y={y(0.75)}
        width={CHART.right - CHART.left}
        height={y(0.25) - y(0.75)}
        className="fill-current"
        fillOpacity={0.1}
      />
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      {[10, 100, 1000].map((pa) => (
        <text key={pa} x={x(pa)} y={CHART.base + 12} fontSize={8} textAnchor="middle" className="fill-current">
          {formatNumber(pa, 0, locale)}
        </text>
      ))}
      <text x={CHART.right} y={CHART.base + 25} fontSize={8} textAnchor="end" className="fill-current">
        {t("experiments.pipes.trick.pressure")}
      </text>
      {[0.1, 0.25, 0.75, 2].map((n) => (
        <text key={n} x={CHART.left - 4} y={y(n) + 3} fontSize={8} textAnchor="end" className="fill-current">
          {formatNumber(n, n < 1 ? 2 : 0, locale)}
        </text>
      ))}
      <g clipPath={`url(#${plot})`}>
        {Array.from({ length: TRICK_MODES }, (_, i) => i + 1).map((n) => {
          const sounding = sampled.filter((s) => s.mode === n);
          return (
            <g key={n}>
              <line
                x1={x(LEAST_PA)}
                y1={y(waves(pipe, n, LEAST_PA))}
                x2={x(MOST_SLIDER_PA)}
                y2={y(waves(pipe, n, MOST_SLIDER_PA))}
                stroke={hue(n - 1)}
                strokeWidth={1}
              />
              {sounding.length > 1 && (
                <line
                  x1={x(sounding[0].pa)}
                  y1={y(waves(pipe, n, sounding[0].pa))}
                  x2={x(sounding[sounding.length - 1].pa)}
                  y2={y(waves(pipe, n, sounding[sounding.length - 1].pa))}
                  stroke={hue(n - 1)}
                  strokeWidth={3.5}
                />
              )}
            </g>
          );
        })}
      </g>
      {/* The resonances' harmonics as a key, low on the left where the lines
          leave the band. */}
      {Array.from({ length: TRICK_MODES }, (_, i) => i + 1).map((n) => (
        <text
          key={n}
          x={CHART.right - 8 - 14 * (TRICK_MODES - n)}
          y={CHART.top + 10}
          fontSize={9}
          textAnchor="middle"
          fontWeight={600}
          fill={hue(n - 1)}
        >
          {partial(pipe, n)}
        </text>
      ))}
    </svg>
  );
}

export function PipesTrick({ pipe }: { pipe: Pipe | null }) {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.pipes.sweet.trick")}</p>
      <p>{t("experiments.pipes.sweet.numbers")}</p>
      <p>{t("experiments.pipes.sweet.sources")}</p>
      {pipe && (
        <figure className="space-y-1">
          <WindowLines pipe={pipe} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.pipes.trick.caption")}
          </figcaption>
        </figure>
      )}
    </>
  );
}
