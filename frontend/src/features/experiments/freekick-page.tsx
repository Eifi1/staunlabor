import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { FreekickRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/freekick";
import { ExhibitFrame } from "./exhibit-frame";
import { FreekickComputed, FreekickModel, FreekickTrick } from "./freekick-sections";
import { DragChart, KickView } from "./freekick-views";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  DIRECTION_DEG,
  DISTANCE_M,
  ELEVATION_DEG,
  figures,
  fly,
  GOAL_HALF_M,
  GOAL_HIGH_M,
  PLAYERS,
  SPEED_M_S,
  SPIN_REV_S,
  type Flight,
  type Kick,
  type KickFigures,
  type Moment,
  type Outcome,
} from "./simulate/freekick";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How long the ball is shown where it ended before the same kick starts again, seconds. */
const REST_S = 2;
/** The slider's speed is in km/h, the engine's in m/s. */
const KMH = 3.6;
/** The way over the wall: steeper, and nearly straight at the goal. */
const OVER = { direction_deg: 6, elevation_deg: 19 };

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/**
 * The free kick round the wall (`experiments.freekick`): one kick in real time, from above and over the kicker's
 * shoulder, beside the same kick without spin, from the browser port (`simulate/freekick.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function FreekickPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.freekick as FreekickRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="freekick"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.freekick.at.wall")}</p>
          <p>{t("experiments.freekick.at.way")}</p>
          <p>{t("experiments.freekick.at.you")}</p>
        </>
      }
      whatHappens={<FreekickModel />}
      computed={<FreekickComputed />}
      sweetSpot={<FreekickTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <FreekickPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The page's kick again and again, for the overview. */
export function FreekickPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.freekick as FreekickRequest | undefined;
  return start ? <FreekickPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** The three kicks to compare: round the wall, over it, and the one set now without its spin. */
function FreekickChoices({ start, onChange }: { start: Kick; onChange: (next: Partial<Kick>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.freekick.play.${key}`);
  return (
    <div className="flex flex-wrap gap-2">
      <Button variant="secondary" size="sm" onClick={() => onChange(start)}>
        {p("round")}
      </Button>
      <Button variant="secondary" size="sm" onClick={() => onChange({ ...start, ...OVER })}>
        {p("over")}
      </Button>
      <Button variant="secondary" size="sm" onClick={() => onChange({ spin_rev_s: 0 })}>
        {p("no_spin")}
      </Button>
    </div>
  );
}

function FreekickSliders({ kick, onChange }: { kick: Kick; onChange: (next: Partial<Kick>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.freekick.play.${key}`);
  return (
    <>
      <SliderField
        label={p("spin")}
        unit="1/s"
        value={kick.spin_rev_s}
        min={SPIN_REV_S[0]}
        max={SPIN_REV_S[1]}
        step={0.5}
        digits={1}
        hint={p("spin_hint")}
        onChange={(v) => onChange({ spin_rev_s: clamp(v, SPIN_REV_S) })}
      />
      <SliderField
        label={p("direction")}
        unit="°"
        value={kick.direction_deg}
        min={DIRECTION_DEG[0]}
        max={DIRECTION_DEG[1]}
        step={0.5}
        digits={1}
        hint={p("direction_hint")}
        onChange={(v) => onChange({ direction_deg: clamp(v, DIRECTION_DEG) })}
      />
      <SliderField
        label={p("elevation")}
        unit="°"
        value={kick.elevation_deg}
        min={ELEVATION_DEG[0]}
        max={ELEVATION_DEG[1]}
        step={0.5}
        digits={1}
        hint={p("elevation_hint")}
        onChange={(v) => onChange({ elevation_deg: clamp(v, ELEVATION_DEG) })}
      />
      <SliderField
        label={p("speed")}
        unit="km/h"
        value={kick.speed_m_s * KMH}
        min={SPEED_M_S[0] * KMH}
        max={SPEED_M_S[1] * KMH}
        step={1}
        digits={0}
        onChange={(v) => onChange({ speed_m_s: clamp(v / KMH, SPEED_M_S) })}
      />
      <SliderField
        label={p("distance")}
        unit="m"
        value={kick.distance_m}
        min={DISTANCE_M[0]}
        max={DISTANCE_M[1]}
        step={0.1}
        digits={1}
        onChange={(v) => onChange({ distance_m: clamp(v, DISTANCE_M) })}
      />
      <SliderField
        label={p("players")}
        unit=""
        value={kick.players}
        min={PLAYERS[0]}
        max={PLAYERS[1]}
        step={1}
        digits={0}
        hint={p("players_hint")}
        onChange={(v) => onChange({ players: Math.round(clamp(v, PLAYERS)) })}
      />
    </>
  );
}

/** Which of the status lines tells this kick's end. */
function endingOf(shown: KickFigures): string {
  if (shown.outcome === "goal") {
    if (shown.gap_m === null) return "goal_free";
    return shown.gap_m < 0 ? "goal_over" : "goal_beside";
  }
  if (shown.outcome === "wide") return shown.end_x_m < 0 ? "wide_left" : "wide_right";
  return shown.outcome;
}

/** How far a kick misses, m: beside the post, above the bar or before the line. */
function missedBy(outcome: Outcome, shown: KickFigures, kick: Kick): number {
  if (outcome === "short") return kick.distance_m - shown.end_y_m;
  return outcome === "over" ? shown.end_z_m - GOAL_HIGH_M : Math.abs(shown.end_x_m) - GOAL_HALF_M;
}

/** What the reader is told: where the ball ends, and what its spin did. */
function useStatus(kick: Kick, shown: KickFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const s = (key: string, o?: Record<string, string>) => t(`experiments.freekick.play.status.${key}`, o);
  const end = s(endingOf(shown), {
    gap: n(100 * (shown.gap_m ?? 0), 0),
    t: n(shown.end_s, 1),
    m: n(missedBy(shown.outcome, shown, kick), 1),
  });
  if (kick.spin_rev_s === 0) return `${end} ${s("still")}`;
  if (shown.bend_m === null || shown.outcome === "wall") return end;
  return `${end} ${s(shown.bend_m > 0 ? "bent_left" : "bent_right", { m: n(Math.abs(shown.bend_m), 1) })}`;
}

function FreekickTiles({ kick, shown }: { kick: Kick; shown: KickFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.freekick.play.${key}`);
  const beside = shown.gap_m !== null && shown.gap_m >= 0;
  const bend = kick.spin_rev_s === 0 ? 0 : shown.bend_m;
  return (
    <Figures
      tiles={[
        {
          key: "bend",
          label: p("bend_tile"),
          value: bend === null ? null : Math.abs(bend),
          digits: 1,
          unit: "m",
          note: bend === null ? p("bend_none") : p("bend_note"),
        },
        {
          key: "gap",
          label: p("gap_tile"),
          value: beside && shown.gap_m !== null ? 100 * shown.gap_m : null,
          digits: 0,
          unit: "cm",
          note: beside ? undefined : p("gap_none"),
        },
        { key: "lift", label: p("lift_tile"), value: shown.lift_n, digits: 1, unit: "N", note: p("lift_note") },
        { key: "circle", label: p("circle_tile"), value: shown.circle_m, digits: 0, unit: "m" },
        { key: "end", label: p("end_tile"), value: shown.end_m_s * KMH, digits: 0, unit: "km/h", note: p("end_note") },
        { key: "drag", label: p("drag_tile"), value: shown.drag_coefficient, digits: 2, note: p("start_note") },
      ]}
    />
  );
}

/** A way as far as it is seen: to the wall, if the ball ends there. */
function seenOf(flight: Flight, outcome: Outcome): Moment[] {
  const { wall, moments } = flight;
  return outcome === "wall" && wall !== null ? [...moments.filter((m) => m.t_s < wall.t_s), wall] : moments;
}

function FreekickPlay({ start, preview = false, paused = false }: { start: Kick } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [kick, setKick] = useState<Kick>(start);
  const drawn = useMemo(() => {
    const [flight, plain] = [fly(kick, kick.spin_rev_s), fly(kick, 0)];
    const shown = figures(kick, flight, plain);
    return { kick, shown, way: seenOf(flight, shown.outcome), plain: seenOf(plain, shown.plain_outcome) };
  }, [kick]);
  const { shown } = drawn;
  const status = useStatus(kick, shown);
  // Past the end the kick stands complete: so it starts as a still preview, and for a reader who asked for reduced
  // motion.
  const [clock, setClock] = useState(() => (preview || !startsRunning() ? Infinity : 0));

  useFrameLoop(running, (dt) => setClock((was) => (was >= shown.end_s + REST_S ? 0 : was + dt)));

  /** A new kick is seen from the foot on; while nothing runs, it stands complete. */
  const change = (next: Partial<Kick>) => {
    setKick({ ...kick, ...next });
    setClock(running ? 0 : Infinity);
  };

  // A check case's "Set it up": its kick.
  useCheckSetting("freekick", (setting) => {
    if (preview) return false;
    const n = (key: keyof Kick) => settingNumber(setting, key, kick[key]);
    change({
      speed_m_s: n("speed_m_s"),
      spin_rev_s: n("spin_rev_s"),
      direction_deg: n("direction_deg"),
      elevation_deg: n("elevation_deg"),
      distance_m: n("distance_m"),
      players: Math.round(n("players")),
    });
    return true;
  });

  const scene = <KickView drawn={drawn} now={clock} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.freekick.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} />
          <RestartButton onClick={() => setClock(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <FreekickChoices start={start} onChange={change} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <DragChart kick={kick} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.freekick.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <FreekickSliders kick={kick} onChange={change} />
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <FreekickTiles kick={kick} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
