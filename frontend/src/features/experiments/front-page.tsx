import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { LoadingState, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { SliderField } from "@/shared/ui/slider-field";
import { useSteadyNumbers, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/front";
import { ExhibitFrame } from "./exhibit-frame";
import { FrontBuild, FrontComputed, FrontModel, FrontTrick } from "./front-sections";
import { FrontView, lengthText, timeText } from "./front-views";
import { HeldAnswer, useHeld, type Held } from "./held";
import { useRunning } from "./play";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  CONTRAST_MAX_K,
  CONTRAST_MIN_K,
  SCALES,
  SPREAD_MAX_K,
  figures,
  frontM,
  type Front,
  type Scale,
} from "./simulate/front";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";
import { RestartButton, RunPauseButton } from "./play-controls";

/** The widest numbers the status line comes to from the start, so that its line breaks stay (measured 2026-12-27). */
const ROOM: Room = {
  at: "experiments.front",
  widest: {
    "play.running": { time: "00.0", distance: "0'000" },
  },
};

/** Real seconds from the gate to the walls, at either scale: the clock runs
 *  as a share of the way, so a changed tank keeps the fronts' stage. */
const PLAY_S = 6;
/** How long the preview holds the fronts at the walls before the gate goes
 *  down again, s. */
const PREVIEW_HOLD_S = 1.5;
/** The dew point's slider stops this far below the air's temperature, K. */
const SPREAD_MIN_K = 0.5;
/** The chart's rows from the gate to the walls. */
const ROWS = 60;

const scaleOf = (front: Front): Scale | "" => SCALES.find(([, depth]) => depth === front.depth_m)?.[0] ?? "";

/** The front a check case's setting asks for, the rest as `front`. */
function frontOf(front: Front, setting: CheckSetting): Front {
  return {
    depth_m: settingNumber(setting, "depth_m", front.depth_m),
    warm_c: settingNumber(setting, "warm_c", front.warm_c),
    contrast_k: settingNumber(setting, "contrast_k", front.contrast_k),
    dew_c: settingNumber(setting, "dew_c", front.dew_c),
  };
}

/**
 * The warm front (`experiments.front`): a tank of cold and warm air, the gate
 * lifted, from the browser port (`simulate/front.ts`, held to the engine by
 * `simulate.test.ts`). No route: the tank comes with the defaults.
 */
export function FrontPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const data = defaults.data?.front;
  const [built, setBuilt] = useState<Front | null>(null);
  const front = built ?? data ?? null;
  const held = useHeld();
  return (
    <ExhibitFrame
      exhibit="front"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.front.at.tank")}</p>
          <p>{t("experiments.front.at.weather")}</p>
        </>
      }
      whatHappens={<FrontModel />}
      computed={<FrontComputed />}
      sweetSpot={front ? <FrontTrick front={front} /> : <LoadingState className="py-6" label={t("common.loading")} />}
    >
      {defaults.isPending || !front ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <FrontPlay front={front} onFront={setBuilt} held={held} />
          <FrontBuild front={front} onFront={setBuilt} />
        </>
      )}
    </ExhibitFrame>
  );
}

/** The page's weather, the gate lifted again and again. */
export function FrontPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const data = defaults.data?.front;
  return data ? <FrontPlay front={data} preview paused={paused} /> : <PreviewPending />;
}

/** The clock, as the share of the way from the gate to the walls: runs until
 *  the fronts arrive, then stops (the preview holds and starts again). */
function useFrontClock(preview: boolean, paused: boolean, held?: Held) {
  const sim = useRef({ share: 0, held: 0 });
  const [share, setShare] = useState(0);
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const restart = () => {
    sim.current = { share: 0, held: 0 };
    setShare(0);
  };
  const holdAt = (at: number) => {
    sim.current = { share: at, held: 0 };
    setShare(at);
    setRunning(false);
  };
  useFrameLoop(running, (dt) => {
    const s = sim.current;
    if (s.share >= 1) {
      if (!preview) {
        setRunning(false);
        return;
      }
      s.held += dt;
      if (s.held > PREVIEW_HOLD_S) restart();
      return;
    }
    s.share = Math.min(1, s.share + dt / PLAY_S);
    setShare(s.share);
    if (s.share >= 1) held?.show();
  });
  return { share, running, setRunning, restart, holdAt };
}

function FrontPlay({
  front,
  onFront,
  held,
  preview = false,
  paused = false,
}: { front: Front; onFront?: (next: Front) => void; held?: Held } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const f = useMemo(() => figures(front), [front]);
  const clock = useFrontClock(preview, paused, held);
  const time = clock.share * f.wall_s;

  // A check case's "Set it up": the tank, its air, and the clock at the
  // case's time (naught if it names none), held there.
  useCheckSetting("front", (setting) => {
    if (preview) return false;
    const next = frontOf(front, setting);
    onFront?.(next);
    const at = Math.min(1, settingNumber(setting, "time_s", 0) / figures(next).wall_s);
    clock.holdAt(at);
    if (at >= 1) held?.show();
    return true;
  });

  const view = <FrontView front={front} clock={time} />;
  if (preview) return view;

  const small = front.depth_m < 10;
  const done = clock.share >= 1;
  return (
    <WidgetCard
      title={t("experiments.front.play.title")}
      hint={t("experiments.front.play.hint")}
      actions={
        <>
          <RunPauseButton running={clock.running} disabled={done} onRunningChange={clock.setRunning} />
          <RestartButton
            labels={{ restart: t("experiments.front.play.restart") }}
            onClick={() => {
              clock.restart();
              clock.setRunning(false);
            }}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} space-y-4`}>
          <FrontControls front={front} onFront={onFront} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {view}
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.front.play.caption", {
                depth: lengthText(front.depth_m, locale),
                cold: formatNumber(f.cold_c, 1, locale),
                warm: formatNumber(front.warm_c, 1, locale),
              })}
            </figcaption>
          </figure>
          {held && (
            <HeldAnswer held={held}>
              <FrontChart front={front} />
            </HeldAnswer>
          )}
        </div>
        <div className={SIDE.column}>
          <FrontStatus front={front} share={clock.share} />
          <Figures
            tiles={[
              { key: "time", label: t("experiments.front.figures.time"), value: time, digits: 1, unit: "s" },
              {
                key: "distance",
                label: t("experiments.front.figures.distance"),
                value: frontM(front, time),
                digits: small ? 2 : 0,
                unit: "m",
              },
              { key: "base", label: t("experiments.front.figures.base"), value: f.cloud_base_m, digits: 0, unit: "m" },
              {
                key: "lift",
                label: t("experiments.front.figures.lift"),
                value: f.lift_m,
                digits: small ? 2 : 0,
                unit: "m",
              },
              {
                key: "speed",
                label: t("experiments.front.figures.speed"),
                value: f.speed_m_s,
                digits: 2,
                unit: "m/s",
                held: !held?.shown,
              },
            ]}
          />
        </div>
      </div>
    </WidgetCard>
  );
}

/** What the tank is doing, and whether the lifted air makes a cloud. */
function FrontStatus({ front, share }: { front: Front; share: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const f = figures(front);
  const time = share * f.wall_s;
  const where = { base: lengthText(f.cloud_base_m, locale), lift: lengthText(f.lift_m, locale) };
  const state =
    share === 0
      ? t("experiments.front.play.ready")
      : share >= 1
        ? t("experiments.front.play.done", {
            time: timeText(f.wall_s, locale),
            speed: formatNumber(f.speed_m_s * 3.6, 1, locale),
          })
        : t("experiments.front.play.running", {
            time: timeText(time, locale),
            distance: lengthText(frontM(front, time), locale),
          });
  const steady = useSteadyNumbers(state, [], ROOM);
  return (
    <div className="space-y-1 text-sm tabular-nums" role="status">
      <p className="font-medium text-primary">{steady}</p>
      {share > 0 && (
        <p>{t(f.clouds ? "experiments.front.play.cloud_yes" : "experiments.front.play.cloud_no", where)}</p>
      )}
    </div>
  );
}

/** The temperature difference and the warm air's dew point, and which tank. */
function FrontControls({ front, onFront }: { front: Front; onFront?: (next: Front) => void }) {
  const { t } = useTranslation();
  const set = (next: Partial<Front>) => onFront?.({ ...front, ...next });
  return (
    <>
      <ToggleGroup
        label={t("experiments.front.play.scale")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={scaleOf(front)}
        onChange={(v: string) => set({ depth_m: SCALES.find(([name]) => name === v)?.[1] ?? front.depth_m })}
        options={SCALES.map(([name]) => ({ value: name, label: t(`experiments.front.play.scales.${name}`) }))}
      />
      <SliderField
        label={t("experiments.front.play.contrast")}
        unit="K"
        value={front.contrast_k}
        min={CONTRAST_MIN_K}
        max={CONTRAST_MAX_K}
        step={0.5}
        digits={1}
        hint={t("experiments.front.play.contrast_hint")}
        onChange={(v) => set({ contrast_k: Math.min(CONTRAST_MAX_K, Math.max(CONTRAST_MIN_K, v)) })}
      />
      <SliderField
        label={t("experiments.front.play.dew")}
        unit="°C"
        value={front.dew_c}
        min={front.warm_c - SPREAD_MAX_K}
        max={front.warm_c - SPREAD_MIN_K}
        step={0.5}
        digits={1}
        hint={t("experiments.front.play.dew_hint")}
        onChange={(v) =>
          set({ dew_c: Math.min(front.warm_c - SPREAD_MIN_K, Math.max(front.warm_c - SPREAD_MAX_K, v)) })
        }
      />
    </>
  );
}

/** Each front's way from the gate against the time, to the walls. */
function FrontChart({ front }: { front: Front }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const f = figures(front);
  const small = front.depth_m < 10;
  const rows = useMemo(
    () =>
      Array.from({ length: ROWS + 1 }, (_, k) => {
        const time = (k / ROWS) * f.wall_s;
        return { t: time, x: frontM(front, time) };
      }),
    [front, f.wall_s],
  );
  return (
    <SeriesChart
      rows={rows}
      series={[{ key: "x", label: t("experiments.front.chart.way") }]}
      axes={[
        {
          id: "y",
          title: `${t("experiments.front.chart.way")} (m)`,
          format: (v) => formatNumber(v, small ? 1 : 0, locale),
          includeZero: true,
        },
      ]}
      x={{
        key: "t",
        title: `${t("experiments.front.chart.time")} (s)`,
        format: (v) => formatNumber(v, small ? 1 : 0, locale),
      }}
      references={[{ key: "wall", axis: "y", value: f.half_length_m, label: t("experiments.front.chart.wall") }]}
      animationMs={0}
    />
  );
}
