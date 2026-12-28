import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { FoehnRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/foehn";
import { ExhibitFrame } from "./exhibit-frame";
import { FoehnComputed, FoehnModel, FoehnTrick } from "./foehn-sections";
import { SceneView, SharesChart } from "./foehn-views";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { airAt, figures, HUMIDITY_RANGE, type Air, type Crossing, type FoehnFigures } from "./simulate/foehn";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The widest numbers the status line comes to from the start, so that its line breaks stay (measured 2026-12-27). */
const ROOM: Room = {
  at: "experiments.foehn.play.status",
  widest: {
    rising: { z: "000" },
    cloud: { z: "0'000", t: "−0.0" },
    sinking: { z: "0'000", t: "00.0" },
  },
};

/** The sliders' ends, within the engine's: a mountain the scene can hold, a valley and an air one meets. */
const CREST = [1000, 4000] as const;
const TEMP = [-10, 25] as const;
const LAPSE = [4, 9] as const;
/** The way: −1 where the air comes in, naught at the slope, one at the crest, two in the lee valley. */
const START = -1;
/** Seconds for coming in, for a climb from the valley to the crest, and for the way down. */
const SECONDS = { in: 2, climb: 4, down: 4 } as const;
/** How far beyond the lee valley the preview's clock runs before the other air sets out. */
const REST = 2.4;
/** Less warming than the page's figures can show. */
const NONE_K = 0.05;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The way `dt` seconds on: the climb as long as it is high, none for air from the crest's height. */
function advance(way: number, dt: number, c: Crossing): number {
  if (way < 0) return Math.min(0, way + dt / SECONDS.in);
  if (way >= 1) return way + dt / SECONDS.down;
  const climb = SECONDS.climb * (1 - c.source_m / c.crest_m);
  return climb < 0.05 ? 1 : Math.min(1, way + dt / climb);
}

/** The crossing a check case asks for, over the reader's. */
function setupFrom(current: Crossing, setting: CheckSetting): Crossing {
  const n = (key: keyof Crossing) => settingNumber(setting, key, current[key]);
  return {
    source_m: n("source_m"),
    crest_m: n("crest_m"),
    temp_c: n("temp_c"),
    lapse_k_km: n("lapse_k_km"),
    humidity_pct: n("humidity_pct"),
  };
}

/**
 * The warm wind from the cold mountain (`experiments.foehn`): air from any height before a mountain crosses it and
 * comes down warm, by sinking alone or with the rain's heat on top, from the browser port (`simulate/foehn.ts`, held
 * to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function FoehnPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.foehn as FoehnRequest | undefined) ?? null;
  const [chosen, setCrossing] = useState<Crossing | null>(null);
  const crossing = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="foehn"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.foehn.at.mountain")}</p>
          <p>{t("experiments.foehn.at.two")}</p>
          <p>{t("experiments.foehn.at.look")}</p>
        </>
      }
      whatHappens={<FoehnModel />}
      computed={<FoehnComputed />}
      sweetSpot={<FoehnTrick crossing={crossing} />}
    >
      {defaults.isPending || !crossing ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <FoehnPlay crossing={crossing} onCrossing={setCrossing} />
      )}
    </ExhibitFrame>
  );
}

/** Air from the valley and air from the crest's height by turns, for the overview. */
export function FoehnPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.foehn as FoehnRequest | undefined;
  return start ? <FoehnPlay crossing={start} preview paused={paused} /> : <PreviewPending />;
}

type Say = (key: string, o: Record<string, string>) => string;

/** What the reader is told: where the air is and what it does there; at the end, how warm it is and why. */
function statusOf(s: Say, f: FoehnFigures, air: Air, way: number, locale: string): string {
  const n = (v: number, d = 1) => formatNumber(v, d, locale);
  const o = { t: n(air.temp_c), z: n(air.height_m, 0) };
  if (way <= START) return s("ready", o);
  if (way < 0) return s("coming", o);
  if (way < 1) return s(air.cloudy ? "cloud" : "rising", o);
  if (way < 2) return s("sinking", o);
  if (f.warmer_k < NONE_K) return s("same", o);
  const end = { ...o, warmer: n(f.warmer_k), drawn: n(f.drawdown_k), rain: n(f.rain_k) };
  if (f.rain_k < NONE_K) return s("drawn", end);
  return s(f.drawdown_k < NONE_K ? "rained" : "both", end);
}

/** The air before the mountain and the mountain, where the air is now and the figures, in the column beside the views. */
function FoehnControls({
  crossing: c,
  onCrossing,
  f,
  status,
}: {
  crossing: Crossing;
  onCrossing: (next: Crossing) => void;
  f: FoehnFigures;
  status: string;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.foehn.play.${key}`);
  return (
    <>
      <SliderField
        label={p("source")}
        unit="m"
        value={c.source_m}
        min={0}
        max={c.crest_m}
        step={50}
        digits={0}
        marks={c.crest_m > 1800 ? [1800] : []}
        hint={p("source_hint")}
        onChange={(v) => onCrossing({ ...c, source_m: clamp(v, 0, c.crest_m) })}
      />
      <SliderField
        label={p("humidity")}
        unit="%"
        value={c.humidity_pct}
        min={HUMIDITY_RANGE[0]}
        max={HUMIDITY_RANGE[1]}
        step={1}
        digits={0}
        hint={p("humidity_hint")}
        onChange={(v) => onCrossing({ ...c, humidity_pct: clamp(v, HUMIDITY_RANGE[0], HUMIDITY_RANGE[1]) })}
      />
      <SliderField
        label={p("lapse")}
        unit="K/km"
        value={c.lapse_k_km}
        min={LAPSE[0]}
        max={LAPSE[1]}
        step={0.1}
        digits={1}
        marks={[6]}
        hint={p("lapse_hint")}
        onChange={(v) => onCrossing({ ...c, lapse_k_km: clamp(v, LAPSE[0], LAPSE[1]) })}
      />
      <SliderField
        label={p("temp")}
        unit="°C"
        value={c.temp_c}
        min={TEMP[0]}
        max={TEMP[1]}
        step={0.5}
        digits={1}
        marks={[15]}
        onChange={(v) => onCrossing({ ...c, temp_c: clamp(v, TEMP[0], TEMP[1]) })}
      />
      <SliderField
        label={p("crest")}
        unit="m"
        value={c.crest_m}
        min={CREST[0]}
        max={CREST[1]}
        step={50}
        digits={0}
        marks={[3000]}
        hint={p("crest_hint")}
        onChange={(v) => {
          const crest_m = clamp(v, CREST[0], CREST[1]);
          // Air from the crest's height stays there as the crest moves; other air keeps its height while it can.
          const source_m = c.source_m >= c.crest_m ? crest_m : Math.min(c.source_m, crest_m);
          onCrossing({ ...c, crest_m, source_m });
        }}
      />
      <StatusLine room={ROOM}>{status}</StatusLine>
      <Figures
        tiles={[
          { key: "lee", label: p("lee_tile"), value: f.lee_c, digits: 1, unit: "°C" },
          { key: "warmer", label: p("warmer_tile"), value: f.warmer_k, digits: 1, unit: "K" },
          { key: "drawn", label: p("drawn_tile"), value: f.drawdown_k, digits: 1, unit: "K" },
          { key: "rain_k", label: p("rain_k_tile"), value: f.rain_k, digits: 1, unit: "K" },
          { key: "rain", label: p("rain_tile"), value: f.rain_g_kg, digits: 1, unit: "g/kg" },
          { key: "humidity", label: p("lee_humidity_tile"), value: f.lee_humidity_pct, digits: 0, unit: "%" },
          { key: "crest", label: p("crest_tile"), value: f.crest_c, digits: 1, unit: "°C" },
          {
            key: "base",
            label: p("base_tile"),
            value: f.cloud_base_m,
            digits: 0,
            unit: "m",
            note: f.cloud_base_m === null ? p("no_cloud") : undefined,
          },
        ]}
      />
    </>
  );
}

function FoehnPlay({
  crossing: chosen,
  onCrossing,
  preview = false,
  paused = false,
}: { crossing: Crossing; onCrossing?: (next: Crossing) => void } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [way, setWay] = useState(START);
  // The preview's turn: air from the valley first, then from the crest's height.
  const [aloft, setAloft] = useState(false);
  const crossing = useMemo(
    () => (preview ? { ...chosen, source_m: aloft ? chosen.crest_m : 0 } : chosen),
    [preview, chosen, aloft],
  );
  const f = useMemo(() => figures(crossing), [crossing]);
  const air = airAt(crossing, clamp(way, 0, 2));

  useFrameLoop(running, (dt) => {
    const next = advance(way, dt, crossing);
    if (preview) {
      if (next >= REST) setAloft(!aloft);
      setWay(next >= REST ? START : next);
      return;
    }
    // The air stops in the lee valley.
    setWay(Math.min(next, 2));
    if (next >= 2) setRunning(false);
  });

  /** Another air sets out; for a reader who asked for reduced motion it waits for the start. */
  const send = (next: Crossing) => {
    onCrossing?.(next);
    setWay(START);
    setRunning(startsRunning());
  };

  // A check case's "Set it up": its air, on its way.
  useCheckSetting("foehn", (setting) => {
    if (preview || !onCrossing) return false;
    send(setupFrom(crossing, setting));
    return true;
  });

  const scene = <SceneView crossing={crossing} f={f} air={air} way={clamp(way, START, 2)} />;
  if (preview || !onCrossing) return scene;

  const p = (key: string) => t(`experiments.foehn.play.${key}`);
  /** Over the mountain again where the air has arrived. */
  const go = (on: boolean) => {
    if (on && way >= 2) setWay(START);
    setRunning(on);
  };
  const status = statusOf((key, o) => t(`experiments.foehn.play.status.${key}`, o), f, air, way, locale);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={go} started={way > START && way < 2} />
          <RestartButton onClick={() => setWay(START)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.top} flex flex-wrap gap-2`}>
          <Button variant="secondary" size="sm" onClick={() => send({ ...crossing, source_m: 0 })}>
            {p("from_valley")}
          </Button>
          <Button variant="secondary" size="sm" onClick={() => send({ ...crossing, source_m: crossing.crest_m })}>
            {p("from_aloft")}
          </Button>
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-1">
            <SharesChart crossing={crossing} f={f} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.foehn.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <FoehnControls crossing={crossing} onCrossing={onCrossing} f={f} status={status} />
        </div>
      </div>
    </WidgetCard>
  );
}
