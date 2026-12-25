import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { YoyoRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/yoyo";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { ANGLE_DEG, figures, GRIP, HUB_M, PULL_N, turningDeg, type Setup, type YoyoFigures } from "./simulate/yoyo";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";
import { YoyoComputed, YoyoModel, YoyoTrick } from "./yoyo-sections";
import { ReelView, WayChart } from "./yoyo-views";

/** The buttons' flat and steep pull, degrees. */
const FLAT = 20;
const STEEP = 80;
/** The longest a pull is shown, seconds: near the turning angle the reel creeps; and how long one that stays. */
const MOST_S = 8;
const STILL_S = 2;
/** The preview: a flat, a turning and a steep pull in turn, this long each, begun a moment after the first. */
const PREVIEW = { each: 2.8, from: 0.9 } as const;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** How long the pull is shown: until the reel has gone its 40 cm. */
const endOf = (shown: YoyoFigures) => Math.min(shown.reach_s ?? STILL_S, MOST_S);

/** The page's words, and a number in the reader's language. */
function useWords() {
  const { t } = useTranslation();
  const locale = useLocale();
  return {
    p: (key: string, o?: Record<string, string>) => t(`experiments.yoyo.play.${key}`, o),
    n: (value: number, digits: number) => formatNumber(value, digits, locale),
  };
}

/**
 * The reel pulled by its thread (`experiments.yoyo`): the reader sets the thread's angle, the hub, the
 * pull and the floor, and sees which way the reel rolls, from the browser port (`simulate/yoyo.ts`,
 * held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function YoyoPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.yoyo as YoyoRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="yoyo"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.yoyo.at.reel")}</p>
          <p>{t("experiments.yoyo.at.guess")}</p>
        </>
      }
      whatHappens={<YoyoModel />}
      computed={<YoyoComputed />}
      sweetSpot={<YoyoTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <YoyoPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The reel pulled flat, at the turning angle and steeply, again and again, for the overview. */
export function YoyoPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.yoyo as YoyoRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused = false }: { start: Setup } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState<number>(PREVIEW.from);
  useFrameLoop(running, (dt) => setClock((was) => was + dt));
  const angles = [FLAT, turningDeg(start.hub_m), STEEP];
  const setup = { ...start, angle_deg: angles[Math.floor(clock / PREVIEW.each) % angles.length] };
  const shown = figures(setup);
  return <ReelView setup={setup} shown={shown} seconds={Math.min(clock % PREVIEW.each, endOf(shown))} />;
}

/** What the reader is told: which way the reel goes, how long it takes, and whether its rims slip. */
function useStatus(setup: Setup, shown: YoyoFigures): string {
  const { p, n } = useWords();
  const goes = p(`status.${shown.way}`, { angle: n(setup.angle_deg, 1), s: n(shown.reach_s ?? 0, 1) });
  return shown.slips ? `${goes} ${p("status.slips", { pull: n(shown.slip_pull_n, 1) })}` : goes;
}

/** The thread's angle, the hub, the pull and the floor. */
function YoyoSliders({ setup, onChange }: { setup: Setup; onChange: (change: Partial<Setup>) => void }) {
  const { p } = useWords();
  return (
    <>
      <SliderField
        label={p("angle")}
        unit="°"
        value={setup.angle_deg}
        min={ANGLE_DEG[0]}
        max={ANGLE_DEG[1]}
        step={1}
        digits={1}
        hint={p("angle_hint")}
        onChange={(v) => onChange({ angle_deg: clamp(v, ANGLE_DEG) })}
      />
      <SliderField
        label={p("hub")}
        unit="cm"
        value={setup.hub_m * 100}
        min={HUB_M[0] * 100}
        max={HUB_M[1] * 100}
        step={0.5}
        digits={1}
        hint={p("hub_hint")}
        onChange={(v) => onChange({ hub_m: clamp(v / 100, HUB_M) })}
      />
      <SliderField
        label={p("pull")}
        unit="N"
        value={setup.pull_n}
        min={PULL_N[0]}
        max={PULL_N[1]}
        step={0.1}
        digits={1}
        hint={p("pull_hint")}
        onChange={(v) => onChange({ pull_n: clamp(v, PULL_N) })}
      />
      <SliderField
        label={p("grip")}
        unit=""
        value={setup.grip}
        min={GRIP[0]}
        max={GRIP[1]}
        step={0.05}
        digits={2}
        hint={p("grip_hint")}
        onChange={(v) => onChange({ grip: clamp(v, GRIP) })}
      />
    </>
  );
}

/** `pulled`: once the reel has been let go; before that no tile says which way it will go. */
function YoyoTiles({ shown, pulled }: { shown: YoyoFigures; pulled: boolean }) {
  const { p } = useWords();
  const still = pulled ? p("none_still") : undefined;
  return (
    <Figures
      tiles={[
        { key: "turning", label: p("turning_tile"), value: shown.turning_deg, digits: 1, unit: "°" },
        {
          key: "accel",
          label: p("accel_tile"),
          value: Math.abs(shown.accel_m_s2),
          digits: 2,
          unit: "m/s²",
          note: !pulled || shown.way === "still" ? undefined : p(`way_${shown.way}`),
        },
        {
          key: "end",
          label: p("end_tile"),
          value: shown.end_m_s,
          digits: 2,
          unit: "m/s",
          note: shown.end_m_s === null ? still : undefined,
        },
        {
          key: "per_pull",
          label: p("per_pull_tile"),
          value: shown.per_pull === null ? null : 10 * Math.abs(shown.per_pull),
          digits: 1,
          unit: "cm",
          note: shown.per_pull !== null ? undefined : shown.slips ? p("none_slips") : still,
        },
        { key: "slip", label: p("slip_tile"), value: shown.slip_pull_n, digits: 1, unit: "N" },
      ]}
    />
  );
}

function YoyoPlay({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const { p } = useWords();
  // The reel waits for the first pull, so that the reader can guess.
  const { running, setRunning } = useRunning({ initially: false });
  const [setup, setSetup] = useState<Setup>(start);
  const [seconds, setSeconds] = useState(0);
  const shown = figures(setup);
  const end = endOf(shown);
  const status = useStatus(setup, shown);

  useFrameLoop(running, (dt) => {
    const next = seconds + dt;
    setSeconds(Math.min(next, end));
    if (next >= end) setRunning(false);
  });

  /** Another pull begins with the reel back at its start; a moving one goes on. */
  const change = (next: Partial<Setup>) => {
    setSetup((was) => ({ ...was, ...next }));
    setSeconds(0);
  };

  /** Sets a pull up and lets the reel go; for a reader who asked for reduced motion it stands at its end at once. */
  const pull = (next: Setup) => {
    const moves = startsRunning();
    setSetup(next);
    setSeconds(moves ? 0 : endOf(figures(next)));
    setRunning(moves);
  };

  // A check case's "Set it up": its thread, hub, pull and floor, and the reel lets go.
  useCheckSetting("yoyo", (setting) => {
    pull({
      angle_deg: settingNumber(setting, "angle_deg", setup.angle_deg),
      hub_m: settingNumber(setting, "hub_m", setup.hub_m),
      pull_n: settingNumber(setting, "pull_n", setup.pull_n),
      grip: settingNumber(setting, "grip", setup.grip),
    });
    return true;
  });

  const run = (on: boolean) => {
    if (on && seconds >= end) setSeconds(0);
    setRunning(on);
  };
  const pulled = running || seconds > 0;
  const angles = { flat: FLAT, turning: shown.turning_deg, steep: STEEP };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={pulled} onRunningChange={run} />
          <RestartButton onClick={() => setSeconds(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} flex flex-wrap gap-2`}>
          {(["flat", "turning", "steep"] as const).map((key) => (
            <Button key={key} variant="secondary" size="sm" onClick={() => pull({ ...setup, angle_deg: angles[key] })}>
              {p(`pulls.${key}`)}
            </Button>
          ))}
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <ReelView setup={setup} shown={shown} seconds={seconds} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <WayChart setup={setup} shown={shown} pulled={pulled} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.yoyo.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <YoyoSliders setup={setup} onChange={change} />
          <p className="text-sm font-medium text-primary" role="status">
            {pulled ? status : p("status.guess")}
          </p>
          <YoyoTiles shown={shown} pulled={pulled} />
        </div>
      </div>
    </WidgetCard>
  );
}
