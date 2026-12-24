import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { RotateCcw, RotateCw, Shuffle } from "lucide-react";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { TableRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/table";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { IconAction, RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  HUMP_OFFSET_M,
  KINDS,
  LONG_RATIO,
  MOST_OFFSET_M,
  START_STEEPNESS_DEG,
  STEEPEST_DEG,
  STEP_DEG,
  figures,
  nextStandingDeg,
  stance,
  turning,
  type Ground,
  type Kind,
  type Table,
  type TableFigures,
} from "./simulate/table";
import { SIDE } from "./stage";
import { TableComputed, TableModel, TableTrick } from "./table-sections";
import { SceneView, WobbleChart } from "./table-views";
import { useExperimentsDefaults } from "./use-experiments";

/** Everything the reader sets: the ground, the table, how far it is turned (°). */
interface Setup {
  ground: Ground;
  table: Table;
  turn: number;
}

/** How fast the table is turned while it runs, °/s; how far a press of ↺ or ↻ turns it. */
const SPEED_DEG_S = 20;
const NUDGE_DEG = 5;
/** The preview turns it slowly round and round. */
const PREVIEW_DEG_S = 15;
/** The tiles under the trick's table. */
const TILES: Ground = { kind: "tiles", steepness_deg: 0, seed: 0, offset_m: HUMP_OFFSET_M };

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const wrap = (d: number) => ((d % 360) + 360) % 360;

function startOf(start: TableRequest): Setup {
  const { kind, steepness_deg, seed, offset_m, side_m, ratio, leg_m } = start;
  return { ground: { kind, steepness_deg, seed, offset_m }, table: { side_m, ratio, leg_m }, turn: 0 };
}

/** The setup a check case asks for, over the reader's: its ground, its table, its turn or the first standing place. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: string, fallback: number) => settingNumber(setting, key, fallback);
  const kind = KINDS.find((k) => k === setting.kind) ?? current.ground.kind;
  const ground: Ground = {
    kind,
    steepness_deg: n("steepness_deg", current.ground.steepness_deg),
    seed: Math.round(n("seed", current.ground.seed)),
    offset_m: n("offset_m", current.ground.offset_m),
  };
  const table = { ...current.table, ratio: n("ratio", current.table.ratio) };
  const from = n("turn_deg", 0);
  const next = setting.turn_to === "standing" ? nextStandingDeg(ground, table, from) : null;
  return { ground, table, turn: from + (next ?? 0) };
}

/**
 * The table that stops wobbling (`experiments.table`): a four-legged table on
 * uneven ground, turned about its middle until all four legs stand, from the
 * browser port (`simulate/table.ts`, held to the engine by `simulate.test.ts`).
 * No route: the start comes with the defaults.
 */
export function TablePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.table as TableRequest | undefined) ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? (start ? startOf(start) : null);
  const first = start ? startOf(start) : null;
  return (
    <ExhibitFrame
      exhibit="table"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.table.at.table")}</p>
          <p>{t("experiments.table.at.turn")}</p>
          <p>{t("experiments.table.at.question")}</p>
        </>
      }
      whatHappens={<TableModel />}
      computed={<TableComputed />}
      sweetSpot={<TableTrick ground={first?.ground ?? null} table={first?.table ?? null} tiles={TILES} />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <TablePlay setup={setup} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** The table turned slowly round on the page's terrace, for the overview. */
export function TablePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.table as TableRequest | undefined;
  return start ? <TablePlay setup={startOf(start)} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: which legs stand and how high the fourth hangs, and how far to turn. */
function statusOf(t: (key: string, o?: Record<string, string>) => string, shown: TableFigures, locale: string) {
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const s = (key: string, values?: Record<string, string>) => t(`experiments.table.play.status.${key}`, values);
  const now = shown.now;
  if (shown.turning.everywhere) return s("everywhere");
  if (now.hanging === 0) return s("stands", { deg: n(wrap(now.turn_deg), 1) });
  const legs = now.hanging === 4 ? ["1", "2", "3"] : ["1", "2", "4"];
  const hangs = s("hangs", {
    a: legs[0],
    b: legs[1],
    c: legs[2],
    leg: String(now.hanging),
    mm: n(now.gap_m * 1000, 1),
  });
  const next = shown.next_deg === null ? s("never") : s("next", { deg: n(shown.next_deg, 1) });
  return `${hangs} ${next}`;
}

/** The ground and the table, above the views. */
function TableChoices({ setup, onChange }: { setup: Setup; onChange: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.table.play.${key}`);
  return (
    <div className="flex flex-wrap items-end gap-3">
      <ToggleGroup
        label={p("ground")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={setup.ground.kind}
        onChange={(v: Kind) => onChange({ ...setup, ground: { ...setup.ground, kind: v } })}
        options={KINDS.map((k) => ({ value: k, label: p(`ground_${k}`) }))}
      />
      <ToggleGroup
        label={p("table")}
        labelPlacement="above"
        size="sm"
        value={setup.table.ratio < 1 ? "long" : "square"}
        onChange={(v: string) =>
          onChange({ ...setup, table: { ...setup.table, ratio: v === "long" ? LONG_RATIO : 1 } })
        }
        options={[
          { value: "square", label: p("table_square") },
          { value: "long", label: p("table_long") },
        ]}
      />
    </div>
  );
}

/** The turn, the ground's steepness and the hump's place, what is seen and the figures, beside the views. */
function TableControls({
  setup,
  onChange,
  shown,
}: {
  setup: Setup;
  onChange: (next: Setup) => void;
  shown: TableFigures;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.table.play.${key}`, o);
  const { ground } = setup;
  const withGround = (next: Partial<Ground>) => onChange({ ...setup, ground: { ...ground, ...next } });
  const places = shown.turning.standing_deg;
  return (
    <>
      <SliderField
        label={p("turn")}
        unit="°"
        value={wrap(setup.turn)}
        min={0}
        max={360}
        step={STEP_DEG}
        digits={1}
        marks={[...places, ...places.map((d) => d + 180)].slice(0, 8)}
        hint={p("turn_hint")}
        onChange={(v) => onChange({ ...setup, turn: clamp(v, 0, 360) })}
      />
      <SliderField
        label={p("steepness")}
        unit="°"
        value={ground.steepness_deg}
        min={0}
        max={STEEPEST_DEG}
        step={0.5}
        digits={1}
        marks={[START_STEEPNESS_DEG, STEEPEST_DEG]}
        disabled={ground.kind === "tiles"}
        hint={p(ground.kind === "tiles" ? "steepness_tiles" : "steepness_hint")}
        onChange={(v) => withGround({ steepness_deg: clamp(v, 0, STEEPEST_DEG) })}
      />
      {ground.kind === "hump" && (
        <SliderField
          label={p("offset")}
          unit="cm"
          value={ground.offset_m * 100}
          min={0}
          max={MOST_OFFSET_M * 100}
          step={1}
          digits={0}
          marks={[0, HUMP_OFFSET_M * 100]}
          hint={p("offset_hint")}
          onChange={(v) => withGround({ offset_m: clamp(v, 0, MOST_OFFSET_M * 100) / 100 })}
        />
      )}
      <p className="text-sm font-medium text-primary" role="status">
        {statusOf(t, shown, locale)}
      </p>
      <TableFigureTiles shown={shown} table={setup.table} />
    </>
  );
}

function TableFigureTiles({ shown, table }: { shown: TableFigures; table: Table }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.table.play.${key}`, o);
  const now = shown.now;
  const longest = shown.turning.longest_deg;
  return (
    <Figures
      tiles={[
        {
          key: "gap",
          label: p("gap_tile"),
          value: now.gap_m * 1000,
          digits: 1,
          unit: "mm",
          note: now.hanging ? p("gap_note", { leg: String(now.hanging) }) : p("gap_none"),
        },
        { key: "tilt", label: p("tilt_tile"), value: now.tilt_deg, digits: 2, unit: "°" },
        {
          key: "next",
          label: p("next_tile"),
          value: shown.next_deg,
          digits: 1,
          unit: "°",
          note: shown.next_deg === null ? p("never_note") : undefined,
        },
        {
          key: "partner",
          label: p("partner_tile"),
          value: shown.partner_deg - now.turn_deg,
          digits: 1,
          unit: "°",
          note: p("partner_note", { mm: formatNumber(shown.partner_hover_m * 1000, 2, locale) }),
        },
        {
          key: "longest",
          label: p("longest_tile"),
          value: longest,
          digits: 1,
          unit: "°",
          note: shown.turning.everywhere ? p("everywhere_note") : longest === null ? p("never_note") : undefined,
        },
        { key: "hover", label: p("hover_tile"), value: now.hover_m * 1000, digits: 2, unit: "mm" },
        {
          key: "legs",
          label: p("legs_tile"),
          value: shown.least_leg_m * 100,
          digits: 0,
          unit: "cm",
          note: p("legs_note", { cm: formatNumber(table.leg_m * 100, 0, locale) }),
        },
      ]}
    />
  );
}

/** The buttons above the play: turn until it stands, back to the start and turn again, a nudge either way, a new terrace. */
function TableActions({
  setup,
  running,
  started,
  onRun,
  onRestart,
  onChange,
}: {
  setup: Setup;
  running: boolean;
  started: boolean;
  onRun: (on: boolean) => void;
  onRestart: () => void;
  onChange: (next: Setup) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.table.play.${key}`);
  const nudge = (deg: number) => onChange({ ...setup, turn: wrap(setup.turn + deg) });
  return (
    <>
      <RunPauseButton running={running} onRunningChange={onRun} started={started} />
      <RestartButton onClick={onRestart} disabled={setup.turn === 0 && !running} />
      <IconAction icon={RotateCcw} label={p("left")} variant="secondary" onClick={() => nudge(NUDGE_DEG)} />
      <IconAction icon={RotateCw} label={p("right")} variant="secondary" onClick={() => nudge(-NUDGE_DEG)} />
      <IconAction
        icon={Shuffle}
        label={p("new_ground")}
        variant="secondary"
        disabled={setup.ground.kind !== "terrace"}
        onClick={() => onChange({ ...setup, ground: { ...setup.ground, seed: (setup.ground.seed + 1) % 2 ** 32 } })}
      />
    </>
  );
}

function TablePlay({
  setup,
  onSetup,
  preview = false,
  paused = false,
}: { setup: Setup; onSetup?: (next: Setup) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [clock, setClock] = useState(0);
  const [goal, setGoal] = useState<number | null>(null);
  const half = useMemo(() => turning(setup.ground, setup.table), [setup.ground, setup.table]);
  // The preview draws the table only: the figures' search for the next place would cost every frame.
  const now = stance(setup.ground, setup.table, preview ? PREVIEW_DEG_S * clock : setup.turn);

  useFrameLoop(running, (dt) => {
    if (preview) {
      setClock((c) => c + dt);
      return;
    }
    if (goal === null) return;
    const next = Math.min(goal, setup.turn + SPEED_DEG_S * dt);
    onSetup?.({ ...setup, turn: next });
    if (next >= goal) {
      setRunning(false);
      setGoal(null);
    }
  });

  /** The turn to the left that ends where all four stand next (past the place it stands now), or a half turn. */
  const goalFrom = (from: number) => {
    const start = stance(setup.ground, setup.table, from).hanging === 0 ? from + STEP_DEG : from;
    const next = nextStandingDeg(setup.ground, setup.table, start);
    return start + (next ?? 180);
  };
  /** Turns from `from` to `target`, drawn turning, or for a reader who asked for reduced motion straight there. */
  const turnTo = (from: number, target: number) => {
    if (startsRunning()) {
      onSetup?.({ ...setup, turn: from });
      setGoal(target);
      setRunning(true);
    } else {
      setGoal(null);
      onSetup?.({ ...setup, turn: target });
    }
  };
  const run = (on: boolean) => {
    if (on) turnTo(setup.turn, goal ?? goalFrom(setup.turn));
    else setRunning(false);
  };
  const change = (next: Setup) => {
    setRunning(false);
    setGoal(null);
    onSetup?.(next);
  };

  // A check case's "Set it up": its ground, its table and its turn.
  useCheckSetting("table", (setting) => {
    if (preview || !onSetup) return false;
    change(setupFrom(setup, setting));
    return true;
  });

  const scene = (
    <SceneView
      ground={setup.ground}
      table={setup.table}
      now={now}
      onTurn={preview || !onSetup ? undefined : (deg) => change({ ...setup, turn: wrap(deg) })}
    />
  );
  if (preview || !onSetup) return scene;

  const shown = figures(setup.ground, setup.table, setup.turn, half);
  const partner = stance(setup.ground, setup.table, shown.partner_deg);
  const p = (key: string) => t(`experiments.table.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <TableActions
          setup={setup}
          running={running}
          started={goal !== null}
          onRun={run}
          onRestart={() => turnTo(0, goalFrom(0))}
          onChange={change}
        />
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <TableChoices setup={setup} onChange={change} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <WobbleChart ground={setup.ground} table={setup.table} now={now} turning={half} partner={partner} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.table.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <TableControls setup={setup} onChange={change} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
