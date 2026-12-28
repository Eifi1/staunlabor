import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { OllieRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/ollie";
import { ExhibitFrame } from "./exhibit-frame";
import { OllieComputed, OllieModel, OllieTrick } from "./ollie-sections";
import { HeightsView, placed, RUN_UP_S, SceneView } from "./ollie-views";
import { startsRunning, useRunning } from "./play";
import { RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { figures, LEGS_M, type Ollie, type OllieFigures } from "./simulate/ollie";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

type Speed = 0.05 | 0.1 | 1;
const SPEEDS: readonly Speed[] = [0.05, 0.1, 1];

/** The sliders in the order they stand in, in the unit shown: by how many of it the engine's unit has. */
const SLIDERS = [
  { key: "tail_m_s", unit: "m/s", lowest: 1, highest: 4, by: 1, step: 0.1, digits: 1 },
  { key: "foot_n", unit: "N", lowest: 0, highest: 60, by: 1, step: 1, digits: 0 },
  { key: "foot_m", unit: "cm", lowest: 10, highest: 28, by: 100, step: 1, digits: 0 },
  { key: "grip", unit: "", lowest: 0, highest: 1.2, by: 1, step: 0.05, digits: 2 },
  { key: "jump_m", unit: "cm", lowest: 5, highest: 50, by: 100, step: 1, digits: 0 },
] as const;

/** The preview: at a twentieth of real time, the board down again standing for this long, s of the jump's time. */
const PREVIEW = { speed: 0.05, rest: 0.05 } as const;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The jump a check case asks for, over the reader's. */
function setupFrom(o: Ollie, setting: CheckSetting): Ollie {
  const n = (key: keyof Ollie) => settingNumber(setting, key, o[key]);
  return {
    tail_m_s: n("tail_m_s"),
    foot_n: n("foot_n"),
    foot_m: n("foot_m"),
    grip: n("grip"),
    jump_m: n("jump_m"),
  };
}

/** The sentence's key once the board is level: whether the rider is still in the air and his legs fit in between. */
function levelKey(shown: OllieFigures, level: number, legs: number): string {
  if (level >= shown.air_s) return "late";
  if (legs < LEGS_M[0]) return "tight";
  return legs > LEGS_M[1] ? "far" : "fits";
}

/** What is happening: before the strike, on the way up, level or down again. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  ollie: Ollie,
  shown: OllieFigures,
  clock: number | null,
  locale: string,
): string {
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const say = (key: string, values: Record<string, string> = {}) => t(`experiments.ollie.play.status.${key}`, values);
  if (clock === null) return say("ready");
  if (clock < 0) return say("popping");
  if (shown.level_s !== null && shown.level_m !== null && shown.legs_m !== null && clock >= shown.level_s) {
    // A board as high as the centre of mass leaves no room, not "−0 cm" of it.
    const legs = n(100 * Math.max(0, shown.legs_m), 0);
    const values = { t: n(shown.level_s, 2), height: n(100 * shown.level_m, 0), legs };
    return say(levelKey(shown, shown.level_s, shown.legs_m), values);
  }
  const values = { t: n(Math.min(clock, shown.down_s), 2), tilt: n(placed(ollie, clock).tilt_deg, 0) };
  const pressed = ollie.foot_n > 0;
  if (clock >= shown.down_s) return say(pressed ? "fell" : "untouched", values);
  return say(pressed ? "pressed" : "free", values);
}

/**
 * The board sticks to the feet (`experiments.ollie`): a skateboard is struck on the ground with its tail, flies up and is levelled by the
 * front foot, while its rider jumps; from the browser port (`simulate/ollie.ts`, held to the engine by `simulate.test.ts`). No route: the
 * start comes with the defaults.
 */
export function OlliePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.ollie as OllieRequest | undefined) ?? null;
  const [chosen, setOllie] = useState<Ollie | null>(null);
  const ollie = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="ollie"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.ollie.at.jump")}</p>
          <p>{t("experiments.ollie.at.act")}</p>
          <p>{t("experiments.ollie.at.history")}</p>
        </>
      }
      whatHappens={<OllieModel />}
      computed={<OllieComputed />}
      sweetSpot={<OllieTrick ollie={start} />}
    >
      {defaults.isPending || !ollie ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <OlliePlay ollie={ollie} onOllie={setOllie} />
      )}
    </ExhibitFrame>
  );
}

/** The jump again and again, in slow motion, for the overview. */
export function OlliePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.ollie as OllieRequest | undefined;
  if (!start) return <PreviewPending />;
  return <OlliePlay ollie={start} preview paused={paused} />;
}

/** What is seen, the sliders and the figures, in the column beside the views. */
function OllieControls({
  ollie,
  onOllie,
  shown,
  clock,
}: {
  ollie: Ollie;
  onOllie: (next: Ollie) => void;
  shown: OllieFigures;
  clock: number | null;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.ollie.play.${key}`);
  const cm = (m: number | null) => (m === null ? null : 100 * m);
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
        className="min-h-[4lh] text-sm font-medium text-primary"
        widest={[0, 0.9999].map((share) => statusOf(t, ollie, shown, share * (shown.level_s ?? shown.down_s), locale))}
      >
        {statusOf(t, ollie, shown, clock, locale)}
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
          value={by * ollie[key]}
          onChange={(v) => onOllie({ ...ollie, [key]: clamp(v, lowest, highest) / by })}
        />
      ))}
      <Figures
        tiles={[
          tile("blow", shown.impulse_ns, 1, "N·s"),
          tile("rise", shown.rise_m_s, 1, "m/s"),
          tile("turn", shown.turn_deg_s, 0, "°/s"),
          tile("level", shown.level_s, 2, "s"),
          tile("height", cm(shown.level_m), 0, "cm"),
          tile("bare", cm(figures({ ...ollie, grip: 0 }).level_m), 0, "cm"),
        ]}
      />
    </>
  );
}

function OlliePlay({
  ollie,
  onOllie,
  preview = false,
  paused = false,
}: { ollie: Ollie; onOllie?: (next: Ollie) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [clock, setClock] = useState<number | null>(preview ? -RUN_UP_S : null);
  const [speed, setSpeed] = useState<Speed>(0.05);
  const shown = figures(ollie);
  const end = shown.down_s;

  useFrameLoop(running, (dt) => {
    if (preview) {
      const next = (clock ?? -RUN_UP_S) + dt * PREVIEW.speed;
      setClock(next > end + PREVIEW.rest ? -RUN_UP_S : next);
      return;
    }
    const next = (clock ?? -RUN_UP_S) + dt * speed;
    if (next >= end) setRunning(false);
    setClock(Math.min(next, end));
  });

  /** From the run-up; for a reader who asked for reduced motion, straight to the moment the board is level. */
  const jump = () => {
    const moves = startsRunning();
    setClock(moves ? -RUN_UP_S : (shown.level_s ?? end));
    setRunning(moves);
  };
  const run = (next: boolean) => {
    if (next && (clock === null || clock >= end)) jump();
    else setRunning(next);
  };
  /** Another jump: not begun yet. */
  const change = (next: Ollie) => {
    setRunning(false);
    setClock(null);
    onOllie?.(next);
  };

  // A check case's "Set it up": its jump.
  useCheckSetting("ollie", (setting) => {
    if (preview || !onOllie) return false;
    change(setupFrom(ollie, setting));
    return true;
  });

  const now = Math.min(clock ?? -RUN_UP_S, end);
  const scene = <SceneView ollie={ollie} shown={shown} clock={now} />;
  if (preview || !onOllie) return scene;

  const p = (key: string) => t(`experiments.ollie.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button size="sm" onClick={jump}>
            {p("jump")}
          </Button>
          <RunPauseButton running={running} onRunningChange={run} started={clock !== null && clock < end} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.md}`}>
        <div className={`${SIDE.top} flex flex-wrap items-end gap-3`}>
          <SpeedToggle speeds={SPEEDS} value={speed} onChange={setSpeed} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-md`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-1">
            <HeightsView ollie={ollie} shown={shown} clock={now} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.ollie.heights.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <OllieControls ollie={ollie} onOllie={change} shown={shown} clock={clock} />
        </div>
      </div>
    </WidgetCard>
  );
}
