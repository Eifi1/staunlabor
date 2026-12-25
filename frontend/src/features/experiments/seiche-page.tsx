import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { SeicheRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/seiche";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { SeicheComputed, SeicheModel, SeicheTrick } from "./seiche-sections";
import { LakeView, ShoresChart, heightUnit } from "./seiche-views";
import {
  CALMEST_M_S,
  DEEPEST_M,
  LATEST_H,
  LONGEST_KM,
  SHALLOWEST_M,
  SHORTEST_KM,
  SOONEST_H,
  SWINGS,
  WILDEST_M_S,
  figures,
  type Lake,
  type LakeFigures,
  type Swing,
} from "./simulate/seiche";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How long once there and back takes in the drawing, whatever the lake, seconds. */
const SECONDS_A_SWING = 4;
/** The clock counts times there and back: the wind holds the water for half of one, and after eight it stops. */
const HELD = -0.5;
const MOST = 8;
/** Lake Erie: length, km, and mean depth, m. */
const ERIE = { length_km: 388, depth_m: 19 } as const;
/** From three hours on a time is told in hours. */
const HOURS_FROM_MIN = 180;
/** From this share of the depth on the start's tilt is too great for the model, which takes heights as small. */
const STEEP = 1 / 5;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const timeUnit = (minutes: number) =>
  minutes < HOURS_FROM_MIN
    ? ({ unit: "min", value: minutes, digits: 0 } as const)
    : ({ unit: "h", value: minutes / 60, digits: 1 } as const);
const isSwing = (v: unknown): v is Swing => SWINGS.some((swing) => swing === v);

/**
 * The lake that rocks (`experiments.seiche`): a lake cut along its length, its water tilted by a gale and let go, from
 * the browser port (`simulate/seiche.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the
 * defaults.
 */
export function SeichePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.seiche as SeicheRequest | undefined) ?? null;
  const [chosen, setLake] = useState<Lake | null>(null);
  const lake = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="seiche"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.seiche.at.shore")}</p>
          <p>{t("experiments.seiche.at.page")}</p>
        </>
      }
      whatHappens={<SeicheModel />}
      computed={<SeicheComputed />}
      sweetSpot={<SeicheTrick />}
    >
      {defaults.isPending || !lake || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <SeichePlay lake={lake} start={start} onLake={setLake} />
      )}
    </ExhibitFrame>
  );
}

/** Lake Geneva tilted and let go, again and again, for the overview. */
export function SeichePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.seiche as SeicheRequest | undefined;
  return start ? <SeichePlay lake={start} start={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: how long there and back takes, and how the water stood or stands. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  lake: Lake,
  shown: LakeFigures,
  locale: string,
) {
  const time = timeUnit(lake.swing === "two" ? shown.second_min : shown.period_min);
  const height = heightUnit(shown.tilt_m);
  const words = t(`experiments.seiche.play.status.${lake.swing}`, {
    period: `${formatNumber(time.value, time.digits, locale)}\u00a0${time.unit}`,
    tilt: `${formatNumber(shown.tilt_m * height.per, height.digits, locale)}\u00a0${height.unit}`,
  });
  return shown.tilt_m > STEEP * lake.depth_m ? `${words} ${t("experiments.seiche.play.status.steep")}` : words;
}

/** How the water starts, and two lakes to set, above the views. */
function SeicheChoices({ lake, start, onLake }: { lake: Lake; start: Lake; onLake: (next: Lake) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.seiche.play.${key}`);
  const lakes = [
    { key: "geneva", length_km: start.length_km, depth_m: start.depth_m },
    { key: "erie", ...ERIE },
  ];
  return (
    <div className="flex flex-wrap items-end gap-3">
      <ToggleGroup
        label={p("swing")}
        labelPlacement="above"
        size="sm"
        value={lake.swing}
        onChange={(v: Swing) => onLake({ ...lake, swing: v })}
        options={SWINGS.map((value) => ({ value, label: p(value) }))}
      />
      {lakes.map(({ key, length_km, depth_m }) => (
        <Button
          key={key}
          variant="secondary"
          size="sm"
          disabled={lake.length_km === length_km && lake.depth_m === depth_m}
          onClick={() => onLake({ ...lake, length_km, depth_m })}
        >
          {p(key)}
        </Button>
      ))}
    </div>
  );
}

/** The lake's length and depth, the wind and the fading, what is seen and the figures, in the column beside the views. */
function SeicheControls({ lake, onLake, shown }: { lake: Lake; onLake: (next: Lake) => void; shown: LakeFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.seiche.play.${key}`);
  const period = timeUnit(shown.period_min);
  const second = timeUnit(shown.second_min);
  const height = heightUnit(shown.tilt_m);
  return (
    <>
      <SliderField
        label={p("length")}
        unit="km"
        value={lake.length_km}
        min={SHORTEST_KM}
        max={LONGEST_KM}
        step={1}
        digits={0}
        marks={[72, ERIE.length_km]}
        hint={p("length_hint")}
        onChange={(v) => onLake({ ...lake, length_km: clamp(v, SHORTEST_KM, LONGEST_KM) })}
      />
      <SliderField
        label={p("depth")}
        unit="m"
        value={lake.depth_m}
        min={SHALLOWEST_M}
        max={DEEPEST_M}
        step={1}
        digits={0}
        marks={[ERIE.depth_m, 153]}
        hint={p("depth_hint")}
        onChange={(v) => onLake({ ...lake, depth_m: clamp(v, SHALLOWEST_M, DEEPEST_M) })}
      />
      <SliderField
        label={p("blow")}
        unit="m/s"
        value={lake.wind_m_s}
        min={CALMEST_M_S}
        max={WILDEST_M_S}
        step={1}
        digits={0}
        hint={p("blow_hint")}
        onChange={(v) => onLake({ ...lake, wind_m_s: clamp(v, CALMEST_M_S, WILDEST_M_S) })}
      />
      <SliderField
        label={p("fade")}
        unit="h"
        value={lake.fade_h}
        min={SOONEST_H}
        max={LATEST_H}
        step={1}
        digits={0}
        hint={p("fade_hint")}
        onChange={(v) => onLake({ ...lake, fade_h: clamp(v, SOONEST_H, LATEST_H) })}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {statusOf(t, lake, shown, locale)}
      </p>
      <Figures
        tiles={[
          { key: "period", label: p("period"), value: period.value, digits: period.digits, unit: period.unit },
          { key: "second", label: p("second"), value: second.value, digits: second.digits, unit: second.unit },
          {
            key: "tilt",
            label: p("tilt"),
            value: shown.tilt_m * height.per,
            digits: height.digits,
            unit: height.unit,
          },
          { key: "speed", label: p("speed"), value: shown.speed_ms * 3.6, digits: 0, unit: "km/h" },
          { key: "swings", label: p("swings"), value: shown.swings, digits: 1 },
        ]}
      />
    </>
  );
}

function SeichePlay({
  lake,
  start,
  onLake,
  preview = false,
  paused = false,
}: { lake: Lake; start: Lake; onLake?: (next: Lake) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [swings, setSwings] = useState(HELD);
  const shown = figures(lake);
  const over = swings >= MOST;
  // The page's lake stops after eight times; the overview's begins again.
  useFrameLoop(running && (preview || !over), (dt) =>
    setSwings((s) => (s >= MOST ? HELD : Math.min(MOST, s + dt / SECONDS_A_SWING))),
  );

  // Another lake starts where the wind holds it, or its first moments would be another's.
  const change = (next: Lake) => {
    onLake?.(next);
    setSwings(HELD);
  };

  // A check case's "Set it up": its lake, its wind and how it starts.
  useCheckSetting("seiche", (setting) => {
    if (preview || !onLake) return false;
    const n = (key: "length_km" | "depth_m" | "wind_m_s" | "fade_h") => settingNumber(setting, key, lake[key]);
    change({
      length_km: n("length_km"),
      depth_m: n("depth_m"),
      wind_m_s: n("wind_m_s"),
      fade_h: n("fade_h"),
      swing: isSwing(setting.swing) ? setting.swing : lake.swing,
    });
    return true;
  });

  const hours = (Math.max(0, swings) * shown.period_min) / 60;
  const scene = <LakeView lake={lake} shown={shown} hours={hours} held={swings < 0} />;
  if (preview || !onLake) return scene;

  const p = (key: string, o?: Record<string, string>) => t(`experiments.seiche.play.${key}`, o);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={running && !over}
            onRunningChange={setRunning}
            started={swings > HELD}
            disabled={over}
          />
          <RestartButton onClick={() => setSwings(HELD)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <SeicheChoices lake={lake} start={start} onLake={change} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">
              {p("caption", { seconds: String(SECONDS_A_SWING) })}
            </figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <ShoresChart lake={lake} shown={shown} swings={Math.max(0, swings)} most={MOST} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.seiche.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SeicheControls lake={lake} onLake={change} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
