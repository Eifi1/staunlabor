import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { GluggingRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/glugging";
import { ExhibitFrame } from "./exhibit-frame";
import { GluggingComputed, GluggingModel, GluggingTrick } from "./glugging-sections";
import { LevelChart, RaceView } from "./glugging-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  CORE_PERCENT,
  figures,
  HEIGHT_CM,
  NECK_CM,
  OPENING_MM,
  OUTSIDE_PA,
  WIDTH_CM,
  type Bottle,
  type GluggingFigures,
} from "./simulate/glugging";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

const SPEEDS = [0.25, 1, 4] as const;
type Speed = (typeof SPEEDS)[number];
/** The preview's clock, slowed down so a glug can be seen, its start and its rest at the end, s. */
const PREVIEW = { speed: 0.25, from: 0.8, rest: 0.5 } as const;
/** What two of the buttons change: the narrowest opening, and a swirl too strong to pay. */
const NARROW_MM = OPENING_MM[0];
const STRONG_PERCENT = 85;
/** Two times closer than this share are called equal. */
const EVEN = 0.05;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/**
 * The bottle that glugs (`experiments.glugging`): two equal bottles upside down, one left to glug, one swirled, and how
 * long each takes, from the browser port (`simulate/glugging.ts`, held to the engine by `simulate.test.ts`). No route: the
 * start comes with the defaults.
 */
export function GluggingPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.glugging as GluggingRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="glugging"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.glugging.at.bottles")}</p>
          <p>{t("experiments.glugging.at.you")}</p>
        </>
      }
      whatHappens={<GluggingModel />}
      computed={<GluggingComputed />}
      sweetSpot={<GluggingTrick bottle={start ?? null} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <GluggingPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** Both bottles emptying again and again, for the overview. */
export function GluggingPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.glugging as GluggingRequest | undefined;
  return start ? <GluggingPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** Which of the status lines holds at this moment. */
function statusKind({ glug_s, swirl_s }: GluggingFigures, now: number): string {
  if (now === 0) return "ready";
  if (now < Math.min(glug_s, swirl_s)) return "both";
  if (now < Math.max(glug_s, swirl_s)) return swirl_s < glug_s ? "swirled_empty" : "glugged_empty";
  if (Math.abs(glug_s - swirl_s) <= EVEN * glug_s) return "end_even";
  return swirl_s < glug_s ? "end_faster" : "end_slower";
}

function Status({ shown, now }: { shown: GluggingFigures; now: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (v: number) => formatNumber(v, 1, locale);
  const { glug_s, swirl_s } = shown;
  return (
    <p className="text-sm font-medium text-primary" role="status">
      {t(`experiments.glugging.play.status.${statusKind(shown, now)}`, {
        glug: n(glug_s),
        swirl: n(swirl_s),
        times: n(Math.max(glug_s, swirl_s) / Math.min(glug_s, swirl_s)),
      })}
    </p>
  );
}

/** Three bottles to choose from, how fast the clock runs, and the moment. */
function Choices({
  start,
  onStart,
  speed,
  onSpeed,
  now,
  total,
  onTime,
  onHold,
}: {
  start: Bottle;
  onStart: (next: Bottle) => void;
  speed: Speed;
  onSpeed: (speed: Speed) => void;
  now: number;
  total: number;
  onTime: (t: number) => void;
  onHold: () => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.glugging.play.${key}`);
  const starts: [string, Bottle][] = [
    ["half_litre", start],
    ["narrow", { ...start, opening_mm: NARROW_MM }],
    ["strong", { ...start, core_percent: STRONG_PERCENT }],
  ];
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {starts.map(([key, bottle]) => (
          <Button key={key} variant="secondary" size="sm" onClick={() => onStart(bottle)}>
            {p(key)}
          </Button>
        ))}
      </div>
      <SpeedToggle speeds={SPEEDS} value={speed} onChange={onSpeed} />
      {/* The clock moves this one: it stands once the reader is in the field, or it would type over him. */}
      <div onFocus={onHold}>
        <SliderField
          label={p("time")}
          unit="s"
          value={now}
          min={0}
          max={total}
          step={total / 200}
          digits={1}
          hint={p("time_hint")}
          onChange={(v) => onTime(clamp(v, [0, total]))}
        />
      </div>
    </div>
  );
}

/** A slider's setting: its key, unit, ends, step, digits and marks. */
interface Setting {
  key: keyof Bottle;
  unit: string;
  ends: readonly [number, number];
  step: number;
  digits: number;
  marks: number[];
}

const SETTINGS: Setting[] = [
  { key: "core_percent", unit: "%", ends: CORE_PERCENT, step: 1, digits: 0, marks: [50, STRONG_PERCENT] },
  { key: "opening_mm", unit: "mm", ends: OPENING_MM, step: 0.1, digits: 1, marks: [21.6] },
  { key: "height_cm", unit: "cm", ends: HEIGHT_CM, step: 0.1, digits: 1, marks: [16] },
  { key: "width_cm", unit: "cm", ends: WIDTH_CM, step: 0.05, digits: 2, marks: [6.25] },
  { key: "neck_cm", unit: "cm", ends: NECK_CM, step: 0.1, digits: 1, marks: [2.5] },
];

function Sliders({ bottle, onChange }: { bottle: Bottle; onChange: (next: Partial<Bottle>) => void }) {
  const { t } = useTranslation();
  return (
    <>
      {SETTINGS.map(({ key, unit, ends, step, digits, marks }) => (
        <SliderField
          key={key}
          label={t(`experiments.glugging.play.${key}`)}
          unit={unit}
          value={bottle[key]}
          min={ends[0]}
          max={ends[1]}
          step={step}
          digits={digits}
          marks={marks}
          hint={t(`experiments.glugging.play.${key}_hint`)}
          onChange={(v) => onChange({ [key]: clamp(v, ends) })}
        />
      ))}
    </>
  );
}

function Tiles({ shown }: { shown: GluggingFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.glugging.play.${key}`, o);
  return (
    <Figures
      tiles={[
        { key: "litres", label: p("litres"), value: shown.litres, digits: 2, unit: "L" },
        { key: "glug", label: p("glug"), value: shown.glug_s, digits: 1, unit: "s" },
        { key: "swirl", label: p("swirl"), value: shown.swirl_s, digits: 1, unit: "s" },
        {
          key: "holds",
          label: p("holds"),
          value: (100 * shown.holds_pa) / OUTSIDE_PA,
          digits: 1,
          unit: "%",
          note: p("holds_note", { pa: formatNumber(shown.holds_pa, 0, locale) }),
        },
        {
          key: "rhythm",
          label: p("rhythm"),
          value: 1 / shown.period_s,
          digits: 1,
          unit: p("per_second"),
          note: p("rhythm_note", { ml: formatNumber(shown.gulp_ml, 1, locale) }),
        },
        {
          key: "turns",
          label: p("turns"),
          value: shown.turns_s,
          digits: 1,
          unit: p("per_second"),
          note: p("turns_note"),
        },
      ]}
    />
  );
}

function GluggingPlay({ start, preview = false, paused = false }: { start: Bottle } & PreviewMode) {
  const { t } = useTranslation();
  // The visitor pulls the stoppers, so on the page both bottles stay shut until the run button is pressed.
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [bottle, setBottle] = useState<Bottle>(start);
  const [speed, setSpeed] = useState<Speed>(1);
  const [clock, setClock] = useState<number>(preview ? PREVIEW.from : 0);
  const shown = useMemo(() => figures(bottle), [bottle]);
  const total = Math.max(shown.glug_s, shown.swirl_s);
  const now = Math.min(clock, total);
  const over = now >= total;

  useFrameLoop(running && (preview || !over), (dt) =>
    setClock((was) => {
      if (preview) return was > total + PREVIEW.rest ? PREVIEW.from : was + dt * PREVIEW.speed;
      return Math.min(total, was + dt * speed);
    }),
  );

  const show = (next: Bottle, time: number) => {
    setBottle(next);
    setClock(time);
    setRunning(false);
  };
  /** Run: on from here, or once more from the start where both are empty. */
  const run = (on: boolean) => {
    if (on && over) setClock(0);
    setRunning(on);
  };

  // A check case's "Set it up": its bottle, full and shut.
  useCheckSetting("glugging", (setting) => {
    if (preview) return false;
    const n = (key: keyof Bottle, ends: readonly [number, number]) =>
      clamp(settingNumber(setting, key, bottle[key]), ends);
    show(
      {
        height_cm: n("height_cm", HEIGHT_CM),
        width_cm: n("width_cm", WIDTH_CM),
        opening_mm: n("opening_mm", OPENING_MM),
        neck_cm: n("neck_cm", NECK_CM),
        core_percent: n("core_percent", CORE_PERCENT),
      },
      0,
    );
    return true;
  });

  const scene = <RaceView bottle={bottle} shown={shown} now={now} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.glugging.${key}`);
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
            onStart={(next) => show(next, 0)}
            speed={speed}
            onSpeed={setSpeed}
            now={now}
            total={total}
            onHold={() => setRunning(false)}
            onTime={(v) => {
              setRunning(false);
              setClock(v);
            }}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("play.caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <LevelChart bottle={bottle} shown={shown} now={now} />
            <figcaption className="text-center text-caption text-muted">{p("chart.caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <Status shown={shown} now={now} />
          <Sliders bottle={bottle} onChange={(next) => show({ ...bottle, ...next }, 0)} />
          <Tiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
