import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { FmradioRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/fmradio";
import { ExhibitFrame } from "./exhibit-frame";
import { FmradioComputed, FmradioModel, FmradioTrick } from "./fmradio-sections";
import { useReceiver, type Way } from "./fmradio-sound";
import { HandView, LAST_S, WaveView } from "./fmradio-views";
import { useRunning } from "./play";
import { RunPauseButton, SoundSwitch } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  AUDIO_KHZ,
  beat,
  figures as figuresOf,
  height,
  KINDS,
  SPREAD,
  STRENGTH,
  type Broadcast,
  type RadioFigures,
} from "./simulate/fmradio";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Three thousandths of a second pass in one, and the drawing begins with a crackle in sight. */
const SLOW = 0.003;
const FROM_S = 0.052;
const WAYS = ["height", "beat"] as const;
/** So many decibels short of the formula's lead, the beat's reading breaks down. */
const BROKEN_DB = 3;
/** The second station's strengths, from the first to below the second, at which neither tune clearly wins the beat. */
const EVEN = [0.95, 1.2] as const;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/**
 * Noise one does not hear (`experiments.fmradio`): one tune sent in a wave's height and in its beat, the same disturbance on
 * both, and what comes out, from the browser port (`simulate/fmradio.ts`, held to the engine by `simulate.test.ts`). No route:
 * the start comes with the defaults. Nothing sounds until the reader asks, and nothing is stored.
 */
export function FmradioPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.fmradio as FmradioRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="fmradio"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.fmradio.at.storm")}</p>
          <p>{t("experiments.fmradio.at.you")}</p>
        </>
      }
      whatHappens={<FmradioModel />}
      computed={<FmradioComputed />}
      sweetSpot={<FmradioTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <FmradioPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** Both waves passing by, for the overview. */
export function FmradioPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.fmradio as FmradioRequest | undefined;
  return start ? <FmradioPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** Which sentence holds: how clear both are, whether the beat has lost its lead, and which station one hears. */
function statusKind({ kind, strength }: Broadcast, { height_db, beat_db, gain_db }: RadioFigures) {
  if (height_db === null || beat_db === null) return "none";
  if (kind === "station") return strength < EVEN[0] ? "station" : strength < EVEN[1] ? "tie" : "other";
  return beat_db - height_db < gain_db - BROKEN_DB ? "broken" : "clear";
}

function FmradioSliders({
  broadcast,
  onChange,
}: {
  broadcast: Broadcast;
  onChange: (next: Partial<Broadcast>) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.fmradio.play.${key}`);
  const percent = [100 * STRENGTH[0], 100 * STRENGTH[1]] as const;
  return (
    <>
      <SliderField
        label={p("strength")}
        unit="%"
        value={Math.round(100 * broadcast.strength)}
        min={percent[0]}
        max={percent[1]}
        step={1}
        digits={0}
        marks={[50, 100]}
        hint={p(`strength_hint_${broadcast.kind}`)}
        onChange={(v) => onChange({ strength: Math.round(clamp(v, percent)) / 100 })}
      />
      <SliderField
        label={p("spread")}
        unit="kHz"
        value={broadcast.spread * AUDIO_KHZ}
        min={SPREAD[0] * AUDIO_KHZ}
        max={SPREAD[1] * AUDIO_KHZ}
        step={AUDIO_KHZ}
        digits={0}
        marks={[15, 30, 45, 60, 75]}
        hint={p("spread_hint")}
        onChange={(v) => onChange({ spread: Math.round(clamp(v / AUDIO_KHZ, SPREAD)) })}
      />
    </>
  );
}

function FmradioTiles({ broadcast, figures }: { broadcast: Broadcast; figures: RadioFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.fmradio.play.${key}`);
  const still = figures.height_db === null ? p("still_note") : undefined;
  const station = broadcast.kind === "station";
  return (
    <Figures
      tiles={[
        { key: "height", label: p("height_tile"), value: figures.height_db, digits: 1, unit: "dB", note: still },
        { key: "beat", label: p("beat_tile"), value: figures.beat_db, digits: 1, unit: "dB", note: still },
        { key: "gain", label: p("gain_tile"), value: figures.gain_db, digits: 1, unit: "dB" },
        { key: "narrow", label: p("narrow_tile"), value: figures.height_khz, digits: 0, unit: "kHz" },
        { key: "wide", label: p("wide_tile"), value: figures.beat_khz, digits: 0, unit: "kHz" },
        {
          key: "turn",
          label: p("turn_tile"),
          value: station ? figures.turn_deg : null,
          digits: 0,
          unit: "°",
          note: station ? (figures.turn_deg === null ? p("turn_all_note") : undefined) : p("turn_note"),
        },
      ]}
    />
  );
}

/** What disturbs, and which receiver one listens to. */
function FmradioChoices({
  broadcast,
  onChange,
  way,
  onWay,
}: {
  broadcast: Broadcast;
  onChange: (next: Partial<Broadcast>) => void;
  way: Way;
  onWay: (way: Way) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.fmradio.play.${key}`);
  return (
    <div className="space-y-3">
      <ToggleGroup
        label={p("kind")}
        labelPlacement="above"
        size="sm"
        value={broadcast.kind}
        onChange={(kind) => onChange({ kind })}
        options={KINDS.map((value) => ({ value, label: p(`kind_${value}`) }))}
      />
      <ToggleGroup
        label={p("way")}
        labelPlacement="above"
        size="sm"
        value={way}
        onChange={onWay}
        options={WAYS.map((value) => ({ value, label: p(`way_${value}`) }))}
      />
    </div>
  );
}

/** How often, at most, the receivers follow a dragged slider, ms. */
const FOLLOW_MS = 60;

/**
 * The setting the receivers work on: the hand's, at most every `FOLLOW_MS`. Not `useDeferredValue`: the running clock's
 * updates interrupt a deferred render again and again, and the figures then came up to nine seconds late.
 */
function useFollowed(broadcast: Broadcast): Broadcast {
  const [settled, setSettled] = useState(broadcast);
  const wanted = useRef(broadcast);
  const timer = useRef<number | null>(null);
  useEffect(() => {
    wanted.current = broadcast;
    timer.current ??= window.setTimeout(() => {
      timer.current = null;
      setSettled(wanted.current);
    }, FOLLOW_MS);
  }, [broadcast]);
  useEffect(
    () => () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
      timer.current = null;
    },
    [],
  );
  return settled;
}

function FmradioPlay({ start, preview = false, paused = false }: { start: Broadcast } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused });
  const [broadcast, setBroadcast] = useState<Broadcast>(start);
  const [way, setWay] = useState<Way>("height");
  const [soundOn, setSound] = useState(false);
  const [from, setFrom] = useState(FROM_S);
  // Both receivers take some 40 ms a setting: a dragged slider goes ahead of them.
  const settled = useFollowed(broadcast);
  const { inHeight, inBeat, figures } = useMemo(() => {
    const [byHeight, byBeat] = [height(settled, 0), beat(settled, 0)];
    return { inHeight: byHeight, inBeat: byBeat, figures: figuresOf(settled, byHeight, byBeat) };
  }, [settled]);
  const receiver = useReceiver(soundOn && !preview, broadcast, way);

  useFrameLoop(running, (dt) => setFrom((was) => (was + dt * SLOW) % LAST_S));

  const change = (next: Partial<Broadcast>) => setBroadcast({ ...broadcast, ...next });

  // A check case's "Set it up": its disturbance and swing.
  useCheckSetting("fmradio", (setting) => {
    if (preview) return false;
    change({
      kind: KINDS.find((kind) => kind === setting.kind) ?? broadcast.kind,
      strength: settingNumber(setting, "strength", broadcast.strength),
      spread: settingNumber(setting, "spread", broadcast.spread),
    });
    return true;
  });

  const scene = <WaveView inHeight={inHeight} inBeat={inBeat} from={from} />;
  if (preview) return scene;

  const p = (key: string, o?: Record<string, string>) => t(`experiments.fmradio.play.${key}`, o);
  const number = (value: number | null, digits = 1) => formatNumber(value ?? 0, digits, locale);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={<RunPauseButton running={running} onRunningChange={setRunning} />}
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <FmradioChoices broadcast={broadcast} onChange={change} way={way} onWay={setWay} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-2">
            <HandView inHeight={inHeight} inBeat={inBeat} from={from} />
            <figcaption className="text-center text-caption text-muted">{p("hands_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {p(`status.${statusKind(settled, figures)}`, {
              h: number(figures.height_db),
              b: number(figures.beat_db),
              a: number(figures.turn_deg, 0),
            })}
          </p>
          <FmradioSliders broadcast={broadcast} onChange={change} />
          <SoundSwitch checked={soundOn} onChange={setSound} available={receiver.available} hint={p("sound_hint")} />
          <FmradioTiles broadcast={settled} figures={figures} />
        </div>
      </div>
    </WidgetCard>
  );
}
