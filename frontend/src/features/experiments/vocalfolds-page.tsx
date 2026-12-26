import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { VocalfoldsRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/vocalfolds";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton, SoundSwitch } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  GAP_MM,
  PRESSURE_CM,
  START,
  TENSION,
  advance,
  beat,
  figures,
  harmonics,
  widthMm,
  type Beat,
  type State,
  type Throat,
  type VocalfoldsFigures,
} from "./simulate/vocalfolds";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";
import { VocalfoldsComputed, VocalfoldsModel, VocalfoldsTrick } from "./vocalfolds-sections";
import { FoldView, TraceView, WINDOW_MS, type Instant } from "./vocalfolds-views";
import { useBuzz } from "./vowels-sound";

/** How many times slower than a throat the drawing runs. */
const SLOWED = 200;
/** The longest stretch between two points of the trace, ms, and the longest frame followed, s: a tab that slept does not catch up. */
const POINT_MS = 0.15;
const FRAME_S = 0.1;
/** How long the folds have swung already where the page opens, ms, so that the picture is a voice's. */
const GROWN_MS = 150;
/** Folds that swing less than this share of the start's push count as still, and a changed setting pushes them again. */
const STILL = 0.3;

const clamp = (v: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, v));

/** The run: the folds now, their clock, ms, and what the trace shows. */
interface Run {
  state: State;
  ms: number;
  trace: readonly Instant[];
}

const instant = (throat: Throat, state: State, ms: number): Instant => ({
  ms,
  lower: widthMm(throat, state[0]),
  upper: widthMm(throat, state[2]),
});

/** The folds just pushed. */
const pushed = (throat: Throat): Run => ({ state: START, ms: 0, trace: [instant(throat, START, 0)] });

/** The run so many milliseconds on. */
function goOn(throat: Throat, run: Run, ms: number): Run {
  const points = Math.max(1, Math.ceil(ms / POINT_MS));
  let { state } = run;
  const added: Instant[] = [];
  for (let n = 1; n <= points; n += 1) {
    state = advance(throat, state, ms / points);
    added.push(instant(throat, state, run.ms + (n * ms) / points));
  }
  const now = run.ms + ms;
  return { state, ms: now, trace: [...run.trace, ...added].filter((i) => i.ms >= now - WINDOW_MS) };
}

/** The folds that have been singing for a while. */
const grown = (throat: Throat) => goOn(throat, pushed(throat), GROWN_MS);

const isStill = (state: State) => Math.max(Math.abs(state[0]), Math.abs(state[2])) < STILL * START[0];

/**
 * The vocal folds (`experiments.vocalfolds`): two edges in each fold, a breath from below, and the swing that keeps itself going or
 * dies away, from the browser port (`simulate/vocalfolds.ts`, held to the engine by `simulate.test.ts`). No route: the start comes
 * with the defaults.
 */
export function VocalfoldsPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.vocalfolds as VocalfoldsRequest | undefined;
  const [chosen, setChosen] = useState<Throat | null>(null);
  const throat = chosen ?? start ?? null;
  const swing = useMemo(() => (throat ? beat(throat) : null), [throat]);
  return (
    <ExhibitFrame
      exhibit="vocalfolds"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.vocalfolds.at.paper")}</p>
          <p>{t("experiments.vocalfolds.at.set")}</p>
        </>
      }
      whatHappens={<VocalfoldsModel />}
      computed={<VocalfoldsComputed />}
      sweetSpot={<VocalfoldsTrick throat={throat} swing={swing} />}
    >
      {defaults.isPending || !throat ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <VocalfoldsPlay throat={throat} swing={swing} onThroat={setChosen} />
      )}
    </ExhibitFrame>
  );
}

/** The folds beating, slowed, for the overview. */
export function VocalfoldsPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.vocalfolds as VocalfoldsRequest | undefined;
  return start ? <VocalfoldsLoop start={start} paused={paused} /> : <PreviewPending />;
}

function VocalfoldsLoop({ start, paused = false }: { start: Throat } & Omit<PreviewMode, "preview">) {
  const { running } = useRunning({ preview: true, paused });
  const [run, setRun] = useState(() => grown(start));
  useFrameLoop(running, (dt) => setRun((r) => goOn(start, r, (Math.min(dt, FRAME_S) * 1000) / SLOWED)));
  return <FoldView throat={start} state={run.state} />;
}

/** The breath, the tension, the gap, and whether the edges move on their own. */
function VocalfoldsSettings({ throat, onChange }: { throat: Throat; onChange: (next: Partial<Throat>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.vocalfolds.play.${key}`);
  return (
    <>
      <ToggleGroup
        label={p("edges")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={throat.edges}
        onChange={(edges: Throat["edges"]) => onChange({ edges })}
        options={(["free", "locked"] as const).map((value) => ({ value, label: p(value) }))}
      />
      <SliderField
        label={p("pressure")}
        unit="cm"
        value={throat.pressure_cm}
        min={PRESSURE_CM[0]}
        max={PRESSURE_CM[1]}
        step={0.5}
        digits={1}
        hint={p("pressure_hint")}
        onChange={(v) => onChange({ pressure_cm: clamp(v, PRESSURE_CM) })}
      />
      <SliderField
        label={p("tension")}
        unit="×"
        value={throat.tension}
        min={TENSION[0]}
        max={TENSION[1]}
        step={0.01}
        digits={2}
        hint={p("tension_hint")}
        onChange={(v) => onChange({ tension: clamp(v, TENSION) })}
      />
      <SliderField
        label={p("gap")}
        unit="mm"
        value={throat.gap_mm}
        min={GAP_MM[0]}
        max={GAP_MM[1]}
        step={0.02}
        digits={2}
        hint={p("gap_hint")}
        onChange={(v) => onChange({ gap_mm: clamp(v, GAP_MM) })}
      />
    </>
  );
}

/** What the folds do, in words and in numbers. */
function VocalfoldsReadout({ throat, shown }: { throat: Throat; shown: VocalfoldsFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.vocalfolds.play.${key}`, o);
  const sounding = shown.shut_share ? "shut" : "open";
  const says = throat.edges === "locked" ? "locked" : shown.sings ? sounding : "quiet";
  return (
    <>
      <p className="text-sm font-medium text-primary" role="status">
        {p(`status.${says}`, {
          pitch: formatNumber(shown.pitch_hz ?? 0, 0, locale),
          needs: formatNumber(shown.threshold_cm ?? 0, 2, locale),
        })}
      </p>
      <Figures
        tiles={[
          { key: "pitch", label: p("pitch"), value: shown.pitch_hz, digits: 0, unit: "Hz" },
          { key: "threshold", label: p("threshold"), value: shown.threshold_cm, digits: 2, unit: "cm" },
          { key: "widest", label: p("widest"), value: shown.widest_mm, digits: 2, unit: "mm" },
          {
            key: "shut",
            label: p("shut"),
            value: shown.shut_share === null ? null : 100 * shown.shut_share,
            digits: 0,
            unit: "%",
          },
          { key: "flow", label: p("flow"), value: shown.flow_l_s, digits: 2, unit: "l/s" },
          { key: "work", label: p("work"), value: shown.work_uj, digits: 1, unit: "µJ" },
        ]}
      />
    </>
  );
}

function VocalfoldsSound({ throat, swing }: { throat: Throat; swing: Beat | null }) {
  const { t } = useTranslation();
  const [on, setOn] = useState(false);
  const tones = useMemo(() => (swing ? harmonics(throat, swing) : [1]), [throat, swing]);
  const { available } = useBuzz(on && swing !== null, swing ? 1000 / swing.ms : 0, tones);
  return (
    <SoundSwitch
      checked={on}
      onChange={setOn}
      available={available}
      hint={t("experiments.vocalfolds.play.sound_hint")}
    />
  );
}

function VocalfoldsPlay({
  throat,
  swing,
  onThroat,
}: {
  throat: Throat;
  swing: Beat | null;
  onThroat: (next: Throat) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.vocalfolds.play.${key}`);
  const { running, setRunning } = useRunning({});
  const [run, setRun] = useState(() => grown(throat));
  const shown = useMemo(() => figures(throat, swing), [throat, swing]);
  useFrameLoop(running, (dt) => setRun((r) => goOn(throat, r, (Math.min(dt, FRAME_S) * 1000) / SLOWED)));

  /** Another setting: the folds go on from where they are; still ones are pushed again. */
  const change = (next: Partial<Throat>) => {
    onThroat({ ...throat, ...next });
    setRun((r) => (isStill(r.state) ? { ...r, state: START } : r));
  };

  // A check case's "Set it up": its throat, already singing, or just pushed where the push is what one is to see.
  useCheckSetting("vocalfolds", (setting) => {
    const next: Throat = {
      pressure_cm: settingNumber(setting, "pressure_cm", throat.pressure_cm),
      tension: settingNumber(setting, "tension", throat.tension),
      gap_mm: settingNumber(setting, "gap_mm", throat.gap_mm),
      edges: setting.edges === "locked" ? "locked" : "free",
    };
    onThroat(next);
    setRun(next.edges === "locked" ? pushed(next) : grown(next));
    if (startsRunning()) setRunning(true);
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={run.ms > 0} onRunningChange={setRunning} />
          <RestartButton onClick={() => setRun(pushed(throat))} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <FoldView throat={throat} state={run.state} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-2">
            <TraceView trace={run.trace} />
            <figcaption className="text-center text-caption text-muted">{p("trace_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <VocalfoldsSettings throat={throat} onChange={change} />
          <VocalfoldsReadout throat={throat} shown={shown} />
          <VocalfoldsSound throat={throat} swing={swing} />
        </div>
      </div>
    </WidgetCard>
  );
}
