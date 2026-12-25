import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { LakefreezeRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/lakefreeze";
import { ExhibitFrame } from "./exhibit-frame";
import { LakefreezeComputed, LakefreezeModel, LakefreezeTrick } from "./lakefreeze-sections";
import { IceChart, LakeView } from "./lakefreeze-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  AIR_C,
  DAYS,
  DEPTH_M,
  figures,
  STIR_LEAST_M,
  WORLDS,
  type Lake,
  type LakeFigures,
} from "./simulate/lakefreeze";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Days of the lake in a second of the reader's. */
const SPEEDS = [1, 5] as const;
/** The preview: from this day on, this many days a second, and round again. */
const PREVIEW = { from: 3, speed: 6 } as const;

const clamp = (v: number, low: number, high: number) => Math.min(high, Math.max(low, v));

/** The lake with a change, its stirring never deeper than itself. */
function changed(lake: Lake, change: Partial<Lake>): Lake {
  const next = { ...lake, ...change };
  return { ...next, stir_m: Math.min(next.stir_m, next.depth_m) };
}

/**
 * The lake that freezes from the top (`experiments.lakefreeze`): a lake cools, layers itself and
 * freezes, beside one without water's four-degree peak and one whose ice sinks, from the browser port
 * (`simulate/lakefreeze.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with
 * the defaults.
 */
export function LakefreezePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.lakefreeze as LakefreezeRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="lakefreeze"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.lakefreeze.at.lake")}</p>
          <p>{t("experiments.lakefreeze.at.play")}</p>
        </>
      }
      whatHappens={<LakefreezeModel />}
      computed={<LakefreezeComputed />}
      sweetSpot={<LakefreezeTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <LakefreezePlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The winter over the real lake, again and again, for the overview. */
export function LakefreezePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.lakefreeze as LakefreezeRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused = false }: { start: Lake } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [days, setDays] = useState<number>(PREVIEW.from);
  useFrameLoop(running, (dt) => setDays((was) => (was + dt * PREVIEW.speed) % DAYS[1]));
  return <LakeView lake={start} shown={figures(start, days)} days={days} />;
}

/** What the lake is doing, in a sentence that holds at every setting. */
function useStatus(lake: Lake, shown: LakeFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, o?: Record<string, string>) => t(`experiments.lakefreeze.play.status.${key}`, o);
  const top = formatNumber(shown.top_c, 1, locale);
  const deep = formatNumber(shown.deep_c, 1, locale);
  const ice = formatNumber(100 * shown.ice_m, 0, locale);
  switch (shown.stage) {
    case "mixing":
      return s("mixing", { top });
    case "skin":
      return shown.deep_c === shown.top_c ? s("stirred", { top }) : s("skin", { top, deep });
    case "ice":
      return shown.deep_c === 0 ? s("ice_cold", { ice }) : s("ice", { ice, deep });
    case "chilling":
      return s("chilling", { deep });
    case "filling":
      return s("filling", { share: formatNumber(100 * shown.frozen, 0, locale) });
    case "solid":
      return s("solid", { depth: formatNumber(lake.depth_m, 1, locale) });
  }
}

/** The day, the air, the lake and the wind. */
function LakefreezeSliders(props: {
  lake: Lake;
  days: number;
  onLake: (change: Partial<Lake>) => void;
  onDays: (days: number) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.lakefreeze.play.${key}`);
  const { lake, days, onLake, onDays } = props;
  return (
    <>
      <SliderField
        label={p("day")}
        unit={p("day_unit")}
        value={days}
        min={DAYS[0]}
        max={DAYS[1]}
        step={0.5}
        digits={1}
        onChange={(v) => onDays(clamp(v, ...DAYS))}
      />
      <SliderField
        label={p("air")}
        unit="°C"
        value={lake.air_c}
        min={AIR_C[0]}
        max={AIR_C[1]}
        step={1}
        digits={0}
        onChange={(v) => onLake({ air_c: clamp(v, ...AIR_C) })}
      />
      <SliderField
        label={p("depth")}
        unit="m"
        value={lake.depth_m}
        min={DEPTH_M[0]}
        max={DEPTH_M[1]}
        step={0.5}
        digits={1}
        onChange={(v) => onLake({ depth_m: clamp(v, ...DEPTH_M) })}
      />
      <SliderField
        label={p("stir")}
        unit="m"
        value={lake.stir_m}
        min={STIR_LEAST_M}
        max={lake.depth_m}
        step={0.5}
        digits={1}
        disabled={lake.world === "plain"}
        hint={p("stir_hint")}
        onChange={(v) => onLake({ stir_m: clamp(v, STIR_LEAST_M, lake.depth_m) })}
      />
    </>
  );
}

function LakefreezeTiles({ shown }: { shown: LakeFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.lakefreeze.play.${key}`);
  return (
    <Figures
      tiles={[
        { key: "first", label: p("first_tile"), value: shown.first_ice_d, digits: 1 },
        { key: "solid", label: p("solid_tile"), value: shown.solid_d, digits: 1 },
        { key: "deep", label: p("deep_tile"), value: shown.deep_c, digits: 1, unit: "°C" },
        { key: "frozen", label: p("frozen_tile"), value: 100 * shown.frozen, digits: 0, unit: "%" },
      ]}
    />
  );
}

function LakefreezePlay({ start }: { start: Lake }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.lakefreeze.play.${key}`);
  const { running, setRunning } = useRunning({});
  const [lake, setLake] = useState<Lake>(start);
  const [days, setDays] = useState(0);
  const [speed, setSpeed] = useState<(typeof SPEEDS)[number]>(1);
  const shown = useMemo(() => figures(lake, days), [lake, days]);
  const status = useStatus(lake, shown);
  const over = days >= DAYS[1];

  useFrameLoop(running, (dt) => {
    const next = Math.min(DAYS[1], days + dt * speed);
    setDays(next);
    if (next >= DAYS[1]) setRunning(false);
  });

  // A check case's "Set it up": its lake on its day, held there.
  useCheckSetting("lakefreeze", (setting) => {
    const n = (key: "air_c" | "depth_m" | "stir_m") => settingNumber(setting, key, lake[key]);
    const world = WORLDS.find((w) => w === setting.world) ?? lake.world;
    setLake({ air_c: n("air_c"), depth_m: n("depth_m"), stir_m: n("stir_m"), world });
    setDays(settingNumber(setting, "days", days));
    setRunning(false);
    return true;
  });

  const run = (on: boolean) => {
    if (on && over) setDays(0);
    setRunning(on);
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={days > 0 && !over} onRunningChange={run} />
          <RestartButton onClick={() => setDays(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} flex flex-wrap items-end gap-3`}>
          <ToggleGroup
            label={p("world")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={lake.world}
            onChange={(world: Lake["world"]) => setLake((was) => changed(was, { world }))}
            options={WORLDS.map((w) => ({ value: w, label: p(`worlds.${w}`) }))}
          />
          <SpeedToggle speeds={SPEEDS} value={speed} onChange={setSpeed} labelOf={(s) => p(`speeds.${s}`)} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <LakeView lake={lake} shown={shown} days={days} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <IceChart lake={lake} days={days} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.lakefreeze.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <LakefreezeSliders
            lake={lake}
            days={days}
            onLake={(change) => setLake((was) => changed(was, change))}
            onDays={(d) => {
              setRunning(false);
              setDays(d);
            }}
          />
          <LakefreezeTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
