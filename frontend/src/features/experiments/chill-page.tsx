import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { LoadingState, StaticLegend, seriesLegendEntries, useFrameLoop } from "@eifi1/ui-kit";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { ChillComputed, ChillModel, ChillTrick } from "./chill-sections";
import { FaceView, PathView } from "./chill-views";
import { CHECKS } from "./checks/chill";
import { ExhibitFrame } from "./exhibit-frame";
import { HeldAnswer, useHeld, type Held } from "./held";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  BEAUFORT_KMH,
  COLDEST_AIR_C,
  RISKS,
  STRONGEST_WIND_KMH,
  WARMEST_AIR_C,
  beaufort,
  face,
  figures,
  freezeMinutes,
  windChillC,
  type Chill,
  type ChillFigures,
} from "./simulate/chill";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The wind's slider from Environment Canada's 5 km/h to a storm's 100. */
const LEAST_WIND_KMH = 5;
/** Above this wind, Environment Canada warns, skin can freeze faster than its bands say. */
const GUSTY_KMH = 50;
/** The preview's wind, from 5 to 80 km/h and back in this long, s. */
const PREVIEW = { from: 5, to: 80, period_s: 8 } as const;
/** The chart's air temperatures, °C, and its wind every km/h. */
const CHART_AIRS = [10, 0, -10, -20, -30, -40, -50] as const;

const clamp = (v: number, low: number, high: number) => Math.min(high, Math.max(low, v));

/** The weather a check case's setting asks for, the rest as `chill`. */
function chillOf(chill: Chill, setting: CheckSetting): Chill {
  return {
    air_c: clamp(settingNumber(setting, "air_c", chill.air_c), COLDEST_AIR_C, WARMEST_AIR_C),
    wind_kmh: clamp(settingNumber(setting, "wind_kmh", chill.wind_kmh), LEAST_WIND_KMH, STRONGEST_WIND_KMH),
  };
}

/**
 * The felt temperature (`experiments.chill`): a face in the wind and a
 * thermometer beside it, the index of 2001 and the face's model behind it,
 * from the browser port (`simulate/chill.ts`, held to the engine by
 * `simulate.test.ts`). No route: the weather comes with the defaults.
 */
export function ChillPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const data = defaults.data?.chill;
  const [built, setBuilt] = useState<Chill | null>(null);
  const chill = built ?? data ?? null;
  const held = useHeld();
  return (
    <ExhibitFrame
      exhibit="chill"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.chill.at.report")}</p>
          <p>{t("experiments.chill.at.question")}</p>
        </>
      }
      whatHappens={<ChillModel />}
      computed={<ChillComputed />}
      sweetSpot={chill ? <ChillTrick chill={chill} /> : <LoadingState className="py-6" label={t("common.loading")} />}
    >
      {defaults.isPending || !chill ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <ChillPlay chill={chill} onChill={setBuilt} held={held} />
          <ChillChart chill={chill} />
        </>
      )}
    </ExhibitFrame>
  );
}

/** The page's air, the wind rising from a breeze to a storm and falling again. */
export function ChillPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const data = defaults.data?.chill;
  return data ? <ChillPlay chill={data} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader reads beside the views: the status, the band of risk and,
 *  where Environment Canada gives them, the minutes to freezing. */
function ChillStatus({ chill, stated }: { chill: Chill; stated: ChillFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const band = stated.risk;
  const minutes = freezeMinutes(band);
  const status = t("experiments.chill.play.status", {
    air: formatNumber(chill.air_c, 0, locale),
    wind: formatNumber(chill.wind_kmh, 0, locale),
    force: t(`experiments.chill.beaufort.${stated.beaufort}`),
    felt: formatNumber(stated.reported_c, 0, locale),
  });
  const freeze =
    minutes === null
      ? ""
      : minutes[0] === 0
        ? t("experiments.chill.play.freeze_under", { high: minutes[1] })
        : t("experiments.chill.play.freeze", { low: minutes[0], high: minutes[1] });
  const gusts = minutes !== null && chill.wind_kmh > GUSTY_KMH ? t("experiments.chill.play.gusts") : "";
  const warning = [t(`experiments.chill.play.risk.${band}`), freeze, gusts].filter(Boolean).join(" ");
  return (
    <>
      <p className="text-sm font-medium text-primary" role="status">
        {status}
      </p>
      <p className="text-sm text-secondary">{warning}</p>
    </>
  );
}

function ChillPlay({
  chill,
  onChill,
  held,
  preview = false,
  paused = false,
}: {
  chill: Chill;
  onChill?: (next: Chill) => void;
  held?: Held;
} & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const [clock, setClock] = useState(0);
  useFrameLoop(preview && !paused, (dt) => setClock((s) => s + dt));
  const wind = preview
    ? PREVIEW.from + ((PREVIEW.to - PREVIEW.from) * (1 - Math.cos((2 * Math.PI * clock) / PREVIEW.period_s))) / 2
    : chill.wind_kmh;
  const model = useMemo(() => face(chill.air_c, wind), [chill.air_c, wind]);
  const stated = useMemo(() => figures(chill), [chill]);

  // A check case's "Set it up": the air and the wind.
  useCheckSetting("chill", (setting) => {
    if (preview) return false;
    onChill?.(chillOf(chill, setting));
    return true;
  });

  const shown = held?.shown ?? false;
  const view = <FaceView airC={chill.air_c} windKmh={wind} face={model} shown={shown} />;
  if (preview) return view;

  return (
    <WidgetCard title={t("experiments.chill.play.title")} hint={t("experiments.chill.play.hint")}>
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            {view}
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.chill.play.caption_face")}
            </figcaption>
          </figure>
          {held && (
            <HeldAnswer held={held}>
              <p className="text-sm">
                {t("experiments.chill.play.thermometer", { air: formatNumber(chill.air_c, 0, locale) })}
              </p>
            </HeldAnswer>
          )}
          <figure className="space-y-2">
            <PathView airC={chill.air_c} face={model} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.chill.play.caption_path")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <ChillControls chill={chill} onChill={onChill} held={held} />
          <ChillStatus chill={chill} stated={stated} />
          <ChillTiles chill={chill} stated={stated} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}

function ChillTiles({ chill, stated, shown }: { chill: Chill; stated: ChillFigures; shown: boolean }) {
  const { t } = useTranslation();
  return (
    <Figures
      tiles={[
        { key: "felt", label: t("experiments.chill.figures.felt"), value: stated.reported_c, digits: 0, unit: "°C" },
        { key: "force", label: t("experiments.chill.figures.force"), value: stated.beaufort, digits: 0 },
        { key: "skin", label: t("experiments.chill.figures.skin"), value: stated.face.skin_c, digits: 1, unit: "°C" },
        {
          key: "loss",
          label: t("experiments.chill.figures.loss"),
          value: stated.face.loss_w_m2,
          digits: 0,
          unit: "W/m²",
        },
        {
          key: "thermometer",
          label: t("experiments.chill.figures.thermometer"),
          value: chill.air_c,
          digits: 0,
          unit: "°C",
          held: !shown,
        },
      ]}
    />
  );
}

/** The air's temperature and the wind, its Beaufort forces marked under the track. */
function ChillControls({ chill, onChill, held }: { chill: Chill; onChill?: (next: Chill) => void; held?: Held }) {
  const { t } = useTranslation();
  const marks = BEAUFORT_KMH.filter((v) => v >= LEAST_WIND_KMH && v <= STRONGEST_WIND_KMH).map((v) => ({
    value: v,
    label: String(beaufort(v)),
  }));
  return (
    <>
      <SliderField
        label={t("experiments.chill.play.air")}
        unit="°C"
        value={chill.air_c}
        min={COLDEST_AIR_C}
        max={WARMEST_AIR_C}
        step={1}
        digits={0}
        hint={t("experiments.chill.play.air_hint")}
        onChange={(v) => onChill?.({ ...chill, air_c: clamp(v, COLDEST_AIR_C, WARMEST_AIR_C) })}
      />
      <SliderField
        label={t("experiments.chill.play.wind")}
        unit="km/h"
        value={chill.wind_kmh}
        min={LEAST_WIND_KMH}
        max={STRONGEST_WIND_KMH}
        step={1}
        digits={0}
        marks={marks}
        hint={t("experiments.chill.play.wind_hint")}
        onChange={(v) => {
          onChill?.({ ...chill, wind_kmh: clamp(v, LEAST_WIND_KMH, STRONGEST_WIND_KMH) });
          // Tried: the wind turned, the thermometer's answer is the reader's to see.
          held?.show();
        }}
      />
    </>
  );
}

/** The felt temperature against the wind for air from 10 to −50 °C, the
 *  bands where skin can freeze marked across, the reader's weather a point. */
function ChillChart({ chill }: { chill: Chill }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const rows = useMemo(
    () =>
      Array.from({ length: STRONGEST_WIND_KMH - LEAST_WIND_KMH + 1 }, (_, k) => {
        const v = LEAST_WIND_KMH + k;
        return Object.fromEntries([["v", v], ...CHART_AIRS.map((a) => [`t${a}`, windChillC(a, v)])]) as Record<
          string,
          number
        >;
      }),
    [],
  );
  const series = CHART_AIRS.map((a, i) => ({
    key: `t${a}`,
    label: t("experiments.chill.chart.air", { t: formatNumber(a, 0, locale) }),
    color: hue(i),
  }));
  const zones = RISKS.filter(([band]) => freezeMinutes(band) !== null).map(([band, warmest]) => ({
    key: band,
    axis: "y",
    value: warmest,
    label: t(`experiments.chill.chart.zone.${band}`),
    tone: "danger" as const,
  }));
  return (
    <WidgetCard title={t("experiments.chill.chart.title")} hint={t("experiments.chill.chart.hint")}>
      <SeriesChart
        rows={rows}
        series={series}
        axes={[
          {
            id: "y",
            title: `${t("experiments.chill.chart.felt")} (°C)`,
            format: (v) => formatNumber(v, 0, locale),
          },
        ]}
        x={{
          key: "v",
          title: `${t("experiments.chill.chart.wind")} (km/h)`,
          format: (v) => formatNumber(v, 0, locale),
        }}
        references={zones}
        markers={[
          {
            x: chill.wind_kmh,
            y: windChillC(chill.air_c, chill.wind_kmh),
            label: t("experiments.chill.chart.here", { air: formatNumber(chill.air_c, 0, locale) }),
          },
        ]}
      />
      <StaticLegend entries={seriesLegendEntries(series)} />
    </WidgetCard>
  );
}
