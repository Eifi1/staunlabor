import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { HurricaneRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/hurricane";
import { ExhibitFrame } from "./exhibit-frame";
import { HurricaneComputed, HurricaneModel, HurricaneTrick } from "./hurricane-sections";
import { SceneView, WindChart } from "./hurricane-views";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  DRAG_RANGE,
  figures,
  LATITUDE_RANGE,
  LOW_RANGE,
  SEA_RANGE,
  START_RANGE,
  stateAt,
  way,
  type HurricaneFigures,
  type State,
  type Storm,
} from "./simulate/hurricane";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Every way in is shown in this many seconds, however long the ring takes. */
const FILM_S = 8;
/** The preview's clock runs on to here, a quarter of a film at the nearest point, before it starts again. */
const REST = 1.25;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The storm a check case asks for, over the reader's. */
function setupFrom(current: Storm, setting: CheckSetting): Storm {
  const n = (key: keyof Storm) => settingNumber(setting, key, current[key]);
  return {
    latitude_deg: n("latitude_deg"),
    low_hpa: n("low_hpa"),
    drag: n("drag"),
    start_km: n("start_km"),
    sea_c: n("sea_c"),
  };
}

/**
 * The storm with an eye (`experiments.hurricane`): a ring of air at rest over the turning earth is drawn into a deep
 * low and spins up until it comes no nearer, from the browser port (`simulate/hurricane.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function HurricanePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.hurricane as HurricaneRequest | undefined) ?? null;
  const [chosen, setStorm] = useState<Storm | null>(null);
  const storm = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="hurricane"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.hurricane.at.ring")}</p>
          <p>{t("experiments.hurricane.at.pull")}</p>
          <p>{t("experiments.hurricane.at.look")}</p>
        </>
      }
      whatHappens={<HurricaneModel />}
      computed={<HurricaneComputed />}
      sweetSpot={<HurricaneTrick storm={storm} />}
    >
      {defaults.isPending || !storm || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <HurricanePlay storm={storm} first={start} onStorm={setStorm} />
      )}
    </ExhibitFrame>
  );
}

/** The ring drawn in from far out to its nearest, again and again, for the overview. */
export function HurricanePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.hurricane as HurricaneRequest | undefined;
  return start ? <HurricanePlay storm={start} first={start} preview paused={paused} /> : <PreviewPending />;
}

type Say = (key: string, o: Record<string, string>) => string;

/** What the reader is told: how far the ring is and how fast it goes round; at the end, what stays free. */
function statusOf(s: Say, storm: Storm, f: HurricaneFigures, [r, , v]: State, share: number, locale: string): string {
  const n = (value: number, d = 0) => formatNumber(value, d, locale);
  if (share <= 0) {
    const o = { r: n(storm.start_km), v: n(f.earth_ms, 1) };
    return s(f.earth_ms === 0 ? "ready_equator" : "ready", o);
  }
  if (share < 1) return s("coming", { r: n(r / 1000), v: n(v) });
  const end = { h: n(f.hours, 1), v: n(f.round_ms) };
  if (f.closest_km === null || f.eye_km === null) return s("middle", end);
  const near = { ...end, r: n(f.closest_km), eye: n(f.eye_km) };
  return s(f.closest_km > storm.start_km / 2 ? "far" : "turned", near);
}

/** Where on the earth, the low, the sea and the ring's start, what the ring does now and the figures. */
function HurricaneControls({
  storm,
  onStorm,
  f,
  status,
}: {
  storm: Storm;
  onStorm: (next: Storm) => void;
  f: HurricaneFigures;
  status: string;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.hurricane.play.${key}`);
  const row = (key: keyof Storm, name: string, unit: string, range: readonly [number, number], step: number) => (
    <SliderField
      label={p(name)}
      unit={unit}
      value={storm[key]}
      min={range[0]}
      max={range[1]}
      step={step}
      digits={step < 1 ? 1 : 0}
      hint={p(`${name}_hint`)}
      onChange={(v) => onStorm({ ...storm, [key]: clamp(v, range) })}
    />
  );
  const none = f.eye_km === null ? p("none") : undefined;
  return (
    <>
      {row("latitude_deg", "latitude", "°", LATITUDE_RANGE, 1)}
      {row("drag", "drag", "‰", DRAG_RANGE, 0.1)}
      {row("low_hpa", "low", "hPa", LOW_RANGE, 1)}
      {row("start_km", "start", "km", START_RANGE, 10)}
      {row("sea_c", "sea", "°C", SEA_RANGE, 0.5)}
      <p className="text-sm font-medium text-primary" role="status">
        {status}
      </p>
      <Figures
        tiles={[
          { key: "eye", label: p("eye_tile"), value: f.eye_km, digits: 0, unit: "km", note: none },
          {
            key: "bare",
            label: p("bare_tile"),
            value: f.bare_km === null ? null : 2 * f.bare_km,
            digits: 0,
            unit: "km",
            note: f.bare_km === null ? p("none") : undefined,
          },
          { key: "round", label: p("round_tile"), value: f.round_ms, digits: 0, unit: "m/s" },
          { key: "top", label: p("top_tile"), value: f.top_ms, digits: 0, unit: "m/s" },
          {
            key: "kept",
            label: p("kept_tile"),
            value: f.kept_pct,
            digits: 0,
            unit: "%",
            note: f.kept_pct === null ? p("no_spin") : undefined,
          },
          { key: "hours", label: p("hours_tile"), value: f.hours, digits: 1, unit: "h" },
          { key: "bound", label: p("bound_tile"), value: f.bound_ms, digits: 0, unit: "m/s", note: p("bound_note") },
        ]}
      />
    </>
  );
}

function HurricanePlay({
  storm,
  first,
  onStorm,
  preview = false,
  paused = false,
}: { storm: Storm; first: Storm; onStorm?: (next: Storm) => void } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  // How much of the ring's way is behind it: naught to one, in a preview a little longer.
  const [share, setShare] = useState(0);
  const trip = useMemo(() => way(storm), [storm]);
  const f = useMemo(() => figures(storm, trip), [storm, trip]);
  const seconds = Math.min(1, share) * trip.times[trip.times.length - 1];
  const now = stateAt(trip, seconds);

  useFrameLoop(running, (dt) => {
    const next = share + dt / FILM_S;
    if (preview) {
      setShare(next >= REST ? 0 : next);
      return;
    }
    setShare(Math.min(1, next));
    if (next >= 1) setRunning(false);
  });

  /** The ring lies far out again and is let go; for a reader who asked for reduced motion it waits for the start. */
  const release = (next: Storm) => {
    onStorm?.(next);
    setShare(0);
    setRunning(startsRunning());
  };

  // A check case's "Set it up": its storm, the ring on its way.
  useCheckSetting("hurricane", (setting) => {
    if (preview || !onStorm) return false;
    release(setupFrom(storm, setting));
    return true;
  });

  const scene = <SceneView storm={storm} trip={trip} f={f} seconds={seconds} />;
  if (preview || !onStorm) return scene;

  const p = (key: string) => t(`experiments.hurricane.play.${key}`);
  /** In from far out again where the ring has come to its end. */
  const go = (on: boolean) => {
    if (on && share >= 1) setShare(0);
    setRunning(on);
  };
  const status = statusOf((key, o) => t(`experiments.hurricane.play.status.${key}`, o), storm, f, now, share, locale);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={go} started={share > 0 && share < 1} />
          <RestartButton onClick={() => setShare(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.top} flex flex-wrap gap-2`}>
          <Button variant="secondary" size="sm" onClick={() => release({ ...storm, latitude_deg: 0 })}>
            {p("equator")}
          </Button>
          <Button variant="secondary" size="sm" onClick={() => release({ ...storm, drag: 0 })}>
            {p("smooth")}
          </Button>
          <Button variant="secondary" size="sm" onClick={() => release(first)}>
            {p("as_first")}
          </Button>
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-1">
            <WindChart storm={storm} trip={trip} f={f} now={now} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.hurricane.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <HurricaneControls storm={storm} onStorm={onStorm} f={f} status={status} />
        </div>
      </div>
    </WidgetCard>
  );
}
