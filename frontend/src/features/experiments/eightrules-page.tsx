import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Shuffle } from "lucide-react";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { EightrulesRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/eightrules";
import { EightrulesComputed, EightrulesModel, EightrulesTrick } from "./eightrules-sections";
import { PatternView, RuleButtons, SurplusChart } from "./eightrules-views";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { IconAction, RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  COLUMN,
  figures,
  middle,
  MOST_RULE,
  MOST_SEED,
  picture,
  ROWS,
  type RuleFigures,
  type Setup,
  type Start,
} from "./simulate/eightrules";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** A picture is drawn row by row in `fill` s; how long the preview rests on it, s. */
const PACE = { fill: 8, rest: 4 } as const;
/** The numbers with a button of their own, and those the preview goes through. */
const KNOWN = ["30", "90", "110", "184"] as const;
const PREVIEWED = [30, 90, 110, 150] as const;

const within = (value: number, [least, most]: readonly [number, number]) => Math.min(most, Math.max(least, value));

/** The page's words, and a whole number in the reader's language. */
function useWords() {
  const { t } = useTranslation();
  const locale = useLocale();
  return {
    p: (key: string, o?: Record<string, string>) => t(`experiments.eightrules.play.${key}`, o),
    n: (value: number) => formatNumber(value, 0, locale),
  };
}

/**
 * Eight rules, a pattern without end (`experiments.eightrules`): Wolfram's elementary cellular automata from one black cell or
 * a row by lot, and the middle column beside a tossed coin, from the browser port (`simulate/eightrules.ts`, held to the engine
 * by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function EightrulesPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.eightrules as EightrulesRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="eightrules"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.eightrules.at.row")}</p>
          <p>{t("experiments.eightrules.at.number")}</p>
        </>
      }
      whatHappens={<EightrulesModel />}
      computed={<EightrulesComputed />}
      sweetSpot={<EightrulesTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <EightrulesPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** One known number after another drawing its pattern, for the overview. */
export function EightrulesPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.eightrules as EightrulesRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused = false }: { start: Setup } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  const round = PACE.fill + PACE.rest;
  const turn = Math.floor(clock / round);
  const rule = PREVIEWED[turn % PREVIEWED.length];
  const drawn = useMemo(() => picture({ ...start, rule }), [start, rule]);
  useFrameLoop(running, (dt) => setClock((was) => was + dt));
  const come = ((clock - turn * round) / PACE.fill) * drawn.length;
  return <PatternView drawn={drawn} shown={Math.min(drawn.length, 1 + Math.floor(come))} />;
}

/** The black cells: in the last row, in the picture, in the middle column. */
function EightrulesTiles({ shown }: { shown: RuleFigures }) {
  const { p, n } = useWords();
  return (
    <Figures
      tiles={[
        { key: "last", label: p("last_tile"), value: shown.last, digits: 0, unit: "" },
        { key: "all", label: p("all_tile"), value: shown.all, digits: 0, unit: "" },
        { key: "middle", label: p("middle_tile", { cells: n(COLUMN) }), value: shown.middle, digits: 0, unit: "" },
      ]}
    />
  );
}

/** The line beside the drawing: how many of the middle column are black, whether it repeats, and where chance came in. */
function useStatus({ rule, start }: Setup, { middle: black, period }: RuleFigures): string {
  const { p, n } = useWords();
  const so = p("status.so", { rule: n(rule), black: n(black), cells: n(COLUMN) });
  if (period === 1) return `${so} ${p("status.still")}`;
  if (period > 1) return `${so} ${p("status.repeats", { steps: n(period) })}`;
  return `${so} ${p(start === "one" ? "status.never" : "status.never_lot")}`;
}

/** The rule set: the known numbers, the eight cases, any number; and how many rows are drawn. */
function EightrulesControls({ setup, change }: { setup: Setup; change: (next: Partial<Setup>) => void }) {
  const { p } = useWords();
  return (
    <>
      <RuleButtons rule={setup.rule} onChange={(rule) => change({ rule })} />
      <SliderField
        label={p("rule")}
        unit=""
        value={setup.rule}
        min={0}
        max={MOST_RULE}
        step={1}
        digits={0}
        hint={p("rule_hint")}
        onChange={(v) => change({ rule: within(Math.round(v), [0, MOST_RULE]) })}
      />
      <SliderField
        label={p("rows")}
        unit=""
        value={setup.rows}
        min={ROWS[0]}
        max={ROWS[1]}
        step={1}
        digits={0}
        hint={p("rows_hint")}
        onChange={(v) => change({ rows: within(Math.round(v), ROWS) })}
      />
    </>
  );
}

function EightrulesPlay({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const { p } = useWords();
  // The picture is whole at first, so that a flipped rule shows what it does at once.
  const { running, setRunning } = useRunning({ initially: false });
  const [setup, setSetup] = useState<Setup>(start);
  // In rows; past the most there can be the picture is whole.
  const [clock, setClock] = useState(Infinity);
  const drawn = useMemo(() => picture(setup), [setup]);
  const column = useMemo(() => middle(setup), [setup]);
  const counted = useMemo(() => figures(drawn, column), [drawn, column]);
  const says = useStatus(setup, counted);
  const whole = clock >= drawn.length;

  useFrameLoop(running, (dt) => {
    const next = Math.min(drawn.length, clock + (dt * drawn.length) / PACE.fill);
    setClock(next);
    if (next >= drawn.length) setRunning(false);
  });

  /** Another pattern, shown whole. */
  const change = (next: Partial<Setup>) => {
    setRunning(false);
    setClock(Infinity);
    setSetup((was) => ({ ...was, ...next }));
  };

  // A check case's "Set it up": its rules and rows, from one black cell.
  useCheckSetting("eightrules", (setting) => {
    change({
      rule: settingNumber(setting, "rule", setup.rule),
      rows: settingNumber(setting, "rows", setup.rows),
      start: "one",
    });
    return true;
  });

  /** Draws row by row, from the first once the picture is whole; at once for a reader who asked for reduced motion. */
  const run = (on: boolean) => {
    if (on && !startsRunning()) {
      setClock(Infinity);
      return;
    }
    if (on && whole) setClock(1);
    setRunning(on);
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={clock > 1 && !whole} onRunningChange={run} />
          {/* Without motion the first row stands until the reader asks for the whole. */}
          <RestartButton onClick={() => setClock(1)} onRunningChange={(on) => setRunning(on && startsRunning())} />
          <IconAction
            icon={Shuffle}
            label={p("again")}
            variant="secondary"
            onClick={() => change({ start: "lot", seed: Math.floor(Math.random() * (MOST_SEED + 1)) })}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <ToggleGroup
            label={p("known")}
            labelPlacement="above"
            size="sm"
            value={String(setup.rule)}
            onChange={(rule: string) => change({ rule: Number(rule) })}
            options={KNOWN.map((value) => ({ value: value as string, label: value }))}
          />
          <ToggleGroup
            label={p("start")}
            labelPlacement="above"
            size="sm"
            value={setup.start}
            onChange={(first: Start) => change({ start: first })}
            options={[
              { value: "one", label: p("start_one") },
              { value: "lot", label: p("start_lot") },
            ]}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            <PatternView drawn={drawn} shown={Math.max(1, Math.floor(Math.min(clock, drawn.length)))} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.eightrules.pattern.caption")}
            </figcaption>
          </figure>
          <figure className="space-y-2">
            <SurplusChart column={column} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.eightrules.surplus.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {says}
          </p>
          <EightrulesControls setup={setup} change={change} />
          <EightrulesTiles shown={counted} />
        </div>
      </div>
    </WidgetCard>
  );
}
