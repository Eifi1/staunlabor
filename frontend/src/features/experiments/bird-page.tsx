import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { LoadingState, StaticLegend, seriesLegendEntries, useFrameLoop } from "@eifi1/ui-kit";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BirdComputed, BirdModel, BirdTrick } from "./bird-sections";
import { BirdView } from "./bird-views";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/bird";
import { ExhibitFrame } from "./exhibit-frame";
import { HeldAnswer, useHeld, type Held } from "./held";
import { useRunning } from "./play";
import { RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  COOLEST_C,
  RATE_C,
  TIP_M,
  WARMEST_C,
  figures,
  measuredIntervalS,
  momentOf,
  type Air,
  type BirdFigures,
} from "./simulate/bird";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Real time, five and twenty times as fast: in humid air a dip takes minutes. */
const SPEEDS = [1, 5, 20] as const;
type Speed = (typeof SPEEDS)[number];
/** The chart's humidities, %: every half per cent. */
const CHART_STEPS = 200;
const MODEL_HUE = 0;
const MEASURED_HUE = 4;

const clamp = (v: number, low: number, high: number) => Math.min(high, Math.max(low, v));

/** The room a check case's setting asks for, the rest as `air`. */
function airOf(air: Air, setting: CheckSetting): Air {
  return {
    air_c: clamp(settingNumber(setting, "air_c", air.air_c), COOLEST_C, WARMEST_C),
    humidity_pct: clamp(settingNumber(setting, "humidity_pct", air.humidity_pct), 0, 100),
  };
}

/**
 * The drinking bird (`experiments.bird`): the bird from the side dipping in
 * the rhythm the engine gives for the room's temperature and humidity, from
 * the browser port (`simulate/bird.ts`, held to the engine by
 * `simulate.test.ts`). No route: the room comes with the defaults.
 */
export function BirdPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const data = defaults.data?.bird;
  const [chosen, setAir] = useState<Air | null>(null);
  const air = chosen ?? data ?? null;
  const held = useHeld();
  return (
    <ExhibitFrame
      exhibit="bird"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.bird.at.toy")}</p>
          <p>{t("experiments.bird.at.dips")}</p>
        </>
      }
      whatHappens={<BirdModel />}
      computed={<BirdComputed />}
      sweetSpot={air ? <BirdTrick air={air} /> : <LoadingState className="py-6" label={t("common.loading")} />}
    >
      {defaults.isPending || !air ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <BirdPlay air={air} onAir={setAir} held={held} />
      )}
    </ExhibitFrame>
  );
}

/** The bird in the page's room, dipping in real time, for the overview. */
export function BirdPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const data = defaults.data?.bird;
  return data ? <BirdPlay air={data} preview paused={paused} /> : <PreviewPending />;
}

function BirdPlay({
  air,
  onAir,
  held,
  preview = false,
  paused = false,
}: { air: Air; onAir?: (next: Air) => void; held?: Held } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused });
  const [speedHere, setSpeed] = useState<Speed>(1);
  const speed = preview ? 1 : speedHere;
  const sim = useRef(0);
  const [clock, setClock] = useState(0);
  const f = useMemo(() => figures(air), [air]);

  useFrameLoop(running, (dt) => {
    sim.current += dt * speed;
    setClock(sim.current);
  });

  // A new room: the bird starts a rise anew. Standing still in it is the
  // page's moment of "tried": the answer to its question is out.
  const changeAir = (next: Air) => {
    sim.current = 0;
    setClock(0);
    onAir?.(next);
    if (!figures(next).works) held?.show();
  };

  // A check case's "Set it up": the room.
  useCheckSetting("bird", (setting) => {
    if (preview) return false;
    changeAir(airOf(air, setting));
    return true;
  });

  const view = <BirdView air={air} f={f} clock={clock} />;
  if (preview) return view;
  return (
    <WidgetCard
      title={t("experiments.bird.play.title")}
      hint={t("experiments.bird.play.hint")}
      actions={<RunPauseButton running={running} onRunningChange={setRunning} />}
    >
      <div className={`${SIDE.grid} ${SIDE.cap.md}`}>
        <div className={SIDE.top}>
          <SpeedToggle speeds={SPEEDS} value={speedHere} onChange={setSpeed} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-md`}>
          <figure className="space-y-2">
            {view}
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.bird.play.caption", { tip: formatNumber(100 * TIP_M, 1, locale) })}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <AirSliders air={air} onAir={changeAir} />
          <BirdStatus f={f} />
          <BirdTiles air={air} f={f} clock={clock} />
        </div>
      </div>
      {held && (
        <HeldAnswer held={held}>
          <DipsChart air={air} />
        </HeldAnswer>
      )}
    </WidgetCard>
  );
}

function AirSliders({ air, onAir }: { air: Air; onAir: (next: Air) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.bird.play.${key}`);
  return (
    <>
      <SliderField
        label={p("air")}
        unit="°C"
        value={air.air_c}
        min={COOLEST_C}
        max={WARMEST_C}
        step={0.5}
        digits={1}
        hint={p("air_hint")}
        onChange={(v) => onAir({ ...air, air_c: clamp(v, COOLEST_C, WARMEST_C) })}
      />
      <SliderField
        label={p("humidity")}
        unit="%"
        value={air.humidity_pct}
        min={0}
        max={100}
        step={1}
        digits={0}
        hint={p("humidity_hint")}
        onChange={(v) => onAir({ ...air, humidity_pct: clamp(Math.round(v), 0, 100) })}
      />
    </>
  );
}

/** What the reader is told: how often the bird drinks, or why it stands still. */
function BirdStatus({ f }: { f: BirdFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const text =
    f.works && f.interval_s !== null
      ? t("experiments.bird.play.works", {
          interval: formatNumber(f.interval_s, 1, locale),
          dips: formatNumber(f.dips_per_min, 1, locale),
        })
      : t("experiments.bird.play.still", {
          wet: formatNumber(f.wet_c, 1, locale),
          column: formatNumber(100 * f.most_m, 1, locale),
          tip: formatNumber(100 * TIP_M, 1, locale),
        });
  return (
    <p className="text-sm font-medium text-primary" role="status">
      {text}
    </p>
  );
}

function BirdTiles({ air, f, clock }: { air: Air; f: BirdFigures; clock: number }) {
  const { t } = useTranslation();
  const label = (key: string) => t(`experiments.bird.figures.${key}`);
  const now = momentOf(f, clock);
  return (
    <Figures
      tiles={[
        { key: "head", label: label("head"), value: now.head_c, digits: 2, unit: "°C" },
        { key: "body", label: label("body"), value: air.air_c, digits: 2, unit: "°C" },
        { key: "pressure", label: label("pressure"), value: now.pressure_pa, digits: 0, unit: "Pa" },
        { key: "column", label: label("column"), value: 100 * now.column_m, digits: 1, unit: "cm" },
        {
          key: "dips",
          label: label("dips"),
          value: f.dips_per_min,
          digits: 1,
          unit: "1/min",
          note: f.works ? undefined : label("still"),
        },
        { key: "wet", label: label("wet"), value: f.wet_c, digits: 1, unit: "°C" },
        { key: "carnot", label: label("carnot"), value: 100 * f.carnot, digits: 1, unit: "%" },
      ]}
    />
  );
}

/** The dips a minute against the humidity at the room's temperature, and
 *  what Güémez et al. measured at theirs, where they measured. */
function DipsChart({ air }: { air: Air }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const rows = useMemo(
    () =>
      Array.from({ length: CHART_STEPS + 1 }, (_, k) => {
        const humidity = (100 * k) / CHART_STEPS;
        const measured = measuredIntervalS(humidity);
        const row: Record<string, number> = {
          humidity,
          model: figures({ air_c: air.air_c, humidity_pct: humidity }).dips_per_min,
        };
        if (measured !== null) row.measured = 60 / measured;
        return row;
      }),
    [air.air_c],
  );
  const c = (key: string, values?: Record<string, string>) => t(`experiments.bird.chart.${key}`, values);
  const series = [
    { key: "model", label: c("model", { air: formatNumber(air.air_c, 1, locale) }), color: hue(MODEL_HUE) },
    {
      key: "measured",
      label: c("measured", { air: formatNumber(RATE_C, 1, locale) }),
      color: hue(MEASURED_HUE),
      dashed: true,
    },
  ];
  return (
    <div className="mt-4 space-y-2">
      <p className="text-sm text-secondary">{c("dips_hint")}</p>
      <SeriesChart
        rows={rows}
        series={series.map((s) => ({ ...s, curve: "linear" as const }))}
        axes={[{ id: "y", title: `${c("dips")} (1/min)`, format: (v) => formatNumber(v, 0, locale) }]}
        x={{ key: "humidity", title: `${c("humidity")} (%)`, format: (v) => formatNumber(v, 0, locale) }}
        valueFormat={(v) => formatNumber(v, 1, locale)}
        references={[{ axis: "x", value: air.humidity_pct, label: c("here") }]}
        animationMs={0}
      />
      <StaticLegend entries={seriesLegendEntries(series)} />
    </div>
  );
}
