import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { PicketfenceRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/picketfence";
import { ExhibitFrame } from "./exhibit-frame";
import { PicketfenceComputed, PicketfenceModel, PicketfenceTrick } from "./picketfence-sections";
import { EchoChart, SceneView } from "./picketfence-views";
import { startsRunning, useRunning } from "./play";
import { RunPauseButton, SoundSwitch, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { arrivalsS, figures, HEARING_HZ, pitchHz, type Fence, type FenceFigures } from "./simulate/picketfence";
import { SIDE } from "./stage";
import { useClapEcho } from "./stairs-sound";
import { useExperimentsDefaults } from "./use-experiments";

type Speed = 0.05 | 1;
const SPEEDS: readonly Speed[] = [0.05, 1];
/** The sliders' ends: the spacing in cm, the pickets, the two distances in m. */
const SPACING_CM = { lowest: 5, highest: 30 } as const;
const PICKETS = { lowest: 2, highest: 1200 } as const;
const DISTANCE_M = { lowest: 0, highest: 30 } as const;
const BESIDE_M = { lowest: 0, highest: 20 } as const;
/** The first picket is never nearer than this, m: the engine's bound. */
const NEAREST_M = 0.5;
/** The buttons: straight in front of the first picket, in the fence's own line, and Oppel's railing, whose tone is long enough to
 *  follow by ear in real time. */
const PLACES = [
  ["front", { distance_m: 3, beside_m: 0 }],
  ["line", { distance_m: 0, beside_m: 3 }],
  ["oppel", { spacing_m: 0.151, pickets: 1177, distance_m: 19.9, beside_m: 0 }],
] as const;
/** How long the clock runs on past the last echo, as a share of its time. */
const AFTER = 0.06;
/** The preview: a clap every `loop` seconds of the overview's clock, at a fiftieth of real time. */
const PREVIEW = { loop: 5.5, speed: 0.02 } as const;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The first picket half a metre off at least, as the engine asks: where the clapper would stand on it, the fence moves along. */
function fitted(f: Fence): Fence {
  if (Math.hypot(f.distance_m, f.beside_m) >= NEAREST_M) return f;
  return { ...f, beside_m: Math.sqrt(NEAREST_M ** 2 - f.distance_m ** 2) + 1e-9 };
}

/** The fence a check case asks for, over the reader's. */
function setupFrom(current: Fence, setting: CheckSetting): Fence {
  const n = (key: string, fallback: number) => settingNumber(setting, key, fallback);
  return {
    spacing_m: n("spacing_m", current.spacing_m),
    pickets: Math.round(n("pickets", current.pickets)),
    distance_m: n("distance_m", current.distance_m),
    beside_m: n("beside_m", current.beside_m),
  };
}

/** What the clap has brought by now: nothing yet, a picket's answer, or the whole tone. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  fence: Fence,
  arrivals: readonly number[],
  shown: FenceFigures,
  clock: number | null,
  locale: string,
): string {
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const ms = (s: number) => n(1000 * s, 1);
  const say = (key: string, values?: Record<string, string>) => t(`experiments.picketfence.play.status.${key}`, values);
  const pickets = n(fence.pickets, 0);
  if (clock === null) return say("ready", { first: ms(shown.first_s), last: ms(shown.last_s), pickets });
  if (clock < shown.first_s) return say("out");
  if (clock < shown.last_s) {
    const back = arrivals.filter((a) => a <= clock).length;
    if (back === 1) return say("first", { t: ms(shown.first_s) });
    const tone = pitchHz(fence, back - 2);
    const answer = { k: n(back, 0), t: ms(arrivals[back - 1]) };
    return tone > HEARING_HZ ? say("answer_high", answer) : say("answer", { ...answer, hz: n(tone, 0) });
  }
  if (shown.unheard === fence.pickets - 1) return say("done_unheard", { pickets });
  const [from, to] = [n(shown.first_hz, 0), n(shown.last_hz, 0)];
  if (from === to) return say("done_steady", { pickets, to });
  const fallen = { pickets, to, span: ms(shown.span_s) };
  return shown.unheard > 0 ? say("done_high", fallen) : say("done", { ...fallen, from });
}

/** A picket's answer with the widest numbers of this clap, so that the line breaks stay from the first echo on. */
function widestOf(
  t: (key: string, o?: Record<string, string>) => string,
  shown: FenceFigures,
  k: number,
  locale: string,
) {
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const answer = { k: n(k, 0), t: n(1000 * shown.last_s, 1), hz: n(Math.min(shown.first_hz, HEARING_HZ), 0) };
  return ["answer", "answer_high"].map((key) => t(`experiments.picketfence.play.status.${key}`, answer));
}

/**
 * The fence that sings back (`experiments.picketfence`): a clap by a row of pickets and every picket's echo, from the browser port
 * (`simulate/picketfence.ts`, held to the engine by `simulate.test.ts`); its sound, muted until switched on. No route: the start
 * comes with the defaults.
 */
export function PicketfencePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.picketfence as PicketfenceRequest | undefined) ?? null;
  const [chosen, setFence] = useState<Fence | null>(null);
  const fence = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="picketfence"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.picketfence.at.clap")}</p>
          <p>{t("experiments.picketfence.at.pickets")}</p>
          <p>{t("experiments.picketfence.at.oppel")}</p>
        </>
      }
      whatHappens={<PicketfenceModel />}
      computed={<PicketfenceComputed />}
      sweetSpot={<PicketfenceTrick fence={start} />}
    >
      {defaults.isPending || !fence ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <PicketfencePlay fence={fence} onFence={setFence} />
      )}
    </ExhibitFrame>
  );
}

/** A clap and its echoes, again and again, in slow motion, for the overview. */
export function PicketfencePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.picketfence as PicketfenceRequest | undefined;
  return start ? <PicketfencePlay fence={start} preview paused={paused} /> : <PreviewPending />;
}

/** The fence and the clapper's place, what is heard and the figures, in the column beside the views. */
function PicketfenceControls({
  fence,
  onFence,
  status,
  shown,
}: {
  fence: Fence;
  onFence: (next: Fence) => void;
  status: string;
  shown: FenceFigures;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.picketfence.play.${key}`);
  const slider = (key: keyof Fence, unit: string, range: { lowest: number; highest: number }, by: number) => ({
    label: p(key),
    hint: p(`${key}_hint`),
    unit,
    min: range.lowest,
    max: range.highest,
    value: fence[key] * by,
    onChange: (v: number) => onFence({ ...fence, [key]: clamp(v, range.lowest, range.highest) / by }),
  });
  return (
    <>
      <SliderField {...slider("spacing_m", "cm", SPACING_CM, 100)} step={0.1} digits={1} marks={[15]} />
      <SliderField
        {...slider("pickets", "", PICKETS, 1)}
        log
        step={1}
        digits={0}
        marks={[100, 1177]}
        onChange={(v) => onFence({ ...fence, pickets: Math.round(clamp(v, PICKETS.lowest, PICKETS.highest)) })}
      />
      <SliderField {...slider("distance_m", "m", DISTANCE_M, 1)} step={0.1} digits={1} marks={[3]} />
      <SliderField {...slider("beside_m", "m", BESIDE_M, 1)} step={0.1} digits={1} />
      {/* Three lines kept free: the sentences on the way are shorter, and the figures below would jump. */}
      <StatusLine
        className="min-h-[3lh] text-sm font-medium text-primary"
        widest={widestOf(t, shown, fence.pickets, locale)}
      >
        {status}
      </StatusLine>
      <Figures
        tiles={[
          { key: "floor", label: p("floor"), value: shown.floor_hz, digits: 0, unit: "Hz" },
          { key: "middle", label: p("middle"), value: shown.middle_hz, digits: 0, unit: "Hz" },
          { key: "last", label: p("last"), value: shown.last_hz, digits: 0, unit: "Hz" },
          { key: "first", label: p("first"), value: 1000 * shown.first_s, digits: 1, unit: "ms" },
          { key: "span", label: p("span"), value: 1000 * shown.span_s, digits: 1, unit: "ms" },
        ]}
      />
    </>
  );
}

function PicketfencePlay({
  fence,
  onFence,
  preview = false,
  paused = false,
}: { fence: Fence; onFence?: (next: Fence) => void } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [clock, setClock] = useState<number | null>(preview ? 0 : null);
  const [speed, setSpeed] = useState<Speed>(0.05);
  const [soundOn, setSound] = useState(false);
  const sound = useClapEcho(soundOn && !preview);
  const arrivals = arrivalsS(fence);
  const shown = figures(fence);
  const end = shown.last_s * (1 + AFTER);

  useFrameLoop(running, (dt) => {
    if (preview) {
      setClock((c) => ((c ?? 0) + dt * PREVIEW.speed) % (PREVIEW.loop * PREVIEW.speed));
      return;
    }
    const next = (clock ?? 0) + dt * speed;
    if (next >= end) setRunning(false);
    setClock(Math.min(next, end));
  });

  /** A clap: the clock from naught, the sound if it is on; for a reader who asked for reduced motion, every echo back at once. */
  const clap = () => {
    if (startsRunning()) {
      sound.play(arrivals, speed);
      setClock(0);
      setRunning(true);
    } else {
      sound.play(arrivals);
      setClock(end);
    }
  };
  const run = (next: boolean) => {
    if (next && (clock === null || clock >= end)) clap();
    else {
      if (next) sound.play(arrivals, speed, clock ?? 0);
      else sound.stop();
      setRunning(next);
    }
  };
  /** Another speed on the way: the sound goes on with the picture. */
  const changeSpeed = (next: Speed) => {
    setSpeed(next);
    if (running) sound.play(arrivals, next, clock ?? 0);
  };
  /** Any change to the fence or the place: nothing clapped yet. */
  const change = (next: Fence) => {
    sound.stop();
    setRunning(false);
    setClock(null);
    onFence?.(fitted(next));
  };

  // A check case's "Set it up": its fence and the clapper's place.
  useCheckSetting("picketfence", (setting) => {
    if (preview || !onFence) return false;
    change(setupFrom(fence, setting));
    return true;
  });

  const scene = <SceneView fence={fence} arrivals={arrivals} shown={shown} clock={clock} />;
  if (preview || !onFence) return scene;

  const p = (key: string) => t(`experiments.picketfence.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button size="sm" onClick={clap}>
            {p("clap")}
          </Button>
          <RunPauseButton running={running} onRunningChange={run} started={clock !== null && clock < end} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} flex flex-wrap items-end gap-3`}>
          <SpeedToggle speeds={SPEEDS} value={speed} onChange={changeSpeed} />
          <SoundSwitch checked={soundOn} onChange={setSound} available={sound.available} hint={p("sound_hint")} />
          <div className="flex flex-wrap gap-2">
            {PLACES.map(([key, place]) => (
              <Button key={key} size="sm" variant="secondary" onClick={() => change({ ...fence, ...place })}>
                {p(`places.${key}`)}
              </Button>
            ))}
          </div>
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <EchoChart fence={fence} arrivals={arrivals} shown={shown} clock={clock} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.picketfence.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <PicketfenceControls
            fence={fence}
            onFence={change}
            status={statusOf(t, fence, arrivals, shown, clock, locale)}
            shown={shown}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
