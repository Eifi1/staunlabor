import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { RingingearthRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/ringingearth";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton, SoundSwitch, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { RingingearthComputed, RingingearthModel, RingingearthTrick } from "./ringingearth-sections";
import { useEarthTones } from "./ringingearth-sound";
import { GlobeView, RecordView } from "./ringingearth-views";
import {
  EARTHS,
  figures,
  moment,
  QUAKE_KEYS,
  TONE_KEYS,
  TONES,
  type Listener,
  type Moment,
} from "./simulate/ringingearth";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Seconds of the Earth's time in one second; at the last one no swing could be followed, so the shape is held at its top. */
type Speed = 600 | 1800 | 21600;
const SPEEDS: readonly Speed[] = [600, 1800, 21600];
const HOLDS: Speed = 21600;
const DAY_S = 86400;
/** As long as the play goes on, days. */
const END_DAYS = 20;
/** Under this share of the first swing the tone counts as gone, and under these the ground at a place as standing still. */
const GONE = 0.01;
const STILL = { of_top: 0.05, of_first: 0.001 };

const PLACES = [
  { key: "lat_deg", most: 90 },
  { key: "lon_deg", most: 180 },
] as const;

/** The listener a check case asks for, over the reader's. */
function listenerFrom(listener: Listener, setting: CheckSetting): Listener {
  return {
    tone: TONE_KEYS.find((tone) => tone === setting.tone) ?? listener.tone,
    quake: QUAKE_KEYS.find((quake) => quake === setting.quake) ?? listener.quake,
    lat_deg: settingNumber(setting, "lat_deg", listener.lat_deg),
    lon_deg: settingNumber(setting, "lon_deg", listener.lon_deg),
    earth: EARTHS.find((earth) => earth === setting.earth) ?? listener.earth,
  };
}

/** The sentence's key: gone, the same everywhere, still here, or both the strongest place and here. */
function statusKey(listener: Listener, now: Moment): string {
  if (now.left < GONE) return "gone";
  if (listener.tone === "breathing") return "everywhere";
  const here = Math.abs(now.here);
  return here < STILL.of_first || here < STILL.of_top * now.left ? "still" : "here";
}

/**
 * The ringing Earth (`experiments.ringingearth`): the reader picks one of the globe's slowest tones, sees its shape swing, fade and, for the
 * slowest, move west; from the browser port (`simulate/ringingearth.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with
 * the defaults.
 */
export function RingingearthPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.ringingearth as RingingearthRequest | undefined) ?? null;
  const [chosen, setListener] = useState<Listener | null>(null);
  const listener = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="ringingearth"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.ringingearth.at.globe")}</p>
          <p>{t("experiments.ringingearth.at.act")}</p>
          <p>{t("experiments.ringingearth.at.known")}</p>
        </>
      }
      whatHappens={<RingingearthModel />}
      computed={<RingingearthComputed />}
      sweetSpot={<RingingearthTrick />}
    >
      {defaults.isPending || !listener ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <RingingearthPlay listener={listener} onListener={setListener} />
      )}
    </ExhibitFrame>
  );
}

/** The page's tone from the quake on, for the overview. */
export function RingingearthPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.ringingearth as RingingearthRequest | undefined;
  if (!start) return <PreviewPending />;
  return <RingingearthPlay listener={start} preview paused={paused} />;
}

/** Which tone, after which quake, whether the Earth turns, and how fast time runs. */
function RingingearthChoices({
  listener,
  onListener,
  speed,
  onSpeed,
}: {
  listener: Listener;
  onListener: (next: Listener) => void;
  speed: Speed;
  onSpeed: (next: Speed) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.ringingearth.play.${key}`);
  const group = { labelPlacement: "above", size: "sm", overflow: "wrap" } as const;
  return (
    <div className={`${SIDE.top} flex flex-wrap items-end gap-3`}>
      <ToggleGroup
        {...group}
        label={p("tone")}
        value={listener.tone}
        onChange={(v: string) => onListener({ ...listener, tone: TONE_KEYS.find((k) => k === v) ?? listener.tone })}
        options={TONE_KEYS.map((value) => ({ value, label: p(`tones.${value}`) }))}
      />
      <ToggleGroup
        {...group}
        label={p("quake")}
        value={listener.quake}
        onChange={(v: string) => onListener({ ...listener, quake: QUAKE_KEYS.find((k) => k === v) ?? listener.quake })}
        options={QUAKE_KEYS.map((value) => ({ value, label: p(`quakes.${value}`) }))}
      />
      <ToggleGroup
        {...group}
        label={p("earth")}
        value={listener.earth}
        onChange={(v: string) => onListener({ ...listener, earth: EARTHS.find((k) => k === v) ?? listener.earth })}
        options={EARTHS.map((value) => ({ value, label: p(`earths.${value}`) }))}
      />
      <SpeedToggle speeds={SPEEDS} value={speed} onChange={onSpeed} labelOf={(s) => p(`speeds.${s}`)} />
    </div>
  );
}

/** The tones to hear, a million times faster: off until asked. */
function RingingearthSound({ listener }: { listener: Listener }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.ringingearth.play.${key}`);
  const [on, setOn] = useState(false);
  const sound = useEarthTones(on);
  return (
    <div className="space-y-2">
      <SoundSwitch checked={on} onChange={setOn} available={sound.available} hint={p("sound_hint")} />
      <div className="flex flex-wrap gap-2">
        <Button size="sm" disabled={!on} onClick={() => sound.ring(listener, [listener.tone])}>
          {p("ring_one")}
        </Button>
        <Button size="sm" disabled={!on} onClick={() => sound.ring(listener, TONE_KEYS)}>
          {p("ring_all")}
        </Button>
      </div>
    </div>
  );
}

/** What is left, the time and the place, the tone's figures and its sound, in the column beside the views. */
function RingingearthControls({
  listener,
  onListener,
  days,
  onHold,
  onDays,
  now,
}: {
  listener: Listener;
  onListener: (next: Listener) => void;
  days: number;
  /** The time is about to be set by hand: the clock stops, or its next picture would overwrite the number being typed. */
  onHold: () => void;
  onDays: (next: number) => void;
  now: Moment;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.ringingearth.play.${key}`);
  const n = (value: number) => formatNumber(value, 1, locale);
  const line = (d: number, share: number, here: number) => {
    const values: Record<string, string> = { d: n(d), left: n(100 * share), here: n(100 * here) };
    return t(`experiments.ringingearth.play.status.${statusKey(listener, now)}`, values);
  };
  const { period_min, half_days, distance_deg } = figures(listener);
  const tile = (key: string, value: number, digits: number, unit: string) => ({
    key,
    label: p(key),
    value,
    digits,
    unit,
  });
  return (
    <>
      <StatusLine className="min-h-[3lh] text-sm font-medium text-primary" widest={[line(END_DAYS, 1, 1)]}>
        {line(days, now.left, Math.abs(now.here))}
      </StatusLine>
      <div onFocusCapture={onHold}>
        <SliderField
          label={p("days")}
          hint={p("days_hint")}
          unit={p("days_unit")}
          min={0}
          max={END_DAYS}
          step={0.05}
          digits={2}
          value={days}
          onChange={(v) => onDays(Math.min(END_DAYS, Math.max(0, v)))}
        />
      </div>
      {PLACES.map(({ key, most }) => (
        <SliderField
          key={key}
          label={p(key)}
          hint={p(`${key}_hint`)}
          unit="°"
          min={-most}
          max={most}
          step={0.5}
          digits={1}
          value={listener[key]}
          onChange={(v) => onListener({ ...listener, [key]: Math.min(most, Math.max(-most, v)) })}
        />
      ))}
      <Figures
        tiles={[
          tile("period", period_min, 1, "min"),
          tile("heard", TONES[listener.tone][1], 0, "Hz"),
          tile("half", half_days, 1, p("days_unit")),
          tile("distance", distance_deg, 0, "°"),
        ]}
      />
      <RingingearthSound listener={listener} />
    </>
  );
}

function RingingearthPlay({
  listener,
  onListener,
  preview = false,
  paused = false,
}: { listener: Listener; onListener?: (next: Listener) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [days, setDays] = useState(0);
  const [speed, setSpeed] = useState<Speed>(1800);
  // A moment set by hand shows the shape at its top, which is what the figures say; running, the swing itself.
  const [set, setSet] = useState(false);

  useFrameLoop(running, (dt) => {
    const next = days + (dt * speed) / DAY_S;
    if (next < END_DAYS) {
      setDays(next);
      return;
    }
    setDays(preview ? 0 : END_DAYS);
    if (!preview) setRunning(false);
  });

  const run = (next: boolean) => {
    if (next) {
      setSet(false);
      if (days >= END_DAYS) setDays(0);
    }
    setRunning(next);
  };
  const goTo = (next: number) => {
    setRunning(false);
    setSet(true);
    setDays(next);
  };

  // A check case's "Set it up": its tone, its place and its day.
  useCheckSetting("ringingearth", (setting) => {
    if (preview || !onListener) return false;
    onListener(listenerFrom(listener, setting));
    goTo(Math.min(END_DAYS, settingNumber(setting, "days", days)));
    return true;
  });

  const now = moment(listener, days);
  const globe = <GlobeView listener={listener} now={now} held={set || speed === HOLDS} />;
  if (preview || !onListener) return globe;

  const p = (key: string) => t(`experiments.ringingearth.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={run} started={days > 0} />
          <RestartButton
            onClick={() => {
              setSet(false);
              setDays(0);
            }}
            onRunningChange={setRunning}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <RingingearthChoices listener={listener} onListener={onListener} speed={speed} onSpeed={setSpeed} />
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            {globe}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-1" data-no-dock>
            <RecordView listener={listener} days={days} now={now} />
            <figcaption className="text-center text-caption text-muted">{p("caption_record")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <RingingearthControls
            listener={listener}
            onListener={onListener}
            days={days}
            onHold={() => setRunning(false)}
            onDays={goTo}
            now={now}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
