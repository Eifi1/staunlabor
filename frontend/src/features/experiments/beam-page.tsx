import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { RefreshCw } from "lucide-react";
import { Button, LoadingState, Switch, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { BeamRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BeamComputed, BeamModel, BeamTrick } from "./beam-sections";
import { BulbView, type Spot, cm } from "./beam-views";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/beam";
import { ExhibitFrame } from "./exhibit-frame";
import { HeldAnswer, useHeld } from "./held";
import { useRunning } from "./play";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  coilFieldT,
  figures,
  magnetFieldT,
  periodS,
  poles,
  trace,
  type BeamFigures,
  type Magnet,
  type Tube,
} from "./simulate/beam";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";
import { RunPauseButton } from "./play-controls";

/** The two views: straight along the coils' axis, and from the right at this angle. */
const VIEWS = { front: 0, side: 35 } as const;
type ViewName = keyof typeof VIEWS;
/** The answer comes out once the reader has seen a circle at a low voltage
 *  and at a high one. */
const LOW_V = 150;
const HIGH_V = 250;
/** The preview's voltage swings from low to high and back in this many seconds. */
const PREVIEW_SWING_S = 10;

/**
 * The bent electron beam (`experiments.beam`): a fine-beam tube between
 * Helmholtz coils, its gun turned at will, a bar magnet held to the glass.
 * The beam is stepped in the browser by the port (`simulate/beam.ts`, held to
 * the engine by `simulate.test.ts`) for every change. No route.
 */
export function BeamPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const build = defaults.data?.beam ?? null;
  return (
    <ExhibitFrame
      exhibit="beam"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.beam.at.bulb")}</p>
          <p>{t("experiments.beam.at.magnet")}</p>
          <p>{t("experiments.beam.at.coils")}</p>
        </>
      }
      whatHappens={<BeamModel />}
      computed={<BeamComputed />}
      sweetSpot={
        build ? <BeamTrick tube={build.tube} /> : <LoadingState className="py-6" label={t("common.loading")} />
      }
    >
      {defaults.isPending || !build ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <BeamPlay build={build} />
      )}
    </ExhibitFrame>
  );
}

/** The circle growing and shrinking as the voltage swings, the electrons running round it. */
export function BeamPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const build = defaults.data?.beam;
  return build ? <BeamPlay build={build} preview paused={paused} /> : <PreviewPending />;
}

function BeamPlay({ build, preview = false, paused = false }: { build: BeamRequest } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const [voltage, setVoltage] = useState(build.tube.voltage_v);
  const [current, setCurrent] = useState(build.tube.current_a);
  const [tilt, setTilt] = useState(build.tube.tilt_deg);
  const [view, setView] = useState<ViewName>("front");
  const [magnetOn, setMagnetOn] = useState(false);
  const [north, setNorth] = useState(build.magnet.north_in);
  const [spot, setSpot] = useState<Spot>({ x: build.magnet.x_m, y: build.magnet.y_m });
  const [gap, setGap] = useState(build.magnet.gap_m);
  const [swing, setSwing] = useState(0);
  const { running, setRunning } = useRunning({ preview, paused });
  const held = useHeld();
  const [seen, setSeen] = useState({ low: Infinity, high: -Infinity });
  useFrameLoop(preview && running, (dt) => setSwing((s) => (s + dt) % PREVIEW_SWING_S));

  const volts = preview ? 210 - 90 * Math.cos((2 * Math.PI * swing) / PREVIEW_SWING_S) : voltage;
  const tube: Tube = useMemo(
    () => ({ ...build.tube, voltage_v: volts, current_a: current, tilt_deg: tilt }),
    [build.tube, volts, current, tilt],
  );
  const magnet: Magnet | null = useMemo(
    () => (magnetOn && !preview ? { ...build.magnet, x_m: spot.x, y_m: spot.y, gap_m: gap, north_in: north } : null),
    [build.magnet, magnetOn, preview, spot, gap, north],
  );
  const path = useMemo(() => trace(tube, magnet), [tube, magnet]);
  const shown = figures(tube);

  /** Notes a voltage seen with a field: once low and high, the answer is out. */
  const look = (u: number, amps: number) => {
    if (amps <= 0) return;
    setSeen((s) => ({ low: Math.min(s.low, u), high: Math.max(s.high, u) }));
  };
  const answer = { shown: held.shown || (seen.low <= LOW_V && seen.high >= HIGH_V), show: held.show };

  // A check case's "Set it up": the voltage, the current, the gun, the magnet.
  useCheckSetting("beam", (setting) => {
    if (preview) return false;
    const u = settingNumber(setting, "voltage_v", voltage);
    const amps = settingNumber(setting, "current_a", current);
    const beta = settingNumber(setting, "tilt_deg", tilt);
    setVoltage(u);
    setCurrent(amps);
    setTilt(beta);
    if (beta > 0) setView("side");
    const pole = setting.magnet;
    if (pole === "none") setMagnetOn(false);
    if (pole === "north" || pole === "south") {
      setMagnetOn(true);
      setNorth(pole === "north");
    }
    setSpot({ x: settingNumber(setting, "magnet_x_m", spot.x), y: settingNumber(setting, "magnet_y_m", spot.y) });
    setGap(settingNumber(setting, "gap_m", gap));
    setRunning(true);
    look(u, amps);
    return true;
  });

  const grip = t("experiments.beam.play.grip_at", {
    x: formatNumber(cm(spot.x), 1, locale),
    y: formatNumber(cm(spot.y), 1, locale),
  });
  const view_ = (
    <BulbView
      tube={tube}
      path={path}
      magnet={magnet}
      psi={preview ? VIEWS.front : VIEWS[view]}
      running={running}
      onSpot={preview ? undefined : setSpot}
      label={t("experiments.beam.view")}
      grip={grip}
    />
  );
  if (preview) return view_;

  const under = magnet ? -magnetFieldT(poles(tube, magnet), magnet.x_m, magnet.y_m, 0)[2] : 0;
  return (
    <WidgetCard
      title={t("experiments.beam.play.title")}
      hint={t("experiments.beam.play.hint")}
      actions={<RunPauseButton running={running} onRunningChange={setRunning} />}
    >
      <div className={`${SIDE.grid} ${SIDE.cap.md}`}>
        <div className={`${SIDE.top} space-y-4`}>
          <SliderField
            label={t("experiments.beam.play.voltage")}
            unit="V"
            value={voltage}
            min={100}
            max={300}
            step={5}
            digits={0}
            hint={t("experiments.beam.play.voltage_hint")}
            onChange={(v) => {
              const u = Math.min(300, Math.max(100, v));
              setVoltage(u);
              look(u, current);
            }}
          />
          <SliderField
            label={t("experiments.beam.play.current")}
            unit="A"
            value={current}
            min={0}
            max={2.5}
            step={0.05}
            digits={2}
            hint={t("experiments.beam.play.current_hint")}
            onChange={(v) => {
              const amps = Math.min(2.5, Math.max(0, v));
              setCurrent(amps);
              look(voltage, amps);
            }}
          />
          <SliderField
            label={t("experiments.beam.play.tilt")}
            unit="°"
            value={tilt}
            min={0}
            max={90}
            step={1}
            digits={0}
            hint={t("experiments.beam.play.tilt_hint")}
            onChange={(v) => setTilt(Math.min(90, Math.max(0, v)))}
          />
          <ToggleGroup
            label={t("experiments.beam.play.view")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={view}
            onChange={(v: string) => setView(v === "side" ? "side" : "front")}
            options={(Object.keys(VIEWS) as ViewName[]).map((v) => ({
              value: v,
              label: t(`experiments.beam.play.view_${v}`),
            }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-md`}>
          <figure className="space-y-2">
            {view_}
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.beam.play.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <Switch
            label={t("experiments.beam.play.magnet")}
            description={t("experiments.beam.play.magnet_hint")}
            checked={magnetOn}
            onCheckedChange={(on: boolean) => {
              setMagnetOn(on);
              if (on) setRunning(true);
            }}
          />
          {magnetOn && (
            <>
              <Button variant="secondary" size="sm" onClick={() => setNorth((n) => !n)}>
                <RefreshCw className="size-4" aria-hidden />
                {t("experiments.beam.play.flip")}
              </Button>
              <SliderField
                label={t("experiments.beam.play.gap")}
                unit="cm"
                value={cm(gap)}
                min={0.5}
                max={30}
                step={0.5}
                digits={1}
                hint={t("experiments.beam.play.gap_hint")}
                onChange={(v) => setGap(Math.min(0.3, Math.max(0.005, v / 100)))}
              />
            </>
          )}
          <BeamStatus tube={tube} shown={shown} magnet={magnet} under={under} north={north} gap={gap} />
          <BeamTiles shown={shown} magnet={magnet} under={under} tilted={tilt > 0} held={!answer.shown} />
          <HeldAnswer held={answer}>
            <p className="text-sm text-secondary">
              {t("experiments.beam.play.verdict", {
                low: formatNumber(Math.min(LOW_V, seen.low), 0, locale),
                high: formatNumber(Math.max(HIGH_V, seen.high), 0, locale),
                time: formatNumber((shown.period_s ?? periodS(coilFieldT(build.tube))) * 1e9, 1, locale),
              })}
            </p>
          </HeldAnswer>
        </div>
      </div>
    </WidgetCard>
  );
}

/** What the beam does now, in words: bent by the magnet, straight, a helix or a circle. */
function BeamStatus({
  tube,
  shown,
  magnet,
  under,
  north,
  gap,
}: {
  tube: Tube;
  shown: BeamFigures;
  magnet: Magnet | null;
  under: number;
  north: boolean;
  gap: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  let status: string;
  const pole = t(north ? "experiments.beam.play.north_in" : "experiments.beam.play.south_in");
  if (magnet) {
    status = t("experiments.beam.play.status_magnet", {
      pole,
      gap: formatNumber(cm(gap), 1, locale),
      mt: formatNumber(Math.abs(under) * 1000, 2, locale),
    });
  } else if (tube.current_a <= 0) {
    status = t("experiments.beam.play.status_straight");
  } else if (tube.tilt_deg > 0) {
    status = t("experiments.beam.play.status_helix", {
      d: formatNumber(cm(2 * (shown.helix_radius_m ?? 0)), 1, locale),
      p: formatNumber(cm(shown.pitch_m ?? 0), 2, locale),
    });
  } else {
    status = t(shown.closes ? "experiments.beam.play.status_circle" : "experiments.beam.play.status_open", {
      d: formatNumber(cm(2 * (shown.radius_m ?? 0)), 1, locale),
    });
  }
  return (
    <p className="text-sm font-medium text-primary" role="status">
      {status}
    </p>
  );
}

/** The figures beside the bulb; the pitch only for a tilted gun, the magnet's field only with it held there. */
function BeamTiles({
  shown,
  magnet,
  under,
  tilted,
  held,
}: {
  shown: BeamFigures;
  magnet: Magnet | null;
  under: number;
  tilted: boolean;
  held: boolean;
}) {
  const { t } = useTranslation();
  return (
    <Figures
      tiles={[
        {
          key: "speed",
          label: t("experiments.beam.play.speed"),
          value: shown.speed_m_s / 1000,
          digits: 0,
          unit: "km/s",
        },
        {
          key: "field",
          label: t("experiments.beam.play.field"),
          value: shown.field_t * 1000,
          digits: 3,
          unit: "mT",
        },
        {
          key: "radius",
          label: t("experiments.beam.play.radius"),
          value: shown.radius_m === null ? null : cm(shown.radius_m),
          digits: 2,
          unit: "cm",
        },
        ...(tilted && shown.pitch_m !== null
          ? [
              {
                key: "pitch",
                label: t("experiments.beam.play.pitch"),
                value: cm(shown.pitch_m),
                digits: 2,
                unit: "cm",
              },
            ]
          : []),
        ...(magnet
          ? [
              {
                key: "magnet",
                label: t("experiments.beam.play.magnet_field"),
                value: Math.abs(under) * 1000,
                digits: 2,
                unit: "mT",
              },
            ]
          : []),
        {
          key: "period",
          label: t("experiments.beam.play.period"),
          value: shown.period_s === null ? null : shown.period_s * 1e9,
          digits: 1,
          unit: "ns",
          held,
        },
      ]}
    />
  );
}
