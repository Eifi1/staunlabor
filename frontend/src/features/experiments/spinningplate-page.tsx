import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { SpinningplateRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/spinningplate";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  advance,
  figures,
  spun,
  start,
  STEP_S,
  tiltDeg,
  turning,
  type Motion,
  type Plate,
  type PlateFigures,
  type Shape,
} from "./simulate/spinningplate";
import { SpinningplateComputed, SpinningplateModel, SpinningplateTrick } from "./spinningplate-sections";
import { AxisView, SceneView } from "./spinningplate-views";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

const SHAPES: readonly Shape[] = ["disc", "hoop"];
type Slid = Exclude<keyof Plate, "shape">;
/** Each slider in the unit it is shown in: how many of them a metre has (or 1), its ends and its step. */
const SLIDERS: Record<Slid, { unit: string; per: number; min: number; max: number; step: number; digits: number }> = {
  turns_s: { unit: "1/s", per: 1, min: 0, max: 6, step: 0.1, digits: 2 },
  height_m: { unit: "cm", per: 100, min: -3, max: 5, step: 0.1, digits: 1 },
  radius_m: { unit: "cm", per: 100, min: 5, max: 20, step: 0.5, digits: 1 },
  point_m: { unit: "mm", per: 1000, min: 0, max: 10, step: 0.5, digits: 1 },
  lean_deg: { unit: "°", per: 1, min: 0.5, max: 10, step: 0.5, digits: 1 },
};
const ORDER: readonly Slid[] = ["height_m", "turns_s", "radius_m", "point_m", "lean_deg"];
/** The way of the axis that is drawn, in seconds, and how long the fall is drawn. */
const TRAIL_S = 2.5;
const FALL_S = 1;
/** The preview lets the plate go with less, so that it staggers within seconds, and begins again so long after the fall. */
const PREVIEW = { turns: 1.2, again: 2 } as const;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Where the play is: the plate, how long and how many turns it has turned, and how long ago it slid off. */
interface Moment {
  motion: Motion;
  seconds: number;
  turned: number;
  gone: number;
  /** What is left of the last frame, less than a step. */
  rest: number;
  trail: readonly { at: number; motion: Motion }[];
}

const fresh = (plate: Plate): Moment => ({
  motion: start(plate),
  seconds: 0,
  turned: 0,
  gone: 0,
  rest: 0,
  trail: [],
});

/** The play `dt` seconds on. */
function step(m: Moment, plate: Plate, dt: number): Moment {
  if (m.motion.off) return { ...m, gone: m.gone + dt };
  const steps = Math.floor((m.rest + dt) / STEP_S);
  const passed = steps * STEP_S;
  const seconds = m.seconds + passed;
  return {
    motion: advance(plate, m.motion, steps),
    seconds,
    turned: (m.turned + turning(plate, m.motion) * passed) % 1,
    gone: 0,
    rest: m.rest + dt - passed,
    trail: [...m.trail.filter(({ at }) => at > seconds - TRAIL_S), { at: m.seconds, motion: m.motion }],
  };
}

/** The plate a check case asks for, over the reader's. */
function plateFrom(current: Plate, setting: CheckSetting): Plate {
  const n = (key: Slid) => settingNumber(setting, key, current[key]);
  return {
    turns_s: n("turns_s"),
    height_m: n("height_m"),
    radius_m: n("radius_m"),
    shape: SHAPES.find((shape) => shape === setting.shape) ?? current.shape,
    point_m: n("point_m"),
    lean_deg: n("lean_deg"),
  };
}

type Say = (key: string, o?: Record<string, string>) => string;

/**
 * What the plate does and why: it hangs, has enough turning, has too little, or is off. The least turning holds for a small lean
 * only, so no line promises that the plate stays up: one let go at 10° slides off with a little more.
 */
function statusOf(say: Say, plate: Plate, m: Moment, shown: PlateFigures, locale: string): string {
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const turns = n(turning(plate, m.motion), 2);
  const needed = n(shown.needed_turns_s, 2);
  const enough = turning(plate, m.motion) >= shown.needed_turns_s;
  if (m.motion.off) return say(enough ? "tilted" : "off", { t: n(m.seconds, 1), turns, needed });
  if (plate.height_m < 0) return say("hangs");
  if (plate.height_m === 0) return say("level");
  if (shown.left_s === null) return say("free", { turns, needed });
  if (enough) return say("enough", { turns, needed, left: n(shown.left_s, 1) });
  return say("slow", { needed, tilt: n(tiltDeg(m.motion), 1) });
}

/**
 * The plate on a stick (`experiments.spinningplate`): how fast it must turn by the height of its centre of mass over the stick's point,
 * and how it slows, staggers and slides off, from the browser port (`simulate/spinningplate.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function SpinningplatePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const first = (defaults.data?.spinningplate as SpinningplateRequest | undefined) ?? null;
  const [chosen, setPlate] = useState<Plate | null>(null);
  const plate = chosen ?? first;
  return (
    <ExhibitFrame
      exhibit="spinningplate"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.spinningplate.at.plate")}</p>
          <p>{t("experiments.spinningplate.at.row")}</p>
        </>
      }
      whatHappens={<SpinningplateModel />}
      computed={<SpinningplateComputed />}
      sweetSpot={<SpinningplateTrick plate={first} />}
    >
      {defaults.isPending || !plate ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <SpinningplatePlay plate={plate} onPlate={setPlate} />
      )}
    </ExhibitFrame>
  );
}

/** The plate that staggers and slides off, again and again, for the overview. */
export function SpinningplatePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const first = defaults.data?.spinningplate as SpinningplateRequest | undefined;
  if (!first) return <PreviewPending />;
  return <SpinningplatePlay plate={{ ...first, turns_s: PREVIEW.turns }} preview paused={paused} />;
}

/** The plate's sliders, what it does and the figures, in the column beside the views. */
function SpinningplateControls({
  plate,
  onPlate,
  moment,
  shown,
}: {
  plate: Plate;
  onPlate: (next: Plate) => void;
  moment: Moment;
  shown: PlateFigures;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.spinningplate.play.${key}`);
  const say: Say = (key, o) => t(`experiments.spinningplate.play.status.${key}`, o);
  const first = figures(plate, plate.turns_s);
  const widest = {
    turns: formatNumber(plate.turns_s, 2, locale),
    left: formatNumber(first.left_s ?? 0, 1, locale),
  };
  const room: Room = {
    at: "experiments.spinningplate.play.status",
    widest: { enough: widest, free: widest, slow: { tilt: formatNumber(20, 1, locale) } },
  };
  return (
    <>
      {ORDER.map((key) => {
        const { per, ...track } = SLIDERS[key];
        return (
          <SliderField
            key={key}
            label={p(key)}
            hint={p(`${key}_hint`)}
            {...track}
            value={plate[key] * per}
            onChange={(v) => onPlate({ ...plate, [key]: clamp(v, track.min, track.max) / per })}
          />
        );
      })}
      <StatusLine room={room}>{statusOf(say, plate, moment, shown, locale)}</StatusLine>
      <Figures
        tiles={[
          { key: "needed", label: p("needed"), value: shown.needed_turns_s, digits: 2, unit: "1/s" },
          { key: "now", label: p("now"), value: turning(plate, moment.motion), digits: 2, unit: "1/s" },
          { key: "loss", label: p("loss"), value: shown.loss_turns_s2, digits: 3, unit: "1/s²" },
          { key: "left", label: p("left"), value: shown.left_s, digits: 1, unit: "s" },
          { key: "round", label: p("round"), value: moment.motion.off ? null : shown.round_s, digits: 1, unit: "s" },
          { key: "seconds", label: p("seconds"), value: moment.seconds, digits: 1, unit: "s" },
        ]}
      />
    </>
  );
}

function SpinningplatePlay({
  plate,
  onPlate,
  preview = false,
  paused = false,
}: { plate: Plate; onPlate?: (next: Plate) => void } & PreviewMode) {
  const { t } = useTranslation();
  // It waits for the reader: a plate let go as the page opens would lie on the ground before anyone looked.
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [moment, setMoment] = useState<Moment>(() => fresh(plate));
  const { motion } = moment;
  const shown = figures(plate, turning(plate, motion));

  useFrameLoop(running && (preview || moment.gone < FALL_S), (dt) =>
    setMoment((m) => (preview && m.gone > PREVIEW.again ? fresh(plate) : step(m, plate, dt))),
  );

  /** Any change to the plate lets it go anew. */
  const change = (next: Plate) => {
    setMoment(fresh(next));
    onPlate?.(next);
  };
  /** The juggler's act: the plate's turning back to the start's, its staggering as it is; one that lies on the ground goes up again. */
  const spin = () => {
    setMoment(motion.off ? fresh(plate) : { ...moment, motion: spun(plate, motion) });
    setRunning(true);
  };

  // A check case's "Set it up": its plate, let go.
  useCheckSetting("spinningplate", (setting) => {
    if (preview || !onPlate) return false;
    change(plateFrom(plate, setting));
    return true;
  });

  const scene = <SceneView plate={plate} motion={motion} turned={moment.turned} gone={moment.gone} />;
  if (preview || !onPlate) return scene;

  const p = (key: string) => t(`experiments.spinningplate.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button size="sm" onClick={spin}>
            {p("spin")}
          </Button>
          <RunPauseButton
            running={running}
            onRunningChange={setRunning}
            started={moment.seconds > 0}
            disabled={motion.off}
          />
          <RestartButton onClick={() => setMoment(fresh(plate))} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("shape")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={plate.shape}
            onChange={(shape: Shape) => change({ ...plate, shape })}
            options={SHAPES.map((shape) => ({ value: shape, label: p(`shapes.${shape}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <AxisView motion={motion} trail={moment.trail.map((point) => point.motion)} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.spinningplate.axis.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SpinningplateControls plate={plate} onPlate={change} moment={moment} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
