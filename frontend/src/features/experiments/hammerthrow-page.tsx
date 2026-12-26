import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { HammerthrowRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/hammerthrow";
import { ExhibitFrame } from "./exhibit-frame";
import { HammerthrowComputed, HammerthrowModel, HammerthrowTrick } from "./hammerthrow-sections";
import { PullChart, SceneView } from "./hammerthrow-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { figures, type Hammer, type HammerFigures, type Throw } from "./simulate/hammerthrow";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The sliders' ends: the ball's speed as it is let go, m/s; the thrower, kg; the ball's circle, m; the angle, degrees. */
const RELEASE_MS = [15, 31] as const;
const THROWER_KG = [60, 150] as const;
const RADIUS_M = [1.4, 2] as const;
const ANGLE_DEG = [30, 50] as const;
const TURNS = [3, 4, 5] as const;
const SPEEDS = [1, 0.25, 0.1] as const;
const PREVIEW_SPEED = 0.25;

const clamp = (value: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, value));

/** The throw a check case asks for, over the reader's. */
function throwFrom(current: Throw, setting: CheckSetting): Throw {
  const n = (key: Exclude<keyof Throw, "hammer">) => settingNumber(setting, key, current[key]);
  return {
    hammer: setting.hammer === "women" || setting.hammer === "men" ? setting.hammer : current.hammer,
    thrower_kg: n("thrower_kg"),
    radius_m: n("radius_m"),
    release_ms: n("release_ms"),
    turns: Math.round(n("turns")),
    angle_deg: n("angle_deg"),
  };
}

/**
 * The thrower who leans back (`experiments.hammerthrow`): a hammer thrower and the ball circling their common axis, faster
 * with every turn, from the browser port (`simulate/hammerthrow.ts`, held to the engine by `simulate.test.ts`). No route:
 * the start comes with the defaults.
 */
export function HammerthrowPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.hammerthrow as HammerthrowRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="hammerthrow"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.hammerthrow.at.ring")}</p>
          <p>{t("experiments.hammerthrow.at.you")}</p>
          <p>{t("experiments.hammerthrow.at.real")}</p>
        </>
      }
      whatHappens={<HammerthrowModel />}
      computed={<HammerthrowComputed />}
      sweetSpot={<HammerthrowTrick thrown={start ?? null} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <HammerthrowPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The four turns at a quarter of their pace, over and over, for the overview. */
export function HammerthrowPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.hammerthrow as HammerthrowRequest | undefined;
  return start ? <HammerthrowPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: the first swings done, a moment in the turns, or the ball let go. */
function useStatus(thrown: Throw, shown: HammerFigures, turned: number): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (value: number, digits: number) => formatNumber(value, digits, locale);
  const key = turned === 0 ? "start" : turned >= thrown.turns ? "end" : "turning";
  return t(`experiments.hammerthrow.play.status.${key}`, {
    turned: n(turned, 1),
    speed: n(shown.speed_ms, 1),
    pull: n(shown.pull_n, 0),
    weights: n(shown.weights, 1),
    far: n(shown.range_m, 1),
  });
}

/** The hammer, the turns and the pace of the picture, above the views. */
function HammerthrowChoices({
  thrown,
  speed,
  onThrow,
  onSpeed,
}: {
  thrown: Throw;
  speed: (typeof SPEEDS)[number];
  onThrow: (next: Throw) => void;
  onSpeed: (next: (typeof SPEEDS)[number]) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.hammerthrow.play.${key}`);
  return (
    <>
      <ToggleGroup
        label={p("hammer")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={thrown.hammer}
        onChange={(hammer: Hammer) => onThrow({ ...thrown, hammer })}
        options={[
          { value: "men", label: p("hammers.men") },
          { value: "women", label: p("hammers.women") },
        ]}
      />
      <ToggleGroup
        label={p("turns")}
        labelPlacement="above"
        size="sm"
        value={String(thrown.turns)}
        onChange={(v: string) => onThrow({ ...thrown, turns: Number(v) })}
        options={TURNS.map((turns) => ({ value: String(turns), label: String(turns) }))}
      />
      <SpeedToggle speeds={SPEEDS} value={speed} onChange={onSpeed} />
    </>
  );
}

function HammerthrowSliders({ thrown, onThrow }: { thrown: Throw; onThrow: (next: Throw) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.hammerthrow.play.${key}`);
  return (
    <>
      <SliderField
        label={p("release")}
        unit="m/s"
        value={thrown.release_ms}
        min={RELEASE_MS[0]}
        max={RELEASE_MS[1]}
        step={0.1}
        digits={1}
        hint={p("release_hint")}
        onChange={(v) => onThrow({ ...thrown, release_ms: clamp(v, RELEASE_MS) })}
      />
      <SliderField
        label={p("mass")}
        unit="kg"
        value={thrown.thrower_kg}
        min={THROWER_KG[0]}
        max={THROWER_KG[1]}
        step={1}
        digits={0}
        hint={p("mass_hint")}
        onChange={(v) => onThrow({ ...thrown, thrower_kg: clamp(v, THROWER_KG) })}
      />
      <SliderField
        label={p("radius")}
        unit="m"
        value={thrown.radius_m}
        min={RADIUS_M[0]}
        max={RADIUS_M[1]}
        step={0.01}
        digits={2}
        hint={p("radius_hint")}
        onChange={(v) => onThrow({ ...thrown, radius_m: clamp(v, RADIUS_M) })}
      />
      <SliderField
        label={p("angle")}
        unit="°"
        value={thrown.angle_deg}
        min={ANGLE_DEG[0]}
        max={ANGLE_DEG[1]}
        step={1}
        digits={0}
        hint={p("angle_hint")}
        onChange={(v) => onThrow({ ...thrown, angle_deg: clamp(v, ANGLE_DEG) })}
      />
    </>
  );
}

function HammerthrowTiles({ shown }: { shown: HammerFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.hammerthrow.play.${key}`, o);
  return (
    <Figures
      tiles={[
        {
          key: "speed",
          label: p("speed_tile"),
          value: shown.speed_ms,
          digits: 1,
          unit: "m/s",
          note: p("speed_note", { kmh: formatNumber(shown.speed_ms * 3.6, 0, locale) }),
        },
        {
          key: "pull",
          label: p("pull_tile"),
          value: shown.pull_n,
          digits: 0,
          unit: "N",
          note: p("pull_note", { weights: formatNumber(shown.weights, 1, locale) }),
        },
        { key: "back", label: p("back_tile"), value: 100 * shown.back_m, digits: 1, unit: "cm" },
        { key: "centre", label: p("centre_tile"), value: shown.centre_ms, digits: 1, unit: "m/s" },
        { key: "stand", label: p("stand_tile"), value: shown.stand_deg, digits: 0, unit: "°" },
        { key: "turns", label: p("turns_tile"), value: shown.turns_s, digits: 1 },
        {
          key: "time",
          label: p("time_tile"),
          value: shown.time_s,
          digits: 2,
          unit: "s",
          note: p("time_note", { total: formatNumber(shown.total_s, 2, locale) }),
        },
        { key: "range", label: p("range_tile"), value: shown.range_m, digits: 1, unit: "m", note: p("range_note") },
      ]}
    />
  );
}

function HammerthrowPlay({ start, preview = false, paused = false }: { start: HammerthrowRequest } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [thrown, setThrown] = useState<Throw>(start);
  // The page opens on the moment of letting go, where every slider shows; Run starts from the first turn.
  const [turned, setTurned] = useState(preview ? 0 : start.turns);
  const [speed, setSpeed] = useState<(typeof SPEEDS)[number]>(0.25);
  const shown = useMemo(() => figures(thrown, turned), [thrown, turned]);
  const status = useStatus(thrown, shown, turned);
  const done = turned >= thrown.turns;

  useFrameLoop(running, (dt) => {
    const next = turned + shown.turns_s * dt * (preview ? PREVIEW_SPEED : speed);
    if (next < thrown.turns) setTurned(next);
    else if (preview) setTurned(0);
    else {
      setTurned(thrown.turns);
      setRunning(false);
    }
  });
  /** Another throw: at its end if the last one was, else at the same turn, as far as it has one. */
  const change = (next: Throw) => {
    setThrown(next);
    setTurned(done ? next.turns : Math.min(turned, next.turns));
  };
  const go = (on: boolean) => {
    if (on && done) setTurned(0);
    setRunning(on);
  };

  // A check case's "Set it up": its throw, at the moment of letting go.
  useCheckSetting("hammerthrow", (setting) => {
    if (preview) return false;
    const next = throwFrom(thrown, setting);
    setThrown(next);
    setTurned(next.turns);
    setRunning(false);
    return true;
  });

  const scene = <SceneView thrown={thrown} shown={shown} turned={turned} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.hammerthrow.${key}`);
  return (
    <WidgetCard
      title={p("play.title")}
      hint={p("play.hint")}
      actions={
        <>
          <RunPauseButton running={running} started={turned > 0 && !done} onRunningChange={go} />
          <RestartButton onClick={() => setTurned(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} space-y-4`}>
          <HammerthrowChoices thrown={thrown} speed={speed} onThrow={change} onSpeed={setSpeed} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("play.caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <PullChart thrown={thrown} shown={shown} turned={turned} />
            <figcaption className="text-center text-caption text-muted">{p("chart.caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          {/* The clock moves this one: it stands once the reader is in the field, or it would type over him. */}
          <div onFocus={() => setRunning(false)}>
            <SliderField
              label={p("play.turned")}
              unit=""
              value={turned}
              min={0}
              max={thrown.turns}
              step={0.05}
              digits={2}
              hint={p("play.turned_hint")}
              onChange={(v) => {
                setRunning(false);
                // The track's last step counts as the end, however the browser rounds it.
                setTurned(v > thrown.turns - 0.01 ? thrown.turns : Math.max(0, v));
              }}
            />
          </div>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <HammerthrowSliders thrown={thrown} onThrow={change} />
          <HammerthrowTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
