import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { ChimneyfallRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/chimneyfall";
import { ChimneyfallComputed, ChimneyfallModel, ChimneyfallTrick } from "./chimneyfall-sections";
import { FallView, metres, PullChart } from "./chimneyfall-views";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  fall,
  HEIGHT_M,
  SLENDER,
  STRENGTH_KPA,
  TILT_DEG,
  topDrop,
  weakest,
  type Chimney,
  type Fall,
  type Moment,
} from "./simulate/chimneyfall";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The strength slider's end, where the engine takes more. */
const STRONGEST_KPA = 4000;
/** A fall between these lengths is shown in real time; a shorter one stretched, a longer one squeezed, seconds. */
const REAL_S = { least: 3, most: 12 } as const;
const SHOWN_S = { short: 5, long: 10 } as const;
/** The preview begins just after the break, rests on the ground, and then starts a little before the break. */
const PREVIEW = { first: 4.6, again: 2.5, rest: 1.5 } as const;
/** Two more columns beside the page's own: loose toy blocks, and the lecture hall's stick with its ball. */
const BLOCKS: Chimney = { height_m: 0.76, slender: 24, strength_kpa: 0, tilt_deg: 2 };
const STICK: Chimney = { height_m: 1, slender: 40, strength_kpa: STRONGEST_KPA, tilt_deg: 60 };

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));
const degrees = (rad: number) => (rad * 180) / Math.PI;

/** How fast the clock runs against real time. */
function paceOf(fallen: Fall): number {
  if (fallen.ground_s < REAL_S.least) return fallen.ground_s / SHOWN_S.short;
  if (fallen.ground_s > REAL_S.most) return fallen.ground_s / SHOWN_S.long;
  return 1;
}

/** The last moment reckoned at or before `t`: they lie closer together than two frames. */
function momentAt(fallen: Fall, t: number): Moment {
  const { moments } = fallen;
  let low = 0;
  let high = moments.length - 1;
  while (low < high) {
    const middle = Math.ceil((low + high) / 2);
    if (moments[middle].t <= t) low = middle;
    else high = middle - 1;
  }
  return moments[low];
}

/** The time a check case is shown at: as it is let go, at the break, on the ground. */
function shownAt(show: number | string | undefined, chimney: Chimney): number {
  const fallen = fall(chimney);
  if (show === "break") return fallen.break_s ?? fallen.ground_s;
  return show === "end" ? fallen.ground_s : 0;
}

/**
 * The falling chimney (`experiments.chimneyfall`): a column let go beside a stone, its fall whole and in two pieces, and
 * the pull along its front side, from the browser port (`simulate/chimneyfall.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function ChimneyfallPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.chimneyfall as ChimneyfallRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="chimneyfall"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.chimneyfall.at.chimney")}</p>
          <p>{t("experiments.chimneyfall.at.you")}</p>
        </>
      }
      whatHappens={<ChimneyfallModel />}
      computed={<ChimneyfallComputed />}
      sweetSpot={<ChimneyfallTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <ChimneyfallPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The chimney breaking again and again, for the overview. */
export function ChimneyfallPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.chimneyfall as ChimneyfallRequest | undefined;
  return start ? <ChimneyfallPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** Which of the status lines holds at this moment. */
function statusKind(chimney: Chimney, fallen: Fall, at: Moment): string {
  const broken = fallen.break_s !== null && at.t >= fallen.break_s;
  if (at.t >= fallen.ground_s) return broken ? "landed_broken" : "landed_whole";
  if (broken) return fallen.break_s === 0 ? "at_once" : "broken";
  if (at.t === 0) return "ready";
  return (weakest(chimney, at.lower)?.pull_pa ?? -1) > 0 ? "pulled" : "pressed";
}

function Status({ chimney, fallen, at }: { chimney: Chimney; fallen: Fall; at: Moment }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  return (
    <p className="text-sm font-medium text-primary" role="status">
      {t(`experiments.chimneyfall.play.status.${statusKind(chimney, fallen, at)}`, {
        tilt: n(chimney.tilt_deg, 1),
        m: metres((fallen.break_share ?? 0) * chimney.height_m, chimney.height_m, locale),
        pct: n(100 * (fallen.break_share ?? 0), 0),
        lean: n(degrees(fallen.break_rad ?? 0), 1),
        s: n(fallen.break_s ?? 0, 2),
        stone: n(fallen.stone_s, 2),
        column: n(fallen.ground_s, 2),
        strength: n(chimney.strength_kpa, 0),
      })}
    </p>
  );
}

/** The three columns to choose from, and the moment of the fall. */
function Choices({
  start,
  onColumn,
  now,
  total,
  onTime,
}: {
  start: Chimney;
  onColumn: (next: Chimney) => void;
  now: number;
  total: number;
  onTime: (t: number) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.chimneyfall.play.${key}`);
  const columns: [string, Chimney][] = [
    ["chimney", start],
    ["blocks", BLOCKS],
    ["stick", STICK],
  ];
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {columns.map(([key, column]) => (
          <Button key={key} variant="secondary" size="sm" onClick={() => onColumn(column)}>
            {p(key)}
          </Button>
        ))}
      </div>
      <SliderField
        label={p("time")}
        unit="s"
        value={now}
        min={0}
        max={total}
        step={total / 200}
        digits={2}
        hint={p("time_hint")}
        onChange={(v) => onTime(clamp(v, [0, total]))}
      />
    </div>
  );
}

function Sliders({ chimney, onChange }: { chimney: Chimney; onChange: (next: Partial<Chimney>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.chimneyfall.play.${key}`);
  return (
    <>
      <SliderField
        label={p("height")}
        unit="m"
        value={chimney.height_m}
        min={HEIGHT_M[0]}
        max={HEIGHT_M[1]}
        step={0.1}
        digits={chimney.height_m < 10 ? 2 : 0}
        log
        marks={[50]}
        hint={p("height_hint")}
        onChange={(v) => onChange({ height_m: clamp(v, HEIGHT_M) })}
      />
      <SliderField
        label={p("strength")}
        unit="kPa"
        value={chimney.strength_kpa}
        min={STRENGTH_KPA[0]}
        max={STRONGEST_KPA}
        step={10}
        digits={0}
        marks={[200]}
        hint={p("strength_hint")}
        onChange={(v) => onChange({ strength_kpa: clamp(v, STRENGTH_KPA) })}
      />
      <SliderField
        label={p("slender")}
        unit=""
        value={chimney.slender}
        min={SLENDER[0]}
        max={SLENDER[1]}
        step={1}
        digits={0}
        marks={[10]}
        hint={p("slender_hint")}
        onChange={(v) => onChange({ slender: clamp(v, SLENDER) })}
      />
      <SliderField
        label={p("tilt")}
        unit="°"
        value={chimney.tilt_deg}
        min={TILT_DEG[0]}
        max={TILT_DEG[1]}
        step={0.5}
        digits={1}
        marks={[5, 60]}
        hint={p("tilt_hint")}
        onChange={(v) => onChange({ tilt_deg: clamp(v, TILT_DEG) })}
      />
    </>
  );
}

/** The figures of this moment; the break's and the landing's once they have happened. */
function Tiles({ chimney, fallen, at }: { chimney: Chimney; fallen: Fall; at: Moment }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.chimneyfall.play.${key}`, o);
  const broken = fallen.break_s !== null && at.t >= fallen.break_s;
  const worst = weakest(chimney, broken ? (fallen.break_rad ?? at.lower) : at.lower);
  const pulled = worst !== null && worst.pull_pa >= 0 ? worst : null;
  const fine = chimney.height_m < 3 ? 2 : 1;
  const place = pulled && metres(pulled.share * chimney.height_m, chimney.height_m, locale);
  return (
    <Figures
      tiles={[
        {
          key: "pull",
          label: p(broken ? "pull_broken" : "pull"),
          value: pulled ? pulled.pull_pa / 1000 : null,
          digits: chimney.height_m < 10 ? 1 : 0,
          unit: "kPa",
          note: place ? p("pull_note", { m: place }) : p("pressed_note"),
        },
        {
          key: "top",
          label: p("top"),
          value: broken ? null : topDrop(chimney, at.lower),
          digits: 2,
          unit: "g",
          note: broken ? p("top_broken") : p("top_note"),
        },
        { key: "lean", label: p("lean"), value: degrees(at.lower), digits: 1, unit: "°" },
        {
          key: "break",
          label: p("break"),
          value: broken ? (fallen.break_share ?? 0) * chimney.height_m : null,
          digits: fine,
          unit: "m",
          note: broken ? p("break_note", { pct: formatNumber(100 * (fallen.break_share ?? 0), 0, locale) }) : undefined,
        },
        {
          key: "speed",
          label: p("speed"),
          value: at.t >= fallen.ground_s ? fallen.top_m_s : null,
          digits: 1,
          unit: "m/s",
          note: p("speed_note"),
        },
      ]}
    />
  );
}

function ChimneyfallPlay({ start, preview = false, paused = false }: { start: Chimney } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  // The visitor lets the column go, so on the page it stands until the run button is pressed.
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [chimney, setChimney] = useState<Chimney>(start);
  const [clock, setClock] = useState<number>(preview ? PREVIEW.first : 0);
  const fallen = useMemo(() => fall(chimney), [chimney]);
  const pace = paceOf(fallen);
  const now = Math.min(clock, fallen.ground_s);
  const at = momentAt(fallen, now);
  const over = now >= fallen.ground_s;

  useFrameLoop(running && (preview || !over), (dt) =>
    setClock((was) => {
      if (preview && was > fallen.ground_s + PREVIEW.rest) return PREVIEW.again;
      return preview ? was + dt * pace : Math.min(fallen.ground_s, was + dt * pace);
    }),
  );

  const show = (next: Chimney, time: number) => {
    setChimney(next);
    setClock(time);
    setRunning(false);
  };
  /** Run: on from here, or once more from the start where the column is down. */
  const run = (on: boolean) => {
    if (on && over) setClock(0);
    setRunning(on);
  };

  // A check case's "Set it up": its column, at the moment the case speaks of.
  useCheckSetting("chimneyfall", (setting) => {
    if (preview) return false;
    const next: Chimney = {
      height_m: settingNumber(setting, "height_m", chimney.height_m),
      slender: settingNumber(setting, "slender", chimney.slender),
      strength_kpa: settingNumber(setting, "strength_kpa", chimney.strength_kpa),
      tilt_deg: settingNumber(setting, "tilt_deg", chimney.tilt_deg),
    };
    show(next, shownAt(setting.show, next));
    return true;
  });

  const scene = <FallView chimney={chimney} fall={fallen} at={at} />;
  if (preview) return scene;

  const p = (key: string, o?: Record<string, string>) => t(`experiments.chimneyfall.${key}`, o);
  const paceLine =
    pace === 1
      ? p("play.real")
      : p(pace < 1 ? "play.slowed" : "play.hurried", { n: formatNumber(pace < 1 ? 1 / pace : pace, 1, locale) });
  return (
    <WidgetCard
      title={p("play.title")}
      hint={p("play.hint")}
      actions={
        <>
          <RunPauseButton running={running && !over} onRunningChange={run} started={now > 0 && !over} />
          <RestartButton onClick={() => setClock(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <Choices
            start={start}
            onColumn={(next) => show(next, 0)}
            now={now}
            total={fallen.ground_s}
            onTime={(v) => {
              setRunning(false);
              setClock(v);
            }}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{`${p("play.caption")} ${paceLine}`}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <PullChart
              chimney={chimney}
              fall={fallen}
              angle={Math.min(at.lower, fallen.break_rad ?? at.lower, Math.PI / 2)}
            />
            <figcaption className="text-center text-caption text-muted">{p("chart.caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <Status chimney={chimney} fallen={fallen} at={at} />
          <Sliders chimney={chimney} onChange={(next) => show({ ...chimney, ...next }, 0)} />
          <Tiles chimney={chimney} fallen={fallen} at={at} />
        </div>
      </div>
    </WidgetCard>
  );
}
