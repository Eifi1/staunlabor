import { useState } from "react";
import { Dices } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { LocateRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/locate";
import { ExhibitFrame } from "./exhibit-frame";
import { LocateComputed, LocateModel, LocateTrick } from "./locate-sections";
import { useBothEars } from "./locate-sound";
import { EarsView, FROM_US, PitchChart, SceneView, TO_US, leadOf, onePlace } from "./locate-views";
import { useRunning } from "./play";
import { IconAction, RunPauseButton, SoundSwitch } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  HEAD_CM,
  HEAD_LEAST,
  HEAD_MOST,
  KINDS,
  PITCH_LEAST,
  PITCH_MOST,
  TIME_LIMIT_HZ,
  TURN_MOST,
  figures,
  type Listening,
  type LocateFigures,
  type SoundKind,
} from "./simulate/locate";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How long the wave takes to pass on the screen, s: about 1.3 thousandths of a second in truth. */
const PASS_S = 3.2;
const RATE = (TO_US - FROM_US) / PASS_S;
/** Where a reader who asked for reduced motion finds the wave: at the far ear at the page's start, µs. */
const STILL_US = 342;
/** The button's turn of the head. */
const TURN_DEG = 20;
/** Where a hidden bird may sit, off the middle line: away from the sides, where one place is left anyway. */
const HIDDEN = { nearest: 15, step: 5, count: 13 } as const;
/** Under these a delay and a difference in loudness count as none: they would be written as naught. */
const EVEN_US = 0.5;
const EVEN_DB = 0.05;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The listening a check case asks for, over the reader's. */
function listeningFrom(current: Listening, setting: CheckSetting): Listening {
  const n = (key: "source_deg" | "turn_deg" | "before_deg" | "radius_cm" | "pitch_hz") =>
    settingNumber(setting, key, current[key]);
  return {
    source_deg: n("source_deg"),
    turn_deg: n("turn_deg"),
    before_deg: n("before_deg"),
    radius_cm: n("radius_cm"),
    kind: KINDS.find((kind) => kind === setting.kind) ?? current.kind,
    pitch_hz: n("pitch_hz"),
  };
}

/** A bird somewhere in front or behind, left or right, drawn anew. */
function somewhere(): number {
  const off = HIDDEN.nearest + HIDDEN.step * Math.floor(Math.random() * HIDDEN.count);
  const deg = Math.random() < 0.5 ? off : 180 - off;
  return Math.random() < 0.5 ? deg : -deg;
}

/**
 * Where does the sound come from? (`experiments.locate`): a bird round a listener's head,
 * how much later the far ear hears it, the two places that fit, and the turn of the head
 * that leaves one. From the browser port (`simulate/locate.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults. Nothing sounds until
 * the reader asks, and nothing is stored.
 */
export function LocatePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.locate as LocateRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="locate"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.locate.at.eyes")}</p>
          <p>{t("experiments.locate.at.puzzle")}</p>
          <p>{t("experiments.locate.at.you")}</p>
        </>
      }
      whatHappens={<LocateModel />}
      computed={<LocateComputed />}
      sweetSpot={<LocateTrick start={start} turnDeg={TURN_DEG} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <LocatePlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The wave passing a listener who then turns the head, for the overview. */
export function LocatePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.locate as LocateRequest | undefined;
  return start ? <LocatePlay start={start} preview paused={paused} /> : <PreviewPending />;
}

type Say = (key: string, o?: Record<string, string>) => string;

/** A place in words: ahead, behind, or so many degrees to the right or left. */
function placeOf(p: Say, deg: number, locale: string): string {
  const off = Math.round(Math.abs(deg));
  if (off === 0) return p("place.ahead");
  if (off === 180) return p("place.behind");
  return p(deg > 0 ? "place.right" : "place.left", { deg: formatNumber(off, 0, locale) });
}

/** What the reader is told: which ear was first and by how much, then which places that leaves. */
function statusOf(p: Say, listening: Listening, shown: LocateFigures, hidden: boolean, locale: string): string {
  const s: Say = (key, o) => p(`status.${key}`, o);
  const n = (v: number, digits: number) => formatNumber(Math.abs(v), digits, locale);
  const lead = leadOf(listening, shown);
  const even = Math.abs(lead) < EVEN_US;
  const side = lead > 0 ? "right" : "left";
  const lines = [even ? s("even") : s(`${side}_first`, { late: n(lead, 0) })];
  if (listening.kind === "tone" && !even) {
    const db = shown.tone.level_db;
    if (Math.abs(db) >= EVEN_DB) lines.push(s(`${side}_louder`, { db: n(db, 1) }));
    if (listening.pitch_hz > TIME_LIMIT_HZ) lines.push(s("too_high"));
    else if (Math.abs(shown.tone.phase_deg) > 180) lines.push(s("misleads"));
  }
  const bird = placeOf(p, listening.source_deg, locale);
  const mirror = placeOf(p, shown.mirror_deg, locale);
  // A hidden bird's two places by their size, so that the order gives nothing away.
  const behindFirst = hidden && Math.abs(listening.source_deg) > Math.abs(shown.mirror_deg);
  const [one, other] = behindFirst ? [mirror, bird] : [bird, mirror];
  // A tone too high or more than half a swing late fits more places than the two: none is named.
  if (!shown.clear) lines.push(s("unsure"));
  else if (onePlace(listening, shown)) lines.push(s("one", { place: bird }));
  else if (shown.told) lines.push(s("told", { place: bird, mirror }));
  else lines.push(s("two", { one, other }));
  return lines.join(" ");
}

/** What sounds, and where: the click or the tone, the bird, the head, its size and the pitch. */
function LocateSliders({
  listening,
  onListening,
  hidden,
}: {
  listening: Listening;
  onListening: (next: Listening) => void;
  hidden: boolean;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.locate.play.${key}`);
  return (
    <>
      {!hidden && (
        <SliderField
          label={p("source")}
          unit="°"
          value={listening.source_deg}
          min={-180}
          max={180}
          step={1}
          digits={0}
          marks={[-90, 0, 90]}
          hint={p("source_hint")}
          onChange={(v) =>
            onListening({ ...listening, source_deg: clamp(v, -180, 180), before_deg: listening.turn_deg })
          }
        />
      )}
      <SliderField
        label={p("turn")}
        unit="°"
        value={listening.turn_deg}
        min={-TURN_MOST}
        max={TURN_MOST}
        step={1}
        digits={0}
        marks={[0]}
        hint={p("turn_hint")}
        onChange={(v) => onListening({ ...listening, turn_deg: clamp(v, -TURN_MOST, TURN_MOST) })}
      />
      <SliderField
        label={p("radius")}
        unit="cm"
        value={listening.radius_cm}
        min={HEAD_LEAST}
        max={HEAD_MOST}
        step={0.25}
        digits={2}
        marks={[HEAD_CM]}
        hint={p("radius_hint")}
        onChange={(v) => onListening({ ...listening, radius_cm: clamp(v, HEAD_LEAST, HEAD_MOST) })}
      />
      <SliderField
        label={p("pitch")}
        unit="Hz"
        value={listening.pitch_hz}
        min={PITCH_LEAST}
        max={PITCH_MOST}
        step={1}
        digits={0}
        log
        marks={[500, TIME_LIMIT_HZ, 4000]}
        disabled={listening.kind === "click"}
        hint={p("pitch_hint")}
        onChange={(v) => onListening({ ...listening, pitch_hz: Math.round(clamp(v, PITCH_LEAST, PITCH_MOST)) })}
      />
    </>
  );
}

/** The figures beside the drawing. */
function LocateTiles({ listening, shown }: { listening: Listening; shown: LocateFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.locate.play.${key}`);
  const tone = listening.kind === "tone";
  return (
    <Figures
      tiles={[
        { key: "late", label: p("late_tile"), value: Math.abs(leadOf(listening, shown)), digits: 0, unit: "µs" },
        { key: "extra", label: p("extra_tile"), value: shown.extra_cm, digits: 1, unit: "cm" },
        { key: "most", label: p("most_tile"), value: shown.most_us, digits: 0, unit: "µs" },
        { key: "step", label: p("step_tile"), value: shown.step_deg, digits: 1, unit: "°" },
        {
          key: "level",
          label: p("level_tile"),
          value: tone ? Math.abs(shown.tone.level_db) : null,
          digits: 1,
          unit: "dB",
          note: tone ? undefined : p("tone_note"),
        },
        {
          key: "phase",
          label: p("phase_tile"),
          value: tone ? Math.abs(shown.tone.phase_deg) : null,
          digits: 0,
          unit: "°",
          note: tone ? undefined : p("tone_note"),
        },
      ]}
    />
  );
}

/** The passing wave's clock and both drawings that follow it, apart from the rest, which stands still. */
function LocateStage({
  listening,
  shown,
  hidden,
  running,
  preview,
  onSource,
  onPass,
}: {
  listening: Listening;
  shown: LocateFigures;
  hidden: boolean;
  running: boolean;
  preview: boolean;
  onSource?: (deg: number) => void;
  /** Once for every wave, as it reaches the first ear. */
  onPass?: () => void;
}) {
  const { t } = useTranslation();
  const [us, setUs] = useState(running || preview ? FROM_US : STILL_US);
  const [turned, setTurned] = useState(false);
  useFrameLoop(running, (dt) => {
    const next = us + dt * RATE;
    if (us < 0 && next >= 0) onPass?.();
    if (next < TO_US) {
      setUs(next);
      return;
    }
    setUs(FROM_US);
    setTurned(!turned);
  });
  if (preview) {
    // Every second wave finds the head turned, and one place left.
    const seen = { ...listening, turn_deg: turned ? TURN_DEG : 0 };
    return <SceneView listening={seen} shown={figures(seen)} t={us} hidden={false} />;
  }
  const p = (key: string) => t(`experiments.locate.play.${key}`);
  return (
    <>
      <figure className="space-y-2">
        <SceneView listening={listening} shown={shown} t={us} hidden={hidden} onSource={onSource} />
        <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
      </figure>
      <figure className="space-y-1">
        <EarsView listening={listening} shown={shown} t={us} />
        <figcaption className="text-center text-caption text-muted">{p("ears_caption")}</figcaption>
      </figure>
    </>
  );
}

function LocatePlay({ start, preview = false, paused = false }: { start: Listening } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused });
  const [listening, setListening] = useState<Listening>(start);
  const [hidden, setHidden] = useState(false);
  const [soundOn, setSound] = useState(false);
  const [began, setBegan] = useState(running);
  const ears = useBothEars(soundOn && !preview);
  const shown = figures(listening);

  /** Any change; a turn of the head that leaves one place shows a hidden bird, for good. */
  const change = (next: Listening) => {
    setListening(next);
    if (figures(next).told) setHidden(false);
  };

  const run = (on: boolean) => {
    setRunning(on);
    if (on) setBegan(true);
  };

  // A check case's "Set it up": its bird, its head and its sound.
  useCheckSetting("locate", (setting) => {
    if (preview) return false;
    setHidden(false);
    setListening(listeningFrom(listening, setting));
    return true;
  });

  if (preview) {
    return <LocateStage listening={listening} shown={shown} hidden={false} running={running} preview />;
  }

  const p: Say = (key, o) => t(`experiments.locate.play.${key}`, o);
  const turnHead = () => {
    const { turn_deg, before_deg } = listening;
    const away = before_deg + TURN_DEG > TURN_MOST ? before_deg - TURN_DEG : before_deg + TURN_DEG;
    change({ ...listening, turn_deg: turn_deg === before_deg ? away : before_deg });
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={run} started={began} />
          <Button variant="secondary" size="sm" onClick={turnHead}>
            {p("turn_button")}
          </Button>
          <IconAction
            icon={Dices}
            label={p("hide")}
            onClick={() => {
              setHidden(true);
              setListening({ ...listening, source_deg: somewhere(), before_deg: listening.turn_deg });
            }}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("kind")}
            labelPlacement="above"
            size="sm"
            value={listening.kind}
            onChange={(kind: SoundKind) => change({ ...listening, kind })}
            options={KINDS.map((value) => ({ value, label: p(`kinds.${value}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <LocateStage
            listening={listening}
            shown={shown}
            hidden={hidden}
            running={running}
            preview={false}
            onSource={(deg) => change({ ...listening, source_deg: deg, before_deg: listening.turn_deg })}
            onPass={() => ears.play(listening.kind, shown.click_us, listening.pitch_hz, shown.tone)}
          />
          <figure className="space-y-1">
            <PitchChart listening={listening} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.locate.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <LocateSliders listening={listening} onListening={change} hidden={hidden} />
          <p className="text-sm font-medium text-primary" role="status">
            {statusOf(p, listening, shown, hidden, locale)}
          </p>
          <LocateTiles listening={listening} shown={shown} />
          <SoundSwitch
            checked={soundOn}
            onChange={(on) => {
              setSound(on);
              // The sound comes with each wave, so the waves have to come.
              if (on) run(true);
            }}
            available={ears.available}
            hint={p("sound_hint")}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
