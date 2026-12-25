import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, LoadingState, useFrameLoop } from "@eifi1/ui-kit";
import { FastForward } from "lucide-react";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { sameBuild, settingNumber, useCheckSetting, useTakeCheckRequest, type CheckSetting } from "./check-setting";
import { DiskBuildCard, DiskComputed, DiskModel, DiskTrick } from "./disk-sections";
import { CONTACT_HUE, type Pose, Views } from "./disk-views";
import { CHECKS } from "./checks/disk";
import { ExhibitFrame } from "./exhibit-frame";
import { HeldAnswer, useHeld, type Held } from "./held";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { endS, figures, scaled, state, tiltRad, whirrRadS, type Disc } from "./simulate/disk";
import { SIDE, STAGE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** A twentieth of real time for the end, real time as at the exhibit, and twenty times for the whole run. */
const SPEEDS = [0.05, 1, 20] as const;
type Speed = (typeof SPEEDS)[number];
/** The preview runs the toy at twenty times real time and starts again this long after it lies still, s. */
const PREVIEW_SPEED = 20;
const PREVIEW_HOLD_S = 1.5;
/** "The last 10 s": the clock set this far before the disc lies flat, at real time. */
const LAST_S = 10;
/** What the eye takes in at once: a sixtieth of a second of the twin's clock at its speed. */
const FRAME_S = 1 / 60;
/** The chart: points from the start to the lift-off, crowded towards the end, where the whirr rises. */
const CHART_POINTS = 400;

/** The build a check case's setting asks for: its size and start tilt, its mass with its size. */
function discOf(current: Disc, setting: CheckSetting): Disc {
  return scaled(
    settingNumber(setting, "radius_m", current.radius_m),
    settingNumber(setting, "tilt_deg", current.tilt_deg),
  );
}

function poseAt(d: Disc, t: number, exposure: number): Pose {
  const now = state(d, t);
  const before = state(d, Math.max(0, t - exposure));
  return {
    tilt: now.tilt_rad,
    phi: now.turned_rad,
    mark: now.face_turned_rad,
    sweep: now.still ? 0 : now.turned_rad - before.turned_rad,
  };
}

/**
 * Euler's disk (`experiments.disk`): a heavy disc rolling ever flatter on a
 * plate, its whirr rising until it lies still, seen from the side and from
 * above, from the browser port (`simulate/disk.ts`, held to the engine by
 * `simulate.test.ts`). No route: the disc comes with the defaults.
 */
export function DiskPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.disk;
  const [built, setBuild] = useState<Disc | null>(null);
  const disc: Disc | null = built ?? (start ? scaled(start.radius_m, start.tilt_deg) : null);
  // A check case's "Set it up": the disc here; the play, built anew for it,
  // spins it up from the start.
  useTakeCheckRequest("disk", disc, (setting, current) => {
    const next = discOf(current, setting);
    if (!sameBuild(next, current)) setBuild(next);
  });
  const held = useHeld();
  return (
    <ExhibitFrame
      exhibit="disk"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.disk.at.spin")}</p>
          <p>{t("experiments.disk.at.end")}</p>
        </>
      }
      whatHappens={<DiskModel />}
      computed={<DiskComputed />}
      sweetSpot={disc ? <DiskTrick disc={disc} /> : <LoadingState className="py-6" label={t("common.loading")} />}
    >
      {defaults.isPending || !disc ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          {/* A new disc is a new spin. */}
          <DiskPlay key={JSON.stringify(disc)} disc={disc} held={held} />
          <DiskBuildCard disc={disc} onBuild={setBuild} />
        </>
      )}
    </ExhibitFrame>
  );
}

/** The toy spinning down at twenty times real time, again and again, for the overview. */
export function DiskPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.disk;
  return start ? (
    <DiskPlay disc={scaled(start.radius_m, start.tilt_deg)} preview paused={paused} />
  ) : (
    <PreviewPending />
  );
}

/** The whirr's frequency from the start to the lift-off, the points crowded towards the end. */
function whirrRows(d: Disc): { t: number; hz: number }[] {
  const end = endS(d);
  return Array.from({ length: CHART_POINTS + 1 }, (_, k) => {
    const at = end * (1 - (1 - k / CHART_POINTS) ** 4);
    return { t: at, hz: whirrRadS(d.radius_m, tiltRad(d, at)) / (2 * Math.PI) };
  });
}

function DiskPlay({ disc, held, preview = false, paused = false }: { disc: Disc; held?: Held } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [speedHere, setSpeed] = useState<Speed>(20);
  const speed = preview ? PREVIEW_SPEED : speedHere;
  // The disc waits tilted until the reader spins it up; the preview's spins at once.
  const [spun, setSpun] = useState(preview);
  const [clock, setClock] = useState(0);
  const heldS = useRef(0);
  const shown = useMemo(() => figures(disc), [disc]);
  const rows = useMemo(() => whirrRows(disc), [disc]);
  const end = endS(disc);

  const spin = (from: number) => {
    setClock(from);
    heldS.current = 0;
    setSpun(true);
    setRunning(true);
  };

  useFrameLoop(running, (dt) => {
    if (!spun) return;
    if (clock >= end) {
      // Still: the page's clock stops; the preview spins it up again.
      if (!preview) {
        setRunning(false);
        return;
      }
      heldS.current += dt;
      if (heldS.current > PREVIEW_HOLD_S) spin(0);
      return;
    }
    const next = Math.min(end, clock + dt * speed);
    setClock(next);
    if (next >= end && !held?.shown) held?.show();
  });

  // The case's disc, spun up from the start.
  useCheckSetting("disk", (setting) => {
    if (preview || !sameBuild(discOf(disc, setting), disc)) return false;
    spin(0);
    return true;
  });

  const now = state(disc, clock);
  const pose = poseAt(disc, clock, running && spun ? FRAME_S * speed : 0);
  const views = <Views disc={disc} pose={pose} />;
  if (preview) return views;

  const status = !spun
    ? t("experiments.disk.play.ready", { tilt: formatNumber(disc.tilt_deg, 1, locale) })
    : now.still
      ? t("experiments.disk.play.still", { time: formatNumber(shown.stop_s, 1, locale) })
      : t("experiments.disk.play.rolling", { left: formatNumber(shown.stop_s - clock, 1, locale) });
  const tiles: Tile[] = [
    { key: "time", label: t("experiments.disk.figures.time"), value: clock, digits: 1, unit: "s" },
    {
      key: "left",
      label: t("experiments.disk.figures.left"),
      value: Math.max(0, shown.stop_s - clock),
      digits: 1,
      unit: "s",
    },
    {
      key: "tilt",
      label: t("experiments.disk.figures.tilt"),
      value: (now.tilt_rad * 180) / Math.PI,
      digits: 2,
      unit: "°",
    },
    {
      key: "whirr",
      label: t("experiments.disk.figures.whirr"),
      value: now.whirr_rad_s / (2 * Math.PI),
      digits: 1,
      unit: "Hz",
    },
    {
      key: "face",
      label: t("experiments.disk.figures.face"),
      value: (now.face_rad_s * 60) / (2 * Math.PI),
      digits: 1,
      unit: t("experiments.disk.figures.per_minute"),
    },
    {
      key: "energy",
      label: t("experiments.disk.figures.energy"),
      value: (now.potential_j + now.kinetic_j) * 1000,
      digits: 2,
      unit: "mJ",
    },
  ];
  const verdict = t("experiments.disk.play.verdict", {
    start: formatNumber(shown.start_hz, 1, locale),
    end: formatNumber(shown.end_hz, 0, locale),
    time: formatNumber(shown.stop_s, 1, locale),
  });
  return (
    <WidgetCard
      title={t("experiments.disk.play.title")}
      hint={t("experiments.disk.play.hint")}
      actions={
        <>
          <RunPauseButton
            running={running}
            started={spun && !now.still}
            onRunningChange={(on: boolean) => {
              // Before the first spin, or once it lies still, Start spins it up from the start.
              if (on && (!spun || now.still)) spin(0);
              else setRunning(on);
            }}
          />
          <RestartButton labels={{ restart: t("experiments.disk.play.start") }} onClick={() => spin(0)} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${STAGE.twoWithSide}`}>
        <div className={`${SIDE.top} space-y-4`}>
          <SpeedToggle speeds={SPEEDS} value={speedHere} onChange={setSpeed} />
          <Button
            variant="secondary"
            size="sm"
            disabled={shown.stop_s <= LAST_S}
            onClick={() => {
              setSpeed(1);
              spin(Math.max(clock < end ? clock : 0, shown.stop_s - LAST_S));
            }}
          >
            <FastForward className="size-4" aria-hidden />
            {t("experiments.disk.play.last")}
          </Button>
        </div>
        <div className={SIDE.views}>
          <figure className="space-y-2">
            {views}
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.disk.play.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          {held && (
            <HeldAnswer held={held}>
              <p className="text-sm font-medium text-primary">{verdict}</p>
            </HeldAnswer>
          )}
          <Figures tiles={tiles} />
        </div>
      </div>
      <div className="mt-4 space-y-2">
        <p className="text-sm text-secondary">{t("experiments.disk.chart.hint")}</p>
        <SeriesChart
          rows={rows}
          series={[{ key: "hz", label: t("experiments.disk.chart.whirr"), color: hue(CONTACT_HUE), curve: "linear" }]}
          axes={[
            { id: "y", title: `${t("experiments.disk.chart.hz")} (Hz)`, format: (v) => formatNumber(v, 0, locale) },
          ]}
          x={{
            key: "t",
            title: `${t("experiments.disk.chart.time")} (s)`,
            format: (v) => formatNumber(v, 0, locale),
          }}
          valueFormat={(v) => `${formatNumber(v, 1, locale)} Hz`}
          references={spun ? [{ axis: "x", value: Math.min(clock, end), label: t("experiments.disk.chart.now") }] : []}
          animationMs={0}
        />
      </div>
    </WidgetCard>
  );
}
