import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { FlamefridgeRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/flamefridge";
import { ExhibitFrame } from "./exhibit-frame";
import { FlamefridgeComputed, FlamefridgeModel, FlamefridgeTrick } from "./flamefridge-sections";
import { LimitChart, PressureBars, RingKey, RingScene, wattDigits } from "./flamefridge-views";
import { useRunning } from "./play";
import { RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { COLD_C, HEAT_W, HOT_C, ROOM_C, SHARES, figures, type Fridge } from "./simulate/flamefridge";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How long the ammonia takes round the drawing, s: ours, a real ring's time is not known here. */
const LAP_S = 16;
/** A frame counts for this much at most, s: a tab that slept does not catch up. */
const LONGEST_FRAME_S = 0.1;

const clamp = (v: number, [lowest, highest]: readonly [number, number]) => Math.min(highest, Math.max(lowest, v));

/**
 * The fridge without a motor (`experiments.flamefridge`): a flame behind a fridge, the ammonia it sends round, the heat drawn
 * from the cold and the heat the room gets, the pressures and the limit between three temperatures; from the browser port
 * (`simulate/flamefridge.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function FlamefridgePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.flamefridge as FlamefridgeRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="flamefridge"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.flamefridge.at.fridge")}</p>
          <p>{t("experiments.flamefridge.at.page")}</p>
          <p>{t("experiments.flamefridge.at.model")}</p>
        </>
      }
      whatHappens={<FlamefridgeModel />}
      computed={<FlamefridgeComputed />}
      sweetSpot={<FlamefridgeTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <FridgePlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The ring running over its flame, for the overview. */
export function FlamefridgePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.flamefridge as FlamefridgeRequest | undefined;
  return start ? <FridgePlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: the flame's heat, the heat from the cold, their sum to the room, and what would be possible. */
function useStatus(fridge: Fridge): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const { drawn_w, out_w, limit } = figures(fridge);
  const watts = (value: number) => formatNumber(value, wattDigits(drawn_w), locale);
  return t(`experiments.flamefridge.play.status.${fridge.share < 1 ? "real" : "limit"}`, {
    heat: watts(fridge.heat_w),
    drawn: watts(drawn_w),
    out: watts(out_w),
    most: watts(limit * fridge.heat_w),
  });
}

function FridgeSliders({ fridge, onChange }: { fridge: Fridge; onChange: (next: Partial<Fridge>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.flamefridge.play.${key}`);
  return (
    <>
      <SliderField
        label={p("hot")}
        unit="°C"
        value={fridge.hot_c}
        min={HOT_C[0]}
        max={HOT_C[1]}
        step={5}
        digits={0}
        hint={p("hot_hint")}
        onChange={(v) => onChange({ hot_c: clamp(v, HOT_C) })}
      />
      <SliderField
        label={p("heat")}
        unit="W"
        value={fridge.heat_w}
        min={HEAT_W[0]}
        max={HEAT_W[1]}
        step={10}
        digits={0}
        hint={p("heat_hint")}
        onChange={(v) => onChange({ heat_w: Math.round(clamp(v, HEAT_W)) })}
      />
      <SliderField
        label={p("cold")}
        unit="°C"
        value={fridge.cold_c}
        min={COLD_C[0]}
        max={COLD_C[1]}
        step={1}
        digits={0}
        onChange={(v) => onChange({ cold_c: clamp(v, COLD_C) })}
      />
      <SliderField
        label={p("room")}
        unit="°C"
        value={fridge.room_c}
        min={ROOM_C[0]}
        max={ROOM_C[1]}
        step={1}
        digits={0}
        onChange={(v) => onChange({ room_c: clamp(v, ROOM_C) })}
      />
      <SliderField
        label={p("share")}
        unit="%"
        value={100 * fridge.share}
        min={100 * SHARES[0]}
        max={100 * SHARES[1]}
        step={1}
        digits={0}
        log
        hint={p("share_hint")}
        onChange={(v) => onChange({ share: clamp(Math.round(v) / 100, SHARES) })}
      />
    </>
  );
}

function FridgeTiles({ fridge }: { fridge: Fridge }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.flamefridge.play.${key}`);
  const shown = figures(fridge);
  return (
    <Figures
      tiles={[
        { key: "ratio", label: p("ratio"), value: shown.ratio, digits: 2 },
        { key: "limit", label: p("limit"), value: shown.limit, digits: 2 },
        {
          key: "ammonia",
          label: p("ammonia"),
          value: shown.ammonia_g_h,
          digits: shown.ammonia_g_h < 10 ? 1 : 0,
          unit: "g/h",
        },
        { key: "total", label: p("total"), value: shown.total_bar, digits: 1, unit: "bar" },
      ]}
    />
  );
}

function FridgePlay({ start, preview = false, paused = false }: { start: FlamefridgeRequest } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [fridge, setFridge] = useState<Fridge>(start);
  const [lap, setLap] = useState(0);
  const status = useStatus(fridge);

  useFrameLoop(running, (dt) => setLap((at) => (at + Math.min(LONGEST_FRAME_S, dt) / LAP_S) % 1));

  // A check case's "Set it up": its three temperatures, its heat and its share of the limit.
  useCheckSetting("flamefridge", (setting) => {
    if (preview) return false;
    setFridge({
      hot_c: settingNumber(setting, "hot_c", start.hot_c),
      room_c: settingNumber(setting, "room_c", start.room_c),
      cold_c: settingNumber(setting, "cold_c", start.cold_c),
      heat_w: settingNumber(setting, "heat_w", start.heat_w),
      share: settingNumber(setting, "share", start.share),
    });
    return true;
  });

  const scene = <RingScene fridge={fridge} lap={lap} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.flamefridge.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={<RunPauseButton running={running} onRunningChange={setRunning} />}
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            {scene}
            <figcaption className="space-y-1 text-center text-caption text-muted">
              <RingKey />
              <span className="block">{t("experiments.flamefridge.scene.caption")}</span>
            </figcaption>
          </figure>
          <PressureBars fridge={fridge} />
          <LimitChart fridge={fridge} />
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <FridgeSliders fridge={fridge} onChange={(next) => setFridge({ ...fridge, ...next })} />
          <FridgeTiles fridge={fridge} />
        </div>
      </div>
    </WidgetCard>
  );
}
