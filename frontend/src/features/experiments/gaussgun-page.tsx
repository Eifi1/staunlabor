import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { GaussgunRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/gaussgun";
import { ExhibitFrame } from "./exhibit-frame";
import { GaussgunComputed, GaussgunModel, GaussgunTrick } from "./gaussgun-sections";
import { RowView, StagesChart, type Moment } from "./gaussgun-views";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  figures,
  film,
  MOST_BALLS,
  PUSH_M_S,
  type Film,
  type GaussgunFigures,
  type Middle,
  type Point,
  type Setup,
} from "./simulate/gaussgun";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The film runs ten times as slow as the shot, and follows the last ball for this long at most, in the shot's own seconds. */
const SLOWER = 10;
const AWAY_S = 0.6;
/** How long the preview rests before it loads again, in the shot's own seconds. */
const PREVIEW_REST_S = 0.12;

const clamp = (value: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, value));

/**
 * One ball in, a much faster one out (`experiments.gaussgun`): the reader lets a steel ball roll against a magnet with steel balls
 * behind it, then another against the row as the first one left it, and sets it back by hand; from the browser port
 * (`simulate/gaussgun.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function GaussgunPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.gaussgun as GaussgunRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="gaussgun"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.gaussgun.at.rail")}</p>
          <p>{t("experiments.gaussgun.at.you")}</p>
        </>
      }
      whatHappens={<GaussgunModel />}
      computed={<GaussgunComputed />}
      sweetSpot={<GaussgunTrick start={start ?? null} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <GaussgunPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The same shot again and again, for the overview. */
export function GaussgunPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.gaussgun as GaussgunRequest | undefined;
  return start ? <GaussgunPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** The point of a way at a moment, between its two neighbours; its last one afterwards. */
function pointAt(points: readonly Point[], time: number): Point {
  const next = points.findIndex(([at]) => at > time);
  if (next < 0) return points[points.length - 1];
  if (next === 0) return points[0];
  const [before, after] = [points[next - 1], points[next]];
  const share = (time - before[0]) / (after[0] - before[0]);
  return [time, before[1] + share * (after[1] - before[1]), before[2] + share * (after[2] - before[2])];
}

/** When the blow falls and when the film ends, in the shot's own seconds. */
function timesOf({ coming, leaving }: Film): { blow: number; end: number } {
  const blow = coming[coming.length - 1][0];
  return { blow, end: blow + (leaving.length > 0 ? Math.min(AWAY_S, leaving[leaving.length - 1][0]) : 0) };
}

function momentOf(shot: Film, time: number): Moment {
  const { blow } = timesOf(shot);
  if (time < blow) {
    const [, gap_m, speed_m_s] = pointAt(shot.coming, time);
    return { struck: false, gap_m, speed_m_s };
  }
  if (shot.leaving.length === 0) return { struck: true, gap_m: 0, speed_m_s: null };
  const [, gap_m, speed_m_s] = pointAt(shot.leaving, time - blow);
  return { struck: true, gap_m, speed_m_s };
}

/** The row a shot leaves behind: with a magnet in it the first ball sticks in front, and the last one is gone if it flew. */
function after(setup: Setup, shown: GaussgunFigures): Setup {
  if (setup.middle === "steel") return setup;
  return { ...setup, front: setup.front + 1, behind: setup.behind - (shown.fires ? 1 : 0) };
}

const fits = (setup: Setup) => setup.front + setup.behind <= MOST_BALLS;

type Phase = "ready" | "rolls" | "done";

/** What the reader is told: that the ball waits or rolls, then what became of the last one. */
function useStatus(setup: Setup, shown: GaussgunFigures, phase: Phase): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values: Record<string, string> = {}) => t(`experiments.gaussgun.play.status.${key}`, values);
  const n = (value: number, digits: number) => formatNumber(value, digits, locale);
  if (phase === "ready") return s("ready", { front: n(setup.front, 0), behind: n(setup.behind, 0) });
  if (phase === "rolls") return s(setup.middle === "steel" ? "rolls_steel" : "rolls");
  if (!shown.fires) {
    // One digit, or as many more as it takes to tell the two apart.
    const digits = n(shown.passed_mj, 1) === n(shown.leave_mj, 1) ? 4 : 1;
    const held = s("held", { passed: n(shown.passed_mj, digits), leave: n(shown.leave_mj, digits) });
    return fits(after(setup, shown)) ? held : `${held} ${s("full")}`;
  }
  const values = { exit: n(shown.exit_m_s, 2), push: n(setup.push_m_s, 2), times: n(shown.times, 1) };
  if (values.exit === values.push) return s("same", values);
  if (shown.times < 1) return s("slower", values);
  return s(values.times === n(1, 1) ? "faster" : "times", values);
}

function GaussgunTiles({ setup, shown }: { setup: Setup; shown: GaussgunFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.gaussgun.play.${key}`);
  const magnet = setup.middle === "magnet";
  return (
    <Figures
      title={p("tiles")}
      tiles={[
        { key: "impact", label: p("impact_tile"), value: shown.impact_m_s, digits: 2, unit: "m/s" },
        { key: "exit", label: p("exit_tile"), value: shown.fires ? shown.exit_m_s : null, digits: 2, unit: "m/s" },
        { key: "pull", label: p("pull_tile"), value: shown.pull_n, digits: 1, unit: "N" },
        { key: "pulled", label: p("pulled_tile"), value: shown.pulled_mj, digits: 1, unit: "mJ" },
        { key: "share", label: p("share_tile"), value: 100 * shown.share, digits: 0, unit: "%" },
        { key: "lost", label: p("lost_tile"), value: shown.lost_mj, digits: 1, unit: "mJ" },
        { key: "leave", label: p("leave_tile"), value: shown.leave_mj, digits: 1, unit: "mJ" },
        {
          key: "reset",
          label: p("reset_tile"),
          value: magnet ? shown.reset_mj : null,
          digits: 1,
          unit: "mJ",
          note: shown.reset_mj < 0 ? p("reset_note") : undefined,
        },
        { key: "settles", label: p("settles_tile"), value: shown.settles_m_s, digits: 2, unit: "m/s" },
      ]}
    />
  );
}

/** What lies in the middle, the row and the push. */
function GaussgunControls({
  row,
  onRow,
  onMiddle,
  onPush,
}: {
  row: Setup;
  onRow: (next: Setup) => void;
  onMiddle: (middle: Middle) => void;
  onPush: (push: number) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.gaussgun.play.${key}`);
  return (
    <>
      <ToggleGroup
        label={p("middle")}
        labelPlacement="above"
        size="sm"
        value={row.middle}
        onChange={onMiddle}
        options={[
          { value: "magnet", label: p("magnet") },
          { value: "steel", label: p("steel") },
        ]}
      />
      <SliderField
        label={p("behind")}
        unit=""
        value={row.behind}
        min={1}
        max={MOST_BALLS}
        step={1}
        digits={0}
        hint={p("behind_hint")}
        onChange={(v) => {
          const behind = Math.round(clamp(v, [1, MOST_BALLS]));
          onRow({ ...row, behind, front: Math.min(row.front, MOST_BALLS - behind) });
        }}
      />
      <SliderField
        label={p("front")}
        unit=""
        value={row.front}
        min={0}
        max={MOST_BALLS - 1}
        step={1}
        digits={0}
        hint={p("front_hint")}
        onChange={(v) => {
          const front = Math.round(clamp(v, [0, MOST_BALLS - 1]));
          onRow({ ...row, front, behind: Math.min(row.behind, MOST_BALLS - front) });
        }}
      />
      <SliderField
        label={p("push")}
        unit="m/s"
        value={row.push_m_s}
        min={PUSH_M_S[0]}
        max={PUSH_M_S[1]}
        step={0.05}
        digits={2}
        hint={p("push_hint")}
        onChange={(v) => onPush(clamp(v, PUSH_M_S))}
      />
    </>
  );
}

/** The row the reader loaded, the row this shot meets, and how far the shot has come, in its own seconds. */
interface Now {
  loaded: Setup;
  row: Setup;
  time: number;
}

function GaussgunPlay({ start, preview = false, paused = false }: { start: GaussgunRequest } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [now, setNow] = useState<Now>({ loaded: start, row: start, time: 0 });
  const { loaded, row, time } = now;
  const shown = useMemo(() => figures(row), [row]);
  const shot = useMemo(() => film(row), [row]);
  const { blow, end } = timesOf(shot);
  const phase: Phase = time >= end ? "done" : time > 0 || running ? "rolls" : "ready";
  const left = after(row, shown);
  // What became of the last ball is told from the blow on, not only once the film is over.
  const status = useStatus(row, shown, time >= blow ? "done" : phase);

  useFrameLoop(running, (dt) => {
    const next = time + dt / SLOWER;
    if (preview) setNow({ ...now, time: next > end + PREVIEW_REST_S ? 0 : next });
    else {
      setNow({ ...now, time: Math.min(next, end) });
      if (next >= end) setRunning(false);
    }
  });

  /** A ball against `against`; for a reader who asked for reduced motion the shot is over at once. */
  const send = (against: Setup) => {
    const moves = startsRunning();
    setNow({ loaded, row: against, time: moves ? 0 : timesOf(film(against)).end });
    setRunning(moves);
  };
  /** A row set down by hand: the next ball waits. */
  const load = (next: Setup) => {
    setRunning(false);
    setNow({ loaded: next, row: next, time: 0 });
  };
  /** Another push goes against the row as it stands, not against the one first loaded. */
  const push = (push_m_s: number) => {
    setRunning(false);
    const against = phase === "done" && fits(left) ? left : row;
    setNow({ loaded: { ...loaded, push_m_s }, row: { ...against, push_m_s }, time: 0 });
  };

  useCheckSetting("gaussgun", (setting) => {
    if (preview) return false;
    load({
      front: Math.round(settingNumber(setting, "front", row.front)),
      behind: Math.round(settingNumber(setting, "behind", row.behind)),
      push_m_s: settingNumber(setting, "push_m_s", row.push_m_s),
      middle: setting.middle === "steel" ? "steel" : "magnet",
    });
    return true;
  });

  const scene = <RowView setup={row} shown={shown} moment={momentOf(shot, time)} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.gaussgun.${key}`);
  const done = phase === "done";
  return (
    <WidgetCard
      title={p("play.title")}
      hint={p("play.hint")}
      actions={
        <>
          <Button
            size="sm"
            disabled={phase === "rolls" || (done && !fits(left))}
            onClick={() => send(done ? left : row)}
          >
            {p(done ? "play.next" : "play.send")}
          </Button>
          <RunPauseButton
            running={running}
            started={time > 0}
            disabled={phase !== "rolls"}
            onRunningChange={setRunning}
          />
          <RestartButton labels={{ restart: p("play.reset") }} onClick={() => load(loaded)} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("play.caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <StagesChart shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("stages.caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <GaussgunControls
            row={done && fits(left) ? left : row}
            onRow={load}
            onMiddle={(middle) => load({ ...loaded, middle })}
            onPush={push}
          />
          <GaussgunTiles setup={row} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
