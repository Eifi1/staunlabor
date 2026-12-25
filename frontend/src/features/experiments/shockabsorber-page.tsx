import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { ShockabsorberRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/shockabsorber";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { ShockabsorberComputed, ShockabsorberModel, ShockabsorberTrick } from "./shockabsorber-sections";
import { BodyChart, LoadChart, SceneView } from "./shockabsorber-views";
import {
  DAMPERS_NSM,
  HEIGHTS_M,
  KEEP,
  RUN_S,
  SPEEDS_KMH,
  SPRINGS_NM,
  STEP_S,
  drive,
  figures,
  type Moment,
  type Ride,
  type RideFigures,
} from "./simulate/shockabsorber";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The drive begins this long before the wheel meets the bump, s. */
const START_S = -0.4;
/** The preview runs at a quarter speed and begins anew after this long, s. */
const PREVIEW_SPEED = 0.25;
const PREVIEW_START_S = -0.3;
const PREVIEW_END_S = 2.5;
const SPEEDS = [1, 0.25] as const;

/** The dampers one press sets, N·s/m: none, a worn one, a good one, a very hard one. */
const DAMPERS = { none: 0, worn: 375, good: 1500, hard: 5000 } as const;
const DAMPER_NAMES = Object.keys(DAMPERS) as (keyof typeof DAMPERS)[];

const clamp = (value: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, value));

/** The drive at `t`, between its two nearest kept moments; before the bump the car at rest. */
function momentAt(moments: readonly Moment[], t: number): Moment {
  if (t <= 0) return { ...moments[0], t };
  const at = Math.min(t / (KEEP * STEP_S), moments.length - 1);
  const [a, b] = [moments[Math.floor(at)], moments[Math.ceil(at)]];
  const share = at - Math.floor(at);
  const mix = (key: keyof Moment) => a[key] + (b[key] - a[key]) * share;
  return {
    t: mix("t"),
    body: mix("body"),
    wheel: mix("wheel"),
    road: mix("road"),
    load: mix("load"),
    push: mix("push"),
    heat: mix("heat"),
  };
}

/**
 * Springs alone will not do (`experiments.shockabsorber`): a quarter of a car on its spring, with or without a
 * damper, driven over a bump, from the browser port (`simulate/shockabsorber.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function ShockabsorberPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.shockabsorber as ShockabsorberRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="shockabsorber"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.shockabsorber.at.car")}</p>
          <p>{t("experiments.shockabsorber.at.you")}</p>
          <p>{t("experiments.shockabsorber.at.real")}</p>
        </>
      }
      whatHappens={<ShockabsorberModel />}
      computed={<ShockabsorberComputed />}
      sweetSpot={<ShockabsorberTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <ShockabsorberPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The car over the bump without a damper, slowed down, for the overview. */
export function ShockabsorberPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.shockabsorber as ShockabsorberRequest | undefined;
  return start ? <ShockabsorberPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: when the body is calm, and whether the wheel keeps to the road. */
function useStatus(ride: Ride, shown: RideFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, o?: Record<string, string>) => t(`experiments.shockabsorber.play.status.${key}`, o);
  const calm =
    ride.damper_nsm === 0
      ? s("none")
      : shown.calm_s === null
        ? s("weak")
        : s("calm", { s: formatNumber(shown.calm_s, 1, locale) });
  return `${calm} ${shown.air_s > 0 ? s("air", { s: formatNumber(shown.air_s, 2, locale) }) : s("ground")}`;
}

function ShockabsorberSliders({ ride, onChange }: { ride: Ride; onChange: (next: Partial<Ride>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.shockabsorber.play.${key}`);
  return (
    <>
      <SliderField
        label={p("damper")}
        unit="N·s/m"
        value={ride.damper_nsm}
        min={DAMPERS_NSM[0]}
        max={DAMPERS_NSM[1]}
        step={25}
        digits={0}
        marks={[DAMPERS.good]}
        hint={p("damper_hint")}
        onChange={(v) => onChange({ damper_nsm: clamp(v, DAMPERS_NSM) })}
      />
      <SliderField
        label={p("spring")}
        unit="kN/m"
        value={ride.spring_nm / 1000}
        min={SPRINGS_NM[0] / 1000}
        max={SPRINGS_NM[1] / 1000}
        step={0.5}
        digits={1}
        hint={p("spring_hint")}
        onChange={(v) => onChange({ spring_nm: clamp(v * 1000, SPRINGS_NM) })}
      />
      <SliderField
        label={p("height")}
        unit="cm"
        value={ride.height_m * 100}
        min={HEIGHTS_M[0] * 100}
        max={HEIGHTS_M[1] * 100}
        step={0.5}
        digits={1}
        hint={p("height_hint")}
        onChange={(v) => onChange({ height_m: clamp(v / 100, HEIGHTS_M) })}
      />
      <SliderField
        label={p("speed")}
        unit="km/h"
        value={ride.speed_kmh}
        min={SPEEDS_KMH[0]}
        max={SPEEDS_KMH[1]}
        step={1}
        digits={0}
        onChange={(v) => onChange({ speed_kmh: clamp(v, SPEEDS_KMH) })}
      />
    </>
  );
}

function ShockabsorberTiles({ shown }: { shown: RideFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.shockabsorber.play.${key}`);
  const over = (times: number | null) => (times === null ? null : (times - 1) * 100);
  const endless = shown.shake === null ? p("endless") : undefined;
  return (
    <Figures
      tiles={[
        {
          key: "calm",
          label: p("calm_tile"),
          value: shown.calm_s,
          digits: 1,
          unit: "s",
          note: shown.calm_s === null ? p("calm_none") : undefined,
        },
        { key: "push", label: p("push_tile"), value: shown.push_ms2, digits: 1, unit: "m/s²" },
        { key: "least", label: p("least_tile"), value: shown.least_load * 100, digits: 0, unit: "%" },
        { key: "heat", label: p("heat_tile"), value: shown.heat_j, digits: 0, unit: "J" },
        { key: "ratio", label: p("ratio_tile"), value: shown.ratio, digits: 2, unit: "" },
        { key: "body", label: p("body_tile"), value: shown.body_hz, digits: 1, unit: "Hz" },
        { key: "wheel", label: p("wheel_tile"), value: shown.wheel_hz, digits: 1, unit: "Hz" },
        { key: "shake", label: p("shake_tile"), value: over(shown.shake), digits: 0, unit: "%", note: endless },
        { key: "load", label: p("load_tile"), value: over(shown.tyre_load), digits: 0, unit: "%", note: endless },
      ]}
    />
  );
}

function ShockabsorberPlay({ start, preview = false, paused = false }: { start: ShockabsorberRequest } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [ride, setRide] = useState<Ride>(start);
  const [clock, setClock] = useState(preview ? PREVIEW_START_S : START_S);
  const [speed, setSpeed] = useState<(typeof SPEEDS)[number]>(1);
  const moments = useMemo(() => drive(ride), [ride]);
  const { damper_nsm, spring_nm, height_m, speed_kmh } = ride;
  const damped = damper_nsm > 0;
  const bare = useMemo(
    () => (damped ? drive({ damper_nsm: 0, spring_nm, height_m, speed_kmh }) : null),
    [damped, spring_nm, height_m, speed_kmh],
  );
  const shown = useMemo(() => figures(ride, moments), [ride, moments]);
  const status = useStatus(ride, shown);

  useFrameLoop(running, (dt) => {
    const next = clock + dt * (preview ? PREVIEW_SPEED : speed);
    if (preview) setClock(next > PREVIEW_END_S ? PREVIEW_START_S : next);
    else if (next >= RUN_S) {
      setClock(RUN_S);
      setRunning(false);
    } else setClock(next);
  });
  const ended = clock >= RUN_S;
  /** Another car: from before the bump again; a drive that had ended starts anew. */
  const change = (next: Partial<Ride>, go = ended) => {
    setRide({ ...ride, ...next });
    setClock(START_S);
    if (go) setRunning(true);
  };
  const run = (on: boolean) => {
    if (on && ended) setClock(START_S);
    setRunning(on);
  };

  // A check case's "Set it up": its damper, its spring and its bump, from before the bump.
  useCheckSetting("shockabsorber", (setting) => {
    if (preview) return false;
    change({
      damper_nsm: settingNumber(setting, "damper_nsm", damper_nsm),
      spring_nm: settingNumber(setting, "spring_nm", spring_nm),
      height_m: settingNumber(setting, "height_m", height_m),
      speed_kmh: settingNumber(setting, "speed_kmh", speed_kmh),
    });
    return true;
  });

  const scene = <SceneView ride={ride} now={momentAt(moments, clock)} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.shockabsorber.${key}`);
  return (
    <WidgetCard
      title={p("play.title")}
      hint={p("play.hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={run} />
          <RestartButton onClick={() => setClock(START_S)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} space-y-4`}>
          <ToggleGroup
            label={p("play.damper_choice")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={DAMPER_NAMES.find((name) => DAMPERS[name] === damper_nsm) ?? ""}
            onChange={(v: string) => {
              const name = DAMPER_NAMES.find((one) => one === v);
              if (name) change({ damper_nsm: DAMPERS[name] }, true);
            }}
            options={DAMPER_NAMES.map((name) => ({ value: name, label: p(`play.dampers.${name}`) }))}
          />
          <SpeedToggle speeds={SPEEDS} value={speed} onChange={setSpeed} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("play.caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <BodyChart drive={moments} bare={bare} now={clock} />
            <figcaption className="text-center text-caption text-muted">{p("chart.body_caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <LoadChart drive={moments} bare={bare} now={clock} />
            <figcaption className="text-center text-caption text-muted">{p("chart.load_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <ShockabsorberSliders ride={ride} onChange={(next) => change(next)} />
          <ShockabsorberTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
