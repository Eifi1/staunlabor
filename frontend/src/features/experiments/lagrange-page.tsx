import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { LagrangeRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/lagrange";
import { ExhibitFrame } from "./exhibit-frame";
import { LagrangeComputed, LagrangeModel, LagrangeTrick } from "./lagrange-sections";
import { ScenesView } from "./lagrange-views";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  figures,
  MOST_OFFSET,
  PAIRS,
  POINTS,
  RATIOS,
  run,
  type LagrangeFigures,
  type Pair,
  type Point,
  type Setup,
} from "./simulate/lagrange";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How long a run takes on the screen, and how far past its end, in the same shares, it rests before the next. */
const RUN_S = 10;
const REST = 1.3;
/** Where the preview begins: half its loops drawn. */
const PREVIEW_FROM = 0.5;
/** The preview: a probe looping beside the moon's L4. */
const PREVIEW: Setup = { pair: "moon", ratio: PAIRS.moon.ratio, point: "L4", offset_pct: 10 };
/** The button's example: Jupiter's companions ahead of it. */
const TROJANS: Setup = { pair: "jupiter", ratio: PAIRS.jupiter.ratio, point: "L4", offset_pct: 10 };
const PAIR_NAMES = Object.keys(PAIRS) as Pair[];
/** From how many days on a time is told in years, and the days of one. */
const YEARS_FROM_D = 730;
const YEAR_D = 365.25;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The setup a check case asks for, over the reader's. */
function setupFrom(now: Setup, setting: CheckSetting): Setup {
  return {
    pair: PAIR_NAMES.find((pair) => pair === setting.pair) ?? now.pair,
    ratio: settingNumber(setting, "ratio", now.ratio),
    point: POINTS.find((point) => point === setting.point) ?? now.point,
    offset_pct: settingNumber(setting, "offset_pct", now.offset_pct),
  };
}

/** A time in days or years, a distance in kilometres or millions of them, in the reader's words. */
function useWords() {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.lagrange.play.${key}`, o);
  return {
    p,
    time: (days: number) =>
      days < YEARS_FROM_D
        ? p("in_days", { n: formatNumber(days, days < 10 ? 1 : 0, locale) })
        : p("in_years", { n: formatNumber(days / YEAR_D, days < 10 * YEAR_D ? 1 : 0, locale) }),
    distance: (km: number) =>
      km >= 1e6 ? `${formatNumber(km / 1e6, 2, locale)} ${p("mkm")}` : `${formatNumber(km, 0, locale)} km`,
  };
}

/**
 * The five Lagrange points (`experiments.lagrange`): a probe set down beside one of them, in the
 * frame that turns with the two bodies, from the browser port (`simulate/lagrange.ts`, held to the
 * engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function LagrangePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.lagrange as LagrangeRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="lagrange"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.lagrange.at.pace")}</p>
          <p>{t("experiments.lagrange.at.places")}</p>
          <p>{t("experiments.lagrange.at.you")}</p>
        </>
      }
      whatHappens={<LagrangeModel />}
      computed={<LagrangeComputed />}
      sweetSpot={<LagrangeTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <LagrangePlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** A probe looping beside the moon's L4, for the overview. */
export function LagrangePreview({ paused }: PreviewProps) {
  return useExperimentsDefaults().data ? <LagrangePlay start={PREVIEW} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: whether the probe stayed, and for how long. */
function useStatus(setup: Setup, shown: LagrangeFigures): string {
  const { p, time, distance } = useWords();
  const values = { point: setup.point, time: time(shown.time_d), far: distance(shown.farthest_km) };
  const holds = shown.growth_d === null;
  if (setup.offset_pct === 0) return p(holds ? "status.exact_holds" : "status.exact", values);
  if (shown.left) return p(holds ? "status.left_far" : "status.left", values);
  if (shown.loop_d === null) return p("status.growing", values);
  return p("status.stays", { ...values, loop: time(shown.loop_d) });
}

/** Which two bodies, and beside which of the five points. */
function LagrangeChoices({ setup, onChange }: { setup: Setup; onChange: (next: Setup) => void }) {
  const { p } = useWords();
  return (
    <div className="flex flex-wrap items-end gap-3">
      <ToggleGroup
        label={p("pair")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={setup.pair}
        onChange={(pair: Pair) => onChange({ ...setup, pair, ratio: PAIRS[pair].ratio })}
        options={PAIR_NAMES.map((pair) => ({ value: pair, label: p(`pairs.${pair}`) }))}
      />
      <ToggleGroup
        label={p("point")}
        labelPlacement="above"
        size="sm"
        value={setup.point}
        onChange={(point: Point) => onChange({ ...setup, point })}
        options={POINTS.map((point) => ({ value: point, label: point }))}
      />
    </div>
  );
}

/** How far beside the point the probe starts, and how much heavier the larger body is. */
function LagrangeSliders({ setup, onChange }: { setup: Setup; onChange: (next: Setup) => void }) {
  const { p } = useWords();
  return (
    <>
      <SliderField
        label={p("offset")}
        unit="%"
        value={setup.offset_pct}
        min={0}
        max={MOST_OFFSET}
        step={0.1}
        digits={1}
        hint={p("offset_hint")}
        onChange={(v) => onChange({ ...setup, offset_pct: clamp(v, [0, MOST_OFFSET]) })}
      />
      <SliderField
        label={p("ratio")}
        unit=""
        readoutClassName="w-40"
        value={setup.ratio}
        min={RATIOS[0]}
        max={RATIOS[1]}
        step={1}
        digits={2}
        log
        marks={[24.96]}
        hint={p("ratio_hint")}
        onChange={(v) => onChange({ ...setup, ratio: clamp(v, RATIOS) })}
      />
    </>
  );
}

function LagrangeTiles({ setup, shown }: { setup: Setup; shown: LagrangeFigures }) {
  const { p } = useWords();
  /** A tile's value in days or years, whichever reads better; nothing where the model has none. */
  const timed = (key: string, days: number | null, none: string) => {
    const years = days !== null && days >= YEARS_FROM_D;
    return {
      key,
      label: p(`${key}_tile`),
      value: days === null ? null : years ? days / YEAR_D : days,
      digits: days !== null && (years ? days < 10 * YEAR_D : days < 10) ? 1 : 0,
      unit: p(years ? "years" : "days"),
      note: days === null ? p(none) : undefined,
    };
  };
  const far = (key: string, km: number) => ({
    key,
    label: p(`${key}_tile`),
    value: km >= 1e6 ? km / 1e6 : km,
    digits: km >= 1e6 ? 2 : 0,
    unit: km >= 1e6 ? p("mkm") : "km",
  });
  const triangle = setup.point === "L4" || setup.point === "L5";
  return (
    <Figures
      tiles={[
        far("smaller", shown.smaller_km),
        far("start", shown.start_km),
        timed("growth", shown.growth_d, "growth_none"),
        timed("loop", shown.loop_d, "loop_none"),
        { key: "limit", label: p("limit_tile"), value: shown.limit_ratio, digits: 2, note: p("limit_note") },
        ...(triangle ? [timed("hill", shown.hill_d, "hill_none")] : []),
      ]}
    />
  );
}

function LagrangePlay({ start, preview = false, paused = false }: { start: Setup } & PreviewMode) {
  const { running, setRunning } = useRunning({ preview, paused });
  const { p, time } = useWords();
  const [setup, setSetup] = useState<Setup>(start);
  const [clock, setClock] = useState(() => (preview ? PREVIEW_FROM : startsRunning() ? 0 : 1));
  const way = useMemo(() => run(setup), [setup]);
  const shown = useMemo(() => figures(setup, way), [setup, way]);
  const status = useStatus(setup, shown);
  const at = Math.min(1, clock);

  useFrameLoop(running, (dt) => setClock((was) => (was >= REST ? 0 : was + dt / RUN_S)));

  /** Another setup starts anew; for a reader whose twin stands still, its whole way at once. */
  const change = (next: Setup) => {
    setSetup(next);
    setClock(running ? 0 : 1);
  };

  // A check case's "Set it up": its two bodies, their masses, the point and the start beside it.
  useCheckSetting("lagrange", (setting) => {
    if (preview) return false;
    change(setupFrom(setup, setting));
    return true;
  });

  const scene = <ScenesView setup={setup} way={way} at={at} time={p("after", { time: time(at * shown.time_d) })} />;
  if (preview) return scene;

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} />
          <RestartButton onClick={() => setClock(0)} onRunningChange={setRunning} />
          <Button variant="secondary" size="sm" onClick={() => change(start)}>
            {p("webb")}
          </Button>
          <Button variant="secondary" size="sm" onClick={() => change(TROJANS)}>
            {p("trojans")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <LagrangeChoices setup={setup} onChange={change} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <LagrangeSliders setup={setup} onChange={change} />
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <LagrangeTiles setup={setup} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
