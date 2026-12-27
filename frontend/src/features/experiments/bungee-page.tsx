import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { BungeeRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { BungeeComputed, BungeeModel, BungeeTrick } from "./bungee-sections";
import { SceneView } from "./bungee-views";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/bungee";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  RUN_S,
  figures,
  moment,
  run,
  type BungeeFigures,
  type BungeeRun,
  type Jump,
  type Moment,
} from "./simulate/bungee";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The sliders' ends: the jumper in kg, the rope in m, its cords, the bridge in m. */
const JUMPER_KG = { lowest: 40, highest: 150 } as const;
const ROPE_M = { lowest: 5, highest: 60 } as const;
const CORDS = { lowest: 1, highest: 8 } as const;
const HEIGHT_M = { lowest: 20, highest: 250 } as const;
/** How fast the twin's clock runs: a quarter, real and twice real time (the shared set's labels). */
const SPEEDS = [0.25, 1, 2] as const;
type Speed = (typeof SPEEDS)[number];
/** The preview's loop: the page's jump to its third bounce, then again. */
const PREVIEW_LOOP_S = 16;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The jump a check case asks for, over the reader's. */
function setupFrom(current: Jump, setting: CheckSetting): Jump {
  const n = (key: keyof Jump, fallback: number) => settingNumber(setting, key, fallback);
  const mass = setting.rope_mass === "off" ? false : setting.rope_mass === "on" ? true : current.rope_mass;
  return {
    jumper_kg: n("jumper_kg", current.jumper_kg),
    rope_m: n("rope_m", current.rope_m),
    cords: Math.round(n("cords", current.cords)),
    rope_mass: mass,
    height_m: n("height_m", current.height_m),
  };
}

/**
 * The bungee jump (`experiments.bungee`): a jumper falls from a bridge on a
 * rope of rubber cords, falls freely until it is straight, is stopped and
 * thrown back, from the browser port (`simulate/bungee.ts`, held to the engine
 * by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function BungeePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.bungee as BungeeRequest | undefined) ?? null;
  const [chosen, setJump] = useState<Jump | null>(null);
  const jump = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="bungee"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.bungee.at.bridge")}</p>
          <p>{t("experiments.bungee.at.jump")}</p>
          <p>{t("experiments.bungee.at.question")}</p>
        </>
      }
      whatHappens={<BungeeModel jump={jump} />}
      computed={<BungeeComputed />}
      sweetSpot={<BungeeTrick jump={jump} />}
    >
      {defaults.isPending || !jump ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <BungeePlay jump={jump} onJump={setJump} />
      )}
    </ExhibitFrame>
  );
}

/** The page's jump, again and again, for the overview. */
export function BungeePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.bungee as BungeeRequest | undefined;
  return start ? <BungeePlay jump={start} preview paused={paused} /> : <PreviewPending />;
}

type Say = (key: string, o?: Record<string, string>) => string;

/** What the reader is told: ready, falling with the rope slack, stretching, bouncing, hanging; or into the water. */
function statusOf(
  s: Say,
  jump: Jump,
  shown: BungeeFigures,
  course: BungeeRun,
  now: Moment,
  clock: number,
  locale: string,
) {
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  if (shown.head_clearance_m < 0)
    return s("water", { depth: n(-shown.head_clearance_m, 1), lowest: n(shown.head_m, 1) });
  if (clock <= 0) {
    return s("ready", {
      kg: n(jump.jumper_kg, 0),
      cords: n(jump.cords, 0),
      rope: n(jump.rope_m, 0),
      mass: n(shown.rope_kg, 1),
      height: n(jump.height_m, 0),
    });
  }
  const taut = course.taut_s ?? RUN_S;
  if (clock < taut) return jump.rope_mass ? s("falling", { g: n(now.accel_g, 3) }) : s("free");
  const low = course.events.find((e) => e[1] === "low");
  if (low && clock < low[0]) return s("stretching", { n: n(now.pull, 2) });
  if (clock < RUN_S) return s("bouncing", { lowest: n(shown.head_m, 1), pull: n(shown.pull_weights, 2) });
  return s("hanging", { hang: n(now.depth_m, 1) });
}

/** The jumper, the rope and the bridge, what is seen and the figures, in the column beside the views. */
function BungeeControls({
  jump,
  onJump,
  shown,
  course,
  status,
}: {
  jump: Jump;
  onJump: (next: Jump) => void;
  shown: BungeeFigures;
  course: BungeeRun;
  status: string;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.bungee.play.${key}`);
  return (
    <>
      <SliderField
        label={p("jumper")}
        unit="kg"
        value={jump.jumper_kg}
        min={JUMPER_KG.lowest}
        max={JUMPER_KG.highest}
        step={1}
        digits={0}
        marks={[75]}
        hint={p("jumper_hint")}
        onChange={(v) => onJump({ ...jump, jumper_kg: clamp(v, JUMPER_KG.lowest, JUMPER_KG.highest) })}
      />
      <SliderField
        label={p("rope")}
        unit="m"
        value={jump.rope_m}
        min={ROPE_M.lowest}
        max={ROPE_M.highest}
        step={1}
        digits={0}
        marks={[20]}
        hint={p("rope_hint")}
        onChange={(v) => onJump({ ...jump, rope_m: clamp(v, ROPE_M.lowest, ROPE_M.highest) })}
      />
      <SliderField
        label={p("cords")}
        unit=""
        value={jump.cords}
        min={CORDS.lowest}
        max={CORDS.highest}
        step={1}
        digits={0}
        marks={[4]}
        hint={p("cords_hint")}
        onChange={(v) => onJump({ ...jump, cords: Math.round(clamp(v, CORDS.lowest, CORDS.highest)) })}
      />
      <SliderField
        label={p("height")}
        unit="m"
        value={jump.height_m}
        min={HEIGHT_M.lowest}
        max={HEIGHT_M.highest}
        step={1}
        digits={0}
        marks={[50, 220]}
        hint={p("height_hint")}
        onChange={(v) => onJump({ ...jump, height_m: clamp(v, HEIGHT_M.lowest, HEIGHT_M.highest) })}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {status}
      </p>
      <Figures
        tiles={[
          { key: "lowest", label: p("lowest_tile"), value: shown.head_m, digits: 1, unit: "m" },
          { key: "feet", label: p("feet_tile"), value: shown.lowest_m, digits: 1, unit: "m" },
          { key: "clear", label: p("clear_tile"), value: shown.head_clearance_m, digits: 1, unit: "m" },
          { key: "pull", label: p("pull_tile"), value: shown.pull_n / 1000, digits: 2, unit: "kN" },
          { key: "weights", label: p("weights_tile"), value: shown.pull_weights, digits: 2 },
          { key: "end", label: p("end_tile"), value: shown.end_g, digits: 3, unit: "g" },
          { key: "earlier", label: p("earlier_tile"), value: 1000 * shown.earlier_s, digits: 1, unit: "ms" },
          { key: "mass", label: p("mass_tile"), value: shown.rope_kg, digits: 1, unit: "kg" },
          { key: "rebound", label: p("rebound_tile"), value: course.rebound_m, digits: 1, unit: "m" },
          { key: "hang", label: p("hang_tile"), value: shown.hang_m, digits: 1, unit: "m" },
        ]}
      />
    </>
  );
}

/** Whether the rope's mass counts, and the clock's speed, above the views. */
function BungeeChoices({
  jump,
  onJump,
  speed,
  onSpeed,
}: {
  jump: Jump;
  onJump: (next: Jump) => void;
  speed: Speed;
  onSpeed: (s: Speed) => void;
}) {
  const { t } = useTranslation();
  return (
    <div className="flex flex-wrap items-end gap-3">
      <ToggleGroup
        label={t("experiments.bungee.play.mass")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={jump.rope_mass ? "on" : "off"}
        onChange={(v: string) => onJump({ ...jump, rope_mass: v === "on" })}
        options={[
          { value: "on", label: t("experiments.bungee.play.mass_on") },
          { value: "off", label: t("experiments.bungee.play.mass_off") },
        ]}
      />
      <SpeedToggle speeds={SPEEDS} value={speed} onChange={onSpeed} />
    </div>
  );
}

function BungeePlay({
  jump,
  onJump,
  preview = false,
  paused = false,
}: { jump: Jump; onJump?: (next: Jump) => void } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [clock, setClock] = useState(0);
  const [speed, setSpeed] = useState<Speed>(1);
  const shown = figures(jump);
  const course = useMemo(() => run(jump), [jump]);

  useFrameLoop(running, (dt) => {
    if (preview) {
      setClock((c) => (c + dt) % PREVIEW_LOOP_S);
      return;
    }
    // The clock stops at the run's end, the jumper hanging still.
    const next = clock + dt * speed;
    setClock(Math.min(next, RUN_S));
    if (next >= RUN_S) setRunning(false);
  });

  // A check case's "Set it up": its jump, let go afresh.
  useCheckSetting("bungee", (setting) => {
    if (preview || !onJump) return false;
    onJump(setupFrom(jump, setting));
    setClock(0);
    setRunning(true);
    return true;
  });

  const now = moment(course, clock);
  const scene = <SceneView jump={jump} course={course} now={now} clock={clock} />;
  if (preview || !onJump) return scene;

  const p = (key: string) => t(`experiments.bungee.play.${key}`);
  const say: Say = (key, o) => t(`experiments.bungee.play.status.${key}`, o);
  /** Jump again where the run has ended. */
  const go = (on: boolean) => {
    if (on && clock >= RUN_S) setClock(0);
    setRunning(on);
  };
  /** Any change puts the jumper back on the bridge. */
  const change = (next: Jump) => {
    onJump(next);
    setClock(0);
    setRunning(false);
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={go} started={clock > 0} />
          <RestartButton onClick={() => setClock(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <BungeeChoices jump={jump} onJump={change} speed={speed} onSpeed={setSpeed} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <BungeeControls
            jump={jump}
            onJump={change}
            shown={shown}
            course={course}
            status={statusOf(say, jump, shown, course, now, clock, locale)}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
