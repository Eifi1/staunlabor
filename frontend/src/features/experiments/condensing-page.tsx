import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { CondensingRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/condensing";
import { CondensingComputed, CondensingModel, CondensingTrick } from "./condensing-sections";
import { BoxView, SqueezeChart } from "./condensing-views";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  advance,
  begin,
  COOL_K,
  CRITICAL_K,
  KELVIN,
  READING,
  WARM_K,
  WIDTH_NM,
  type Reading,
  type Run,
  type Setup,
} from "./simulate/condensing";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The film's pace: steps of the model a second, and the most one frame may take. A reading comes every 400 steps, so the
 *  atoms' colours change three times a second at most (WCAG 2.3.1). */
const PACE = 1200;
const MOST_A_FRAME = 40;
/** The button that skips ahead: 2400 steps, 0.048 ns. */
const SKIP = 2400;
/** The preview squeezes a cool gas after a moment and begins anew once the drop has stood for a while; twice as fast. */
const PREVIEW = { kelvin: 110, width_nm: 4.3, squeeze: 1600, end: 26_000, pace: 2 * PACE } as const;
/** The share of crowded atoms from which clumps, and from which a drop, are spoken of; warm, how many a dense gas has not. */
const CLUMPS = 0.08;
const DROP = 0.25;
const LEFT_OVER = 0.45;
/** So close below the critical temperature drops come and go, K. */
const CLOSE_K = 10;
/** The chart keeps so many readings. */
const KEPT = 40;

/** What is set, the atoms now, and the chart's readings: volume, pressure. */
interface Play {
  setup: Setup;
  run: Run;
  trace: readonly (readonly [number, number])[];
}

const within = ([low, high]: readonly [number, number], v: number) => Math.min(high, Math.max(low, v));

function startOf(setup: Setup): Play {
  const run = begin(setup);
  return { setup, run, trace: [[run.reading.volume, run.reading.bar]] };
}

/** `play` after `steps` more, each reading on the way kept for the chart. */
function onward(play: Play, steps: number): Play {
  let { run } = play;
  const fresh: (readonly [number, number])[] = [];
  for (let left = steps; left > 0;) {
    const piece = Math.min(left, READING - (run.steps % READING));
    run = advance(run, play.setup, piece);
    left -= piece;
    if (run.steps % READING === 0) fresh.push([run.reading.volume, run.reading.bar]);
  }
  return { ...play, run, trace: fresh.length > 0 ? [...play.trace, ...fresh].slice(-KEPT) : play.trace };
}

/** The preview's next frame: wide at first, then squeezed, then from the start again. */
function filmed(play: Play, start: Setup, steps: number): Play {
  if (play.run.steps >= PREVIEW.end) return startOf(start);
  const width_nm = play.run.steps < PREVIEW.squeeze ? start.width_nm : PREVIEW.width_nm;
  return onward({ ...play, setup: { ...play.setup, width_nm } }, steps);
}

/**
 * The gas that turns liquid (`experiments.condensing`): 216 argon atoms in a box that is squeezed, held warm or cool, from the
 * browser port (`simulate/condensing.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the
 * defaults.
 */
export function CondensingPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.condensing as CondensingRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="condensing"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.condensing.at.box")}</p>
          <p>{t("experiments.condensing.at.squeeze")}</p>
          <p>{t("experiments.condensing.at.model")}</p>
        </>
      }
      whatHappens={<CondensingModel />}
      computed={<CondensingComputed />}
      sweetSpot={<CondensingTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <CondensingPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The cool gas squeezed until it falls into a drop, again and again, for the overview. */
export function CondensingPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.condensing as CondensingRequest | undefined;
  return start ? (
    <CondensingPlay start={{ ...start, kelvin: PREVIEW.kelvin }} preview paused={paused} />
  ) : (
    <PreviewPending />
  );
}

/** What the reader is told: gas, clumps or drop, on which side of the critical temperature; no figure of the moment. */
function statusOf({ setup, run }: Play): string {
  const { crowded } = run.reading;
  if (setup.kelvin > CRITICAL_K) return crowded >= LEFT_OVER ? "dissolving" : "warm";
  if (crowded < CLUMPS) return "gas";
  if (setup.kelvin > CRITICAL_K - CLOSE_K) return "close";
  return crowded < DROP ? "clumps" : "drop";
}

function tilesOf(p: (key: string) => string, now: Reading): Tile[] {
  return [
    { key: "bar", label: p("bar_tile"), value: now.bar, digits: 0, unit: "bar" },
    { key: "volume", label: p("volume_tile"), value: now.volume, digits: 2, unit: "l/mol" },
    { key: "crowded", label: p("crowded_tile"), value: 100 * now.crowded, digits: 0, unit: "%" },
    { key: "kelvin", label: p("kelvin_tile"), value: now.kelvin, digits: 0, unit: "K" },
  ];
}

/** The box's width and the bath's temperature, what the gas does and the figures, in the column beside the views. */
function CondensingControls({ play, onSetup }: { play: Play; onSetup: (part: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.condensing.play.${key}`);
  return (
    <>
      <SliderField
        label={p("width")}
        unit="nm"
        value={play.setup.width_nm}
        min={WIDTH_NM[0]}
        max={WIDTH_NM[1]}
        step={0.1}
        digits={1}
        hint={p("width_hint")}
        onChange={(v) => onSetup({ width_nm: within(WIDTH_NM, v) })}
      />
      <SliderField
        label={p("kelvin")}
        unit="K"
        value={play.setup.kelvin}
        min={KELVIN[0]}
        max={KELVIN[1]}
        step={1}
        digits={0}
        hint={p("kelvin_hint")}
        onChange={(v) => onSetup({ kelvin: within(KELVIN, v) })}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {p(`status.${statusOf(play)}`)}
      </p>
      <Figures tiles={tilesOf(p, play.run.reading)} />
    </>
  );
}

function CondensingPlay({ start, preview = false, paused = false }: { start: Setup } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused });
  const [play, setPlay] = useState<Play>(() => startOf(start));
  const { setup, run, trace } = play;

  useFrameLoop(running, (dt) => {
    const steps = Math.max(1, Math.min(MOST_A_FRAME, Math.round(dt * (preview ? PREVIEW.pace : PACE))));
    setPlay((current) => (preview ? filmed(current, start, steps) : onward(current, steps)));
  });

  const change = (part: Partial<Setup>) => setPlay((current) => ({ ...current, setup: { ...current.setup, ...part } }));

  // A check case's "Set it up": its box from the start, at its width at once, as in the recorded run.
  useCheckSetting("condensing", (setting) => {
    if (preview) return false;
    const n = (key: string, fallback: number) => settingNumber(setting, key, fallback);
    setPlay(
      startOf({
        kelvin: within(KELVIN, n("kelvin", setup.kelvin)),
        width_nm: within(WIDTH_NM, n("width_nm", setup.width_nm)),
        seed: n("seed", setup.seed),
      }),
    );
    return true;
  });

  const scene = <BoxView run={run} />;
  if (preview) return scene;

  const p = (key: string, o?: Record<string, string>) => t(`experiments.condensing.play.${key}`, o);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} started={run.steps > 0} />
          {/* A restart opens the box wide again and pushes the atoms another way. */}
          <RestartButton
            onClick={() => setPlay(startOf({ ...setup, width_nm: WIDTH_NM[1], seed: (setup.seed % 9999) + 1 }))}
            onRunningChange={setRunning}
          />
          <Button variant="secondary" size="sm" onClick={() => setPlay((current) => onward(current, SKIP))}>
            {p("skip", { time: formatNumber(0.05, 2, locale) })}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("bath")}
            labelPlacement="above"
            size="sm"
            value={setup.kelvin > CRITICAL_K ? "warm" : "cool"}
            onChange={(v: string) => change({ kelvin: v === "warm" ? WARM_K : COOL_K })}
            options={[
              { value: "cool", label: p("cool") },
              { value: "warm", label: p("warm") },
            ]}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <SqueezeChart trace={trace} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.condensing.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <CondensingControls play={play} onSetup={change} />
        </div>
      </div>
    </WidgetCard>
  );
}
