import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { RedmoonRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/redmoon";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { RedmoonComputed, RedmoonModel, RedmoonTrick } from "./redmoon-sections";
import { EarthView, MoonView, ShadowChart } from "./redmoon-views";
import { ARCMIN, TOP_KM, figures, profile, speedRadH, type Eclipse, type RedmoonFigures } from "./simulate/redmoon";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The widest numbers the status line comes to from the start, so that its line breaks stay (measured 2026-12-27). */
const ROOM: Room = {
  at: "experiments.redmoon.play.status",
  widest: {
    total: { times: "00'000", red: "000" },
    partial: { times: "0'000" },
    penumbral: { left: "000" },
  },
};

/** The sliders' ends: hours from the middle, minutes of arc from the axis, the dust's optical depth, the clouds' km. */
const HOURS = { lowest: -3, highest: 3 } as const;
const MISS = { lowest: 0, highest: 60 } as const;
const DUST = { lowest: 0, highest: 0.2 } as const;
const CLOUD = { lowest: 0, highest: 12 } as const;
/** The dust Pinatubo had left in February 1992, and the clouds that just hide the shadow's middle: the marks. */
const PINATUBO = 0.149;
const HIDING_KM = 4;
/** How many hours of the eclipse one second shows, and where the preview starts. */
const HOURS_A_SECOND = 0.3;
const PREVIEW_HOURS = -1.8;

const clamp = (v: number, { lowest, highest }: { lowest: number; highest: number }) =>
  Math.min(highest, Math.max(lowest, v));

/** The moon a moment on; from the end back to the beginning. */
function further(now: Eclipse, dt: number): Eclipse {
  const hours = now.hours + dt * HOURS_A_SECOND;
  return { ...now, hours: hours > HOURS.highest ? HOURS.lowest : hours };
}

/** The setup a check case asks for, over the reader's. */
function setupFrom(now: Eclipse, setting: CheckSetting): Eclipse {
  const n = (key: "dust" | "cloud_km" | "miss_arcmin" | "hours") => settingNumber(setting, key, now[key]);
  return {
    there: setting.air === "without" ? false : setting.air === "with" ? true : now.there,
    dust: n("dust"),
    cloud_km: n("cloud_km"),
    miss_arcmin: n("miss_arcmin"),
    hours: n("hours"),
  };
}

/** A number of times to two figures: the model is not better than that. */
function twoFigures(times: number): number {
  const unit = 10 ** (Math.floor(Math.log10(times)) - 1);
  return Math.round(times / unit) * unit;
}

/**
 * Every sunset on the moon (`experiments.redmoon`): the moon crossing the
 * earth's shadow in the colours of the light the air bends there, and the
 * earth as the moon sees it, from the browser port (`simulate/redmoon.ts`,
 * held to the engine by `simulate.test.ts`). No route: the start comes with
 * the defaults.
 */
export function RedmoonPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.redmoon as RedmoonRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="redmoon"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.redmoon.at.shadow")}</p>
          <p>{t("experiments.redmoon.at.page")}</p>
        </>
      }
      whatHappens={<RedmoonModel />}
      computed={<RedmoonComputed />}
      sweetSpot={<RedmoonTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <RedmoonPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The moon going into the shadow, through it and out again, for the overview. */
export function RedmoonPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.redmoon as RedmoonRequest | undefined;
  return start ? <RedmoonPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: where the moon stands, how much fainter it is and how red. */
function useStatus(now: Eclipse, shown: RedmoonFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (v: number, digits = 0) => formatNumber(v, digits, locale);
  const s = (key: string, values?: Record<string, string>) => t(`experiments.redmoon.play.status.${key}`, values);
  const { middle, moon_bright } = shown;
  if (shown.phase === "out") return s("out");
  if (shown.phase === "penumbral") return s("penumbral", { left: n(100 * moon_bright) });
  const faint = twoFigures(1 / moon_bright);
  const times = n(faint, faint < 10 ? 1 : 0);
  if (shown.phase === "partial") return s("partial", { times });
  if (moon_bright === 0) return s(now.there ? "black_clouds" : "black_airless");
  if (middle.bright === 0) return s("total_hidden", { times });
  return s("total", { times, red: n(twoFigures(middle.red / middle.blue)) });
}

/** The time, how centrally the moon passes, the dust and the clouds. */
function RedmoonSliders({ now, onChange }: { now: Eclipse; onChange: (next: Eclipse) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.redmoon.play.${key}`);
  return (
    <>
      <SliderField
        label={p("hours")}
        unit="h"
        value={now.hours}
        min={HOURS.lowest}
        max={HOURS.highest}
        step={0.05}
        digits={2}
        marks={[0]}
        hint={p("hours_hint")}
        onChange={(v) => onChange({ ...now, hours: clamp(v, HOURS) })}
      />
      <SliderField
        label={p("miss")}
        unit="′"
        value={now.miss_arcmin}
        min={MISS.lowest}
        max={MISS.highest}
        step={1}
        digits={0}
        hint={p("miss_hint")}
        onChange={(v) => onChange({ ...now, miss_arcmin: clamp(v, MISS) })}
      />
      <SliderField
        label={p("dust")}
        unit=""
        value={now.dust}
        min={DUST.lowest}
        max={DUST.highest}
        step={0.001}
        digits={3}
        marks={[PINATUBO]}
        disabled={!now.there}
        hint={p("dust_hint")}
        onChange={(v) => onChange({ ...now, dust: clamp(v, DUST) })}
      />
      <SliderField
        label={p("cloud")}
        unit="km"
        value={now.cloud_km}
        min={CLOUD.lowest}
        max={CLOUD.highest}
        step={0.1}
        digits={1}
        marks={[HIDING_KM]}
        disabled={!now.there}
        hint={p("cloud_hint")}
        onChange={(v) => onChange({ ...now, cloud_km: clamp(v, CLOUD) })}
      />
    </>
  );
}

function RedmoonTiles({ now, shown }: { now: Eclipse; shown: RedmoonFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.redmoon.play.${key}`, o);
  const fainter = (share: number) => (share > 0 ? twoFigures(1 / share) : null);
  const digits = (share: number) => (share > 0.1 ? 1 : 0);
  // Past the air's top the sun's middle is seen beside the earth, and no ray has to be bent.
  const bent = now.there && shown.ray_km < TOP_KM;
  const hidden = shown.ray_km < now.cloud_km;
  const { red, blue } = shown.middle;
  const reach = { low: formatNumber(shown.lowest_km, 1, locale), high: formatNumber(shown.highest_km, 1, locale) };
  return (
    <Figures
      tiles={[
        {
          key: "red",
          label: p("red_tile"),
          value: fainter(red),
          digits: digits(red),
          unit: "×",
          note: red > 0 ? undefined : p("none"),
        },
        {
          key: "blue",
          label: p("blue_tile"),
          value: fainter(blue),
          digits: digits(blue),
          unit: "×",
          note: blue > 0 ? undefined : p("none"),
        },
        {
          key: "ray",
          label: p("ray_tile"),
          value: bent ? shown.ray_km : null,
          digits: 1,
          unit: "km",
          note: bent ? p(hidden ? "ray_hidden" : "ray_note", reach) : undefined,
        },
        { key: "masses", label: p("masses_tile"), value: bent ? shown.ray_masses : null, digits: 0, unit: "×" },
        { key: "bend", label: p("bend_tile"), value: bent ? shown.ray_arcmin : null, digits: 0, unit: "′" },
        { key: "total", label: p("total_tile"), value: 60 * shown.total_h, digits: 0, unit: "min" },
      ]}
    />
  );
}

function RedmoonPlay({ start, preview = false, paused = false }: { start: RedmoonRequest } & PreviewMode) {
  const { t } = useTranslation();
  // The page opens on the red moon itself; the reader sends it on its way.
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [now, setNow] = useState<Eclipse>(() => ({ ...start, hours: preview ? PREVIEW_HOURS : start.hours }));
  const { there, dust, cloud_km } = now;
  const shadow = useMemo(() => profile({ there, dust, cloud_km }), [there, dust, cloud_km]);
  const shown = useMemo(() => figures(now, shadow), [now, shadow]);
  const status = useStatus(now, shown);

  useFrameLoop(running, (dt) => setNow((was) => further(was, dt)));

  // A check case's "Set it up": its eclipse, the moon held where the case has it.
  useCheckSetting("redmoon", (setting) => {
    if (preview) return false;
    setRunning(false);
    setNow((was) => setupFrom(was, setting));
    return true;
  });

  // North up, the moon goes from right to left, and passes north of the shadow's axis.
  const xArcmin = (-now.hours * speedRadH()) / ARCMIN;
  const moon = <MoonView shadow={shadow} xArcmin={xArcmin} yArcmin={now.miss_arcmin} />;
  if (preview) return moon;

  const p = (key: string) => t(`experiments.redmoon.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} />
          <RestartButton onClick={() => setNow({ ...now, hours: HOURS.lowest })} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <ToggleGroup
            label={p("air")}
            labelPlacement="above"
            size="sm"
            value={there ? "with" : "without"}
            onChange={(v: "with" | "without") => setNow({ ...now, there: v === "with" })}
            options={[
              { value: "with", label: p("air_with") },
              { value: "without", label: p("air_without") },
            ]}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="mx-auto w-full max-w-2xl space-y-2">
            {moon}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-2xl space-y-2">
            <EarthView air={now} xArcmin={xArcmin} yArcmin={now.miss_arcmin} />
            <figcaption className="text-center text-caption text-muted">{p("earth_caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <ShadowChart shadow={shadow} offArcmin={shown.off_arcmin} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.redmoon.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <RedmoonSliders now={now} onChange={setNow} />
          <StatusLine room={ROOM}>{status}</StatusLine>
          <RedmoonTiles now={now} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
