import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { FallingappleRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/fallingapple";
import { ExhibitFrame } from "./exhibit-frame";
import { FallingappleComputed, FallingappleModel, FallingappleTrick } from "./fallingapple-sections";
import { AppleView, SceneView } from "./fallingapple-views";
import { startsRunning, useRunning } from "./play";
import { RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { AIRS, APPLES, figures, HAND_M, moment, shot, type Shot, type Throw } from "./simulate/fallingapple";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

type Speed = 0.1 | 0.25 | 1;
const SPEEDS: readonly Speed[] = [0.1, 0.25, 1];
const KMH = 3.6;

/** The sliders in the order they stand in, in the unit shown: by how many of it the engine's unit has. */
const SLIDERS = [
  { key: "above_m", unit: "m", lowest: -1, highest: 6, by: 1, step: 0.05, digits: 2 },
  { key: "speed_m_s", unit: "km/h", lowest: 18, highest: 108, by: KMH, step: 1, digits: 0 },
  { key: "late_s", unit: "s", lowest: 0, highest: 0.5, by: 1, step: 0.01, digits: 2 },
  { key: "apart_m", unit: "m", lowest: 4, highest: 20, by: 1, step: 0.5, digits: 1 },
  { key: "up_m", unit: "m", lowest: 1, highest: 8, by: 1, step: 0.5, digits: 1 },
] as const;

/** The preview: at a quarter of real time, then the hit stands for so long, s of the throw's time. */
const PREVIEW = { speed: 0.25, rest: 0.35 } as const;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The throw a check case asks for, over the reader's. */
function setupFrom(thrown: Throw, setting: CheckSetting): Throw {
  const n = (key: Exclude<keyof Throw, "apple" | "air">) => settingNumber(setting, key, thrown[key]);
  return {
    apart_m: n("apart_m"),
    up_m: n("up_m"),
    speed_m_s: n("speed_m_s"),
    above_m: n("above_m"),
    apple: APPLES.find((apple) => apple === setting.apple) ?? "falls",
    late_s: n("late_s"),
    air: AIRS.find((air) => air === setting.air) ?? "without",
  };
}

/** The sentence's key before the throw: what the apple will do. */
function readyKey(thrown: Throw): string {
  if (thrown.apple === "stays") return "ready_stays";
  return thrown.late_s > 0 ? "ready_late" : "ready_falls";
}

/** The sentence's key once the throw is over. */
function endKey({ hit, gap_m }: Shot): string {
  if (hit) return "hit";
  if (gap_m === null) return "short";
  return gap_m < 0 ? "under" : "over";
}

/** What is happening: before the throw, on the way and at its end. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  thrown: Throw,
  thrownShot: Shot,
  clock: number | null,
  locale: string,
): string {
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const say = (key: string, values: Record<string, string> = {}) =>
    t(`experiments.fallingapple.play.status.${key}`, values);
  if (clock === null) return say(readyKey(thrown), { late: n(thrown.late_s, 2) });
  const now = moment(thrown, thrownShot.path, Math.min(clock, thrownShot.end_s));
  if (clock >= thrownShot.end_s) {
    return say(endKey(thrownShot), {
      t: n(thrownShot.end_s, 2),
      high: n(now.apple_m + HAND_M, 1),
      gap: n(Math.abs(thrownShot.gap_m ?? 0), 2),
    });
  }
  const values = { t: n(clock, 2), ball: n(now.under_m, 2), apple: n(now.fallen_m, 2) };
  return say(thrown.apple === "stays" || clock < thrown.late_s ? "hanging" : "falling", values);
}

/**
 * The falling apple (`experiments.fallingapple`): the reader aims a ball at an apple that lets go of its branch as the ball leaves the hand; from
 * the browser port (`simulate/fallingapple.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function FallingapplePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.fallingapple as FallingappleRequest | undefined) ?? null;
  const [chosen, setThrown] = useState<Throw | null>(null);
  const thrown = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="fallingapple"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.fallingapple.at.apple")}</p>
          <p>{t("experiments.fallingapple.at.act")}</p>
          <p>{t("experiments.fallingapple.at.known")}</p>
        </>
      }
      whatHappens={<FallingappleModel />}
      computed={<FallingappleComputed />}
      sweetSpot={<FallingappleTrick thrown={start} />}
    >
      {defaults.isPending || !thrown ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <FallingapplePlay thrown={thrown} onThrown={setThrown} />
      )}
    </ExhibitFrame>
  );
}

/** The page's throw, again and again, in slow motion, for the overview. */
export function FallingapplePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.fallingapple as FallingappleRequest | undefined;
  if (!start) return <PreviewPending />;
  return <FallingapplePlay thrown={start} preview paused={paused} />;
}

/** The gap as the tile shows it: nought up to the rounding is nought, not a "−0.00". */
const tidy = (gap: number | null) => (gap !== null && Math.abs(gap) < 0.005 ? 0 : gap);

/** What is seen, the sliders and the figures, in the column beside the views. */
function FallingappleControls({
  thrown,
  onThrown,
  thrownShot,
  clock,
}: {
  thrown: Throw;
  onThrown: (next: Throw) => void;
  thrownShot: Shot;
  clock: number | null;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.fallingapple.play.${key}`);
  const { least_m_s: least, still_above_m: above } = figures(thrown);
  const tile = (key: string, value: number | null, digits: number, unit: string) => ({
    key,
    label: p(key),
    value,
    digits,
    unit,
  });
  return (
    <>
      <StatusLine
        className="min-h-[3lh] text-sm font-medium text-primary"
        widest={[0, 0.9999].map((share) => statusOf(t, thrown, thrownShot, share * thrownShot.end_s, locale))}
      >
        {statusOf(t, thrown, thrownShot, clock, locale)}
      </StatusLine>
      {SLIDERS.map(({ key, unit, lowest, highest, by, step, digits }) => (
        <SliderField
          key={key}
          label={p(key)}
          hint={p(`${key}_hint`)}
          unit={unit}
          min={lowest}
          max={highest}
          step={step}
          digits={digits}
          value={by * thrown[key]}
          disabled={key === "late_s" && thrown.apple === "stays"}
          onChange={(v) => onThrown({ ...thrown, [key]: clamp(v, lowest, highest) / by })}
        />
      ))}
      <Figures
        tiles={[
          tile("pass", thrownShot.pass_s, 2, "s"),
          tile("gap", tidy(thrownShot.gap_m), 2, "m"),
          tile("least", KMH * least, 1, "km/h"),
          tile("still", above, 2, "m"),
        ]}
      />
    </>
  );
}

/** Whether the apple lets go, whether there is air, and how fast time runs. */
function FallingappleChoices({
  thrown,
  onThrown,
  speed,
  onSpeed,
}: {
  thrown: Throw;
  onThrown: (next: Throw) => void;
  speed: Speed;
  onSpeed: (next: Speed) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.fallingapple.play.${key}`);
  return (
    <div className={`${SIDE.top} flex flex-wrap items-end gap-3`}>
      <ToggleGroup
        label={p("apple")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={thrown.apple}
        onChange={(v: string) => onThrown({ ...thrown, apple: APPLES.find((apple) => apple === v) ?? thrown.apple })}
        options={APPLES.map((value) => ({ value, label: p(`apples.${value}`) }))}
      />
      <ToggleGroup
        label={p("air")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={thrown.air}
        onChange={(v: string) => onThrown({ ...thrown, air: AIRS.find((air) => air === v) ?? thrown.air })}
        options={AIRS.map((value) => ({ value, label: p(`airs.${value}`) }))}
      />
      <SpeedToggle speeds={SPEEDS} value={speed} onChange={onSpeed} />
    </div>
  );
}

function FallingapplePlay({
  thrown,
  onThrown,
  preview = false,
  paused = false,
}: { thrown: Throw; onThrown?: (next: Throw) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [clock, setClock] = useState<number | null>(preview ? 0 : null);
  const [speed, setSpeed] = useState<Speed>(0.25);
  const thrownShot = useMemo(() => shot(thrown), [thrown]);
  const end = thrownShot.end_s;

  useFrameLoop(running, (dt) => {
    if (preview) {
      setClock((c) => ((c ?? 0) + dt * PREVIEW.speed) % (end + PREVIEW.rest));
      return;
    }
    const next = (clock ?? 0) + dt * speed;
    if (next >= end) setRunning(false);
    setClock(Math.min(next, end));
  });

  /** From the hand; for a reader who asked for reduced motion, straight to the end. */
  const launch = () => {
    const moves = startsRunning();
    setClock(moves ? 0 : end);
    setRunning(moves);
  };
  const run = (next: boolean) => {
    if (next && (clock === null || clock >= end)) launch();
    else setRunning(next);
  };
  /** Another throw: not begun yet. */
  const change = (next: Throw) => {
    setRunning(false);
    setClock(null);
    onThrown?.(next);
  };

  // A check case's "Set it up": its throw.
  useCheckSetting("fallingapple", (setting) => {
    if (preview || !onThrown) return false;
    change(setupFrom(thrown, setting));
    return true;
  });

  const now = Math.min(clock ?? 0, end);
  const scene = <SceneView thrown={thrown} thrownShot={thrownShot} clock={now} />;
  if (preview || !onThrown) return scene;

  const p = (key: string) => t(`experiments.fallingapple.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button size="sm" onClick={launch}>
            {p("launch")}
          </Button>
          <RunPauseButton running={running} onRunningChange={run} started={clock !== null && clock < end} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <FallingappleChoices thrown={thrown} onThrown={change} speed={speed} onSpeed={setSpeed} />
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-md space-y-1">
            <AppleView thrown={thrown} thrownShot={thrownShot} clock={now} />
            <figcaption className="text-center text-caption text-muted">{p("caption_apple")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <FallingappleControls thrown={thrown} onThrown={change} thrownShot={thrownShot} clock={clock} />
        </div>
      </div>
    </WidgetCard>
  );
}
