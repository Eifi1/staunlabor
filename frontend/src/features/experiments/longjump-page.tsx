import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { LongjumpRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/longjump";
import { ExhibitFrame } from "./exhibit-frame";
import { LongjumpComputed, LongjumpModel, LongjumpTrick } from "./longjump-sections";
import { AngleChart, JumpView } from "./longjump-views";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  ANGLE_DEG,
  ATHLETES,
  bestAngle,
  curve,
  figures,
  PACE,
  type AthleteName,
  type Best,
  type Jump,
  type JumpFigures,
} from "./simulate/longjump";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

const NAMES: readonly AthleteName[] = ["first", "second", "third"];
/** How long he is shown where he landed before he jumps again, seconds. */
const REST_S = 1.5;
/** Where in his flight a jumper stands who is not running: hanging, near the top. */
const STANDS_AT = 0.45;
/** Real time, and a quarter of it: a jump lasts under a second. */
const SPEEDS = [1, 0.25] as const;
type Speed = (typeof SPEEDS)[number];
/** The school's best angle, which one button sets. */
const SCHOOL_DEG = 45;
/** Less than this short of the best, metres, the page calls as good as the best. */
const NEAR_M = 0.05;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));
const tenth = (v: number) => Math.round(10 * v) / 10;

/**
 * Why nobody jumps at 45 degrees (`experiments.longjump`): a jump at the reader's angle with the speed a measured jumper
 * has there, and the same one with the speed held, from the browser port (`simulate/longjump.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function LongjumpPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.longjump as LongjumpRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="longjump"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.longjump.at.jump")}</p>
          <p>{t("experiments.longjump.at.you")}</p>
        </>
      }
      whatHappens={<LongjumpModel />}
      computed={<LongjumpComputed />}
      sweetSpot={<LongjumpTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <LongjumpPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The first jumper's best jump again and again, for the overview. */
export function LongjumpPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.longjump as LongjumpRequest | undefined;
  if (!start) return <PreviewPending />;
  const { angle_deg } = bestAngle(start.athlete, start.pace);
  return <LongjumpPlay start={{ ...start, angle_deg }} preview paused={paused} />;
}

/** Who jumps, the two angles worth trying, and how fast the jump is shown. */
function LongjumpChoices({
  jump,
  best,
  onChange,
  speed,
  onSpeed,
}: {
  jump: Jump;
  best: Best;
  onChange: (next: Partial<Jump>) => void;
  speed: Speed;
  onSpeed: (speed: Speed) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, values?: Record<string, string>) => t(`experiments.longjump.play.${key}`, values);
  return (
    <div className="space-y-3">
      <ToggleGroup
        label={p("athlete")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={jump.athlete}
        onChange={(athlete: AthleteName) => onChange({ athlete })}
        options={NAMES.map((name) => ({
          value: name,
          label: p(`athletes.${name}`, { m: formatNumber(ATHLETES[name].record_m, 2, locale) }),
        }))}
      />
      <div className="flex flex-wrap items-end gap-3">
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" size="sm" onClick={() => onChange({ angle_deg: best.angle_deg })}>
            {p("take_best")}
          </Button>
          <Button variant="secondary" size="sm" onClick={() => onChange({ angle_deg: SCHOOL_DEG })}>
            {p("take_school")}
          </Button>
        </div>
        <SpeedToggle speeds={SPEEDS} value={speed} onChange={onSpeed} />
      </div>
    </div>
  );
}

function LongjumpSliders({ jump, onChange }: { jump: Jump; onChange: (next: Partial<Jump>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.longjump.play.${key}`);
  return (
    <>
      <SliderField
        label={p("angle")}
        unit="°"
        value={jump.angle_deg}
        min={ANGLE_DEG[0]}
        max={ANGLE_DEG[1]}
        step={0.1}
        digits={1}
        hint={p("angle_hint")}
        onChange={(v) => onChange({ angle_deg: tenth(clamp(v, ANGLE_DEG)) })}
      />
      <SliderField
        label={p("pace")}
        unit="%"
        value={jump.pace}
        min={PACE[0]}
        max={PACE[1]}
        step={1}
        digits={0}
        hint={p("pace_hint")}
        onChange={(v) => onChange({ pace: Math.round(clamp(v, PACE)) })}
      />
    </>
  );
}

/** Which sentence holds: at his best angle, as good as there, too flat or too steep. */
function statusKind({ angle_deg }: Jump, { reach_m }: JumpFigures, best: Best): string {
  if (angle_deg === best.angle_deg) return "best";
  if (best.reach_m - reach_m < NEAR_M) return "near";
  return angle_deg < best.angle_deg ? "flat" : "steep";
}

/** The page's numbers for the reader's jump. */
function LongjumpTiles({ jump, shown, best }: { jump: Jump; shown: JumpFigures; best: Best }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, values?: Record<string, string>) => t(`experiments.longjump.play.${key}`, values);
  const say = (v: number, digits: number) => formatNumber(v, digits, locale);
  const man = ATHLETES[jump.athlete];
  const drop = shown.takeoff_height_m - shown.landing_height_m;
  return (
    <Figures
      tiles={[
        {
          key: "reach",
          label: p("reach"),
          value: shown.reach_m,
          digits: 2,
          unit: "m",
          note: p("reach_note", { m: say(shown.flight_m, 2) }),
        },
        {
          key: "best",
          label: p("best"),
          value: best.reach_m,
          digits: 2,
          unit: "m",
          note: p("at_deg", { deg: say(best.angle_deg, 1) }),
        },
        {
          key: "usual",
          label: p("usual"),
          value: man.usual_m,
          digits: 2,
          unit: "m",
          note: p("usual_note", { deg: say(man.usual_deg, 1) }),
        },
        { key: "speed", label: p("speed"), value: shown.speed_m_s, digits: 1, unit: "m/s" },
        { key: "ahead", label: p("ahead"), value: shown.ahead_m_s, digits: 1, unit: "m/s" },
        { key: "up", label: p("up"), value: shown.up_m_s, digits: 1, unit: "m/s" },
        { key: "rise", label: p("rise"), value: 100 * shown.rise_m, digits: 0, unit: "cm", note: p("rise_note") },
        { key: "drop", label: p("drop"), value: 100 * drop, digits: 0, unit: "cm", note: p("drop_note") },
        { key: "time", label: p("time"), value: shown.time_s, digits: 2, unit: "s" },
        {
          key: "held",
          label: p("held"),
          value: shown.held_m,
          digits: 2,
          unit: "m",
          note: p("held_note", { v: say(shown.held_speed_m_s, 1), cm: say(100 * shown.held_rise_m, 0) }),
        },
      ]}
    />
  );
}

function LongjumpPlay({ start, preview = false, paused = false }: { start: LongjumpRequest } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused });
  const [jump, setJump] = useState<Jump>(start);
  const [speed, setSpeed] = useState<Speed>(0.25);
  const { athlete, pace } = jump;
  const shown = useMemo(() => figures(jump), [jump]);
  const best = useMemo(() => bestAngle(athlete, pace), [athlete, pace]);
  const widest = useMemo(() => bestAngle(athlete, pace, true).reach_m, [athlete, pace]);
  const points = useMemo(() => curve(athlete, pace), [athlete, pace]);
  const bestJump = useMemo(() => figures({ athlete, pace, angle_deg: best.angle_deg }), [athlete, pace, best]);
  const lasts = shown.time_s;
  // Null while nothing has run: he then hangs near the top of his flight, as in a still preview and for a reader who
  // asked for reduced motion.
  const [clock, setClock] = useState<number | null>(() => ((preview ? paused : !startsRunning()) ? null : 0));
  const now = clock === null ? STANDS_AT * lasts : Math.min(clock, lasts);

  useFrameLoop(running, (dt) =>
    setClock((was) => {
      const from = was ?? STANDS_AT * lasts;
      return from >= lasts + REST_S * speed ? 0 : from + dt * speed;
    }),
  );

  /** A new jump is seen from the board on; while nothing runs, he hangs in his flight. */
  const change = (next: Partial<Jump>) => {
    setJump({ ...jump, ...next });
    setClock(running ? 0 : null);
  };

  // A check case's "Set it up": its jumper, angle and pace.
  useCheckSetting("longjump", (setting) => {
    if (preview) return false;
    change({
      athlete: NAMES.find((name) => name === setting.athlete) ?? athlete,
      angle_deg: settingNumber(setting, "angle_deg", jump.angle_deg),
      pace: settingNumber(setting, "pace", pace),
    });
    return true;
  });

  const scene = (
    <JumpView
      shown={shown}
      height={ATHLETES[athlete].height_m}
      angle={jump.angle_deg}
      best={best}
      widest={widest}
      now={now}
    />
  );
  if (preview) return scene;

  const p = (key: string) => t(`experiments.longjump.${key}`);
  const say = (v: number, digits: number) => formatNumber(v, digits, locale);
  return (
    <WidgetCard
      title={p("play.title")}
      hint={p("play.hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} />
          <RestartButton onClick={() => setClock(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <LongjumpChoices jump={jump} best={best} onChange={change} speed={speed} onSpeed={setSpeed} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("play.caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <AngleChart points={points} shown={shown} angle={jump.angle_deg} />
            <figcaption className="text-center text-caption text-muted">{p("chart.caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <LongjumpSliders jump={jump} onChange={change} />
          <p className="text-sm font-medium text-primary" role="status">
            {t(`experiments.longjump.play.status.${statusKind(jump, shown, best)}`, {
              m: say(shown.reach_m, 2),
              best: say(best.reach_m, 2),
              deg: say(best.angle_deg, 1),
              up: say(shown.up_m_s, 1),
              best_up: say(bestJump.up_m_s, 1),
              v: say(shown.speed_m_s, 1),
              best_v: say(bestJump.speed_m_s, 1),
            })}
          </p>
          <LongjumpTiles jump={jump} shown={shown} best={best} />
        </div>
      </div>
    </WidgetCard>
  );
}
