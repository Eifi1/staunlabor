import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { GeostationRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/geostation";
import { ExhibitFrame } from "./exhibit-frame";
import { GeostationComputed, GeostationModel, GeostationTrick } from "./geostation-sections";
import { OrbitView } from "./geostation-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  DAY_HEIGHT_KM,
  figures,
  HEIGHTS_KM,
  lapS,
  MOST_TILT_DEG,
  TURN_S,
  type GeostationFigures,
  type Setup,
} from "./simulate/geostation";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The sliders' ends of the house's latitude and of the satellite's place east of it, degrees. */
const LATITUDES = [-90, 90] as const;
const EASTS = [-90, 90] as const;
/** A turn of the Earth, and a lap of a low satellite, take at least so many seconds on the page. */
const TURN_SHOWN_S = 24;
const LAP_SHOWN_S = 12;
/** A satellite this high above the horizon stands overhead, degrees. */
const OVERHEAD_DEG = 89.5;

/** The buttons: the page's own satellite, one too low, one on a tilted orbit, one of a low swarm. */
const PRESETS = [
  ["tv", { height_km: DAY_HEIGHT_KM, tilt_deg: 0, east_deg: 10.7 }],
  ["low", { height_km: DAY_HEIGHT_KM - 1000, tilt_deg: 0, east_deg: 10.7 }],
  ["tilted", { height_km: DAY_HEIGHT_KM, tilt_deg: 10, east_deg: 10.7 }],
  ["swarm", { height_km: 550, tilt_deg: 53, east_deg: 5 }],
] as const;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The seconds of the satellite's time that pass in one of the page's. */
const pace = (s: Setup) => Math.min(TURN_S / TURN_SHOWN_S, lapS(s.height_km) / LAP_SHOWN_S);

/** A compass direction in whole degrees, north 0 and never 360. */
const compass = (degrees: number) => Math.round(degrees) % 360;

/** The page's words, and a number in the reader's language. */
function useWords() {
  const { t } = useTranslation();
  const locale = useLocale();
  return {
    p: (key: string, o?: Record<string, string>) => t(`experiments.geostation.play.${key}`, o),
    n: (value: number, digits: number) => formatNumber(value, digits, locale),
  };
}

/** The setup a check case asks for, over the reader's. */
function setupFrom(was: Setup, setting: CheckSetting): Setup {
  const n = (key: keyof Setup) => settingNumber(setting, key, was[key]);
  return { height_km: n("height_km"), tilt_deg: n("tilt_deg"), lat_deg: n("lat_deg"), east_deg: n("east_deg") };
}

/**
 * The satellite that stands still (`experiments.geostation`): a satellite round the turning Earth and a dish aimed at it
 * once, from the browser port (`simulate/geostation.ts`, held to the engine by `simulate.test.ts`). No route: the start
 * comes with the defaults.
 */
export function GeostationPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.geostation as GeostationRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="geostation"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.geostation.at.roofs")}</p>
          <p>{t("experiments.geostation.at.turn")}</p>
          <p>{t("experiments.geostation.at.you")}</p>
        </>
      }
      whatHappens={<GeostationModel />}
      computed={<GeostationComputed />}
      sweetSpot={<GeostationTrick />}
    >
      {start ? <GeostationPlay start={start} /> : <BuildPending pending={defaults.isPending} error={defaults.error} />}
    </ExhibitFrame>
  );
}

/** The satellite going round with the turning Earth, for the overview. */
export function GeostationPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.geostation as GeostationRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused = false }: { start: Setup } & Pick<PreviewMode, "paused">) {
  const { running } = useRunning({ preview: true, paused });
  const [seconds, setSeconds] = useState(0);
  useFrameLoop(running, (dt) => setSeconds((was) => (was + dt * pace(start)) % TURN_S));
  return <OrbitView setup={start} seconds={seconds} />;
}

/** How long the fixed dish hears the satellite, in words. */
function useStatus(shown: GeostationFigures): string {
  const { p, n } = useWords();
  if (shown.elevation_deg <= 0) return p("status.below");
  if (shown.still) {
    if (shown.elevation_deg > OVERHEAD_DEG || shown.azimuth_deg === null) return p("status.still_overhead");
    return p("status.still", { up: n(shown.elevation_deg, 1), round: n(compass(shown.azimuth_deg), 0) });
  }
  const s = shown.sight_s;
  if (s === null) return p("status.stays");
  if (s < 120) return p("status.leaves", { time: `${n(s, 1)} s` });
  return p("status.leaves", { time: s < 7200 ? `${n(s / 60, 0)} min` : `${n(s / 3600, 1)} h` });
}

/** The orbit's height and tilt, the house's latitude and the satellite's place. */
function GeostationSliders({ setup, onChange }: { setup: Setup; onChange: (change: Partial<Setup>) => void }) {
  const { p } = useWords();
  return (
    <>
      <SliderField
        label={p("height")}
        unit="km"
        value={setup.height_km}
        min={HEIGHTS_KM[0]}
        max={HEIGHTS_KM[1]}
        step={1}
        digits={0}
        log
        marks={[550, DAY_HEIGHT_KM]}
        hint={p("height_hint")}
        onChange={(v) => onChange({ height_km: clamp(v, HEIGHTS_KM) })}
      />
      <SliderField
        label={p("tilt")}
        unit="°"
        value={setup.tilt_deg}
        min={0}
        max={MOST_TILT_DEG}
        step={1}
        digits={0}
        hint={p("tilt_hint")}
        onChange={(v) => onChange({ tilt_deg: clamp(v, [0, MOST_TILT_DEG]) })}
      />
      <SliderField
        label={p("lat")}
        unit="°"
        value={setup.lat_deg}
        min={LATITUDES[0]}
        max={LATITUDES[1]}
        step={0.1}
        digits={1}
        marks={[0, 47.4]}
        hint={p("lat_hint")}
        onChange={(v) => onChange({ lat_deg: clamp(v, LATITUDES) })}
      />
      <SliderField
        label={p("east")}
        unit="°"
        value={setup.east_deg}
        min={EASTS[0]}
        max={EASTS[1]}
        step={0.1}
        digits={1}
        marks={[0]}
        hint={p("east_hint")}
        onChange={(v) => onChange({ east_deg: clamp(v, EASTS) })}
      />
    </>
  );
}

/** The lap, the slip over the ground, the dish's direction and the signal's way. */
function GeostationTiles({ shown }: { shown: GeostationFigures }) {
  const { p } = useWords();
  const drift = shown.drift_deg_day;
  const slip = drift === null ? null : Math.abs(drift);
  const round = shown.azimuth_deg === null ? null : compass(shown.azimuth_deg);
  const way = drift === null || Math.abs(drift) < 0.05 ? undefined : p(drift > 0 ? "eastward" : "westward");
  return (
    <Figures
      tiles={[
        { key: "lap", label: p("tiles.lap"), value: shown.lap_s / 3600, digits: 2, unit: "h" },
        { key: "drift", label: p("tiles.drift"), value: slip, digits: 1, unit: "°", note: way },
        { key: "up", label: p("tiles.up"), value: shown.elevation_deg, digits: 1, unit: "°" },
        { key: "round", label: p("tiles.round"), value: round, digits: 0, unit: "°", note: p("compass") },
        { key: "distance", label: p("tiles.distance"), value: shown.distance_km, digits: 0, unit: "km" },
        { key: "delay", label: p("tiles.delay"), value: shown.delay_ms, digits: 1, unit: "ms" },
        { key: "share", label: p("tiles.share"), value: 100 * shown.share, digits: 1, unit: "%" },
        { key: "edge", label: p("tiles.edge"), value: shown.reach_deg, digits: 1, unit: "°" },
        { key: "speed", label: p("tiles.speed"), value: shown.speed_km_s, digits: 2, unit: "km/s" },
      ]}
    />
  );
}

function GeostationPlay({ start }: { start: Setup }) {
  const { p } = useWords();
  const { running, setRunning } = useRunning({});
  const [setup, setSetup] = useState<Setup>(start);
  const [seconds, setSeconds] = useState(0);
  const shown = useMemo(() => figures(setup), [setup]);
  const status = useStatus(shown);
  useFrameLoop(running, (dt) => setSeconds((was) => was + dt * pace(setup)));

  /** Another orbit or another house: the dish is aimed anew. */
  const change = (next: Partial<Setup>) => {
    setSetup((was) => ({ ...was, ...next }));
    setSeconds(0);
  };

  // A check case's "Set it up": its orbit and its house.
  useCheckSetting("geostation", (setting) => {
    change(setupFrom(setup, setting));
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} />
          <RestartButton onClick={() => setSeconds(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} flex flex-wrap gap-2`}>
          {PRESETS.map(([key, orbit]) => (
            <Button key={key} variant="secondary" size="sm" onClick={() => change(orbit)}>
              {p(`presets.${key}`)}
            </Button>
          ))}
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <OrbitView setup={setup} seconds={seconds} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <GeostationSliders setup={setup} onChange={change} />
          <GeostationTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
