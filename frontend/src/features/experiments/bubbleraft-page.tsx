import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { BubbleraftRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BubbleraftComputed, BubbleraftModel, BubbleraftTrick } from "./bubbleraft-sections";
import { CopperChart, PER_UM2, PushChart, RaftView, stressUnit } from "./bubbleraft-views";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/bubbleraft";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  DENSEST,
  DT,
  FEWEST,
  LEAST_FOREIGN,
  MOST_FOREIGN,
  MOST_PUSH,
  ROWS,
  SOFTEST,
  STIFFEST,
  advance,
  atRest,
  copper,
  figures,
  leaning,
  slipped,
  type Raft,
  type RaftFigures,
  type RowKind,
} from "./simulate/bubbleraft";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How many of the model's seconds a second of the picture shows. */
const PACE = 12;
/** The overview's push, percent: the gap is through in five seconds. */
const PREVIEW_PUSH = 8;
/** Beyond this every bubble climbs out by itself, gap or not, but for the one at a foreign bubble, which holds more firmly. */
const ALL_AT_ONCE = 100;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const isRow = (v: unknown): v is RowKind => ROWS.some((row) => row === v);
/** A push just over the one needed, on the slider's step. */
const justEnough = (needed: number) => Math.min(MOST_PUSH, Math.ceil(needed * 1.02 * 10) / 10);

/**
 * Soap bubbles as metal (`experiments.bubbleraft`): a raft of bubbles whose upper half is pushed along, without a gap
 * and with one, from the browser port (`simulate/bubbleraft.ts`, held to the engine by `simulate.test.ts`). No route:
 * the start comes with the defaults.
 */
export function BubbleraftPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.bubbleraft as BubbleraftRequest | undefined) ?? null;
  const [chosen, setRaft] = useState<Raft | null>(null);
  const raft = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="bubbleraft"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.bubbleraft.at.raft")}</p>
          <p>{t("experiments.bubbleraft.at.page")}</p>
        </>
      }
      whatHappens={<BubbleraftModel />}
      computed={<BubbleraftComputed />}
      sweetSpot={<BubbleraftTrick />}
    >
      {defaults.isPending || !raft ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <BubbleraftPlay raft={raft} onRaft={setRaft} />
      )}
    </ExhibitFrame>
  );
}

/** The gap running through the raft, again and again, for the overview. */
export function BubbleraftPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.bubbleraft as BubbleraftRequest | undefined;
  if (!start) return <PreviewPending />;
  return <BubbleraftPlay raft={{ ...start, push_percent: PREVIEW_PUSH }} preview paused={paused} />;
}

/** Which line the reader is told: what this push does to this row, and once it has slipped, how. */
function statusKey(raft: Raft, shown: RaftFigures, done: boolean): string {
  if (raft.push_percent > ALL_AT_ONCE) {
    if (done) return "all_done";
    return raft.row === "foreign" && raft.push_percent <= ALL_AT_ONCE + raft.foreign_percent ? "all_foreign" : "all";
  }
  if (done) return "through";
  if (raft.row === "perfect") return "leans";
  if (raft.push_percent < shown.starts_percent) return "stays";
  return raft.push_percent < shown.needed_percent ? "stuck" : "runs";
}

/** The three rows and the push that is just enough, above the views. */
function BubbleraftChoices({
  raft,
  onRaft,
  onEnough,
}: {
  raft: Raft;
  onRaft: (next: Raft) => void;
  onEnough: () => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.bubbleraft.play.${key}`);
  return (
    <div className="flex flex-wrap items-end gap-3">
      <ToggleGroup
        label={p("row")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={raft.row}
        onChange={(v: RowKind) => onRaft({ ...raft, row: v })}
        options={ROWS.map((value) => ({ value, label: p(value) }))}
      />
      <Button variant="secondary" size="sm" onClick={onEnough}>
        {p("enough")}
      </Button>
    </div>
  );
}

/** The push, the bubbles' hold, the foreign bubble and copper's dislocations. */
function BubbleraftSliders({ raft, onRaft }: { raft: Raft; onRaft: (next: Raft) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.bubbleraft.play.${key}`);
  return (
    <>
      <SliderField
        label={p("push")}
        unit="%"
        value={raft.push_percent}
        min={0}
        max={MOST_PUSH}
        step={0.1}
        digits={1}
        marks={[ALL_AT_ONCE]}
        hint={p("push_hint")}
        onChange={(v) => onRaft({ ...raft, push_percent: clamp(v, 0, MOST_PUSH) })}
      />
      <SliderField
        label={p("stiffness")}
        unit=""
        value={raft.stiffness}
        min={SOFTEST}
        max={STIFFEST}
        step={0.1}
        digits={1}
        hint={p("stiffness_hint")}
        onChange={(v) => onRaft({ ...raft, stiffness: clamp(v, SOFTEST, STIFFEST) })}
      />
      {raft.row === "foreign" && (
        <SliderField
          label={p("surplus")}
          unit="%"
          value={raft.foreign_percent}
          min={LEAST_FOREIGN}
          max={MOST_FOREIGN}
          step={1}
          digits={0}
          hint={p("surplus_hint")}
          onChange={(v) => onRaft({ ...raft, foreign_percent: clamp(v, LEAST_FOREIGN, MOST_FOREIGN) })}
        />
      )}
      <SliderField
        label={p("density")}
        unit="1/µm²"
        value={raft.per_m2 / PER_UM2}
        min={FEWEST / PER_UM2}
        max={DENSEST / PER_UM2}
        step={0.01}
        digits={2}
        log
        hint={p("density_hint")}
        onChange={(v) => onRaft({ ...raft, per_m2: clamp(v * PER_UM2, FEWEST, DENSEST) })}
      />
    </>
  );
}

/** A bend's radius in the unit it is read best in: metres, millimetres, micrometres. */
function lengthUnit(metres: number) {
  if (metres >= 0.1) return { unit: "m", value: metres, digits: 2 };
  if (metres >= 1e-4) return { unit: "mm", value: metres * 1e3, digits: 1 };
  return { unit: "µm", value: metres * 1e6, digits: 1 };
}

/** What the push does, and the figures of the raft and of copper. */
function BubbleraftReadings({ raft, shown, done }: { raft: Raft; shown: RaftFigures; done: boolean }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.bubbleraft.play.${key}`, o);
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const metal = copper(raft.per_m2);
  const ideal = stressUnit(metal.ideal_pa);
  const strength = stressUnit(metal.strength_pa);
  const bend = lengthUnit(metal.bend_m);
  return (
    <>
      <p className="text-sm font-medium text-primary" role="status">
        {p(`status.${statusKey(raft, shown, done)}`, {
          push: n(raft.push_percent, 1),
          starts: n(shown.starts_percent, 2),
          needed: n(shown.needed_percent, 2),
          lean: n(leaning(raft.push_percent), 2),
        })}
      </p>
      <Figures
        tiles={[
          { key: "needed", label: p("needed"), value: shown.needed_percent, digits: 2, unit: "%" },
          { key: "easier", label: p("easier"), value: 100 / shown.needed_percent, digits: 1, unit: "×" },
          {
            key: "spread",
            label: p("spread"),
            value: raft.row === "perfect" ? null : shown.spread,
            digits: 1,
            note: raft.row === "perfect" ? p("no_gap") : undefined,
          },
          { key: "ideal", label: p("ideal"), value: ideal.value, digits: ideal.digits, unit: ideal.unit },
          {
            key: "strength",
            label: p("strength"),
            value: strength.value,
            digits: strength.digits,
            unit: strength.unit,
          },
          { key: "bend", label: p("bend"), value: bend.value, digits: bend.digits, unit: bend.unit },
        ]}
      />
    </>
  );
}

function BubbleraftPlay({
  raft,
  onRaft,
  preview = false,
  paused = false,
}: { raft: Raft; onRaft?: (next: Raft) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [row, setRow] = useState(() => atRest(raft));
  const [started, setStarted] = useState(false);
  const { row: kind, stiffness, foreign_percent } = raft;
  // The push and copper's dislocations change nothing here, and the search for the push takes up to a tenth of a second.
  const shown = useMemo(
    () => figures({ row: kind, stiffness, foreign_percent, push_percent: 0, per_m2: PER_UM2 }),
    [kind, stiffness, foreign_percent],
  );
  const done = slipped(row);

  // The page's raft stops one bubble on; the overview's begins again.
  useFrameLoop(running && (preview || !done), (dt) => {
    setStarted(true);
    setRow((now) => (slipped(now) ? atRest(raft) : advance(raft, now, Math.max(1, Math.round((dt * PACE) / DT)))));
  });
  const restart = (next: Raft) => {
    setRow(atRest(next));
    setStarted(false);
  };

  /** Another push takes the row on from where it is, unless it is through; another row or hold starts anew. */
  const change = (next: Raft) => {
    onRaft?.(next);
    const same =
      next.row === raft.row && next.stiffness === raft.stiffness && next.foreign_percent === raft.foreign_percent;
    if (!same || (done && next.push_percent !== raft.push_percent)) restart(next);
  };

  // A check case's "Set it up": its row, push, hold and dislocations.
  useCheckSetting("bubbleraft", (setting) => {
    if (preview || !onRaft) return false;
    const n = (key: "stiffness" | "push_percent" | "foreign_percent" | "per_m2") =>
      settingNumber(setting, key, raft[key]);
    const next: Raft = {
      row: isRow(setting.row) ? setting.row : raft.row,
      stiffness: n("stiffness"),
      push_percent: n("push_percent"),
      foreign_percent: n("foreign_percent"),
      per_m2: n("per_m2"),
    };
    onRaft(next);
    restart(next);
    return true;
  });

  const scene = <RaftView raft={raft} row={row} />;
  if (preview || !onRaft) return scene;

  const p = (key: string) => t(`experiments.bubbleraft.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running && !done} onRunningChange={setRunning} started={started} disabled={done} />
          <RestartButton onClick={() => restart(raft)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <BubbleraftChoices
            raft={raft}
            onRaft={change}
            onEnough={() => {
              change({ ...raft, push_percent: justEnough(shown.needed_percent) });
              setRunning(true);
            }}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <PushChart raft={raft} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.bubbleraft.chart.caption")}
            </figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <CopperChart perM2={raft.per_m2} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.bubbleraft.copper.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <BubbleraftSliders raft={raft} onRaft={change} />
          <BubbleraftReadings raft={raft} shown={shown} done={done} />
        </div>
      </div>
    </WidgetCard>
  );
}
