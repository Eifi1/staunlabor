import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { RailwheelRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/railwheel";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { RailwheelComputed, RailwheelModel, RailwheelTrick } from "./railwheel-sections";
import { OffsetChart, SceneView } from "./railwheel-views";
import { figures, run, RUN_M, type RailwheelFigures, type Setup } from "./simulate/railwheel";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Everything the reader sets: the pair and its track, and the train's speed. */
interface Ride {
  setup: Setup;
  speed: number;
}

/** The sliders' ends: the taper in per cent, the wheels' radius in cm, the play in mm, the bend in m, the speed. */
const TAPER_PCT = [-30, 30] as const;
const RADIUS_CM = [15, 60] as const;
const PLAY_MM = [2, 12] as const;
const BEND_M = [100, 6000] as const;
const SPEED_KMH = [10, 350] as const;
/** The taper a press of "cone" gives a cylinder, and the start off the middle that a straight track is given. */
const CONE = 0.05;
const OFF_M = 0.005;
/** How fast the drawn pair runs, m/s, whatever the train's speed: its path does not depend on it. */
const PACE_MS = 12;
/** The preview's rest at the end of the track, in metres of the pair's run. */
const REST_M = 12;

const clamp = (value: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, value));

function rideOf({ speed_kmh, taper, radius_m, play_m, track, bend_m, start_m }: RailwheelRequest): Ride {
  return { setup: { taper, radius_m, play_m, track, bend_m, start_m }, speed: speed_kmh };
}

/** The tightest bend the wheels roll through by themselves, rounded up to the slider's step; `null` if it has none. */
function justRound({ tightest_m }: RailwheelFigures): number | null {
  if (tightest_m === null) return null;
  const bend = Math.max(BEND_M[0], Math.ceil(tightest_m / 10 - 1e-9) * 10);
  return bend <= BEND_M[1] ? bend : null;
}

/**
 * The wheel that steers itself (`experiments.railwheel`): two cone-shaped wheels on one axle, rolling along a straight
 * track or into a bend, from the browser port (`simulate/railwheel.ts`, held to the engine by `simulate.test.ts`). No
 * route: the start comes with the defaults.
 */
export function RailwheelPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.railwheel as RailwheelRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="railwheel"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.railwheel.at.axle")}</p>
          <p>{t("experiments.railwheel.at.you")}</p>
          <p>{t("experiments.railwheel.at.real")}</p>
        </>
      }
      whatHappens={<RailwheelModel />}
      computed={<RailwheelComputed />}
      sweetSpot={<RailwheelTrick setup={start ? rideOf(start).setup : null} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <RailwheelPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The pair swinging into the bend, again and again, for the overview. */
export function RailwheelPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.railwheel as RailwheelRequest | undefined;
  return start ? <RailwheelPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: how the pair rolls on this track, and whether a flange has to help. */
function useStatus({ setup }: Ride, shown: RailwheelFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (value: number, digits: number) => formatNumber(value, digits, locale);
  const s = (key: string, o?: Record<string, string>) => t(`experiments.railwheel.play.status.${key}`, o);
  const { taper, track, start_m, play_m } = setup;
  const off = n(Math.abs(start_m) * 1000, 1);
  const x = n(shown.contact_m ?? 0, 1);
  if (taper < 0) return shown.contact_m === null ? s("poised") : s("reversed", { x });
  if (track === "straight") {
    if (start_m === 0) return s("centred");
    return shown.wave_m === null ? s("cylinder", { off }) : s("swing", { off, wave: n(shown.wave_m, 1) });
  }
  if (shown.balance_m === null) return s("cylinder_bend", { x });
  const y = n(shown.balance_m * 1000, 2);
  if (shown.held) return s("led", { y, play: n(play_m * 1000, 1), x });
  return shown.contact_m === null ? s("free", { y, most: n(shown.largest_m * 1000, 2) }) : s("touch", { y, x });
}

/** The track, the wheels' shape and the bend they just manage, above the views. */
function RailwheelChoices({
  setup,
  shown,
  onSetup,
}: {
  setup: Setup;
  shown: RailwheelFigures;
  onSetup: (next: Setup) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.railwheel.play.${key}`);
  const bend = justRound(shown);
  const cone = Math.abs(setup.taper) || CONE;
  const tapers = { cone, cylinder: 0, reversed: -cone };
  return (
    <>
      <ToggleGroup
        label={p("track")}
        labelPlacement="above"
        size="sm"
        value={setup.track}
        onChange={(track: Setup["track"]) =>
          onSetup({ ...setup, track, start_m: track === "bend" ? 0 : Math.min(OFF_M, setup.play_m) })
        }
        options={[
          { value: "bend", label: p("tracks.bend") },
          { value: "straight", label: p("tracks.straight") },
        ]}
      />
      <ToggleGroup
        label={p("shape")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={setup.taper > 0 ? "cone" : setup.taper < 0 ? "reversed" : "cylinder"}
        onChange={(shape: keyof typeof tapers) => onSetup({ ...setup, taper: tapers[shape] })}
        options={[
          { value: "cone", label: p("shapes.cone") },
          { value: "cylinder", label: p("shapes.cylinder") },
          { value: "reversed", label: p("shapes.reversed") },
        ]}
      />
      <Button
        variant="secondary"
        size="sm"
        disabled={bend === null}
        onClick={() => bend !== null && onSetup({ ...setup, track: "bend", bend_m: bend, start_m: 0 })}
      >
        {p("tightest")}
      </Button>
    </>
  );
}

/** The pair, its track and the train's speed. */
function RailwheelSliders({ ride, onRide }: { ride: Ride; onRide: (next: Ride) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.railwheel.play.${key}`);
  const { setup, speed } = ride;
  const withSetup = (next: Partial<Setup>) => onRide({ ...ride, setup: { ...setup, ...next } });
  const play = setup.play_m * 1000;
  return (
    <>
      <SliderField
        label={p("bend")}
        unit="m"
        value={setup.bend_m}
        min={BEND_M[0]}
        max={BEND_M[1]}
        step={10}
        digits={0}
        disabled={setup.track === "straight"}
        hint={p("bend_hint")}
        onChange={(v) => withSetup({ bend_m: clamp(v, BEND_M) })}
      />
      <SliderField
        label={p("taper")}
        unit="%"
        value={setup.taper * 100}
        min={TAPER_PCT[0]}
        max={TAPER_PCT[1]}
        step={0.5}
        digits={1}
        marks={[0, 5]}
        hint={p("taper_hint")}
        onChange={(v) => withSetup({ taper: clamp(v, TAPER_PCT) / 100 })}
      />
      <SliderField
        label={p("start")}
        unit="mm"
        value={setup.start_m * 1000}
        min={-play}
        max={play}
        step={0.5}
        digits={1}
        marks={[0]}
        hint={p("start_hint")}
        onChange={(v) => withSetup({ start_m: clamp(v / 1000, [-setup.play_m, setup.play_m]) })}
      />
      <SliderField
        label={p("radius")}
        unit="cm"
        value={setup.radius_m * 100}
        min={RADIUS_CM[0]}
        max={RADIUS_CM[1]}
        step={1}
        digits={0}
        hint={p("radius_hint")}
        onChange={(v) => withSetup({ radius_m: clamp(v, RADIUS_CM) / 100 })}
      />
      <SliderField
        label={p("play")}
        unit="mm"
        value={play}
        min={PLAY_MM[0]}
        max={PLAY_MM[1]}
        step={0.5}
        digits={1}
        hint={p("play_hint")}
        onChange={(v) => {
          const play_m = clamp(v, PLAY_MM) / 1000;
          withSetup({ play_m, start_m: clamp(setup.start_m, [-play_m, play_m]) });
        }}
      />
      <SliderField
        label={p("speed")}
        unit="km/h"
        value={speed}
        min={SPEED_KMH[0]}
        max={SPEED_KMH[1]}
        step={5}
        digits={0}
        hint={p("speed_hint")}
        onChange={(v) => onRide({ ...ride, speed: clamp(v, SPEED_KMH) })}
      />
    </>
  );
}

function RailwheelTiles({ shown }: { shown: RailwheelFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.railwheel.play.${key}`);
  const swings = shown.wave_m === null ? p("no_swing") : undefined;
  const steers = shown.balance_m === null ? p("no_steering") : undefined;
  return (
    <Figures
      tiles={[
        {
          key: "balance",
          label: p("balance_tile"),
          value: shown.balance_m === null ? null : shown.balance_m * 1000,
          digits: 2,
          unit: "mm",
          note: steers,
        },
        { key: "difference", label: p("difference_tile"), value: shown.difference_m * 1000, digits: 3, unit: "mm" },
        { key: "tightest", label: p("tightest_tile"), value: shown.tightest_m, digits: 0, unit: "m", note: steers },
        { key: "wave", label: p("wave_tile"), value: shown.wave_m, digits: 1, unit: "m", note: swings },
        {
          key: "frequency",
          label: p("frequency_tile"),
          value: shown.frequency_hz,
          digits: 2,
          unit: "Hz",
          note: swings,
        },
        { key: "shake", label: p("shake_tile"), value: shown.shake_ms2, digits: 2, unit: "m/s²", note: swings },
      ]}
    />
  );
}

function RailwheelPlay({ start, preview = false, paused = false }: { start: RailwheelRequest } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [ride, setRide] = useState<Ride>(() => rideOf(start));
  const [way, setWay] = useState(0);
  const { setup, speed } = ride;
  const rolled = useMemo(() => run(setup), [setup]);
  const shown = useMemo(() => figures(setup, speed), [setup, speed]);
  const status = useStatus(ride, shown);

  useFrameLoop(running, (dt) => {
    const next = way + dt * PACE_MS;
    if (preview) setWay(next % (RUN_M + REST_M));
    else if (next >= RUN_M) {
      setWay(RUN_M);
      setRunning(false);
    } else setWay(next);
  });
  /** Another pair or track: from the start of the track again, moving unless the reader asked for less motion. */
  const change = (next: Setup) => {
    setRide({ ...ride, setup: next });
    setWay(0);
    setRunning(startsRunning());
  };
  const go = (on: boolean) => {
    if (on && way >= RUN_M) setWay(0);
    setRunning(on);
  };

  // A check case's "Set it up": its pair, its track and its speed.
  useCheckSetting("railwheel", (setting) => {
    if (preview) return false;
    const n = (key: "taper" | "radius_m" | "play_m" | "bend_m" | "start_m") => settingNumber(setting, key, setup[key]);
    setRide({
      setup: {
        taper: n("taper"),
        radius_m: n("radius_m"),
        play_m: n("play_m"),
        track: setting.track === "straight" ? "straight" : "bend",
        bend_m: n("bend_m"),
        start_m: n("start_m"),
      },
      speed: settingNumber(setting, "speed_kmh", speed),
    });
    setWay(0);
    setRunning(startsRunning());
    return true;
  });

  const x = Math.min(way, RUN_M);
  const scene = <SceneView setup={setup} rolled={rolled} x={x} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.railwheel.${key}`);
  return (
    <WidgetCard
      title={p("play.title")}
      hint={p("play.hint")}
      actions={
        <>
          <RunPauseButton running={running} started={way > 0 && way < RUN_M} onRunningChange={go} />
          <RestartButton onClick={() => setWay(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.top} space-y-4`}>
          <RailwheelChoices setup={setup} shown={shown} onSetup={change} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("play.caption")}</figcaption>
          </figure>
          <figure className="space-y-1" data-no-dock>
            <OffsetChart setup={setup} rolled={rolled} balance={shown.balance_m} x={x} />
            <figcaption className="text-center text-caption text-muted">{p("chart.caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          {/* The speed changes no path, so the pair rolls on where it is. */}
          <RailwheelSliders
            ride={ride}
            onRide={(next) => (next.setup === setup ? setRide(next) : change(next.setup))}
          />
          <RailwheelTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
