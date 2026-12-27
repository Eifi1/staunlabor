import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Switch, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { LotusRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/lotus";
import { ExhibitFrame } from "./exhibit-frame";
import { LotusComputed, LotusModel, LotusTrick } from "./lotus-sections";
import { ContactView, LeafView, TiltChart, WAY_MM } from "./lotus-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  figures,
  ROUGHNESS,
  SHARE_PCT,
  SURFACES,
  TILT_DEG,
  VOLUME_UL,
  WAX_DEG,
  type LotusFigures,
  type Setup,
  type Surface,
} from "./simulate/lotus";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How fast the drop is drawn running, mm a second: the drawing's own pace, not reckoned. */
const PACE_MM_S = 6;
/** The preview's round: down the leaf, a rest, and again; its first picture has the drop well on its way. */
const PREVIEW = { from_mm: 6, round_mm: 22 } as const;

const clamp = (value: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, value));

/** The drop and the leaf a check case asks for, over the reader's; every case has dirt on the leaf. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: Exclude<keyof Setup, "surface" | "dirty">) => settingNumber(setting, key, current[key]);
  return {
    surface: SURFACES.find((surface) => surface === setting.surface) ?? current.surface,
    volume_ul: n("volume_ul"),
    tilt_deg: n("tilt_deg"),
    wax_deg: n("wax_deg"),
    share_pct: n("share_pct"),
    roughness: n("roughness"),
    dirty: true,
  };
}

/**
 * The leaf that washes itself (`experiments.lotus`): a drop on a dusty lotus leaf, on the same leaf with the water pressed into its
 * hollows, and on smooth wax; at which tilt it runs and whether it takes the dirt along, from the browser port (`simulate/lotus.ts`,
 * held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function LotusPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.lotus as LotusRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="lotus"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.lotus.at.leaf")}</p>
          <p>{t("experiments.lotus.at.you")}</p>
        </>
      }
      whatHappens={<LotusModel />}
      computed={<LotusComputed />}
      sweetSpot={<LotusTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <LotusPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** One drop after another down the dusty leaf, for the overview. */
export function LotusPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.lotus as LotusRequest | undefined;
  return start ? <DropAfterDrop start={start} paused={paused} /> : <PreviewPending />;
}

function DropAfterDrop({ start, paused }: { start: LotusRequest } & PreviewProps) {
  const { running } = useRunning({ preview: true, paused });
  const [way, setWay] = useState<number>(PREVIEW.from_mm);
  const [shown] = useState(() => figures(start));
  useFrameLoop(running, (dt) => setWay((mm) => (mm + PACE_MM_S * dt) % PREVIEW.round_mm));
  return <LeafView setup={start} shown={shown} way={Math.min(WAY_MM, way)} />;
}

/** What the reader is told: at which tilt the drop runs, whether it does now, and what becomes of the dirt. */
function useStatus(setup: Setup, shown: LotusFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.lotus.play.status.${key}`, values);
  const crept = setup.surface === "air" && shown.state === "wet" ? `${s("crept")} ` : "";
  if (shown.roll_deg === null) return crept + s("sticks");
  // Two digits where one would make the leaf's tilt and the one it needs read alike.
  const digits = setup.tilt_deg.toFixed(1) === shown.roll_deg.toFixed(1) ? 2 : 1;
  const values = {
    roll: formatNumber(shown.roll_deg, digits, locale),
    tilt: formatNumber(setup.tilt_deg, digits, locale),
  };
  if (!shown.rolls) return crept + s("holds", values);
  if (!setup.dirty) return crept + s("runs", values);
  return crept + s(shown.lifts ? "washes" : shown.state === "wet" ? "smears" : "leaves", values);
}

function LotusSliders({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.lotus.play.${key}`);
  return (
    <>
      <SliderField
        label={p("tilt")}
        unit="°"
        value={setup.tilt_deg}
        min={TILT_DEG[0]}
        max={TILT_DEG[1]}
        step={0.5}
        digits={1}
        hint={p("tilt_hint")}
        onChange={(v) => onSetup({ ...setup, tilt_deg: clamp(v, TILT_DEG) })}
      />
      <SliderField
        label={p("volume")}
        unit="µL"
        value={setup.volume_ul}
        min={VOLUME_UL[0]}
        max={VOLUME_UL[1]}
        step={0.5}
        digits={1}
        hint={p("volume_hint")}
        onChange={(v) => onSetup({ ...setup, volume_ul: clamp(v, VOLUME_UL) })}
      />
      <SliderField
        label={p("share")}
        unit="%"
        value={setup.share_pct}
        min={SHARE_PCT[0]}
        max={SHARE_PCT[1]}
        step={0.5}
        digits={1}
        hint={p("share_hint")}
        onChange={(v) => onSetup({ ...setup, share_pct: clamp(v, SHARE_PCT) })}
      />
      <SliderField
        label={p("wax")}
        unit="°"
        value={setup.wax_deg}
        min={WAX_DEG[0]}
        max={WAX_DEG[1]}
        step={1}
        digits={0}
        hint={p("wax_hint")}
        onChange={(v) => onSetup({ ...setup, wax_deg: clamp(v, WAX_DEG) })}
      />
      <SliderField
        label={p("roughness")}
        unit="×"
        value={setup.roughness}
        min={ROUGHNESS[0]}
        max={ROUGHNESS[1]}
        step={0.05}
        digits={2}
        hint={p("roughness_hint")}
        onChange={(v) => onSetup({ ...setup, roughness: clamp(v, ROUGHNESS) })}
      />
      <Switch
        label={p("dirty")}
        description={p("dirty_hint")}
        checked={setup.dirty}
        onCheckedChange={(dirty: boolean) => onSetup({ ...setup, dirty })}
      />
    </>
  );
}

function LotusTiles({ dirty, shown }: { dirty: boolean; shown: LotusFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.lotus.play.${key}`);
  return (
    <Figures
      title={p("tiles")}
      tiles={[
        {
          key: "roll",
          label: p("roll_tile"),
          value: shown.roll_deg,
          digits: 1,
          unit: "°",
          note: shown.roll_deg === null ? p("roll_never") : undefined,
        },
        { key: "angle", label: p("angle_tile"), value: shown.apparent_deg, digits: 0, unit: "°" },
        { key: "base", label: p("base_tile"), value: shown.base_mm, digits: 1, unit: "mm" },
        { key: "weight", label: p("weight_tile"), value: shown.weight_un, digits: 1, unit: "µN" },
        { key: "hold", label: p("hold_tile"), value: shown.hold_un, digits: 1, unit: "µN" },
        { key: "dirt", label: p("dirt_tile"), value: shown.dirt_un, digits: 1, unit: "µN" },
        { key: "grip", label: p("grip_tile"), value: shown.grip, digits: 2, unit: "×", note: p("grip_note") },
        {
          key: "grains",
          label: p("grains_tile"),
          value: dirty ? shown.grains_per_cm : 0,
          digits: 0,
          unit: "",
          note: p("grains_note"),
        },
        {
          key: "air",
          label: p("air_tile"),
          value: shown.air_from,
          digits: 1,
          unit: "×",
          note: shown.air_from === null ? p("air_never") : p("air_note"),
        },
      ]}
    />
  );
}

function LotusPlay({ start }: { start: LotusRequest }) {
  const { t } = useTranslation();
  const [setup, setSetup] = useState<Setup>(start);
  const [way, setWay] = useState(0);
  // Let go by the reader, never by itself: the drop waits at the top for its Start.
  const { running, setRunning } = useRunning({ initially: false });
  const shown = figures(setup);
  const status = useStatus(setup, shown);

  useFrameLoop(running && shown.rolls, (dt) => {
    const next = way + PACE_MM_S * dt;
    // A hair short of the end is the end.
    if (next > WAY_MM - 1e-6) setRunning(false);
    setWay(Math.min(WAY_MM, next));
  });

  /** Any change puts a new drop at the top of a leaf as dusty as before. */
  const change = (next: Setup) => {
    setRunning(false);
    setWay(0);
    setSetup(next);
  };
  const run = (on: boolean) => {
    if (on && way >= WAY_MM) setWay(0);
    setRunning(on);
  };

  useCheckSetting("lotus", (setting) => {
    change(setupFrom(setup, setting));
    return true;
  });

  const p = (key: string) => t(`experiments.lotus.${key}`);
  return (
    <WidgetCard
      title={p("play.title")}
      hint={p("play.hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={run} started={way > 0} disabled={!shown.rolls} />
          <RestartButton onClick={() => setWay(0)} onRunningChange={setRunning} disabled={!shown.rolls} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("play.surface")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={setup.surface}
            onChange={(surface: Surface) => change({ ...setup, surface })}
            options={SURFACES.map((surface) => ({ value: surface, label: p(`play.surfaces.${surface}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <LeafView setup={setup} shown={shown} way={way} />
            <figcaption className="text-center text-caption text-muted">{p("scene.caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <ContactView setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("contact.caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <TiltChart setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("chart.caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <LotusSliders setup={setup} onSetup={change} />
          <LotusTiles dirty={setup.dirty} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
