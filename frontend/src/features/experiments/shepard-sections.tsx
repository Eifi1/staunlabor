/**
 * The text below the shepard exhibit's play: `ShepardBuild`, `ShepardModel`, `ShepardComputed`, `ShepardTrick`.
 *
 * Apart from `shepard-page.tsx` since the size limits (Marcel, 2026-12-11): the page
 * holds the state and the play.
 */

import { useId } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import {
  C0_HZ,
  FEWEST_OCTAVES,
  HIGHEST_PEAK_HZ,
  LOWEST_PEAK_HZ,
  MOST_OCTAVES,
  OCTAVES,
  PEAK_HZ,
  SEMITONES,
  bottomHz,
  centreHz,
  figures,
  weight,
  type Envelope,
} from "./simulate/shepard";
import { STAGE, VIEW_FRAME } from "./stage";
import { Equation } from "@eifi1/ui-kit/math";

/** The trick's drawing: two rounds of steps, the page's envelope. */
const POLE_STEPS = 24;
const POLE = { width: 320, height: 170, left: 34, right: 312, top: 10, base: 146 } as const;
export const BAR_HUE = 0;
export const CENTRE_HUE = 3;

export function ShepardBuild({ envelope, onChange }: { envelope: Envelope; onChange: (next: Envelope) => void }) {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.shepard.change.${key}`);
  const shown = figures(envelope, 0);
  return (
    <WidgetCard title={c("title")} hint={c("hint")}>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <SliderField
          label={c("peak")}
          unit="Hz"
          value={envelope.peak_hz}
          min={LOWEST_PEAK_HZ}
          max={HIGHEST_PEAK_HZ}
          step={1}
          digits={0}
          marks={[PEAK_HZ]}
          hint={c("peak_hint")}
          onChange={(v) => onChange({ ...envelope, peak_hz: v })}
        />
        <SliderField
          label={c("octaves")}
          unit={t("experiments.shepard.symbols.octaves_unit")}
          value={envelope.octaves}
          min={FEWEST_OCTAVES}
          max={MOST_OCTAVES}
          step={1}
          digits={0}
          marks={[OCTAVES, MOST_OCTAVES]}
          hint={c("octaves_hint")}
          onChange={(v) => onChange({ ...envelope, octaves: v })}
        />
      </div>
      <Figures
        tiles={[
          { key: "bottom", label: c("bottom"), value: shown.bottom_hz, digits: 1, unit: "Hz" },
          { key: "top", label: c("top"), value: shown.top_hz, digits: 0, unit: "Hz" },
          { key: "wobble", label: c("wobble"), value: shown.wobble_cents, digits: 1, unit: "Cent" },
          { key: "loudness", label: c("loudness"), value: shown.loudness, digits: 1 },
        ]}
      />
    </WidgetCard>
  );
}

export function ShepardModel() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.shepard.symbols.${key}`);
  return (
    <>
      <p>{t("experiments.shepard.model.intro")}</p>
      <Equation
        tex={String.raw`f = f_{C0}\,2^{\,s/12 + n}, \qquad f_u \le f < f_o, \qquad n = 0, 1, 2, \ldots`}
        reads={t("experiments.shepard.model.partials")}
        symbols={[
          { tex: "f", meaning: s("f"), unit: "Hz" },
          { tex: "f_{C0}", meaning: s("f_c0"), unit: "Hz" },
          { tex: "s", meaning: s("s") },
          { tex: "n", meaning: s("n") },
          { tex: "f_u", meaning: s("f_u"), unit: "Hz" },
          { tex: "f_o", meaning: s("f_o"), unit: "Hz" },
        ]}
      />
      <p>{t("experiments.shepard.model.bell")}</p>
      <Equation
        tex={String.raw`W(f) = \tfrac12\left(1 + \cos\frac{\pi\,d}{w/2}\right), \qquad d = \log_2\frac{f}{f_p}, \qquad |d| < \frac{w}{2}`}
        reads={t("experiments.shepard.model.envelope")}
        symbols={[
          { tex: "W(f)", meaning: s("w_f") },
          { tex: "d", meaning: s("d"), unit: s("octaves_unit") },
          { tex: "f_p", meaning: s("f_p"), unit: "Hz" },
          { tex: "w", meaning: s("w"), unit: s("octaves_unit") },
        ]}
      />
      <p>{t("experiments.shepard.model.step")}</p>
      <Equation
        tex={String.raw`\sum_{k} W_k = \frac{w}{2}`}
        reads={t("experiments.shepard.model.sum")}
        symbols={[
          { tex: "W_k", meaning: s("w_k") },
          { tex: "w", meaning: s("w"), unit: s("octaves_unit") },
        ]}
      />
      <p>{t("experiments.shepard.model.ear")}</p>
    </>
  );
}

export function ShepardComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.shepard.computed.${key}`);
  const s = (key: string) => t(`experiments.shepard.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\log_2 \bar f = \frac{\sum_k W_k \log_2 f_k}{\sum_k W_k}`}
        reads={c("centre")}
        symbols={[
          { tex: String.raw`\bar f`, meaning: s("f_bar"), unit: "Hz" },
          { tex: "f_k", meaning: s("f_k"), unit: "Hz" },
          { tex: "W_k", meaning: s("w_k") },
        ]}
      />
      <Equation
        tex={String.raw`\Delta = (s_2 - s_1) \bmod 12: \qquad 1 \le \Delta \le 5\ \uparrow, \qquad 7 \le \Delta \le 11\ \downarrow, \qquad \Delta = 6\ \updownarrow`}
        reads={c("ear")}
        symbols={[
          { tex: String.raw`\Delta`, meaning: s("delta") },
          { tex: "s_1, s_2", meaning: s("s12") },
          { tex: String.raw`\uparrow, \downarrow, \updownarrow`, meaning: s("arrows") },
        ]}
      />
      <p>{c("sound")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

/** Every partial over two rounds of steps, as the page's envelope weighs it:
 *  each a line climbing an octave a round, fading in at the bottom and out at
 *  the top, and the spectrum's centre across them. */
function BarberPole() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const fade = useId();
  const envelope: Envelope = { peak_hz: PEAK_HZ, octaves: OCTAVES };
  const lo = bottomHz(envelope);
  const x = (s: number) => POLE.left + ((POLE.right - POLE.left) * s) / POLE_STEPS;
  const y = (hz: number) => POLE.base - ((POLE.base - POLE.top) * Math.log2(hz / lo)) / OCTAVES;
  // The strands: the step's note an octave apart, each from where it enters
  // at the bottom to where it leaves at the top.
  const first = Math.floor(Math.log2(lo / C0_HZ)) - POLE_STEPS / SEMITONES;
  const strands = Array.from({ length: OCTAVES + POLE_STEPS / SEMITONES }, (_, j) => first + j);
  const centre = Array.from({ length: POLE_STEPS * 8 + 1 }, (_, j) => j / 8)
    .map((s) => `${x(s).toFixed(2)},${y(centreHz(envelope, s)).toFixed(2)}`)
    .join(" ");
  const stops = Array.from({ length: 25 }, (_, j) => j / 24);
  return (
    <svg
      viewBox={`0 0 ${POLE.width} ${POLE.height}`}
      role="img"
      aria-label={t("experiments.shepard.view_pole")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <linearGradient id={fade} gradientUnits="userSpaceOnUse" x1={0} y1={POLE.base} x2={0} y2={POLE.top}>
          {stops.map((u) => (
            <stop key={u} offset={u} stopColor={hue(BAR_HUE)} stopOpacity={weight(envelope, lo * 2 ** (u * OCTAVES))} />
          ))}
        </linearGradient>
        <clipPath id={`${fade}-clip`}>
          <rect x={POLE.left} y={POLE.top} width={POLE.right - POLE.left} height={POLE.base - POLE.top} />
        </clipPath>
      </defs>
      <g clipPath={`url(#${fade}-clip)`}>
        {strands.map((m) => (
          <line
            key={m}
            x1={x(0)}
            y1={y(C0_HZ * 2 ** m)}
            x2={x(POLE_STEPS)}
            y2={y(C0_HZ * 2 ** (m + POLE_STEPS / SEMITONES))}
            stroke={`url(#${fade})`}
            strokeWidth={3}
          />
        ))}
        <polyline points={centre} fill="none" stroke={hue(CENTRE_HUE)} strokeWidth={1.5} strokeDasharray="5 3" />
      </g>
      <line x1={POLE.left} y1={POLE.base} x2={POLE.right} y2={POLE.base} stroke="currentColor" />
      <line x1={POLE.left} y1={POLE.top} x2={POLE.left} y2={POLE.base} stroke="currentColor" />
      {[0, 12, 24].map((s) => (
        <text key={s} x={x(s)} y={POLE.base + 12} fontSize={9} textAnchor="middle" className="fill-current">
          {formatNumber(s, 0, locale)}
        </text>
      ))}
      <text x={POLE.right} y={POLE.base + 22} fontSize={8} textAnchor="end" className="fill-current">
        {t("experiments.shepard.pole.steps")}
      </text>
      {[0, OCTAVES / 2, OCTAVES].map((o) => (
        <text key={o} x={POLE.left - 3} y={y(lo * 2 ** o) + 3} fontSize={8} textAnchor="end" className="fill-current">
          {formatNumber(lo * 2 ** o, 0, locale)}
        </text>
      ))}
      <text x={POLE.left + 3} y={POLE.top + 8} fontSize={8} className="fill-current">
        Hz
      </text>
    </svg>
  );
}

export function ShepardTrick() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.shepard.sweet.trick")}</p>
      <p>{t("experiments.shepard.sweet.numbers")}</p>
      <p>{t("experiments.shepard.sweet.sources")}</p>
      <figure className="space-y-1">
        <BarberPole />
        <figcaption className="text-center text-caption text-muted">{t("experiments.shepard.pole.caption")}</figcaption>
      </figure>
    </>
  );
}
