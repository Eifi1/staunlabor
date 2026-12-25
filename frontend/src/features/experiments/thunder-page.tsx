import { useMemo, useRef, useState } from "react";
import { Shuffle } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { ThunderRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/thunder";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { IconAction, RestartButton, RunPauseButton, SoundSwitch } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  BIN_S,
  CLOUD_M,
  figures,
  LEAST_M,
  MOST_M,
  PIECE_M,
  roll,
  soundMs,
  strike,
  TOP_M,
  type Channel,
  type Flash,
  type Roll,
  type ThunderFigures,
} from "./simulate/thunder";
import { SIDE } from "./stage";
import { ThunderComputed, ThunderModel, ThunderTrick } from "./thunder-sections";
import { useThunderSound } from "./thunder-sound";
import { RollChart, SceneView } from "./thunder-views";
import { useExperimentsDefaults } from "./use-experiments";

/** The flashes the buttons set, m: into the ground, on through the cloud, over the listener, too far away. */
const FLASHES = {
  ground: { distance_m: 3000, cloud_m: 0 },
  cloud: { distance_m: 3000, cloud_m: 8000 },
  over: { distance_m: 10_000, cloud_m: -12_000 },
  far: { distance_m: 25_000, cloud_m: 0 },
} as const;
const FLASH_KEYS = ["ground", "cloud", "over", "far"] as const;
/** The seeds a new flash takes, one after the other: the engine's 32 bits. */
const SEEDS = 2 ** 32;
/** How long the clock runs on after the last sound, s. */
const AFTER_S = 1;
/** "On to the thunder" starts this long before its first sound, s. */
const BEFORE_S = 1;
/** The preview runs three times as fast as life. */
const PREVIEW_SPEED = 3;
/** A clap is named for this many tenths around it: less, and the words would flicker. */
const NAMED_TENTHS = 3;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

type Say = (key: string, o?: Record<string, string>) => string;

/**
 * Why thunder rolls (`experiments.thunder`): a flash with a jagged channel
 * kilometres long, struck once; the ring from which sound arrives grows over it
 * in real time and the thunder is drawn, and heard if the reader asks, as the
 * channel read out by its distance. From the browser port
 * (`simulate/thunder.ts`, held to the engine by `simulate.test.ts`). No route:
 * the start comes with the defaults.
 */
export function ThunderPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.thunder as ThunderRequest | undefined) ?? null;
  const [chosen, setFlash] = useState<Flash | null>(null);
  const flash = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="thunder"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.thunder.at.flash")}</p>
          <p>{t("experiments.thunder.at.ring")}</p>
          <p>{t("experiments.thunder.at.try")}</p>
        </>
      }
      whatHappens={<ThunderModel />}
      computed={<ThunderComputed />}
      sweetSpot={<ThunderTrick flash={flash} />}
    >
      {defaults.isPending || !flash ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <ThunderPlay flash={flash} onFlash={setFlash} />
      )}
    </ExhibitFrame>
  );
}

/** The page's flash heard again and again, three times as fast, for the overview. */
export function ThunderPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.thunder as ThunderRequest | undefined;
  return start ? <ThunderPlay flash={start} preview paused={paused} /> : <PreviewPending />;
}

/** Whether a clap sounds about now, or only the rumble. */
function clapsNow(thunder: Roll, seconds: number): boolean {
  const now = Math.floor(seconds / BIN_S) - thunder.first;
  return thunder.clap.slice(Math.max(0, now - NAMED_TENTHS), Math.max(0, now + NAMED_TENTHS + 1)).includes(true);
}

/** Whether the nearest piece heard is one of the run through the cloud: a flash close by can
 *  come nearer than its strike low down too, by its jags alone. */
function nearestInCloud(channel: Channel): boolean {
  const heard = channel.pearls.filter((pearl) => pearl.heard);
  const nearest = heard.reduce((best, pearl) => (pearl.r_m < best.r_m ? pearl : best));
  return nearest.piece >= TOP_M / PIECE_M;
}

/** What the reader is told: waiting for the flash, for its thunder, in it, after it, or in vain. */
function statusOf(
  say: Say,
  flash: Flash,
  { channel, thunder, f }: { channel: Channel; thunder: Roll; f: ThunderFigures },
  seconds: number,
  locale: string,
): string {
  const km = (metres: number) => formatNumber(metres / 1000, 1, locale);
  const s = (value: number) => formatNumber(value, 1, locale);
  if (f.heard === 0) return say("silent", { d: km(flash.distance_m) });
  if (seconds <= 0) return say("ready", { d: km(flash.distance_m) });
  const near = { d: km(flash.distance_m), near: km(f.nearest_m), s: s(f.first_s) };
  if (seconds < f.first_s) {
    const above = f.nearest_m < 0.9 * flash.distance_m && nearestInCloud(channel);
    return say(above ? "waiting_above" : "waiting", near);
  }
  // Far off a few jags dip below what is heard, and the thunder pauses for up to two seconds.
  if (thunder.loud[Math.floor(seconds / BIN_S) - thunder.first] === 0) return say("gap");
  if (seconds <= f.last_s) return say(clapsNow(thunder, seconds) ? "clap" : "rumble");
  return say("over", { s: s(f.lasts_s), near: km(f.nearest_m), far: km(f.farthest_m) });
}

/** The figures as tiles; what is not heard has no time and no distance. */
function tilesOf(p: (key: string) => string, f: ThunderFigures): Tile[] {
  const heard = (value: number) => (f.heard > 0 ? value : null);
  const tile = (key: string, value: number | null, digits: number, unit: string): Tile => ({
    key,
    label: p(`${key}_tile`),
    value,
    digits,
    unit,
  });
  return [
    tile("first", heard(f.first_s), 1, "s"),
    tile("lasts", heard(f.lasts_s), 1, "s"),
    tile("nearest", heard(f.nearest_m / 1000), 2, "km"),
    tile("farthest", heard(f.farthest_m / 1000), 2, "km"),
    tile("length", f.length_m / 1000, 1, "km"),
    tile("stroke", f.stroke_s * 1000, 2, "ms"),
    tile("across", heard(100 * f.across), 0, "%"),
    tile("heard", 100 * f.heard, 0, "%"),
  ];
}

/** The clock, the flash's distance and its way through the cloud, the sound, what is heard and the figures. */
function ThunderControls({
  flash,
  onFlash,
  f,
  status,
  seconds,
  end,
  onSeconds,
  sound,
}: {
  flash: Flash;
  onFlash: (next: Flash) => void;
  f: ThunderFigures;
  status: string;
  seconds: number;
  end: number;
  onSeconds: (next: number) => void;
  sound: { on: boolean; set: (on: boolean) => void; available: boolean };
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.thunder.play.${key}`);
  return (
    <>
      <SliderField
        label={p("clock")}
        unit="s"
        value={Math.min(seconds, end)}
        min={0}
        max={Math.ceil(end * 10) / 10}
        step={0.1}
        digits={1}
        hint={p("clock_hint")}
        onChange={(v) => onSeconds(clamp(v, 0, end))}
      />
      <SliderField
        label={p("distance")}
        unit="km"
        value={flash.distance_m / 1000}
        min={LEAST_M / 1000}
        max={MOST_M / 1000}
        step={0.1}
        digits={1}
        marks={[3, 10, 25]}
        hint={p("distance_hint")}
        onChange={(v) => onFlash({ ...flash, distance_m: clamp(v * 1000, LEAST_M, MOST_M) })}
      />
      <SliderField
        label={p("run")}
        unit="km"
        value={flash.cloud_m / 1000}
        min={-CLOUD_M / 1000}
        max={CLOUD_M / 1000}
        step={0.5}
        digits={1}
        marks={[-8, 0, 8]}
        hint={p("run_hint")}
        onChange={(v) => onFlash({ ...flash, cloud_m: clamp(v * 1000, -CLOUD_M, CLOUD_M) })}
      />
      <SoundSwitch checked={sound.on} onChange={sound.set} available={sound.available} hint={p("sound_hint")} />
      <p className="text-sm font-medium text-primary" role="status">
        {status}
      </p>
      <Figures tiles={tilesOf(p, f)} />
    </>
  );
}

/** The flash's thunder worked out once a setting: the channel, its tenths of a second, the figures, the clock's end. */
function useThunder(flash: Flash) {
  return useMemo(() => {
    const channel = strike(flash);
    const thunder = roll(channel);
    const f = figures(flash, channel);
    // A flash nobody hears: until its farthest sound would have come.
    const farthest = f.heard > 0 ? f.farthest_m : Math.max(...channel.pearls.map((p) => p.r_m));
    return { channel, thunder, f, end: farthest / soundMs() + AFTER_S };
  }, [flash]);
}

function ThunderPlay({
  flash,
  onFlash,
  preview = false,
  paused = false,
}: { flash: Flash; onFlash?: (next: Flash) => void } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const { channel, thunder, f, end } = useThunder(flash);
  // Seconds since the flash: the preview's still shows the ring already on the channel.
  const [clock, setClock] = useState(() => (preview ? f.first_s + 2 : 0));
  // The same for the sound, which reads it as it starts.
  const clockS = useRef(0);
  const [soundOn, setSound] = useState(false);
  const sound = useThunderSound(soundOn && !preview, running, channel, clockS);

  const moveTo = (s: number) => {
    clockS.current = s;
    setClock(s);
  };
  useFrameLoop(running, (dt) => {
    if (preview) {
      setClock((s) => (s + PREVIEW_SPEED * dt) % end);
      return;
    }
    moveTo(Math.min(clockS.current + dt, end));
    if (clockS.current >= end) setRunning(false);
  });

  /** Another flash: the clock back to its light, and with `go` struck at once. */
  const set = (next: Flash, go = false) => {
    onFlash?.(next);
    moveTo(0);
    setRunning(go);
  };
  // A check case's "Set it up": its flash, with this page's jags if it names none.
  useCheckSetting("thunder", (setting) => {
    if (preview || !onFlash) return false;
    const n = (key: keyof Flash) => settingNumber(setting, key, flash[key]);
    set({ distance_m: n("distance_m"), cloud_m: n("cloud_m"), seed: n("seed") }, true);
    return true;
  });

  const scene = <SceneView flash={flash} channel={channel} seconds={clock} />;
  if (preview || !onFlash) return scene;

  const p = (key: string) => t(`experiments.thunder.play.${key}`);
  const say: Say = (key, o) => t(`experiments.thunder.play.status.${key}`, o);
  /** Strikes again once the last thunder is over. */
  const go = (on: boolean) => {
    if (on && clock >= end) moveTo(0);
    setRunning(on);
  };
  const toThunder = () => {
    moveTo(Math.max(0, f.first_s - BEFORE_S));
    setRunning(true);
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={go} started={clock > 0 && clock < end} />
          <RestartButton onClick={() => moveTo(0)} onRunningChange={setRunning} />
          <IconAction
            icon={Shuffle}
            label={p("new")}
            onClick={() => set({ ...flash, seed: (flash.seed + 1) % SEEDS }, true)}
          />
          <Button size="sm" disabled={f.heard === 0} onClick={toThunder}>
            {p("skip")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} flex flex-wrap gap-2`}>
          {FLASH_KEYS.map((key) => (
            <Button key={key} variant="secondary" size="sm" onClick={() => set({ ...flash, ...FLASHES[key] }, true)}>
              {p(`flashes.${key}`)}
            </Button>
          ))}
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-1">
            <RollChart thunder={thunder} f={f} seconds={clock} end={end} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.thunder.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <ThunderControls
            flash={flash}
            onFlash={(next) => set(next)}
            f={f}
            status={statusOf(say, flash, { channel, thunder, f }, clock, locale)}
            seconds={clock}
            end={end}
            onSeconds={(s) => {
              setRunning(false);
              moveTo(s);
            }}
            sound={{ on: soundOn, set: setSound, available: sound.available }}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
