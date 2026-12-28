import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { ShotputRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/shotput";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { ShotputComputed, ShotputModel, ShotputTrick } from "./shotput-sections";
import { AngleChart, PutView } from "./shotput-views";
import {
  ANGLE_DEG,
  ATHLETES,
  bestAngle,
  COUNTS,
  curve,
  figures,
  FORCE_PCT,
  type AthleteName,
  type Best,
  type Counts,
  type Put,
  type PutFigures,
} from "./simulate/shotput";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

const NAMES = Object.keys(ATHLETES) as AthleteName[];
/** How long the shot lies where it came down before the next put, seconds. */
const REST_S = 1.2;
/** Where in its flight the shot stands while nothing runs. */
const STANDS_AT = 0.4;
/** Real time, and a quarter of it: the push lasts a quarter of a second. */
const SPEEDS = [1, 0.25] as const;
type Speed = (typeof SPEEDS)[number];
/** The school's best angle, which one button sets. */
const SCHOOL_DEG = 45;
/** Less than this short of the best, metres, the page calls as good as the best. */
const NEAR_M = 0.1;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));
const tenth = (v: number) => Math.round(10 * v) / 10;

/**
 * The shot put's best angle (`experiments.shotput`): a put at the reader's angle, reckoned with more and more of the putter,
 * from the browser port (`simulate/shotput.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with
 * the defaults.
 */
export function ShotputPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.shotput as ShotputRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="shotput"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.shotput.at.put")}</p>
          <p>{t("experiments.shotput.at.you")}</p>
        </>
      }
      whatHappens={<ShotputModel />}
      computed={<ShotputComputed />}
      sweetSpot={<ShotputTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <ShotputPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The first man's best put again and again, for the overview. */
export function ShotputPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.shotput as ShotputRequest | undefined;
  if (!start) return <PreviewPending />;
  const { angle_deg } = bestAngle(start.athlete, start.counts, start.force_pct);
  return <ShotputPlay start={{ ...start, angle_deg }} preview paused={paused} />;
}

/** What is reckoned with, who puts, the three angles worth trying, and how fast it is shown. */
function ShotputChoices({
  put,
  best,
  onChange,
  speed,
  onSpeed,
}: {
  put: Put;
  best: Best;
  onChange: (next: Partial<Put>) => void;
  speed: Speed;
  onSpeed: (speed: Speed) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.shotput.play.${key}`);
  const angles = [
    ["take_best", best.angle_deg],
    ["take_school", SCHOOL_DEG],
    ["take_own", ATHLETES[put.athlete].own_deg],
  ] as const;
  return (
    <div className="space-y-3">
      <ToggleGroup
        label={p("counted")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={put.counts}
        onChange={(counts: Counts) => onChange({ counts })}
        options={COUNTS.map((counts) => ({ value: counts, label: p(`counts.${counts}`) }))}
      />
      <ToggleGroup
        label={p("athlete")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={put.athlete}
        onChange={(athlete: AthleteName) => onChange({ athlete })}
        options={NAMES.map((name, i) => ({ value: name, label: String(i + 1) }))}
      />
      <div className="flex flex-wrap items-end gap-3">
        <div className="flex flex-wrap gap-2">
          {angles.map(([key, angle_deg]) => (
            <Button key={key} variant="secondary" size="sm" onClick={() => onChange({ angle_deg })}>
              {p(key)}
            </Button>
          ))}
        </div>
        <SpeedToggle speeds={SPEEDS} value={speed} onChange={onSpeed} />
      </div>
    </div>
  );
}

function ShotputSliders({ put, onChange }: { put: Put; onChange: (next: Partial<Put>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.shotput.play.${key}`);
  return (
    <>
      <SliderField
        label={p("angle")}
        unit="°"
        value={put.angle_deg}
        min={ANGLE_DEG[0]}
        max={ANGLE_DEG[1]}
        step={0.1}
        digits={1}
        hint={p("angle_hint")}
        onChange={(v) => onChange({ angle_deg: tenth(clamp(v, ANGLE_DEG)) })}
      />
      <SliderField
        label={p("force")}
        unit="%"
        value={put.force_pct}
        min={FORCE_PCT[0]}
        max={FORCE_PCT[1]}
        step={1}
        digits={0}
        hint={p("force_hint")}
        onChange={(v) => onChange({ force_pct: Math.round(clamp(v, FORCE_PCT)) })}
      />
    </>
  );
}

/** Which sentence holds: at the best angle, as good as there, too flat or too steep. */
function statusKind({ angle_deg }: Put, { range_m }: PutFigures, best: Best): string {
  if (angle_deg === best.angle_deg) return "best";
  if (best.range_m - range_m < NEAR_M) return "near";
  return angle_deg < best.angle_deg ? "flat" : "steep";
}

/** The page's numbers for the reader's put; force and what is left of it only where a push is reckoned. */
function ShotputTiles({ put, shown, best }: { put: Put; shown: PutFigures; best: Best }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, values?: Record<string, string>) => t(`experiments.shotput.play.${key}`, values);
  const say = (v: number, digits: number) => formatNumber(v, digits, locale);
  const man = ATHLETES[put.athlete];
  const pushed = shown.push_s > 0;
  return (
    <Figures
      tiles={[
        { key: "range", label: p("range"), value: shown.range_m, digits: 2, unit: "m", note: p("range_note") },
        {
          key: "best",
          label: p("best"),
          value: best.angle_deg,
          digits: 1,
          unit: "°",
          note: p("best_note", { m: say(best.range_m, 2) }),
        },
        {
          key: "own",
          label: p("own"),
          value: man.own_deg,
          digits: 1,
          unit: "°",
          note: p("own_note", { spread: say(man.spread_deg, 1), m: say(man.own_m, 1) }),
        },
        { key: "speed", label: p("speed"), value: shown.speed_m_s, digits: 1, unit: "m/s" },
        { key: "release", label: p("release"), value: shown.release_m, digits: 2, unit: "m" },
        { key: "top", label: p("top"), value: shown.top_m, digits: 1, unit: "m" },
        { key: "time", label: p("time"), value: shown.flight_s, digits: 2, unit: "s" },
        ...(pushed
          ? [
              { key: "force", label: p("push"), value: shown.force_n, digits: 0, unit: "N", note: p("push_note") },
              { key: "net", label: p("net"), value: shown.net_n, digits: 0, unit: "N", note: p("net_note") },
            ]
          : []),
      ]}
    />
  );
}

/** The four reckonings for one man, each with its curve and best angle, and the farthest of all. */
function useReckonings(athlete: AthleteName, force: number) {
  return useMemo(() => {
    const all = COUNTS.map((counts) => ({
      counts,
      ranges: curve(athlete, counts, force),
      best: bestAngle(athlete, counts, force),
    }));
    return { all, widest: Math.max(...all.map(({ best }) => best.range_m)) };
  }, [athlete, force]);
}

function ShotputPlay({ start, preview = false, paused = false }: { start: ShotputRequest } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused });
  const [put, setPut] = useState<Put>(start);
  const [speed, setSpeed] = useState<Speed>(1);
  const shown = useMemo(() => figures(put), [put]);
  const { all, widest } = useReckonings(put.athlete, put.force_pct);
  const best = (all.find(({ counts }) => counts === put.counts) ?? all[0]).best;
  const bestShown = useMemo(() => figures({ ...put, angle_deg: best.angle_deg }), [put, best]);
  const lasts = shown.push_s + shown.flight_s;
  const stands = shown.push_s + STANDS_AT * shown.flight_s;
  // Seconds since the push began. Null while nothing has run: the shot then hangs in its flight, as in a still preview and
  // for a reader who asked for reduced motion.
  const [clock, setClock] = useState<number | null>(() => ((preview ? paused : !startsRunning()) ? null : 0));
  const now = (clock === null ? stands : Math.min(clock, lasts)) - shown.push_s;

  useFrameLoop(running, (dt) =>
    setClock((was) => {
      const from = was ?? stands;
      return from >= lasts + REST_S * speed ? 0 : from + dt * speed;
    }),
  );

  /** A new put is seen from the push on; while nothing runs, the shot hangs in its flight. */
  const change = (next: Partial<Put>) => {
    setPut({ ...put, ...next });
    setClock(running ? 0 : null);
  };

  // A check case's "Set it up": its man, reckoning, angle and force.
  useCheckSetting("shotput", (setting) => {
    if (preview) return false;
    change({
      athlete: NAMES.find((name) => name === setting.athlete) ?? put.athlete,
      counts: COUNTS.find((name) => name === setting.counts) ?? put.counts,
      angle_deg: settingNumber(setting, "angle_deg", put.angle_deg),
      force_pct: settingNumber(setting, "force_pct", put.force_pct),
    });
    return true;
  });

  const scene = <PutView put={put} shown={shown} best={best} bestShown={bestShown} widest={widest} now={now} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.shotput.${key}`);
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
          <ShotputChoices put={put} best={best} onChange={change} speed={speed} onSpeed={setSpeed} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("play.caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <AngleChart all={all} put={put} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("chart.caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <ShotputSliders put={put} onChange={change} />
          <p className="text-sm font-medium text-primary" role="status">
            {t(`experiments.shotput.play.status.${statusKind(put, shown, best)}`, {
              m: say(shown.range_m, 2),
              less: say(best.range_m - shown.range_m, 1),
              deg: say(best.angle_deg, 1),
            })}{" "}
            {p(`play.status.${put.counts}`)}
          </p>
          <ShotputTiles put={put} shown={shown} best={best} />
        </div>
      </div>
    </WidgetCard>
  );
}
