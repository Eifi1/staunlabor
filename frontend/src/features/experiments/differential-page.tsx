import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { DifferentialRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import type { Angles } from "./differential-motion";
import { DifferentialComputed, DifferentialModel, DifferentialTrick } from "./differential-sections";
import { SceneView } from "./differential-views";
import { CHECKS } from "./checks/differential";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  bend,
  ICES,
  MOST_STEER_DEG,
  PACE_M_S,
  start,
  TYRE_RADIUS_M,
  type Axle,
  type Bend,
  type Drive,
  type Ice,
  type Start,
} from "./simulate/differential";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

type Scene = "bend" | "ice";

/** Everything the reader sets: which of the two is shown, and the car. */
interface Setup {
  scene: Scene;
  drive: Drive;
}

/** What has moved: the rear wheels' angles, the car's way, and the preview's clock. */
interface Motion {
  angles: Angles;
  way: number;
  clock: number;
}

const AT_REST: Motion = { angles: { left: 0, right: 0 }, way: 0, clock: 0 };

/** The sliders' ends: the track in metres, the grip on ice, the slope in per cent. */
const TRACK_M = { lowest: 1.2, highest: 1.8 } as const;
const GRIP = { lowest: 0.02, highest: 0.9 } as const;
const SLOPE = { lowest: 0, highest: 50 } as const;
/** The preview steers from lock to lock, once round in some ten seconds. */
const PREVIEW_RATE = 0.6;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

function startOf({ scene, ...drive }: DifferentialRequest): Setup {
  return { scene, drive };
}

/** The setup a check case asks for, over the reader's. */
function setupFrom({ scene, drive }: Setup, setting: CheckSetting): Setup {
  const n = (key: "steer_deg" | "track_m" | "mu_ice" | "slope") => settingNumber(setting, key, drive[key]);
  const ice = ICES.find((one) => one === setting.ice) ?? drive.ice;
  const axle: Axle = setting.axle === "locked" ? "locked" : setting.axle === "open" ? "open" : drive.axle;
  return {
    scene: setting.scene === "ice" ? "ice" : setting.scene === "bend" ? "bend" : scene,
    drive: { steer_deg: n("steer_deg"), track_m: n("track_m"), mu_ice: n("mu_ice"), slope: n("slope"), ice, axle },
  };
}

/**
 * The differential (`experiments.differential`): a car that is steered round a
 * bend or put with a wheel on ice, and the gears of its rear axle, from the
 * browser port (`simulate/differential.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function DifferentialPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const begin = (defaults.data?.differential as DifferentialRequest | undefined) ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? (begin ? startOf(begin) : null);
  return (
    <ExhibitFrame
      exhibit="differential"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.differential.at.bend")}</p>
          <p>{t("experiments.differential.at.gears")}</p>
        </>
      }
      whatHappens={<DifferentialModel />}
      computed={<DifferentialComputed />}
      sweetSpot={<DifferentialTrick drive={setup?.drive ?? null} />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <DifferentialPlay setup={setup} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** The car steered from lock to lock, for the overview. */
export function DifferentialPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const begin = defaults.data?.differential as DifferentialRequest | undefined;
  return begin ? <DifferentialPlay setup={startOf(begin)} preview paused={paused} /> : <PreviewPending />;
}

type Say = (key: string, o?: Record<string, string>) => string;

/** What the bend does to the two wheels, in a line. */
function bendStatus(say: Say, n: (v: number, digits: number) => string, drive: Drive, bent: Bend): string {
  if (bent.radius_m === null) return say("straight");
  const outer = Math.max(bent.left_way, bent.right_way);
  const values = {
    radius: n(bent.radius_m, 1),
    outer: n(10 * outer, 1),
    inner: n(10 * (2 - outer), 1),
    scrub: n(100 * bent.scrub, 0),
  };
  const side = drive.steer_deg > 0 ? "right" : "left";
  return `${say(`way_${side}`, values)} ${say(drive.axle === "locked" ? "scrubs" : "evens", values)}`;
}

/** Whether the car gets up its slope, and what its wheels do, in a line. */
function startStatus(say: Say, n: (v: number, digits: number) => string, drive: Drive, begun: Start): string {
  if (drive.slope === 0) return say("level");
  const values = { need: n(begun.need_n, 0), most: n(begun.most_n, 0) };
  if (begun.climbs) return say("climbs", values);
  if (begun.left_rad_s === begun.right_rad_s) return say("both_spin", values);
  return say(begun.right_rad_s === 0 ? "left_spins" : "right_spins", values);
}

/** Bend or ice, the differential open or locked, and which wheels stand on ice. */
function DifferentialChoices({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.differential.play.${key}`);
  const { scene, drive } = setup;
  return (
    <div className="flex flex-wrap items-end gap-3">
      <ToggleGroup
        label={p("scene")}
        labelPlacement="above"
        size="sm"
        value={scene}
        onChange={(v: Scene) => onSetup({ ...setup, scene: v })}
        options={(["bend", "ice"] as const).map((value) => ({ value, label: p(`scene_${value}`) }))}
      />
      <ToggleGroup
        label={p("axle")}
        labelPlacement="above"
        size="sm"
        value={drive.axle}
        onChange={(v: Axle) => onSetup({ ...setup, drive: { ...drive, axle: v } })}
        options={(["open", "locked"] as const).map((value) => ({ value, label: p(`axle_${value}`) }))}
      />
      {scene === "ice" && (
        <ToggleGroup
          label={p("ice")}
          labelPlacement="above"
          size="sm"
          overflow="wrap"
          value={drive.ice}
          onChange={(v: Ice) => onSetup({ ...setup, drive: { ...drive, ice: v } })}
          options={ICES.map((value) => ({ value, label: p(`ice_${value}`) }))}
        />
      )}
    </div>
  );
}

/** The sliders of the scene shown. */
function DifferentialSliders({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.differential.play.${key}`);
  const { drive } = setup;
  const change = (next: Partial<Drive>) => onSetup({ ...setup, drive: { ...drive, ...next } });
  if (setup.scene === "bend") {
    return (
      <>
        <SliderField
          label={p("steer")}
          unit="°"
          value={drive.steer_deg}
          min={-MOST_STEER_DEG}
          max={MOST_STEER_DEG}
          step={1}
          digits={0}
          marks={[0]}
          hint={p("steer_hint")}
          onChange={(v) => change({ steer_deg: clamp(v, -MOST_STEER_DEG, MOST_STEER_DEG) })}
        />
        <SliderField
          label={p("track")}
          unit="m"
          value={drive.track_m}
          min={TRACK_M.lowest}
          max={TRACK_M.highest}
          step={0.05}
          digits={2}
          marks={[1.5]}
          hint={p("track_hint")}
          onChange={(v) => change({ track_m: clamp(v, TRACK_M.lowest, TRACK_M.highest) })}
        />
      </>
    );
  }
  return (
    <>
      <SliderField
        label={p("slope")}
        unit="%"
        value={100 * drive.slope}
        min={SLOPE.lowest}
        max={SLOPE.highest}
        step={1}
        digits={0}
        marks={[5, 25, 45]}
        hint={p("slope_hint")}
        onChange={(v) => change({ slope: clamp(v, SLOPE.lowest, SLOPE.highest) / 100 })}
      />
      <SliderField
        label={p("grip")}
        unit=""
        value={drive.mu_ice}
        min={GRIP.lowest}
        max={GRIP.highest}
        step={0.01}
        digits={2}
        marks={[0.1]}
        hint={p("grip_hint")}
        onChange={(v) => change({ mu_ice: clamp(v, GRIP.lowest, GRIP.highest) })}
      />
    </>
  );
}

/** The figures of the scene shown. */
function DifferentialFigures({ bent, begun, angles }: { bent: Bend | null; begun: Start; angles: Angles }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.differential.play.${key}`);
  const tile = (key: string, value: number | null, digits: number, unit: string) => ({
    key,
    label: p(`tile_${key}`),
    value,
    digits,
    unit,
  });
  if (bent) {
    return (
      <Figures
        tiles={[
          tile("left", angles.left * TYRE_RADIUS_M, 1, "m"),
          tile("right", angles.right * TYRE_RADIUS_M, 1, "m"),
          { ...tile("quarter", bent.quarter_m, 2, "m"), note: p("quarter_note") },
          { ...tile("circle", bent.circle_m, 1, "m"), note: bent.circle_m === null ? p("no_circle") : undefined },
          tile("front_left", Math.abs(bent.front_left_deg), 0, "°"),
          tile("front_right", Math.abs(bent.front_right_deg), 0, "°"),
        ]}
      />
    );
  }
  return (
    <Figures
      tiles={[
        tile("need", begun.need_n, 0, "N"),
        tile("most", begun.most_n, 0, "N"),
        tile("left_nm", begun.left_nm, 0, "N·m"),
        tile("right_nm", begun.right_nm, 0, "N·m"),
        tile("open", 100 * begun.steepest_open, 1, "%"),
        tile("locked", 100 * begun.steepest_locked, 1, "%"),
      ]}
    />
  );
}

function DifferentialPlay({
  setup,
  onSetup,
  preview = false,
  paused = false,
}: { setup: Setup; onSetup?: (next: Setup) => void } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused });
  const [motion, setMotion] = useState<Motion>(AT_REST);
  const steered = MOST_STEER_DEG * Math.sin(PREVIEW_RATE * motion.clock);
  const drive = preview ? { ...setup.drive, steer_deg: steered } : setup.drive;
  const begun = start(drive);
  const bent = setup.scene === "bend" ? bend(drive) : null;
  const turning = bent ?? begun;
  const moves = bent !== null || begun.climbs;

  useFrameLoop(running, (dt) =>
    setMotion(({ angles, way, clock }) => ({
      angles: { left: angles.left + turning.left_rad_s * dt, right: angles.right + turning.right_rad_s * dt },
      way: moves ? way + PACE_M_S * dt : way,
      clock: clock + dt,
    })),
  );

  /** Another scene starts from rest; a slider moves the car on from where it is. */
  const change = (next: Setup) => {
    if (next.scene !== setup.scene) setMotion(AT_REST);
    onSetup?.(next);
  };

  // A check case's "Set it up": its scene and its car.
  useCheckSetting("differential", (setting) => {
    if (preview || !onSetup) return false;
    change(setupFrom(setup, setting));
    return true;
  });

  const scene = <SceneView drive={drive} bent={bent} begun={begun} angles={motion.angles} way={motion.way} />;
  if (preview || !onSetup) return scene;

  const p = (key: string) => t(`experiments.differential.play.${key}`);
  const say: Say = (key, o) => t(`experiments.differential.play.status.${key}`, o);
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} />
          <RestartButton onClick={() => setMotion(AT_REST)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <DifferentialChoices setup={setup} onSetup={change} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">
              {p(bent ? "caption_bend" : "caption_ice")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <DifferentialSliders setup={setup} onSetup={change} />
          <p className="text-sm font-medium text-primary" role="status">
            {bent ? bendStatus(say, n, drive, bent) : startStatus(say, n, drive, begun)}
          </p>
          <DifferentialFigures bent={bent} begun={begun} angles={motion.angles} />
        </div>
      </div>
    </WidgetCard>
  );
}
