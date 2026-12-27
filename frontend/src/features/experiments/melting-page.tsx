import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { MeltingRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/melting";
import { ExhibitFrame } from "./exhibit-frame";
import { MeltingComputed, MeltingModel, MeltingTrick } from "./melting-sections";
import { HeatChart, SheetView } from "./melting-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { advance, begin, HEAT, HOLE, WHOLE, type Reading, type Run, type Setup } from "./simulate/melting";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The film's pace: steps of the model a second, and the most one frame may take. */
const PACE = 1200;
const MOST_A_FRAME = 60;
/** A reading every so many steps, three a second: the atoms' colours change no faster (WCAG 2.3.1). */
const READING = 400;
/** The button that skips ahead: 4800 steps, 0.103 ns. */
const SKIP = 4800;
/** The heating and the cooling the buttons set, kJ/mol a nanosecond. */
const USUAL = 2;
/** The preview heats at the slider's end and twice as fast. */
const PREVIEW = { heat: HEAT[1], pace: 2 * PACE } as const;
/** Above this share of the start's six-fold atoms the lattice holds; below the other the order is gone. */
const HOLDS = 0.9;
const GONE = 0.5;
/** The chart keeps so many readings, ten minutes of them. */
const KEPT = 1800;

/** What is set, the atoms now, the share with six neighbours at the start, and the chart's readings: heat, temperature. */
interface Play {
  setup: Setup;
  run: Run;
  first: number;
  trace: readonly (readonly [number, number])[];
}

const clamp = (v: number) => Math.min(HEAT[1], Math.max(HEAT[0], v));

function startOf(setup: Setup): Play {
  const run = begin(setup);
  return { setup, run, first: run.reading.order, trace: [[run.reading.heat, run.reading.kelvin]] };
}

/** `play` after `steps` more, each reading on the way kept for the chart. */
function onward(play: Play, steps: number): Play {
  let { run } = play;
  const fresh: (readonly [number, number])[] = [];
  for (let left = steps; left > 0;) {
    const piece = Math.min(left, READING - (run.steps % READING));
    run = advance(run, play.setup, piece);
    left -= piece;
    if (run.steps % READING === 0) fresh.push([run.reading.heat, run.reading.kelvin]);
  }
  return { ...play, run, trace: fresh.length > 0 ? [...play.trace, ...fresh].slice(-KEPT) : play.trace };
}

/**
 * The sheet of argon atoms that melts (`experiments.melting`): 224 atoms, heated until their lattice gives way, from the
 * browser port (`simulate/melting.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the
 * defaults.
 */
export function MeltingPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.melting as MeltingRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="melting"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.melting.at.sheet")}</p>
          <p>{t("experiments.melting.at.heat")}</p>
          <p>{t("experiments.melting.at.model")}</p>
        </>
      }
      whatHappens={<MeltingModel />}
      computed={<MeltingComputed />}
      sweetSpot={<MeltingTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <MeltingPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The sheet heated until it is liquid, again and again, for the overview. */
export function MeltingPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.melting as MeltingRequest | undefined;
  return start ? (
    <MeltingPlay start={{ ...start, heat_kj_mol_ns: PREVIEW.heat }} preview paused={paused} />
  ) : (
    <PreviewPending />
  );
}

/** What the reader is told: whether the lattice holds, and what the heater does; no figure, which would change all the time. */
function statusOf(play: Play): string[] {
  const { order, hot, cold } = play.run.reading;
  const heat = play.setup.heat_kj_mol_ns;
  const share = order / play.first;
  const lattice = share >= HOLDS ? "holds" : share >= GONE ? "partly" : "gone";
  if (heat === 0) return [lattice, "idle"];
  if (heat > 0) return [lattice, hot ? "hot" : "heating"];
  return [lattice, cold ? "cold" : "cooling"];
}

function tilesOf(p: (key: string) => string, now: Reading): Tile[] {
  return [
    { key: "kelvin", label: p("kelvin_tile"), value: now.kelvin, digits: 1, unit: "K" },
    { key: "order", label: p("order_tile"), value: 100 * now.order, digits: 0, unit: "%" },
    { key: "heat", label: p("heat_tile"), value: now.heat, digits: 2, unit: "kJ/mol" },
    { key: "stored", label: p("stored_tile"), value: now.stored, digits: 2, unit: "kJ/mol" },
    { key: "tremble", label: p("tremble_tile"), value: 100 * now.tremble, digits: 1, unit: "%" },
    { key: "area", label: p("area_tile"), value: 100 * now.area, digits: 0, unit: "%" },
  ];
}

/** The whole sheet or the one with a hole, and the heater's three ways, above the views. */
function MeltingChoices({
  setup,
  onHole,
  onHeat,
}: {
  setup: Setup;
  onHole: (hole: boolean) => void;
  onHeat: (heat: number) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.melting.play.${key}`);
  return (
    <div className="flex flex-wrap items-end gap-3">
      <ToggleGroup
        label={p("sheet")}
        labelPlacement="above"
        size="sm"
        value={setup.hole ? "hole" : "whole"}
        onChange={(v: string) => onHole(v === "hole")}
        options={[
          { value: "whole", label: p("whole") },
          { value: "hole", label: p("hole") },
        ]}
      />
      <ToggleGroup
        label={p("heater")}
        labelPlacement="above"
        size="sm"
        value={String(Math.sign(setup.heat_kj_mol_ns))}
        onChange={(v: string) => onHeat(USUAL * Number(v))}
        options={[
          { value: "1", label: p("warm") },
          { value: "0", label: p("off") },
          { value: "-1", label: p("cool") },
        ]}
      />
    </div>
  );
}

/** How hard it is heated, what the sheet does and the figures, in the column beside the views. */
function MeltingControls({ play, onHeat }: { play: Play; onHeat: (heat: number) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.melting.play.${key}`);
  return (
    <>
      <SliderField
        label={p("heat")}
        unit="kJ/(mol·ns)"
        readoutClassName="w-44"
        value={play.setup.heat_kj_mol_ns}
        min={HEAT[0]}
        max={HEAT[1]}
        step={0.5}
        digits={1}
        marks={[0]}
        hint={p("heat_hint")}
        onChange={(v) => onHeat(clamp(v))}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {statusOf(play)
          .map((key) => p(`status.${key}`))
          .join(" ")}
      </p>
      <Figures tiles={tilesOf(p, play.run.reading)} />
    </>
  );
}

function MeltingPlay({ start, preview = false, paused = false }: { start: Setup } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused });
  const [play, setPlay] = useState<Play>(() => startOf(start));
  const { setup, run, trace } = play;

  useFrameLoop(running, (dt) => {
    const steps = Math.max(1, Math.min(MOST_A_FRAME, Math.round(dt * (preview ? PREVIEW.pace : PACE))));
    setPlay((current) => (preview && current.run.reading.hot ? startOf(start) : onward(current, steps)));
  });

  const heat = (heat_kj_mol_ns: number) =>
    setPlay((current) => ({ ...current, setup: { ...current.setup, heat_kj_mol_ns } }));

  // A check case's "Set it up": its sheet from the start, heated as in the recorded run.
  useCheckSetting("melting", (setting) => {
    if (preview) return false;
    const n = (key: string, fallback: number) => settingNumber(setting, key, fallback);
    const next: Setup = {
      heat_kj_mol_ns: clamp(n("heat_kj_mol_ns", setup.heat_kj_mol_ns)),
      hole: n("hole", 0) === 1,
      seed: n("seed", setup.seed),
    };
    setPlay(startOf(next));
    return true;
  });

  const scene = <SheetView run={run} />;
  if (preview) return scene;

  const p = (key: string, o?: Record<string, string>) => t(`experiments.melting.play.${key}`, o);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} started={run.steps > 0} />
          {/* Every restart pushes the atoms another way: the lattice gives way at another moment. */}
          <RestartButton
            onClick={() => setPlay(startOf({ ...setup, seed: (setup.seed % 9999) + 1 }))}
            onRunningChange={setRunning}
          />
          <Button variant="secondary" size="sm" onClick={() => setPlay((current) => onward(current, SKIP))}>
            {p("skip", { time: formatNumber(0.1, 1, locale) })}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={SIDE.top}>
          <MeltingChoices setup={setup} onHole={(hole) => setPlay(startOf({ ...setup, hole }))} onHeat={heat} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <HeatChart trace={trace} rows={setup.hole ? HOLE : WHOLE} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.melting.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <MeltingControls play={play} onHeat={heat} />
        </div>
      </div>
    </WidgetCard>
  );
}
