import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { LoadingState, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/ice";
import { ExhibitFrame } from "./exhibit-frame";
import { HeldAnswer, useHeld, type Held } from "./held";
import { IceChart, IceComputed, IceModel, IceNumbers, IceTrick } from "./ice-sections";
import { IceView } from "./ice-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  AIR_MAX_C,
  AIR_MIN_C,
  DAYS_MAX,
  DAYS_MIN,
  DAY_S,
  SNOW_M,
  WIND_MAX_W_M2_K,
  WIND_MIN_W_M2_K,
  thicknessM,
  topC,
  type Lake,
} from "./simulate/ice";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The clock against real time, hours of frost a second: half a day, a day, two. */
const SPEEDS = [12, 24, 48] as const;
type Speed = (typeof SPEEDS)[number];
/** The preview's clock, two days a second, and how long it holds the last
 *  day before the frost starts again, s. */
const PREVIEW_SPEED = 48;
const PREVIEW_HOLD_S = 1.5;
const SNOWS = ["none", "some"] as const;

const clamp = (v: number, low: number, high: number) => Math.min(high, Math.max(low, v));

/** The lake a check case's setting asks for, the rest as `lake`. */
function lakeOf(lake: Lake, setting: CheckSetting): Lake {
  return {
    air_c: settingNumber(setting, "air_c", lake.air_c),
    days: settingNumber(setting, "days", lake.days),
    snow_m: settingNumber(setting, "snow_m", lake.snow_m),
    wind_w_m2_k: settingNumber(setting, "wind_w_m2_k", lake.wind_w_m2_k),
  };
}

/**
 * When does the ice hold? (`experiments.ice`): a lake cut open, its ice
 * growing day by day of a frost, from the browser port (`simulate/ice.ts`,
 * held to the engine by `simulate.test.ts`). No route: the lake comes with
 * the defaults.
 */
export function IcePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const data = defaults.data?.ice;
  const [built, setBuilt] = useState<Lake | null>(null);
  const lake = built ?? data ?? null;
  const held = useHeld();
  return (
    <ExhibitFrame
      exhibit="ice"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.ice.at.lake")}</p>
          <p>{t("experiments.ice.at.question")}</p>
        </>
      }
      whatHappens={<IceModel />}
      computed={<IceComputed />}
      sweetSpot={lake ? <IceTrick lake={lake} /> : <LoadingState className="py-6" label={t("common.loading")} />}
    >
      {defaults.isPending || !lake ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <IcePlay lake={lake} onLake={setBuilt} held={held} />
          <IceNumbers lake={lake} />
        </>
      )}
    </ExhibitFrame>
  );
}

/** The page's frost at two days a second, again from the first night after each. */
export function IcePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const data = defaults.data?.ice;
  return data ? <IcePlay lake={data} preview paused={paused} /> : <PreviewPending />;
}

/** The clock in days: runs to the frost's last day, then stops (the preview
 *  holds and starts the frost again). */
function useIceClock(endD: number, preview: boolean, paused: boolean, held?: Held) {
  const sim = useRef({ day: 0, held: 0 });
  const [dayHere, setDay] = useState(0);
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [speedHere, setSpeed] = useState<Speed>(24);
  const speed = preview ? PREVIEW_SPEED : speedHere;
  const restart = () => {
    sim.current = { day: 0, held: 0 };
    setDay(0);
  };
  const holdAt = (at: number) => {
    sim.current = { day: at, held: 0 };
    setDay(at);
    setRunning(false);
  };
  useFrameLoop(running, (dt) => {
    const s = sim.current;
    if (s.day >= endD) {
      if (!preview) {
        setRunning(false);
        return;
      }
      s.held += dt;
      if (s.held > PREVIEW_HOLD_S) restart();
      return;
    }
    s.day = Math.min(endD, s.day + (dt * speed) / 24);
    setDay(s.day);
    if (s.day >= endD) held?.show();
  });
  return { day: Math.min(dayHere, endD), running, setRunning, speed: speedHere, setSpeed, restart, holdAt };
}

function IcePlay({
  lake,
  onLake,
  held,
  preview = false,
  paused = false,
}: {
  lake: Lake;
  onLake?: (next: Lake) => void;
  held?: Held;
} & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const clock = useIceClock(lake.days, preview, paused, held);

  // A check case's "Set it up": the frost, and the clock at the case's day
  // (its last if it names none), held there.
  useCheckSetting("ice", (setting) => {
    if (preview) return false;
    const next = lakeOf(lake, setting);
    onLake?.(next);
    const at = Math.min(next.days, settingNumber(setting, "time_d", next.days));
    clock.holdAt(at);
    if (at >= next.days) held?.show();
    return true;
  });

  const view = <IceView lake={lake} day={clock.day} />;
  if (preview) return view;

  const h = thicknessM(lake, clock.day * DAY_S);
  const c1 = (v: number) => formatNumber(v, 1, locale);
  const status =
    clock.day === 0
      ? t("experiments.ice.play.ready")
      : t("experiments.ice.play.running", { day: c1(clock.day), thickness: c1(100 * h) });
  return (
    <WidgetCard
      title={t("experiments.ice.play.title")}
      hint={t("experiments.ice.play.hint")}
      actions={
        <>
          <RunPauseButton
            running={clock.running}
            disabled={clock.day >= lake.days}
            onRunningChange={clock.setRunning}
          />
          <RestartButton
            labels={{ restart: t("experiments.ice.play.restart") }}
            onClick={() => {
              clock.restart();
              clock.setRunning(true);
            }}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.top} space-y-4`}>
          <IceControls lake={lake} onLake={onLake} />
          <SpeedToggle
            speeds={SPEEDS}
            value={clock.speed}
            onChange={clock.setSpeed}
            labelOf={(s) => t(`experiments.ice.play.speeds.${s}`)}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            {view}
            <figcaption className="text-center text-caption text-muted">{t("experiments.ice.play.caption")}</figcaption>
          </figure>
          {held && (
            <HeldAnswer held={held}>
              <IceChart lake={lake} />
            </HeldAnswer>
          )}
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <Figures
            tiles={[
              { key: "day", label: t("experiments.ice.figures.day"), value: clock.day, digits: 1, unit: "d" },
              {
                key: "thickness",
                label: t("experiments.ice.figures.thickness"),
                value: 100 * h,
                digits: 1,
                unit: "cm",
              },
              { key: "top", label: t("experiments.ice.figures.top"), value: topC(lake, h), digits: 1, unit: "°C" },
            ]}
          />
        </div>
      </div>
    </WidgetCard>
  );
}

/** The frost: the air's temperature, its days, the snow on the ice and the wind. */
function IceControls({ lake, onLake }: { lake: Lake; onLake?: (next: Lake) => void }) {
  const { t } = useTranslation();
  const set = (next: Partial<Lake>) => onLake?.({ ...lake, ...next });
  return (
    <>
      <SliderField
        label={t("experiments.ice.play.air")}
        unit="°C"
        value={lake.air_c}
        min={AIR_MIN_C}
        max={AIR_MAX_C}
        step={1}
        digits={0}
        hint={t("experiments.ice.play.air_hint")}
        onChange={(v) => set({ air_c: clamp(v, AIR_MIN_C, AIR_MAX_C) })}
      />
      <SliderField
        label={t("experiments.ice.play.days")}
        unit="d"
        value={lake.days}
        min={DAYS_MIN}
        max={DAYS_MAX}
        step={1}
        digits={0}
        hint={t("experiments.ice.play.days_hint")}
        onChange={(v) => set({ days: clamp(v, DAYS_MIN, DAYS_MAX) })}
      />
      <ToggleGroup
        label={t("experiments.ice.play.snow")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={lake.snow_m > 0 ? "some" : "none"}
        onChange={(v: string) => set({ snow_m: v === "some" ? SNOW_M : 0 })}
        options={SNOWS.map((name) => ({ value: name, label: t(`experiments.ice.play.snows.${name}`) }))}
      />
      {/* The unit in the label, not behind the number: the field is as narrow
          on a desktop as on a phone, and "W/(m²·K)" behind it left "17.5"
          two characters (W/m²K three). */}
      <SliderField
        label={t("experiments.ice.play.wind")}
        unit=""
        value={lake.wind_w_m2_k}
        min={WIND_MIN_W_M2_K}
        max={WIND_MAX_W_M2_K}
        step={0.5}
        digits={1}
        hint={t("experiments.ice.play.wind_hint")}
        onChange={(v) => set({ wind_w_m2_k: clamp(v, WIND_MIN_W_M2_K, WIND_MAX_W_M2_K) })}
      />
    </>
  );
}
