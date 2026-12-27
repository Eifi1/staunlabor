import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { VentriloquistRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/ventriloquist";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  APART_DEG,
  EAR_DEG,
  EYE_DEG,
  figures,
  MOST_WORDS,
  tally,
  words,
  type Stage,
  type VoiceFigures,
} from "./simulate/ventriloquist";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";
import { VentriloquistComputed, VentriloquistModel, VentriloquistTrick } from "./ventriloquist-sections";
import { StageView } from "./ventriloquist-views";

/** How long a word takes, s: the mouth opens and shuts once in it, slowly enough not to flicker. */
const WORD_S = 0.6;
const SPEECH_S = MOST_WORDS * WORD_S;
/** The first speech's draw; every restart takes the next. */
const FIRST_SEED = 3;
/** The preview begins with this many words said, so that its first picture has something to show. */
const PREVIEW_WORDS = 25;
/** How blurred the picture is in thick fog, degrees. */
const FOG_DEG = 30;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** How many words are out after `clock` seconds, the one being said counted. */
const wordsAfter = (clock: number) => Math.min(MOST_WORDS, Math.ceil(clock / WORD_S));
/** Whether the mouth is open: during the first half of each word. */
const mouthOpen = (clock: number) => clock > 0 && clock < SPEECH_S && (clock / WORD_S) % 1 < 0.5;

/** The page's words, and a number in the reader's language. */
function useWords() {
  const { t } = useTranslation();
  const locale = useLocale();
  return {
    p: (key: string, o?: Record<string, string>) => t(`experiments.ventriloquist.play.${key}`, o),
    n: (value: number, digits: number) => formatNumber(value, digits, locale),
  };
}

/**
 * The puppet that speaks (`experiments.ventriloquist`): where a voice is heard when another mouth moves to it, and how that
 * changes as the picture blurs, from the browser port (`simulate/ventriloquist.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function VentriloquistPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.ventriloquist as VentriloquistRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="ventriloquist"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.ventriloquist.at.stage")}</p>
          <p>{t("experiments.ventriloquist.at.you")}</p>
        </>
      }
      whatHappens={<VentriloquistModel />}
      computed={<VentriloquistComputed />}
      sweetSpot={<VentriloquistTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <VentriloquistPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The puppet talking on and on, for the overview. */
export function VentriloquistPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.ventriloquist as VentriloquistRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused = false }: { start: Stage } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(PREVIEW_WORDS * WORD_S);
  useFrameLoop(running, (dt) => setClock((was) => (was + dt) % SPEECH_S));
  return (
    <StageView
      stage={start}
      said={words(start, FIRST_SEED, wordsAfter(clock))}
      speaking={running && mouthOpen(clock)}
    />
  );
}

/** Which of the status lines holds: the eye the surer, the ear, or neither. */
function statusKind(stage: Stage): "eye" | "ear" | "middle" {
  // As the sliders print them, to a hundredth: a dragged one hardly ever lands on the other to the last digit.
  if (Math.abs(stage.eye_deg - stage.ear_deg) < 0.005) return "middle";
  return stage.eye_deg < stage.ear_deg ? "eye" : "ear";
}

/** Three pictures of the same stage: clear, as blurred as the ear, and in thick fog. */
function Pictures({ stage, start, onChange }: { stage: Stage; start: Stage; onChange: (eye: number) => void }) {
  const { p } = useWords();
  const pictures = [
    ["clear", start.eye_deg],
    ["equal", stage.ear_deg],
    ["fog", FOG_DEG],
  ] as const;
  return (
    <div className="flex flex-wrap gap-2">
      {pictures.map(([key, eye]) => (
        <Button key={key} variant="secondary" size="sm" onClick={() => onChange(eye)}>
          {p(key)}
        </Button>
      ))}
    </div>
  );
}

function Sliders({ stage, onChange }: { stage: Stage; onChange: (change: Partial<Stage>) => void }) {
  const { p } = useWords();
  return (
    <>
      <SliderField
        label={p("eye")}
        unit="°"
        value={stage.eye_deg}
        min={EYE_DEG[0]}
        max={EYE_DEG[1]}
        step={0.01}
        digits={2}
        log
        marks={[2.14, 9.2]}
        hint={p("eye_hint")}
        onChange={(v) => onChange({ eye_deg: clamp(v, EYE_DEG) })}
      />
      <SliderField
        label={p("ear")}
        unit="°"
        value={stage.ear_deg}
        min={EAR_DEG[0]}
        max={EAR_DEG[1]}
        step={0.1}
        digits={2}
        marks={[9.2]}
        hint={p("ear_hint")}
        onChange={(v) => onChange({ ear_deg: clamp(v, EAR_DEG) })}
      />
      <SliderField
        label={p("apart")}
        unit="°"
        value={stage.apart_deg}
        min={APART_DEG[0]}
        max={APART_DEG[1]}
        step={0.5}
        digits={1}
        marks={[8]}
        hint={p("apart_hint")}
        onChange={(v) => onChange({ apart_deg: clamp(v, APART_DEG) })}
      />
    </>
  );
}

function Tiles({ shown }: { shown: VoiceFigures }) {
  const { p } = useWords();
  return (
    <Figures
      tiles={[
        { key: "heard", label: p("heard_tile"), value: shown.heard_deg, digits: 1, unit: "°", note: p("heard_note") },
        { key: "share", label: p("share_tile"), value: 100 * shown.share, digits: 0, unit: "%", note: p("share_note") },
        {
          key: "spread",
          label: p("spread_tile"),
          value: shown.spread_deg,
          digits: 2,
          unit: "°",
          note: p("spread_note"),
        },
      ]}
    />
  );
}

function VentriloquistPlay({ start }: { start: Stage }) {
  const { p, n } = useWords();
  // The puppet waits for its first word, so that the reader can guess.
  const { running, setRunning } = useRunning({ initially: false });
  const [stage, setStage] = useState<Stage>(start);
  const [clock, setClock] = useState(0);
  const [seed, setSeed] = useState(FIRST_SEED);
  const count = wordsAfter(clock);
  const said = useMemo(() => words(stage, seed, count), [stage, seed, count]);
  const shown = figures(stage);
  const counted = tally(stage, said);
  const done = clock >= SPEECH_S;

  useFrameLoop(running, (dt) => {
    const next = clock + dt;
    setClock(Math.min(next, SPEECH_S));
    if (next >= SPEECH_S) setRunning(false);
  });

  const change = (next: Partial<Stage>) => setStage((was) => ({ ...was, ...next }));

  /** Another speech, with other luck, from its first word on. */
  const again = () => {
    setSeed((was) => was + 1);
    setClock(0);
  };

  /** Speaks; for a reader who asked for reduced motion all the words are out at once. */
  const speak = (on: boolean) => {
    if (on && !startsRunning()) setClock(SPEECH_S);
    else setRunning(on);
  };
  const run = (on: boolean) => {
    if (on && done) again();
    speak(on);
  };

  // A check case's "Set it up": its spreads and its distance.
  useCheckSetting("ventriloquist", (setting) => {
    setStage({
      eye_deg: clamp(settingNumber(setting, "eye_deg", stage.eye_deg), EYE_DEG),
      ear_deg: clamp(settingNumber(setting, "ear_deg", stage.ear_deg), EAR_DEG),
      apart_deg: clamp(settingNumber(setting, "apart_deg", stage.apart_deg), APART_DEG),
    });
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={clock > 0 && !done} onRunningChange={run} />
          <RestartButton onClick={again} onRunningChange={speak} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={SIDE.top}>
          <Pictures stage={stage} start={start} onChange={(eye_deg) => change({ eye_deg })} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <StageView stage={stage} said={said} speaking={running && mouthOpen(clock)} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {p(`status.${statusKind(stage)}`, { heard: n(shown.heard_deg, 1), apart: n(stage.apart_deg, 1) })}
          </p>
          <p className="text-sm text-muted">
            {count === 0
              ? p("silent")
              : p("counted", { said: n(count, 0), heard: n(counted.heard, 0), ear: n(counted.ear, 0) })}
          </p>
          <Sliders stage={stage} onChange={change} />
          <Tiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
