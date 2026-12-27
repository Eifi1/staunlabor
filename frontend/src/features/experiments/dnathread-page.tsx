import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import type { DnathreadRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/dnathread";
import { DnathreadComputed, DnathreadModel, DnathreadTrick } from "./dnathread-sections";
import {
  digitsOf,
  lengthText,
  narrowestText,
  RulerView,
  SceneView,
  twoFigures,
  useThreadWords,
  type Scale,
} from "./dnathread-views";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import { figures, LETTERS_BN, NUCLEUS_UM, PACKED, type Thread, type ThreadFigures } from "./simulate/dnathread";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

const SCALES: readonly Scale[] = ["real", "football"];
/** How long pulling out the whole thread takes, s: any length of it. */
const PULL_S = 8;
/** How long the preview shows the empty nucleus before it starts anew, s. */
const REST_S = 1.5;
/** Where the preview starts, and stands still where it may not move: the thread half out. */
const STILL_S = 4;
/** From this share of the nucleus on, the thread would need its pieces side by side to go in. */
const TIGHT = 0.5;
/** The plant with the most DNA known, *Tmesipteris oblanceolata*: twice its 160.45 thousand million pairs. */
const FERN_BN = 320.9;
/**
 * Its nucleus across, µm, an estimate (no measurement was found): as densely filled as *Fritillaria camtschatcensis*'s, whose
 * 99.6 thousand million pairs lie in 2022 µm³ (Fujimoto and others, 2005). `test_experiment_dnathread.py` reckons it.
 */
const FERN_NUCLEUS_UM = 23;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The cell a check case asks for, over the reader's. */
function setupFrom(current: Thread, setting: CheckSetting): Thread {
  const n = (key: keyof Thread) => settingNumber(setting, key, current[key]);
  return { letters_bn: n("letters_bn"), nucleus_um: n("nucleus_um"), pulled: n("pulled") };
}

/**
 * Two metres in a cell (`experiments.dnathread`): the DNA of one nucleus is pulled out as one thread, so many metres and compact
 * discs; from the browser port (`simulate/dnathread.ts`, held to the engine by `simulate.test.ts`). No route: the start comes
 * with the defaults.
 */
export function DnathreadPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.dnathread as DnathreadRequest | undefined) ?? null;
  const [chosen, setThread] = useState<Thread | null>(null);
  const thread = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="dnathread"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.dnathread.at.thread")}</p>
          <p>{t("experiments.dnathread.at.page")}</p>
        </>
      }
      whatHappens={<DnathreadModel />}
      computed={<DnathreadComputed />}
      sweetSpot={<DnathreadTrick thread={thread} />}
    >
      {defaults.isPending || !thread || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <DnathreadPlay thread={thread} first={start} onThread={setThread} />
      )}
    </ExhibitFrame>
  );
}

/** The thread pulled out of its nucleus, again and again, for the overview. */
export function DnathreadPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.dnathread as DnathreadRequest | undefined;
  const [seconds, setSeconds] = useState(STILL_S);
  useFrameLoop(!paused, (dt) => setSeconds((s) => (s + dt) % (PULL_S + REST_S)));
  if (!start) return <PreviewPending />;
  const thread = { ...start, pulled: Math.min(1, seconds / PULL_S) };
  return <SceneView thread={thread} f={figures(thread)} scale="real" />;
}

/** What the reader is told: whether the thread goes in, or, once it is out, how long it is and how much stood on it. */
function useStatus(thread: Thread, f: ThreadFigures): string {
  const { say, locale } = useThreadWords();
  const length = lengthText(f.length_m, locale);
  if (thread.pulled >= 1) return say("play.status.out", { length, discs: twoFigures(f.out_discs, locale) });
  if (f.share > PACKED) {
    return say("play.status.bursts", { length, width: narrowestText(f.narrowest_um, locale) });
  }
  const share = twoFigures(100 * f.share, locale);
  return say(f.share < TIGHT ? "play.status.fits" : "play.status.tight", { length, share });
}

/** The scale of the sizes, the letters and the nucleus' width, what follows and the figures. */
function ThreadControls({
  thread,
  onThread,
  f,
  scale,
  onScale,
}: {
  thread: Thread;
  onThread: (next: Partial<Thread>) => void;
  f: ThreadFigures;
  scale: Scale;
  onScale: (next: Scale) => void;
}) {
  const { say } = useThreadWords();
  const status = useStatus(thread, f);
  const p = (key: string) => say(`play.${key}`);
  return (
    <>
      <ToggleGroup
        label={p("scale")}
        labelPlacement="above"
        size="sm"
        value={scale}
        onChange={onScale}
        options={SCALES.map((value) => ({ value, label: p(value) }))}
      />
      <SliderField
        label={p("letters")}
        unit={p("letters_unit")}
        value={thread.letters_bn}
        min={LETTERS_BN[0]}
        max={LETTERS_BN[1]}
        step={0.01}
        digits={thread.letters_bn < 100 ? 2 : 1}
        log
        marks={[6.32, FERN_BN]}
        hint={p("letters_hint")}
        readoutClassName="w-40"
        onChange={(v) => onThread({ letters_bn: clamp(v, LETTERS_BN) })}
      />
      <SliderField
        label={p("nucleus")}
        unit="µm"
        value={thread.nucleus_um}
        min={NUCLEUS_UM[0]}
        max={NUCLEUS_UM[1]}
        step={0.1}
        digits={1}
        log
        marks={[6, FERN_NUCLEUS_UM]}
        hint={p("nucleus_hint")}
        onChange={(v) => onThread({ nucleus_um: clamp(v, NUCLEUS_UM) })}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {status}
      </p>
      <Figures
        tiles={[
          { key: "set", label: p("set_tile"), value: f.set_discs, digits: digitsOf(f.set_discs), unit: "CD" },
          {
            key: "share",
            label: p("share_tile"),
            value: 100 * f.share,
            digits: digitsOf(100 * f.share),
            unit: "%",
          },
          {
            key: "spools",
            label: p("spools_tile"),
            value: f.spools_mn,
            digits: digitsOf(f.spools_mn),
            unit: p("spools_unit"),
          },
          { key: "all", label: p("all_tile"), value: f.all_au, digits: digitsOf(f.all_au), unit: "×" },
        ]}
      />
    </>
  );
}

function DnathreadPlay({
  thread,
  first,
  onThread,
}: {
  thread: Thread;
  first: Thread;
  onThread: (next: Thread) => void;
}) {
  const { say } = useThreadWords();
  const { running, setRunning } = useRunning({ initially: false });
  const [scale, setScale] = useState<Scale>("real");
  const f = useMemo(() => figures(thread), [thread]);
  const p = (key: string) => say(`play.${key}`);

  useFrameLoop(running, (dt) => {
    const pulled = Math.min(1, thread.pulled + dt / PULL_S);
    onThread({ ...thread, pulled });
    if (pulled >= 1) setRunning(false);
  });

  /** Another thread or nucleus: nothing of it is pulled out yet, and no frame writes over what was set. */
  const set = (next: Partial<Thread>) => {
    setRunning(false);
    onThread({ ...thread, pulled: 0, ...next });
  };

  // A check case's "Set it up": its cell, at rest.
  useCheckSetting("dnathread", (setting) => {
    set(setupFrom(thread, setting));
    return true;
  });

  const back = () => onThread({ ...thread, pulled: 0 });
  /** On from where it is; with all of it out, from the full nucleus again. */
  const go = (on: boolean) => {
    if (on && thread.pulled >= 1) back();
    setRunning(on);
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={go} started={thread.pulled > 0 && thread.pulled < 1} />
          <RestartButton onClick={back} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.top} flex flex-wrap gap-2`}>
          <Button variant="secondary" size="sm" onClick={() => set(first)}>
            {p("human")}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => set({ letters_bn: FERN_BN, nucleus_um: FERN_NUCLEUS_UM })}
          >
            {p("fern")}
          </Button>
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            <SceneView thread={thread} f={f} scale={scale} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-1">
            <RulerView thread={thread} f={f} />
            <figcaption className="text-center text-caption text-muted">{say("ruler.caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <ThreadControls thread={thread} onThread={set} f={f} scale={scale} onScale={setScale} />
        </div>
      </div>
    </WidgetCard>
  );
}
