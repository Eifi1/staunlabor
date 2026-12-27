import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { MountainRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/mountain";
import { ExhibitFrame } from "./exhibit-frame";
import { MountainComputed, MountainModel, MountainTrick } from "./mountain-sections";
import { SceneView } from "./mountain-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  CREST_M,
  CREST_RANGE,
  HUMIDITY_PCT,
  HUMIDITY_RANGE,
  LEAST_RISE_M,
  TEMP_C,
  TEMP_RANGE,
  VALLEY_M,
  VALLEY_RANGE,
  figures,
  parcelAt,
  profile,
  type Climb,
  type MountainFigures,
  type Parcel,
} from "./simulate/mountain";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The widest numbers the status line comes to from the start, so that its line breaks stay (measured 2026-12-27). */
const ROOM: Room = {
  at: "experiments.mountain.play.status",
  widest: {
    rising: { z: "0'000" },
    cloud: { t: "−0.0" },
    sinking: { z: "0'000", t: "00.0" },
  },
};

/** The crest's slider starts at 500 m: a hill lower than that makes no cloud worth the name. */
const CREST_LOWEST = 500;
/** The parcel takes four seconds up the windward side and four down the lee. */
const SECONDS_PER_SIDE = 4;
/** The preview's loop: the way over the mountain and a moment's rest in the lee valley. */
const PREVIEW_LOOP = 2.5;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The climb a check case asks for, over the reader's. */
function setupFrom(current: Climb, setting: CheckSetting): Climb {
  const n = (key: keyof Climb) => settingNumber(setting, key, current[key]);
  return { valley_m: n("valley_m"), crest_m: n("crest_m"), temp_c: n("temp_c"), humidity_pct: n("humidity_pct") };
}

/**
 * Why it is colder on the mountain (`experiments.mountain`): a parcel of air
 * driven over a mountain, cooling at 9.8 K a kilometre while it is clear and
 * more slowly in its cloud, raining out, and coming down the lee warmer and
 * drier: the Föhn. From the browser port (`simulate/mountain.ts`, held to the
 * engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function MountainPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.mountain as MountainRequest | undefined) ?? null;
  const [chosen, setClimb] = useState<Climb | null>(null);
  const climb = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="mountain"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.mountain.at.board")}</p>
          <p>{t("experiments.mountain.at.climb")}</p>
          <p>{t("experiments.mountain.at.foehn")}</p>
        </>
      }
      whatHappens={<MountainModel />}
      computed={<MountainComputed />}
      sweetSpot={<MountainTrick climb={climb} />}
    >
      {defaults.isPending || !climb ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <MountainPlay climb={climb} onClimb={setClimb} />
      )}
    </ExhibitFrame>
  );
}

/** The page's parcel over the Säntis, again and again, for the overview. */
export function MountainPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.mountain as MountainRequest | undefined;
  return start ? <MountainPlay climb={start} preview paused={paused} /> : <PreviewPending />;
}

type Say = (key: string, o?: Record<string, string>) => string;

/** What the reader is told: where the parcel is and what it does there. */
function statusOf(s: Say, f: MountainFigures, parcel: Parcel, way: number, locale: string): string {
  const n = (v: number, d = 1) => formatNumber(v, d, locale);
  const o = {
    t: n(parcel.temp_c),
    z: n(parcel.height_m, 0),
    rate: n(parcel.lapse_k_km),
    rh: n(parcel.humidity_pct, 0),
  };
  if (way <= 0) return s("ready", o);
  if (way >= 2) return f.cloudy ? s("foehn", { ...o, warmer: n(f.foehn_k) }) : s("same", o);
  if (way > 1) return s("sinking", o);
  return s(parcel.cloudy ? "cloud" : "rising", o);
}

/** The valley's air and the mountain, the parcel now and the figures, in the column beside the views. */
function MountainControls({
  climb,
  onClimb,
  f,
  parcel,
  way,
}: {
  climb: Climb;
  onClimb: (next: Climb) => void;
  f: MountainFigures;
  parcel: Parcel;
  way: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.mountain.play.${key}`);
  return (
    <>
      <SliderField
        label={p("temp")}
        unit="°C"
        value={climb.temp_c}
        min={TEMP_RANGE[0]}
        max={TEMP_RANGE[1]}
        step={0.1}
        digits={1}
        marks={[TEMP_C]}
        hint={p("temp_hint")}
        onChange={(v) => onClimb({ ...climb, temp_c: clamp(v, TEMP_RANGE[0], TEMP_RANGE[1]) })}
      />
      <SliderField
        label={p("humidity")}
        unit="%"
        value={climb.humidity_pct}
        min={HUMIDITY_RANGE[0]}
        max={HUMIDITY_RANGE[1]}
        step={1}
        digits={0}
        marks={[HUMIDITY_PCT]}
        hint={p("humidity_hint")}
        onChange={(v) => onClimb({ ...climb, humidity_pct: clamp(v, HUMIDITY_RANGE[0], HUMIDITY_RANGE[1]) })}
      />
      <SliderField
        label={p("crest")}
        unit="m"
        value={climb.crest_m}
        min={CREST_LOWEST}
        max={CREST_RANGE[1]}
        step={10}
        digits={0}
        marks={[CREST_M]}
        hint={p("crest_hint")}
        onChange={(v) =>
          onClimb({
            ...climb,
            crest_m: clamp(v, Math.max(CREST_LOWEST, climb.valley_m + LEAST_RISE_M), CREST_RANGE[1]),
          })
        }
      />
      <SliderField
        label={p("valley")}
        unit="m"
        value={climb.valley_m}
        min={VALLEY_RANGE[0]}
        max={VALLEY_RANGE[1]}
        step={10}
        digits={0}
        marks={[VALLEY_M]}
        hint={p("valley_hint")}
        onChange={(v) =>
          onClimb({
            ...climb,
            valley_m: clamp(v, VALLEY_RANGE[0], Math.min(VALLEY_RANGE[1], climb.crest_m - LEAST_RISE_M)),
          })
        }
      />
      <StatusLine room={ROOM}>
        {statusOf((key, o) => t(`experiments.mountain.play.status.${key}`, o), f, parcel, way, locale)}
      </StatusLine>
      {!f.cloudy && (
        <p className="text-sm text-muted">
          {t("experiments.mountain.play.clear", { z: formatNumber(f.cloud_base_m, 0, locale) })}
        </p>
      )}
      <Figures
        tiles={[
          { key: "base", label: p("base_tile"), value: f.cloud_base_m, digits: 0, unit: "m" },
          { key: "crest", label: p("crest_tile"), value: f.crest_c, digits: 1, unit: "°C" },
          { key: "standard", label: p("standard_tile"), value: f.standard_crest_c, digits: 1, unit: "°C" },
          { key: "climb", label: p("climb_tile"), value: f.climb_lapse_k_km, digits: 1, unit: "K/km" },
          { key: "lee", label: p("lee_tile"), value: f.lee_c, digits: 1, unit: "°C" },
          { key: "foehn", label: p("foehn_tile"), value: f.foehn_k, digits: 1, unit: "K" },
          { key: "rain", label: p("rain_tile"), value: f.rain_g_kg, digits: 2, unit: "g/kg" },
          { key: "humidity", label: p("lee_rh_tile"), value: f.lee_humidity_pct, digits: 0, unit: "%" },
          { key: "pressure", label: p("pressure_tile"), value: f.crest_pa / 100, digits: 0, unit: "hPa" },
        ]}
      />
    </>
  );
}

function MountainPlay({
  climb,
  onClimb,
  preview = false,
  paused = false,
}: { climb: Climb; onClimb?: (next: Climb) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  // The way: naught in the valley, one at the crest, two back in the lee valley.
  const [way, setWay] = useState(0);
  const f = useMemo(() => figures(climb), [climb]);
  const path = useMemo(() => profile(climb), [climb]);
  const parcel = parcelAt(climb, clamp(way, 0, 2));

  useFrameLoop(running, (dt) => {
    if (preview) {
      setWay((w) => (w + dt / SECONDS_PER_SIDE) % PREVIEW_LOOP);
      return;
    }
    // The parcel stops in the lee valley.
    const next = way + dt / SECONDS_PER_SIDE;
    setWay(Math.min(next, 2));
    if (next >= 2) setRunning(false);
  });

  // A check case's "Set it up": its climb, the parcel back in the valley and on its way.
  useCheckSetting("mountain", (setting) => {
    if (preview || !onClimb) return false;
    onClimb(setupFrom(climb, setting));
    setWay(0);
    setRunning(true);
    return true;
  });

  const scene = <SceneView climb={climb} f={f} profile={path} parcel={parcel} way={clamp(way, 0, 2)} />;
  if (preview || !onClimb) return scene;

  const p = (key: string) => t(`experiments.mountain.play.${key}`);
  /** Over the mountain again from the valley where it has arrived. */
  const go = (on: boolean) => {
    if (on && way >= 2) setWay(0);
    setRunning(on);
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={go} started={way > 0 && way < 2} />
          <RestartButton onClick={() => setWay(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <MountainControls climb={climb} onClimb={onClimb} f={f} parcel={parcel} way={way} />
        </div>
      </div>
    </WidgetCard>
  );
}
