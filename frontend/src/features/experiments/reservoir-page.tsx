import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { ReservoirRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/reservoir";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import { ReservoirComputed, ReservoirModel, ReservoirTrick } from "./reservoir-sections";
import { DayChart, SceneView, stepAt } from "./reservoir-views";
import {
  day as dayOf,
  figures,
  fitted,
  STEPS,
  type Day,
  type ReservoirFigures,
  type Supply,
  type Works,
} from "./simulate/reservoir";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The sliders' ends; the supply and the level in per cent. */
const HOMES = { lowest: 10_000, highest: 2_000_000 } as const;
const VOLUME_MM3 = { lowest: 0.1, highest: 25 } as const;
const HEAD_M = { lowest: 50, highest: 1000 } as const;
const PIPE_M = { lowest: 1, highest: 10 } as const;
const SUPPLY = { lowest: 0, highest: 200 } as const;
const FILL = { lowest: 0, highest: 100 } as const;
/** How many hours of the town pass in a second, and when the preview's day begins. */
const HOURS_A_SECOND = 1;
const PREVIEW_HOUR = 8;
/** Less power than this counts as none, MW. */
const NOTHING_MW = 1e-6;

const clamp = (v: number, { lowest, highest }: { lowest: number; highest: number }) =>
  Math.min(highest, Math.max(lowest, v));

/** The plant, the hour of its day, and which day it is since midnight of the first. */
interface Now {
  works: Works;
  hour: number;
  days: number;
}

/** `hours` later: past midnight a new day begins with the lake as the old one left it. */
function later(now: Now, hours: number): Now {
  const hour = now.hour + hours;
  if (hour < 24) return { ...now, hour };
  const { works } = now;
  const fill = Math.min(1, dayOf(works).water[STEPS] / works.volume_mm3);
  return { works: { ...works, fill }, hour: hour - 24, days: now.days + 1 };
}

/**
 * The lake for a battery (`experiments.reservoir`): a town, what generates its
 * electricity, and two lakes with a pipe between them that take the
 * difference, day after day, from the browser port (`simulate/reservoir.ts`,
 * held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function ReservoirPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.reservoir as ReservoirRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="reservoir"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.reservoir.at.lakes")}</p>
          <p>{t("experiments.reservoir.at.day")}</p>
          <p>{t("experiments.reservoir.at.try")}</p>
        </>
      }
      whatHappens={<ReservoirModel />}
      computed={<ReservoirComputed />}
      sweetSpot={<ReservoirTrick headM={start?.head_m ?? null} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <ReservoirPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

function RunningScene({ start, paused }: { start: Works; paused?: boolean }) {
  const [now, setNow] = useState<Now>({ works: start, hour: PREVIEW_HOUR, days: 1 });
  const today = useMemo(() => dayOf(now.works), [now.works]);
  useFrameLoop(!paused, (dt) => setNow((n) => later(n, dt * HOURS_A_SECOND)));
  return <SceneView works={now.works} day={today} hour={now.hour} days={now.days} />;
}

/** The town's day running by itself, for the overview. */
export function ReservoirPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.reservoir as ReservoirRequest | undefined;
  return start ? <RunningScene start={start} paused={paused} /> : <PreviewPending />;
}

/** What the reader is told of the moment: where the water goes, or why there is too little or too much. */
function statusKey(works: Works, today: Day, hour: number): string {
  const i = stepAt(hour);
  const after = today.water[i + 1] / works.volume_mm3;
  // Nothing generated and nothing left in the lake: no window is lit, not only some dark.
  if (today.missing[i] >= today.used[i] - NOTHING_MW) return "dark";
  if (today.missing[i] > NOTHING_MW) return after < 1e-9 ? "empty" : "narrow_down";
  if (today.spilled[i] > NOTHING_MW) return after > 1 - 1e-9 ? "full" : "narrow_up";
  if (today.flow[i] === 0) return "even";
  return today.flow[i] > 0 ? "up" : "down";
}

/** The town, what is generated, the lake, the head, the pipe and the level at midnight. */
function ReservoirSliders({ works, onWorks }: { works: Works; onWorks: (next: Partial<Works>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.reservoir.play.${key}`);
  return (
    <>
      <SliderField
        label={p("volume")}
        unit={p("volume_unit")}
        value={works.volume_mm3}
        min={VOLUME_MM3.lowest}
        max={VOLUME_MM3.highest}
        step={0.01}
        digits={2}
        log
        hint={p("volume_hint")}
        onChange={(v) => onWorks({ volume_mm3: Math.round(100 * clamp(v, VOLUME_MM3)) / 100 })}
      />
      <SliderField
        label={p("head")}
        unit="m"
        value={works.head_m}
        min={HEAD_M.lowest}
        max={HEAD_M.highest}
        step={1}
        digits={0}
        marks={[323]}
        hint={p("head_hint")}
        onChange={(v) => onWorks({ head_m: clamp(v, HEAD_M) })}
      />
      <SliderField
        label={p("pipe")}
        unit="m"
        value={works.pipe_m}
        min={PIPE_M.lowest}
        max={PIPE_M.highest}
        step={0.1}
        digits={1}
        hint={p("pipe_hint")}
        onChange={(v) => onWorks({ pipe_m: clamp(v, PIPE_M) })}
      />
      <SliderField
        label={p("supply")}
        unit="%"
        value={100 * works.supply}
        min={SUPPLY.lowest}
        max={SUPPLY.highest}
        step={1}
        digits={0}
        marks={[100]}
        hint={p("supply_hint")}
        onChange={(v) => onWorks({ supply: clamp(v, SUPPLY) / 100 })}
      />
      <SliderField
        label={p("homes")}
        unit=""
        value={works.homes}
        min={HOMES.lowest}
        max={HOMES.highest}
        step={1000}
        digits={0}
        log
        hint={p("homes_hint")}
        onChange={(v) => onWorks({ homes: 1000 * Math.round(clamp(v, HOMES) / 1000) })}
      />
      <SliderField
        label={p("fill")}
        unit="%"
        value={100 * works.fill}
        min={FILL.lowest}
        max={FILL.highest}
        step={1}
        digits={0}
        hint={p("fill_hint")}
        onChange={(v) => onWorks({ fill: clamp(v, FILL) / 100 })}
      />
    </>
  );
}

function ReservoirTiles({ shown }: { shown: ReservoirFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.reservoir.play.${key}`, o);
  const n = (v: number, digits = 0) => formatNumber(v, digits, locale);
  return (
    <Figures
      tiles={[
        {
          key: "lake",
          label: p("lake_tile"),
          value: shown.lake_gwh,
          digits: 2,
          unit: "GWh",
          note: p("lake_note", { homes: n(1000 * Math.round(shown.lake_homes / 1000)) }),
        },
        {
          key: "given",
          label: p("given_tile"),
          value: shown.given_gwh,
          digits: 2,
          unit: "GWh",
          note: p("given_note", { share: n((100 * shown.given_gwh) / shown.used_gwh) }),
        },
        { key: "pumped", label: p("pumped_tile"), value: shown.pumped_gwh, digits: 2, unit: "GWh" },
        {
          key: "cycle",
          label: p("cycle_tile"),
          value: shown.cycle === null ? null : 100 * shown.cycle,
          digits: 0,
          unit: "%",
          note: p("cycle_note"),
        },
        { key: "missing", label: p("missing_tile"), value: shown.missing_gwh, digits: 2, unit: "GWh" },
        { key: "spilled", label: p("spilled_tile"), value: shown.spilled_gwh, digits: 2, unit: "GWh" },
        {
          key: "needed",
          label: p("needed_tile"),
          value: shown.needed_mm3,
          digits: 2,
          unit: p("volume_unit"),
          note: p("needed_note"),
        },
        {
          key: "enough",
          label: p("enough_tile"),
          value: shown.enough === null ? null : 100 * shown.enough,
          digits: 0,
          unit: "%",
          note: p(shown.enough === null ? "enough_none" : "enough_note"),
        },
        {
          key: "most",
          label: p("most_tile"),
          value: shown.most_mw,
          digits: 0,
          unit: "MW",
          note: p("most_note", { flow: n(shown.most_flow) }),
        },
      ]}
    />
  );
}

function ReservoirPlay({ start }: { start: Works }) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({});
  const [now, setNow] = useState<Now>({ works: start, hour: 0, days: 1 });
  const { works, hour } = now;
  const today = useMemo(() => dayOf(works), [works]);
  const shown = useMemo(() => figures(works, today), [works, today]);

  useFrameLoop(running, (dt) => setNow((n) => later(n, dt * HOURS_A_SECOND)));

  const change = (next: Partial<Works>) => setNow((n) => ({ ...n, works: { ...n.works, ...next } }));
  const fromMidnight = (next: Works) => setNow({ works: next, hour: 0, days: 1 });

  // A check case's "Set it up": its plant, at midnight.
  useCheckSetting("reservoir", (setting) => {
    const n = (key: Exclude<keyof Works, "source">) => settingNumber(setting, key, works[key]);
    fromMidnight({
      homes: n("homes"),
      supply: n("supply"),
      source: setting.source === "steady" ? "steady" : "sun",
      volume_mm3: n("volume_mm3"),
      head_m: n("head_m"),
      pipe_m: n("pipe_m"),
      fill: n("fill"),
    });
    return true;
  });

  const p = (key: string) => t(`experiments.reservoir.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} started={hour > 0} />
          <RestartButton onClick={() => fromMidnight({ ...works, fill: start.fill })} />
          <Button
            variant="secondary"
            size="sm"
            disabled={shown.enough === null}
            onClick={() => {
              const fit = fitted(works);
              if (fit) fromMidnight(fit);
            }}
          >
            {p("fit")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("source")}
            labelPlacement="above"
            size="sm"
            value={works.source}
            onChange={(source: Supply) => change({ source })}
            options={[
              { value: "sun", label: p("sun") },
              { value: "steady", label: p("steady") },
            ]}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <SceneView works={works} day={today} hour={hour} days={now.days} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <DayChart works={works} day={today} hour={hour} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.reservoir.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <ReservoirSliders works={works} onWorks={change} />
          <p className="text-sm font-medium text-primary" role="status">
            {p(`status.${statusKey(works, today, hour)}`)}
          </p>
          <ReservoirTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
