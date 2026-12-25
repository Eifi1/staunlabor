import { useCallback, useDeferredValue, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Shuffle } from "lucide-react";
import { useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { TrackballsRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/trackballs";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { IconAction, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  MOVING_MS,
  RUNS,
  STEP_MS,
  figures,
  followed,
  held,
  looks,
  means,
  taken,
  tracks,
  type Setup,
} from "./simulate/trackballs";
import { SIDE } from "./stage";
import { FIRST_SEED, TrackballsRun, type Run } from "./trackballs-run";
import { TrackballsComputed, TrackballsModel, TrackballsTrick } from "./trackballs-sections";
import { FieldView, KeptView, type Mine } from "./trackballs-views";
import { useExperimentsDefaults } from "./use-experiments";

/** The look's slider, the engine's bounds within it. */
const LOOK_MS = { lowest: 20, highest: 200, step: 10 } as const;
/** The model's looks are shown this many times slower than they are reckoned. */
const SLOWER = 4;
/** The preview: its field, and where in the run it opens and begins anew, ms of the model's clock. */
const PREVIEW = { seed: 2025, from_ms: 2500 } as const;

/**
 * How many balls one can follow (`experiments.trackballs`): the visitor follows some of many like balls and names
 * them; beside it a model with a single look that goes round from one to the next and keeps places only. From the
 * browser port (`simulate/trackballs.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with
 * the defaults; what the visitor names stays on the page.
 */
export function TrackballsPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.trackballs as TrackballsRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="trackballs"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.trackballs.at.field")}</p>
          <p>{t("experiments.trackballs.at.do")}</p>
          <p>{t("experiments.trackballs.at.private")}</p>
        </>
      }
      whatHappens={<TrackballsModel />}
      computed={<TrackballsComputed />}
      sweetSpot={start && <TrackballsTrick start={start} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <TrackballsPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The model's field at a moment: every ball, the ones to be followed marked, those it takes for them ringed. */
function ModelField({ setup, seed, ms }: { setup: Setup; seed: number; ms: number }) {
  const track = useMemo(() => tracks(setup, seed), [setup, seed]);
  const row = useMemo(() => looks(setup, track), [setup, track]);
  const done = row.filter((look) => look.ms <= ms);
  return (
    <FieldView
      balls={track[Math.floor(ms / STEP_MS)]}
      marked={setup.targets}
      ringed={taken(setup, done)}
      at={done.at(-1)?.ball ?? null}
    />
  );
}

/** The model at work, for the overview. */
export function TrackballsPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.trackballs as TrackballsRequest | undefined;
  return start ? <PreviewModel start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewModel({ start, paused }: { start: Setup; paused: boolean }) {
  const { running } = useRunning({ preview: true, paused });
  const [ms, setMs] = useState<number>(PREVIEW.from_ms);
  useFrameLoop(running, (dt) => {
    const next = ms + (dt * 1000) / SLOWER;
    setMs(next > MOVING_MS ? PREVIEW.from_ms : next);
  });
  return <ModelField setup={start} seed={PREVIEW.seed} ms={ms} />;
}

/** The visitor's run and the model, on one setting and, after a run, on the same field. */
function TrackballsPlay({ start }: { start: Setup }) {
  const [setup, setSetup] = useState<Setup>(start);
  const [runs, setRuns] = useState<readonly Run[]>([]);
  const [seed, setSeed] = useState(FIRST_SEED);

  // A check case's "Set it up": the model's four settings.
  useCheckSetting("trackballs", (setting) => {
    const n = (key: keyof Setup) => settingNumber(setting, key, setup[key]);
    setSetup({ balls: n("balls"), targets: n("targets"), speed: n("speed"), look_ms: n("look_ms") });
    return true;
  });

  const keep = useCallback((run: Run, of: number) => {
    setRuns((all) => [...all, run]);
    setSeed(of);
  }, []);
  return (
    <>
      <TrackballsRun setup={setup} runs={runs} onSetup={setSetup} onDone={keep} />
      <ModelCard setup={setup} runs={runs} seed={seed} onSetup={setSetup} onSeed={setSeed} />
    </>
  );
}

/** The visitor's mean at this number of balls and this speed, for every number he tried to follow. */
function minesOf(setup: Setup, runs: readonly Run[]): Mine[] {
  const same = runs.filter((r) => r.balls === setup.balls && r.speed === setup.speed);
  return [...new Set(same.map((r) => r.targets))].map((targets) => {
    const own = same.filter((r) => r.targets === targets).map((r) => followed(r.balls, targets, r.right));
    return { targets, followed: own.reduce((a, b) => a + b, 0) / own.length };
  });
}

/** How long a look takes, and what follows from it. */
function ModelControls({ setup, kept, onSetup }: { setup: Setup; kept: number; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string, values?: Record<string, string>) => t(`experiments.trackballs.play.${key}`, values);
  const shown = figures(setup);
  const { lowest, highest, step } = LOOK_MS;
  return (
    <>
      <SliderField
        label={p("look")}
        unit="ms"
        value={setup.look_ms}
        min={lowest}
        max={highest}
        step={step}
        digits={0}
        marks={[70]}
        hint={p("look_hint")}
        onChange={(v) =>
          onSetup({ ...setup, look_ms: step * Math.round(Math.min(highest, Math.max(lowest, v)) / step) })
        }
      />
      <Figures
        tiles={[
          { key: "round", label: p("round_tile"), value: shown.round_ms, digits: 0, unit: "ms" },
          { key: "gone", label: p("gone_tile"), value: shown.gone, digits: 2, unit: "Ø" },
          { key: "limit", label: p("limit_tile"), value: shown.limit_hz, digits: 1, unit: "Hz" },
          {
            key: "kept",
            label: p("kept_tile"),
            value: kept,
            digits: 1,
            note: p("kept_note", { n: String(setup.targets), runs: String(RUNS) }),
          },
        ]}
      />
    </>
  );
}

/** The model: its look going round in a field, how many it still has at the end, and what that hangs on. */
function ModelCard({
  setup,
  runs,
  seed,
  onSetup,
  onSeed,
}: {
  setup: Setup;
  runs: readonly Run[];
  seed: number;
  onSetup: (next: Setup) => void;
  onSeed: (seed: number) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, values?: Record<string, string>) => t(`experiments.trackballs.play.${key}`, values);
  // How far the model has come, ms, and in which field: another setting or field begins it anew.
  const of = [setup.balls, setup.targets, setup.speed, setup.look_ms, seed].join();
  const [passed, setPassed] = useState({ of, ms: 0 });
  const ms = passed.of === of ? passed.ms : 0;
  const { running, setRunning } = useRunning({ initially: false });
  const over = ms >= MOVING_MS;
  useFrameLoop(running && !over, (dt) => {
    setPassed({ of, ms: Math.min(MOVING_MS, ms + (dt * 1000) / SLOWER) });
  });

  const { targets } = setup;
  // Forty fields at a time: behind the slider's thumb, not under it, so that a phone's drag does not stick.
  const { balls, speed, look_ms } = useDeferredValue(setup);
  const kept = useMemo(() => means({ balls, targets: 1, speed, look_ms }), [balls, speed, look_ms]);
  const keptNow = kept[Math.min(targets, kept.length) - 1];
  const row = useMemo(() => looks(setup, tracks(setup, seed)), [setup, seed]);
  const right = held(
    setup,
    row.filter((look) => look.ms <= ms),
  );
  const n = String(targets);
  const says =
    ms > 0
      ? p(over ? "end" : "now", { n, held: String(right) })
      : p("mean", { n, held: formatNumber(keptNow, 1, locale), runs: String(RUNS) });
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={running && !over}
            onRunningChange={(next) => {
              if (next && over) setPassed({ of, ms: 0 });
              setRunning(next);
            }}
            started={ms > 0 && !over}
          />
          <IconAction
            icon={Shuffle}
            variant="secondary"
            label={p("again")}
            onClick={() => {
              onSeed(seed + 1000);
              setRunning(true);
            }}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.own} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            <ModelField setup={setup} seed={seed} ms={ms} />
            <figcaption className="text-center text-caption text-muted">{p("caption_field")}</figcaption>
          </figure>
          <p className="text-sm font-medium text-primary" data-testid="model-says">
            {says}
          </p>
          <figure className="space-y-1">
            <KeptView kept={kept} now={targets} mine={minesOf(setup, runs)} />
            <figcaption className="text-center text-caption text-muted">
              {p("caption_kept", { runs: String(RUNS) })}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <ModelControls setup={setup} kept={keptNow} onSetup={onSetup} />
        </div>
      </div>
    </WidgetCard>
  );
}
