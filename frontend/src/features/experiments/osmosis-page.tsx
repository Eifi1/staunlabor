import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { OsmosisRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/osmosis";
import { ExhibitFrame } from "./exhibit-frame";
import { OsmosisComputed, OsmosisModel, OsmosisTrick } from "./osmosis-sections";
import { CourseView, SceneView, timeOf } from "./osmosis-views";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  CELLS,
  CELSIUS,
  EGG_G,
  GRAMS_L,
  SOLUTES,
  figures,
  run,
  type Bath,
  type CellKind,
  type OsmosisFigures,
  type Solute,
} from "./simulate/osmosis";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** A cell's whole run is drawn in so many seconds: four hours a second for the egg. */
const RUN_S = 12;
/** Sea water's grams in a litre. */
const SEA_G = 35;
/** Turgor below this share of the full one: the leaf cell still presses, but hardly. */
const SOFT = 0.25;
const CELL_KINDS = Object.keys(CELLS) as CellKind[];
const SOLUTE_KINDS = Object.keys(SOLUTES) as Solute[];

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The glass a check case asks for, over the reader's. */
function setupFrom(current: Bath, setting: CheckSetting): Bath {
  const n = (key: "grams_l" | "celsius" | "time_s") => settingNumber(setting, key, current[key]);
  return {
    cell: CELL_KINDS.find((kind) => kind === setting.cell) ?? current.cell,
    solute: SOLUTE_KINDS.find((kind) => kind === setting.solute) ?? current.solute,
    grams_l: n("grams_l"),
    celsius: n("celsius"),
    time_s: n("time_s"),
  };
}

/**
 * The egg that grows in water (`experiments.osmosis`): an egg without its shell, a red
 * blood cell or a leaf cell in water, salt water or sugar water. From the browser port
 * (`simulate/osmosis.ts`, held to the engine by `simulate.test.ts`). No route: the start
 * comes with the defaults.
 */
export function OsmosisPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.osmosis as OsmosisRequest | undefined) ?? null;
  const [chosen, setBath] = useState<Bath | null>(null);
  const bath = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="osmosis"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.osmosis.at.egg")}</p>
          <p>{t("experiments.osmosis.at.syrup")}</p>
          <p>{t("experiments.osmosis.at.cells")}</p>
        </>
      }
      whatHappens={<OsmosisModel />}
      computed={<OsmosisComputed />}
      sweetSpot={<OsmosisTrick />}
    >
      {defaults.isPending || !bath ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <OsmosisPlay bath={bath} onBath={setBath} />
      )}
    </ExhibitFrame>
  );
}

/** The egg in water, two days in twelve seconds, again and again, for the overview. */
export function OsmosisPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.osmosis as OsmosisRequest | undefined;
  return start ? <OsmosisPlay bath={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: which way the water goes, where it ends, and how far it is. */
function useStatus(bath: Bath, shown: OsmosisFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const s = (key: string, values: Record<string, string>) => t(`experiments.osmosis.play.status.${key}`, values);
  const now = n(100 * shown.now, 0);
  if (shown.outcome === "bursts") {
    const done = shown.burst_s !== null && bath.time_s >= shown.burst_s;
    return done ? s("burst", { t: n(shown.burst_s ?? 0, 1) }) : s("bursts", { now });
  }
  if (shown.outcome === "crisp" || shown.outcome === "limp") {
    const full = CELLS.leaf.wall_bar * (shown.start - 1);
    const key = shown.outcome === "crisp" && shown.turgor_end_bar < SOFT * full ? "soft" : shown.outcome;
    return s(key, {
      now: n(shown.turgor_bar, 1),
      end: n(shown.turgor_end_bar, key === "soft" ? 2 : 1),
      same: n(shown.same_g_l, 1),
    });
  }
  return s(shown.outcome, { now, end: n(100 * (shown.balance ?? 1), 0) });
}

/** The page's figures, those of the chosen cell only. */
function useTiles(bath: Bath, shown: OsmosisFigures): Tile[] {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.osmosis.play.${key}`);
  const half = timeOf(bath.cell, shown.half_s ?? 0);
  const tiles: Tile[] = [
    { key: "outside", label: p("outside_tile"), value: shown.outside_bar, digits: 1, unit: "bar" },
    { key: "inside", label: p("inside_tile"), value: shown.inside_bar, digits: 1, unit: "bar" },
    { key: "now", label: p("now_tile"), value: 100 * shown.now, digits: 0, unit: "%" },
    {
      key: "end",
      label: p("end_tile"),
      value: shown.balance === null ? null : 100 * shown.balance,
      digits: 0,
      unit: "%",
      note: shown.balance === null ? p("no_end") : undefined,
    },
    {
      key: "half",
      label: p("half_tile"),
      value: shown.half_s === null ? null : half.value,
      digits: half.unit === "h" || bath.cell === "leaf" ? 1 : 2,
      unit: half.unit,
    },
    { key: "same", label: p("same_tile"), value: shown.same_g_l, digits: 1, unit: "g/L" },
  ];
  if (bath.cell === "egg") {
    tiles.push({ key: "mass", label: p("mass_tile"), value: EGG_G * shown.now, digits: 0, unit: "g" });
  }
  if (bath.cell === "leaf") {
    tiles.push({ key: "turgor", label: p("turgor_tile"), value: shown.turgor_bar, digits: 1, unit: "bar" });
  }
  if (shown.burst_g_l !== null) {
    tiles.push({ key: "burst", label: p("burst_tile"), value: shown.burst_g_l, digits: 1, unit: "g/L" });
  }
  return tiles;
}

/** What is dissolved and how warm it is, what is seen and the figures, in the column beside the views. */
function OsmosisControls({
  bath,
  onBath,
  shown,
}: {
  bath: Bath;
  onBath: (next: Partial<Bath>) => void;
  shown: OsmosisFigures;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.osmosis.play.${key}`);
  const status = useStatus(bath, shown);
  const tiles = useTiles(bath, shown);
  return (
    <>
      <SliderField
        label={p("grams")}
        unit="g/L"
        value={bath.grams_l}
        min={GRAMS_L[0]}
        max={GRAMS_L[1]}
        step={0.1}
        digits={1}
        marks={[9, SEA_G]}
        hint={p("grams_hint")}
        onChange={(v) => onBath({ grams_l: clamp(v, GRAMS_L) })}
      />
      <SliderField
        label={p("celsius")}
        unit="°C"
        value={bath.celsius}
        min={CELSIUS[0]}
        max={CELSIUS[1]}
        step={1}
        digits={0}
        marks={[20, 37]}
        hint={p("celsius_hint")}
        onChange={(v) => onBath({ celsius: clamp(v, CELSIUS) })}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {status}
      </p>
      <Figures tiles={tiles} />
    </>
  );
}

/** The cell and what is dissolved round it, above the views. */
function OsmosisChoices({ bath, onBath }: { bath: Bath; onBath: (next: Partial<Bath>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.osmosis.play.${key}`);
  return (
    <div className="flex flex-wrap items-end gap-3">
      <ToggleGroup
        label={p("cell")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={bath.cell}
        onChange={(cell: CellKind) => onBath({ cell })}
        options={CELL_KINDS.map((value) => ({ value, label: p(`cells.${value}`) }))}
      />
      <ToggleGroup
        label={p("solute")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={bath.solute}
        onChange={(solute: Solute) => onBath({ solute })}
        options={SOLUTE_KINDS.map((value) => ({ value, label: p(`solutes.${value}`) }))}
      />
    </div>
  );
}

function OsmosisPlay({
  bath,
  onBath,
  preview = false,
  paused = false,
}: { bath: Bath; onBath?: (next: Bath) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  // The drawing's own clock, for the trembling dots; the cell's time is the bath's.
  const [clock, setClock] = useState(0);
  const { cell, solute, grams_l, celsius } = bath;
  const course = useMemo(() => run({ cell, solute, grams_l, celsius, time_s: 0 }), [cell, solute, grams_l, celsius]);
  const span = CELLS[cell].span_s;
  const time = preview ? ((clock % RUN_S) / RUN_S) * span : bath.time_s;
  const at = { ...bath, time_s: time };
  const shown = figures(at, course);

  useFrameLoop(running, (dt) => {
    setClock((c) => c + dt);
    if (preview || !onBath) return;
    const next = bath.time_s + (dt / RUN_S) * span;
    onBath({ ...bath, time_s: Math.min(next, span) });
    if (next >= span) setRunning(false);
  });

  /** A fresh cell in the new glass; at rest it starts to move, unless the reader wants no motion. */
  const change = (next: Partial<Bath>) => {
    onBath?.({ ...bath, ...next, time_s: 0 });
    if (startsRunning()) setRunning(true);
  };

  // A check case's "Set it up": its glass, stopped at its moment.
  useCheckSetting("osmosis", (setting) => {
    if (preview || !onBath) return false;
    onBath(setupFrom(bath, setting));
    setRunning(false);
    return true;
  });

  const scene = <SceneView bath={at} shown={shown} clock={clock} />;
  if (preview || !onBath) return scene;

  const p = (key: string) => t(`experiments.osmosis.play.${key}`);
  const again = () => onBath({ ...bath, time_s: 0 });
  /** Run from the start again where the run is over. */
  const toggle = (on: boolean) => {
    if (on && bath.time_s >= span) again();
    setRunning(on);
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={toggle} started={bath.time_s > 0} />
          <RestartButton onClick={again} onRunningChange={setRunning} />
          <Button variant="secondary" size="sm" onClick={() => change({ grams_l: 0 })}>
            {p("water")}
          </Button>
          <Button variant="secondary" size="sm" onClick={() => change({ solute: "salt", grams_l: SEA_G })}>
            {p("sea")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={SIDE.top}>
          <OsmosisChoices bath={bath} onBath={change} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-1">
            <CourseView bath={at} shown={shown} course={course} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.osmosis.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <OsmosisControls bath={bath} onBath={change} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
