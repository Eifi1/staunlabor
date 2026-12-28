import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { BlocktowerRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BlocktowerComputed, BlocktowerModel, BlocktowerTrick } from "./blocktower-sections";
import { digitsOf, NightView, spanOf } from "./blocktower-views";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/blocktower";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  BLOCK_T,
  BLOCKS,
  figures,
  HOMES,
  HOUR,
  LIFT_M,
  NIGHT_H,
  type BlocktowerFigures,
  type Setup,
} from "./simulate/blocktower";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The night passes in so many seconds. */
const RUN_S = 20;
/** The widest numbers of the sentences that run with the clock. */
const ROOM: Room = {
  at: "experiments.blocktower.play.status",
  widest: { lit: { hour: "0.0", down: "00" }, dark: { hour: "00.0" } },
};

/** A typed number is kept by the field even beyond the slider's ends; the page takes the nearest it can be. */
const clamp = (v: number, [least, most]: readonly [number, number]) => Math.min(most, Math.max(least, v));

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: keyof Setup) => settingNumber(setting, key, current[key]);
  return { blocks: n("blocks"), block_t: n("block_t"), lift_m: n("lift_m"), homes: n("homes"), hour: n("hour") };
}

/**
 * The crane that stores power (`experiments.blocktower`): blocks let down at night to light a village, from the browser port
 * (`simulate/blocktower.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function BlocktowerPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.blocktower as BlocktowerRequest | undefined;
  const [chosen, setChosen] = useState<Setup | null>(null);
  const setup = chosen ?? start ?? null;
  return (
    <ExhibitFrame
      exhibit="blocktower"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.blocktower.at.tower")}</p>
          <p>{t("experiments.blocktower.at.page")}</p>
        </>
      }
      whatHappens={<BlocktowerModel />}
      computed={<BlocktowerComputed />}
      sweetSpot={<BlocktowerTrick setup={setup} />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <BlocktowerPlay setup={setup} onSetup={setChosen} />
      )}
    </ExhibitFrame>
  );
}

/** The night, again and again, for the overview. */
export function BlocktowerPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.blocktower as BlocktowerRequest | undefined;
  return start ? <BlocktowerLoop start={start} paused={paused} /> : <PreviewPending />;
}

function BlocktowerLoop({ start, paused = false }: { start: Setup } & Omit<PreviewMode, "preview">) {
  const { running } = useRunning({ preview: true, paused });
  const [hour, setHour] = useState(start.hour);
  useFrameLoop(running, (dt) => setHour((h) => (h + (dt * NIGHT_H) / RUN_S) % NIGHT_H));
  return <NightView setup={{ ...start, hour }} />;
}

/** Which of the page's sentences fits this hour. */
function phaseOf({ hour }: Setup, { lit }: BlocktowerFigures): string {
  if (hour === 0) return "evening";
  if (!lit) return "dark";
  return hour >= NIGHT_H ? "morning" : "lit";
}

function useStatus(setup: Setup, shown: BlocktowerFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const lasts = spanOf(shown.lasts_h);
  const values: Record<string, string> = {
    hour: formatNumber(setup.hour, 1, locale),
    blocks: formatNumber(setup.blocks, 0, locale),
    down: formatNumber(shown.down, 0, locale),
    lasts: `${formatNumber(lasts.value, lasts.digits, locale)}\u00a0${lasts.unit}`,
  };
  return t(`experiments.blocktower.play.status.${phaseOf(setup, shown)}`, values);
}

/** The sliders after the clock's: each one's bounds are the engine's, each takes whole numbers. */
const SLIDERS = [
  { key: "blocks", unit: "", ends: BLOCKS, log: false, hint: false },
  { key: "block_t", unit: "t", ends: BLOCK_T, log: true, hint: true },
  { key: "lift_m", unit: "m", ends: LIFT_M, log: true, hint: true },
  { key: "homes", unit: "", ends: HOMES, log: false, hint: true },
] as const;

function Controls({
  setup,
  onHold,
  onHour,
  onChange,
}: {
  setup: Setup;
  onHold: () => void;
  onHour: (hour: number) => void;
  onChange: (next: Partial<Setup>) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.blocktower.play.${key}`);
  return (
    <>
      {/* The run moves this one: it stands once the reader is in the field, or it would type over him. */}
      <div onFocusCapture={onHold}>
        <SliderField
          label={p("hour")}
          unit="h"
          value={setup.hour}
          min={HOUR[0]}
          max={HOUR[1]}
          step={0.1}
          digits={1}
          onChange={(v) => onHour(clamp(v, HOUR))}
        />
      </div>
      {SLIDERS.map(({ key, unit, ends, log, hint }) => (
        <SliderField
          key={key}
          label={p(key)}
          unit={unit}
          value={setup[key]}
          min={ends[0]}
          max={ends[1]}
          step={1}
          digits={0}
          log={log}
          hint={hint ? p(`${key}_hint`) : undefined}
          onChange={(v) => onChange({ [key]: Math.round(clamp(v, ends)) })}
        />
      ))}
    </>
  );
}

/** What one block takes, holds and gives back, what that is good for, and what the whole night asks for. */
function BlocktowerTiles({ shown }: { shown: BlocktowerFigures }) {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.blocktower.play.tiles.${key}`);
  const kwh = (key: string, value: number) => ({ key, label: w(key), value, digits: digitsOf(value), unit: "kWh" });
  return (
    <Figures
      tiles={[
        kwh("taken", shown.taken_kwh),
        kwh("held", shown.held_kwh),
        kwh("back", shown.back_kwh),
        { key: "baths", label: w("baths"), value: shown.baths, digits: digitsOf(shown.baths) },
        { key: "time", label: w("time"), ...spanOf(shown.block_h) },
        kwh("night", shown.night_kwh),
        { key: "needed", label: w("needed"), value: shown.needed, digits: 0 },
      ]}
    />
  );
}

function BlocktowerPlay({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  // The night waits until the reader starts it: whether the blocks last until the morning is the thing to try.
  const { running, setRunning } = useRunning({ preview: false, paused: false, initially: false });
  const shown = figures(setup);
  const status = useStatus(setup, shown);
  const { hour } = setup;

  useFrameLoop(running, (dt) => {
    const next = hour + (dt * NIGHT_H) / RUN_S;
    // A hair short of the morning is the morning.
    const over = next > NIGHT_H - 1e-9;
    onSetup({ ...setup, hour: over ? NIGHT_H : next });
    if (over) setRunning(false);
  });

  /** Starts or stops; from the morning it begins anew. */
  const go = (on: boolean) => {
    if (on && hour >= NIGHT_H) onSetup({ ...setup, hour: 0 });
    setRunning(on);
  };
  /** An hour set by hand stops the clock, or the next frame would overwrite it. */
  const rest = (next: Partial<Setup>) => {
    setRunning(false);
    onSetup({ ...setup, ...next });
  };

  // A check case's "Set it up": its blocks and its village, in the evening.
  useCheckSetting("blocktower", (setting) => {
    setRunning(false);
    onSetup(setupFrom(setup, setting));
    return true;
  });

  const p = (key: string) => t(`experiments.blocktower.play.${key}`);
  const tooMany = shown.needed > BLOCKS[1];
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={hour > 0} onRunningChange={go} />
          <RestartButton onClick={() => onSetup({ ...setup, hour: 0 })} onRunningChange={setRunning} />
          <Button
            variant="secondary"
            size="sm"
            disabled={tooMany || setup.blocks === shown.needed}
            onClick={() => rest({ blocks: shown.needed, hour: 0 })}
          >
            {p("enough")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <NightView setup={setup} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <StatusLine room={ROOM}>{status}</StatusLine>
          <Controls
            setup={setup}
            onHold={() => setRunning(false)}
            onHour={(next) => rest({ hour: next })}
            onChange={(next) => onSetup({ ...setup, ...next })}
          />
          {tooMany && <p className="text-sm text-muted">{p("too_many")}</p>}
          <BlocktowerTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
