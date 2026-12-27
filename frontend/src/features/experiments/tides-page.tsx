import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { TidesRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/tides";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  BODIES,
  MOON_FARTHEST_KM,
  MOON_KM,
  MOON_NEAREST_KM,
  MOST_H,
  SUN_FARTHEST_KM,
  SUN_KM,
  SUN_NEAREST_KM,
  figures,
  synodicMonthD,
  type Bodies,
  type Sky,
  type TidesFigures,
} from "./simulate/tides";
import { SIDE } from "./stage";
import { TidesComputed, TidesModel, TidesTrick } from "./tides-sections";
import { HeightChart, MonthChart, SceneView, SPAN_H, hoursMinutes } from "./tides-views";
import { useExperimentsDefaults } from "./use-experiments";

/** The widest numbers the status line comes to from the start, so that its line breaks stay (measured 2026-12-27). */
const ROOM: Room = {
  at: "experiments.tides.play.status",
  widest: {
    between: { phase: "000" },
    next: { when: "00" },
  },
};

/** How many of the model's hours pass in a second: three, or a whole day. */
const SPEEDS = [3, 24] as const;
type Speed = (typeof SPEEDS)[number];
/** The clock's last hour: the height chart still fits before the engine's end. */
const LAST_H = MOST_H - SPAN_H;
/** The distances on their sliders: the moon's in thousands of km, the sun's in
 *  millions, so the number beside each slider fits its box (six digits did not). */
const THOUSAND = 1e3;
const MILLION = 1e6;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const wrap = (deg: number) => ((deg % 360) + 360) % 360;

function skyOf(start: TidesRequest): Sky {
  return { phase_deg: start.phase_deg, moon_km: start.moon_km, sun_km: start.sun_km, bodies: start.bodies };
}

/** The sky a check case asks for, over the reader's. */
function skyFrom(current: Sky, setting: CheckSetting): Sky {
  const bodies = BODIES.find((b) => b === setting.bodies) ?? current.bodies;
  return {
    phase_deg: settingNumber(setting, "phase_deg", current.phase_deg),
    moon_km: settingNumber(setting, "moon_km", current.moon_km),
    sun_km: settingNumber(setting, "sun_km", current.sun_km),
    bodies,
  };
}

/** The start's angle that puts the moon `deg` east of the sun at hour `t`. */
function startFor(deg: number, t: number): number {
  return wrap(deg - (360 * t) / (24 * synodicMonthD()));
}

/**
 * Ebb and flow (`experiments.tides`): the earth from above the pole under the
 * moon's and the sun's pull, the water at one place over two days and the
 * range over a month, from the browser port (`simulate/tides.ts`, held to the
 * engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function TidesPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.tides as TidesRequest | undefined) ?? null;
  const [chosen, setSky] = useState<Sky | null>(null);
  const sky = chosen ?? (start ? skyOf(start) : null);
  return (
    <ExhibitFrame
      exhibit="tides"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.tides.at.sea")}</p>
          <p>{t("experiments.tides.at.moon")}</p>
          <p>{t("experiments.tides.at.page")}</p>
        </>
      }
      whatHappens={<TidesModel />}
      computed={<TidesComputed />}
      sweetSpot={<TidesTrick sky={start ? skyOf(start) : null} />}
    >
      {defaults.isPending || !sky ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <TidesPlay sky={sky} onSky={setSky} />
      )}
    </ExhibitFrame>
  );
}

/** The earth turning under the bulges, three hours a second, for the overview. */
export function TidesPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.tides as TidesRequest | undefined;
  return start ? <TidesPlay sky={skyOf(start)} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: which tide it is, its range, and when the water is high next. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  sky: Sky,
  shown: TidesFigures,
  locale: string,
): string {
  const s = (key: string, o?: Record<string, string>) => t(`experiments.tides.play.status.${key}`, o);
  const range = formatNumber(shown.range_now_m * 100, 0, locale);
  const kind = sky.bodies !== "both" ? sky.bodies : shown.name;
  const now = s(kind, { range, phase: formatNumber(shown.phase_deg, 0, locale) });
  // Within half a minute of it the page's minutes would say "in 0 h 00 min".
  const next = shown.next_high_h < 0.5 / 60 ? s("now") : s("next", { when: hoursMinutes(shown.next_high_h, locale) });
  return `${now} ${next}`;
}

/** Who pulls and how fast the clock runs, above the views. */
function TidesChoices({
  sky,
  onSky,
  speed,
  onSpeed,
}: {
  sky: Sky;
  onSky: (next: Sky) => void;
  speed: Speed;
  onSpeed: (next: Speed) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.tides.play.${key}`);
  return (
    <div className="flex flex-wrap items-end gap-3">
      <ToggleGroup
        label={p("bodies")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={sky.bodies}
        onChange={(v: Bodies) => onSky({ ...sky, bodies: v })}
        options={BODIES.map((b) => ({ value: b, label: p(b) }))}
      />
      <SpeedToggle
        speeds={SPEEDS}
        value={speed}
        onChange={onSpeed}
        labelOf={(s) => p(s === 3 ? "speed_hours" : "speed_days")}
      />
    </div>
  );
}

/** The moon's angle, both distances, the status and the figures, in the column beside the views. */
function TidesControls({
  sky,
  onSky,
  t: clock,
  shown,
}: {
  sky: Sky;
  onSky: (next: Sky) => void;
  t: number;
  shown: TidesFigures;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.tides.play.${key}`, o);
  return (
    <>
      <SliderField
        label={p("phase")}
        unit="°"
        value={shown.phase_deg}
        min={0}
        max={360}
        step={1}
        digits={0}
        marks={[90, 180, 270]}
        hint={p("phase_hint")}
        onChange={(v) => onSky({ ...sky, phase_deg: startFor(clamp(v, 0, 360), clock) })}
      />
      <SliderField
        label={p("moon_km")}
        unit={p("thousand_km")}
        value={sky.moon_km / THOUSAND}
        min={MOON_NEAREST_KM / THOUSAND}
        max={MOON_FARTHEST_KM / THOUSAND}
        step={0.1}
        digits={1}
        marks={[MOON_KM / THOUSAND]}
        hint={p("moon_hint")}
        readoutClassName="w-40"
        onChange={(v) => onSky({ ...sky, moon_km: clamp(v * THOUSAND, MOON_NEAREST_KM, MOON_FARTHEST_KM) })}
      />
      <SliderField
        label={p("sun_km")}
        unit={p("million_km")}
        value={sky.sun_km / MILLION}
        min={SUN_NEAREST_KM / MILLION}
        max={SUN_FARTHEST_KM / MILLION}
        step={0.1}
        digits={1}
        marks={[SUN_KM / MILLION]}
        hint={p("sun_hint")}
        readoutClassName="w-40"
        onChange={(v) => onSky({ ...sky, sun_km: clamp(v * MILLION, SUN_NEAREST_KM, SUN_FARTHEST_KM) })}
      />
      <StatusLine room={ROOM}>{statusOf(t, sky, shown, locale)}</StatusLine>
      <Figures
        tiles={[
          { key: "range", label: p("range_tile"), value: shown.range_now_m * 100, digits: 1, unit: "cm" },
          { key: "height", label: p("height_tile"), value: shown.height_m * 100, digits: 1, unit: "cm" },
          {
            key: "next",
            label: p("next_tile"),
            value: shown.next_high_h,
            digits: 2,
            unit: "h",
            note: hoursMinutes(shown.next_high_h, locale),
          },
          {
            key: "between",
            label: p("between_tile"),
            value: shown.between_h,
            digits: 2,
            unit: "h",
            note: hoursMinutes(shown.between_h, locale),
          },
          { key: "spring", label: p("spring_tile"), value: shown.spring_range_m * 100, digits: 1, unit: "cm" },
          { key: "neap", label: p("neap_tile"), value: shown.neap_range_m * 100, digits: 1, unit: "cm" },
          { key: "ratio", label: p("ratio_tile"), value: 1 / shown.sun_share, digits: 2 },
          { key: "pull", label: p("pull_tile"), value: shown.moon_pull_g * 1e7, digits: 2, unit: "10⁻⁷ g" },
        ]}
      />
    </>
  );
}

function TidesPlay({
  sky,
  onSky,
  preview = false,
  paused = false,
}: { sky: Sky; onSky?: (next: Sky) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [clock, setClock] = useState(0);
  const [speed, setSpeed] = useState<Speed>(3);
  const shown = figures(sky, clock);

  useFrameLoop(running, (dt) => {
    setClock((c) => Math.min(LAST_H, c + dt * (preview ? 3 : speed)));
  });

  // A check case's "Set it up": its sky, the clock at its hour.
  useCheckSetting("tides", (setting) => {
    if (preview || !onSky) return false;
    onSky(skyFrom(sky, setting));
    setClock(clamp(settingNumber(setting, "t_h", 0), 0, LAST_H));
    return true;
  });

  const scene = <SceneView sky={sky} t={clock} shown={shown} />;
  if (preview || !onSky) return scene;

  const p = (key: string) => t(`experiments.tides.play.${key}`);
  const lineUp = (deg: number) => onSky({ ...sky, phase_deg: startFor(deg, clock) });
  const phase = shown.phase_deg;
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} />
          <RestartButton onClick={() => setClock(0)} onRunningChange={setRunning} />
          <Button variant="secondary" size="sm" onClick={() => lineUp(phase < 90 || phase >= 270 ? 0 : 180)}>
            {p("spring")}
          </Button>
          <Button variant="secondary" size="sm" onClick={() => lineUp(phase < 180 ? 90 : 270)}>
            {p("neap")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <TidesChoices sky={sky} onSky={onSky} speed={speed} onSpeed={setSpeed} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="mx-auto w-full max-w-xl space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <HeightChart sky={sky} t={clock} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.tides.chart.caption")}
            </figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <MonthChart sky={sky} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.tides.chart.month_caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <TidesControls sky={sky} onSky={onSky} t={clock} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
