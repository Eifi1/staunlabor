/**
 * The contest: the same exchange with larger primes, Anna's work against the listener's.
 *
 * Apart from `keys-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): `DuelCard` is the second card of the play, `WorkChart` its
 * drawing, the steps on a scale of powers of ten against the prime's length. Up
 * to 26 binary digits a real exchange is made and broken (`duel`); beyond, the
 * estimate Diffie and Hellman gave (`work`), both the port's
 * (`simulate/keys.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Shuffle } from "lucide-react";
import { StaticLegend, seriesLegendEntries } from "@eifi1/ui-kit";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { ANNA_HUE, BEN_HUE, MIDDLE_HUE, raised } from "./keys-views";
import { IconAction } from "./play-controls";
import { duel, LEAST_BITS, MOST_BITS, MOST_DUEL_BITS, TRIES_PER_S, work, YEAR_S } from "./simulate/keys";
import { SIDE } from "./stage";

/** Ten to `log10`, as a figure and its power of ten once it is a million or more. */
function scientific(log10: number): { value: number; digits: number; unit: string | undefined } {
  if (log10 < 6) {
    const value = 10 ** log10;
    return { value, digits: value < 10 ? 1 : 0, unit: undefined };
  }
  const whole = Math.floor(log10);
  return { value: 10 ** (log10 - whole), digits: 1, unit: `· 10${raised(whole)}` };
}

/** The steps against the prime's length: Anna's, the tries, the shorter way, and a year of a billion tries a second. */
function WorkChart({ bits }: { bits: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.keys.chart.${key}`);
  const rows = useMemo(
    () =>
      Array.from({ length: MOST_BITS - LEAST_BITS + 1 }, (_, i) => {
        const x = LEAST_BITS + i;
        const w = work(x);
        return { x, tries: w.tries_log10, leaps: w.leaps_log10, steps: Math.log10(w.most_steps) };
      }),
    [],
  );
  const series = [
    { key: "tries", label: c("tries"), color: hue(MIDDLE_HUE) },
    { key: "leaps", label: c("leaps"), color: hue(BEN_HUE), dashed: true },
    { key: "steps", label: c("steps"), color: hue(ANNA_HUE) },
  ];
  return (
    <>
      <SeriesChart
        rows={rows}
        series={series}
        axes={[{ id: "y", title: c("axis_work"), format: (v) => `10${raised(Math.round(v))}` }]}
        x={{ key: "x", title: c("axis_bits"), format: (v) => formatNumber(v, 0, locale) }}
        references={[
          { axis: "x", value: bits },
          { axis: "y", value: Math.log10(TRIES_PER_S * YEAR_S), label: c("year") },
        ]}
      />
      <StaticLegend entries={seriesLegendEntries(series)} />
    </>
  );
}

/** The larger primes: their length and new secrets, the chart, what it takes both sides. */
export function DuelCard({
  bits,
  seed,
  onBits,
  onAgain,
}: {
  bits: number;
  seed: number;
  onBits: (bits: number) => void;
  onAgain: () => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const d = (key: string, values?: Record<string, string>) => t(`experiments.keys.duel.${key}`, values);
  const real = bits <= MOST_DUEL_BITS ? duel(bits, seed) : null;
  const w = work(bits);
  const n = (value: number) => formatNumber(value, 0, locale);
  const years = scientific(w.years_log10);
  const status = real
    ? d("status_real", {
        p: n(real.p),
        g: n(real.g),
        a: n(real.call_a),
        b: n(real.call_b),
        key: n(real.key),
        secret: n(real.a),
      })
    : w.years_log10 >= 0
      ? d("status_years", { years: `${formatNumber(years.value, years.digits, locale)} ${years.unit ?? ""}`.trim() })
      : d("status_short");
  const power = (log10: number, key: string, label: string) => ({ key, label, ...scientific(log10) });
  return (
    <WidgetCard
      title={d("title")}
      hint={d("hint")}
      actions={<IconAction icon={Shuffle} label={d("again")} disabled={!real} onClick={onAgain} />}
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            <WorkChart bits={bits} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.keys.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SliderField
            label={d("bits")}
            unit="bit"
            value={bits}
            min={LEAST_BITS}
            max={MOST_BITS}
            step={1}
            digits={0}
            marks={[MOST_DUEL_BITS]}
            hint={d("bits_hint")}
            onChange={(v) => onBits(Math.min(MOST_BITS, Math.max(LEAST_BITS, Math.round(v))))}
          />
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <Figures
            tiles={
              real
                ? [
                    { key: "steps", label: d("steps"), value: real.steps, digits: 0 },
                    { key: "tries", label: d("tries"), value: real.tries, digits: 0 },
                    {
                      key: "leaps",
                      label: d("leaps"),
                      value: real.leaps.table + real.leaps.leaps,
                      digits: 0,
                      note: d("leaps_note", { table: n(real.leaps.table), leaps: n(real.leaps.leaps) }),
                    },
                  ]
                : [
                    { key: "steps", label: d("most_steps"), value: w.most_steps, digits: 0 },
                    power(w.tries_log10, "tries", d("most_tries")),
                    power(w.leaps_log10, "leaps", d("most_leaps")),
                  ]
            }
          />
        </div>
      </div>
    </WidgetCard>
  );
}
