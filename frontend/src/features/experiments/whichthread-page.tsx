import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { WhichthreadRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/whichthread";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import { figures, type Pull, type Thread, type ThreadFigures } from "./simulate/whichthread";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";
import { WhichthreadComputed, WhichthreadModel, WhichthreadTrick } from "./whichthread-sections";
import { ForcesChart, SceneView } from "./whichthread-views";

/** The sliders' ends: the pull, s; the ball, g; a thread's length, cm. */
const PULL_S = [0.01, 3] as const;
const MASS_G = [50, 1200] as const;
const LENGTH_CM = [10, 100] as const;
const THREADS: readonly Thread[] = ["sewing", "fishing"];
/** The two buttons' pulls, s. */
const HANDS = [
  { key: "slow", pull_s: 1 },
  { key: "jerk", pull_s: 0.05 },
] as const;
/** However long the pull, the film of it takes this long, s; the preview then holds the torn thread for a while. */
const FILM_S = 3;
const HOLD_S = 1.5;

const clamp = (value: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, value));

/** A time's decimals: a jerk's in thousandths. */
const digitsOf = (seconds: number) => (seconds < 0.2 ? 3 : 2);

/** The pull a check case asks for, over the reader's. */
function pullFrom(current: Pull, setting: CheckSetting): Pull {
  const n = (key: "pull_s" | "mass_kg" | "length_m") => settingNumber(setting, key, current[key]);
  return {
    thread: THREADS.find((thread) => thread === setting.thread) ?? current.thread,
    pull_s: n("pull_s"),
    mass_kg: n("mass_kg"),
    length_m: n("length_m"),
  };
}

/**
 * Which thread snaps (`experiments.whichthread`): a ball between two equal threads and a pull that grows evenly at the lower one, from the
 * browser port (`simulate/whichthread.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function WhichthreadPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.whichthread as WhichthreadRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="whichthread"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.whichthread.at.ball")}</p>
          <p>{t("experiments.whichthread.at.you")}</p>
          <p>{t("experiments.whichthread.at.real")}</p>
        </>
      }
      whatHappens={<WhichthreadModel />}
      computed={<WhichthreadComputed />}
      sweetSpot={<WhichthreadTrick pull={start ?? null} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <WhichthreadPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** A jerk and a slow pull in turn, each until a thread snaps, for the overview. */
export function WhichthreadPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.whichthread as WhichthreadRequest | undefined;
  return start ? <WhichthreadFilm start={start} paused={paused} /> : <PreviewPending />;
}

function WhichthreadFilm({ start, paused }: { start: Pull; paused: boolean }) {
  const { running } = useRunning({ preview: true, paused });
  const each = FILM_S + HOLD_S;
  // Begins with the jerk's torn thread, which is also the still picture.
  const [clock, setClock] = useState(FILM_S);
  useFrameLoop(running, (dt) => setClock((clock + dt) % (2 * each)));
  const slow = clock >= each;
  const pull = useMemo(() => ({ ...start, pull_s: HANDS[slow ? 0 : 1].pull_s }), [start, slow]);
  const share = Math.min(1, (clock - (slow ? each : 0)) / FILM_S);
  return <SceneView pull={pull} shown={figures(pull, share)} snapped={share === 1} />;
}

/** What the reader is told: before the pull, during it, and which thread has snapped. */
function useStatus(shown: ThreadFigures, at: number): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (value: number) => formatNumber(value, 1, locale);
  const again = shown.breaks === "lower" && shown.break_s > shown.border_s;
  const key = at === 0 ? "start" : at < 1 ? "pulling" : again ? "again" : shown.breaks;
  return t(`experiments.whichthread.play.status.${key}`, {
    time: formatNumber(shown.time_s, digitsOf(shown.break_s), locale),
    upper: n(shown.upper_n),
    lower: n(shown.lower_n),
    weight: n(shown.weight_n),
    holds: formatNumber(shown.strength_n, 0, locale),
  });
}

function WhichthreadSliders({ pull, onPull }: { pull: Pull; onPull: (next: Pull) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.whichthread.play.${key}`);
  return (
    <>
      <SliderField
        label={p("pull")}
        unit="s"
        value={pull.pull_s}
        min={PULL_S[0]}
        max={PULL_S[1]}
        step={0.001}
        digits={3}
        log
        hint={p("pull_hint")}
        onChange={(v) => onPull({ ...pull, pull_s: clamp(v, PULL_S) })}
      />
      <SliderField
        label={p("mass")}
        unit="g"
        value={1000 * pull.mass_kg}
        min={MASS_G[0]}
        max={MASS_G[1]}
        step={10}
        digits={0}
        hint={p("mass_hint")}
        onChange={(v) => onPull({ ...pull, mass_kg: clamp(v, MASS_G) / 1000 })}
      />
      <SliderField
        label={p("length")}
        unit="cm"
        value={100 * pull.length_m}
        min={LENGTH_CM[0]}
        max={LENGTH_CM[1]}
        step={5}
        digits={0}
        hint={p("length_hint")}
        onChange={(v) => onPull({ ...pull, length_m: clamp(v, LENGTH_CM) / 100 })}
      />
      <ToggleGroup
        label={p("thread")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={pull.thread}
        onChange={(v: Thread) => onPull({ ...pull, thread: v })}
        options={THREADS.map((name) => ({ value: name, label: p(`threads.${name}`) }))}
      />
    </>
  );
}

function WhichthreadTiles({ shown }: { shown: ThreadFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.whichthread.play.${key}`, o);
  const n = (value: number, digits: number) => formatNumber(value, digits, locale);
  const [again] = shown.windows_s;
  const slower = FILM_S / shown.break_s;
  return (
    <Figures
      title={p("tiles")}
      tiles={[
        {
          key: "border",
          label: p("border_tile"),
          value: shown.border_s,
          digits: 3,
          unit: "s",
          note: again
            ? p("border_again", { from: n(again[0], 3), to: n(again[1], 3), more: n(shown.windows_s.length, 0) })
            : p("border_note"),
        },
        { key: "swing", label: p("swing_tile"), value: shown.swing_s, digits: 2, unit: "s", note: p("swing_note") },
        { key: "snap", label: p("snap_tile"), value: shown.break_s, digits: digitsOf(shown.break_s), unit: "s" },
        { key: "upper", label: p("upper_tile"), value: shown.upper_break_n, digits: 1, unit: "N" },
        { key: "lower", label: p("lower_tile"), value: shown.lower_break_n, digits: 1, unit: "N" },
        { key: "ball", label: p("ball_tile"), value: 100 * shown.ball_m, digits: 1, unit: "cm" },
        { key: "film", label: p("film_tile"), value: slower, digits: slower < 10 ? 1 : 0, unit: "×" },
      ]}
    />
  );
}

function WhichthreadPlay({ start }: { start: Pull }) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ initially: false });
  const [pull, setPull] = useState<Pull>(start);
  // The page opens on the slow pull's end: the upper thread torn.
  const [at, setAt] = useState(1);
  const shown = useMemo(() => figures(pull, at), [pull, at]);
  const status = useStatus(shown, at);
  const done = at >= 1;

  useFrameLoop(running, (dt) => {
    const next = at + dt / FILM_S;
    setAt(Math.min(1, next));
    if (next >= 1) setRunning(false);
  });
  const go = (on: boolean) => {
    if (on && done) setAt(0);
    setRunning(on);
  };

  // A check case's "Set it up": its pull, at the moment a thread snaps.
  useCheckSetting("whichthread", (setting) => {
    setPull(pullFrom(pull, setting));
    setAt(1);
    setRunning(false);
    return true;
  });

  const p = (key: string) => t(`experiments.whichthread.${key}`);
  return (
    <WidgetCard
      title={p("play.title")}
      hint={p("play.hint")}
      actions={
        <>
          <RunPauseButton running={running} started={at > 0 && !done} onRunningChange={go} />
          <RestartButton onClick={() => setAt(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} flex flex-wrap gap-2`}>
          {HANDS.map(({ key, pull_s }) => (
            <Button
              key={key}
              variant="secondary"
              size="sm"
              onClick={() => {
                setPull({ ...pull, pull_s });
                setAt(0);
                setRunning(true);
              }}
            >
              {p(`play.hands.${key}`)}
            </Button>
          ))}
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <SceneView pull={pull} shown={shown} snapped={done} />
            <figcaption className="text-center text-caption text-muted">{p("play.caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <ForcesChart pull={pull} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("chart.caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          {/* The clock moves this one: it stands once the reader is in the field, or it would type over him. */}
          <div onFocus={() => setRunning(false)}>
            <SliderField
              label={p("play.at")}
              unit="%"
              value={100 * at}
              min={0}
              max={100}
              step={1}
              digits={0}
              hint={p("play.at_hint")}
              onChange={(v) => {
                setRunning(false);
                // The track's last step counts as the end, however the browser rounds it.
                setAt(v > 99.5 ? 1 : Math.max(0, v / 100));
              }}
            />
          </div>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <WhichthreadSliders pull={pull} onPull={setPull} />
          <WhichthreadTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
