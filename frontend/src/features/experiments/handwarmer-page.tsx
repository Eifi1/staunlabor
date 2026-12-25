import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { HandwarmerRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/handwarmer";
import { ExhibitFrame } from "./exhibit-frame";
import { HandwarmerComputed, HandwarmerModel, HandwarmerTrick } from "./handwarmer-sections";
import { SceneView, TempChart } from "./handwarmer-views";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  AIR_L_H,
  AROUND_C,
  CLOTH_MM,
  course,
  figures,
  IRON_G,
  moment,
  RUN_H,
  WARM_C,
  watts,
  type Bag,
  type Course,
} from "./simulate/handwarmer";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How many hours pass in a second. */
const SPEEDS = [1, 4] as const;
type Speed = (typeof SPEEDS)[number];
const PREVIEW_SPEED = 4;
/** The longest stretch one frame makes up for, s: a tab that was away does not jump. */
const MOST_FRAME_S = 0.1;
const NO_SEALS: readonly number[] = [];

const clamp = (v: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, v));

/** The bag a check case asks for, over the reader's. */
function setupFrom(current: Bag, setting: CheckSetting): Bag {
  const n = (key: keyof Bag) => settingNumber(setting, key, current[key]);
  return { iron_g: n("iron_g"), air_l_h: n("air_l_h"), cloth_mm: n("cloth_mm"), around_c: n("around_c") };
}

/**
 * The bag that rusts to keep warm (`experiments.handwarmer`): iron powder whose air the cloth rations, over two days, shut
 * airtight and opened again by the visitor; from the browser port (`simulate/handwarmer.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function HandwarmerPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.handwarmer as HandwarmerRequest | undefined) ?? null;
  const [chosen, setBag] = useState<Bag | null>(null);
  const bag = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="handwarmer"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.handwarmer.at.bag")}</p>
          <p>{t("experiments.handwarmer.at.open")}</p>
          <p>{t("experiments.handwarmer.at.you")}</p>
        </>
      }
      whatHappens={<HandwarmerModel />}
      computed={<HandwarmerComputed />}
      sweetSpot={<HandwarmerTrick start={start} />}
    >
      {defaults.isPending || !bag ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <HandwarmerPlay bag={bag} onBag={setBag} />
      )}
    </ExhibitFrame>
  );
}

/** The bag warming up and rusting away, over and over, for the overview. */
export function HandwarmerPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.handwarmer as HandwarmerRequest | undefined;
  return start ? <HandwarmerPlay bag={start} preview paused={paused} /> : <PreviewPending />;
}

/** Which line says how it stands. */
function statusKey(run: Course, hours: number, shut: boolean): string {
  if (hours >= RUN_H) return "end";
  if (shut) return "shut";
  if (hours === 0) return "start";
  const [now] = moment(run, hours);
  if (now >= WARM_C) return "warm";
  return moment(run, Math.min(RUN_H, hours + 0.01))[0] > now ? "warming" : "cooling";
}

/** The iron, the air, the clothes and the temperature behind them. */
function HandwarmerSliders({ bag, onBag }: { bag: Bag; onBag: (next: Bag) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.handwarmer.play.${key}`);
  const slider = (
    key: keyof Bag,
    words: string,
    unit: string,
    ends: readonly [number, number],
    step: number,
    marks: number[],
  ) => (
    <SliderField
      label={p(words)}
      unit={unit}
      value={bag[key]}
      min={ends[0]}
      max={ends[1]}
      step={step}
      digits={step < 1 ? 1 : 0}
      marks={marks}
      hint={p(`${words}_hint`)}
      onChange={(v) => onBag({ ...bag, [key]: clamp(v, ends) })}
    />
  );
  return (
    <>
      {slider("air_l_h", "air", "L/h", AIR_L_H, 0.1, [2.7])}
      {slider("cloth_mm", "cloth", "mm", CLOTH_MM, 0.5, [9])}
      {slider("around_c", "around", "°C", AROUND_C, 1, [20])}
      {slider("iron_g", "iron", "g", IRON_G, 1, [21])}
    </>
  );
}

/** How it stands, in words, and what the run comes to, in numbers. */
function HandwarmerReadout({ bag, run, hours, shut }: { bag: Bag; run: Course; hours: number; shut: boolean }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.handwarmer.play.${key}`, o);
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const shown = useMemo(() => figures(bag, run), [bag, run]);
  const [celsius, ironG] = moment(run, hours);
  const stillWarm = run.temps_c[run.temps_c.length - 1] >= WARM_C;
  return (
    <>
      <p className="text-sm font-medium text-primary" role="status">
        {p(`status.${statusKey(run, hours, shut)}`, {
          t: n(celsius, 1),
          w: n(watts(bag, celsius, ironG), 1),
          iron: n(ironG, 1),
          rusted: n(100 * (1 - ironG / bag.iron_g), 0),
        })}
      </p>
      <Figures
        tiles={[
          { key: "peak", label: p("peak"), value: shown.peak_c, digits: 1, unit: "°C" },
          { key: "after", label: p("peak_after"), value: shown.peak_h, digits: 1, unit: "h" },
          {
            key: "warm",
            label: p("warm"),
            value: shown.warm_h,
            digits: 1,
            unit: "h",
            note: stillWarm ? p("warm_note") : undefined,
          },
          {
            key: "average",
            label: p("average"),
            value: shown.average_c,
            digits: 1,
            unit: "°C",
            note: shown.average_c === null ? p("average_note") : undefined,
          },
          { key: "heat", label: p("heat"), value: shown.heat_kj, digits: 0, unit: "kJ" },
          { key: "litres", label: p("litres"), value: shown.air_l, digits: 0, unit: "L" },
          { key: "heavier", label: p("heavier"), value: shown.oxygen_g, digits: 1, unit: "g" },
          { key: "loss", label: p("loss"), value: 1000 * shown.loss_w_k, digits: 0, unit: "mW/K" },
        ]}
      />
    </>
  );
}

function HandwarmerPlay({
  bag,
  onBag,
  preview = false,
  paused = false,
}: { bag: Bag; onBag?: (next: Bag) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [hours, setHours] = useState(0);
  const [speed, setSpeed] = useState<Speed>(1);
  /** When it went into the airtight bag, out again, in again …, h. */
  const [seals, setSeals] = useState<readonly number[]>(NO_SEALS);
  const run = useMemo(() => course(bag, seals), [bag, seals]);
  const shut = seals.length % 2 === 1;
  const over = hours >= RUN_H;

  useFrameLoop(running && (preview || !over), (dt) => {
    const next = hours + Math.min(dt, MOST_FRAME_S) * (preview ? PREVIEW_SPEED : speed);
    if (preview) {
      setHours(next % RUN_H);
      return;
    }
    setHours(Math.min(next, RUN_H));
    if (next >= RUN_H) setRunning(false);
  });

  const restart = () => {
    setHours(0);
    setSeals(NO_SEALS);
  };

  useCheckSetting("handwarmer", (setting) => {
    if (preview || !onBag) return false;
    const shutAt = settingNumber(setting, "seal_h", -1);
    const clock = settingNumber(setting, "clock_h", 0);
    onBag(setupFrom(bag, setting));
    setSeals(shutAt >= 0 ? [shutAt] : NO_SEALS);
    setHours(clock);
    // A case that names a moment stands there; the others are about the whole run, and run.
    setRunning(clock === 0 && startsRunning());
    return true;
  });

  const scene = <SceneView bag={bag} run={run} hours={hours} shut={shut} />;
  if (preview || !onBag) return scene;

  const p = (key: string) => t(`experiments.handwarmer.play.${key}`);
  /** Run from the start again where the clock has stopped at its end. */
  const onRunning = (on: boolean) => {
    if (on && over) restart();
    setRunning(on);
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={onRunning} started={hours > 0} />
          <RestartButton onClick={restart} onRunningChange={setRunning} />
          <Button variant="secondary" size="sm" disabled={over} onClick={() => setSeals([...seals, hours])}>
            {p(shut ? "unpack" : "shut")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <SpeedToggle speeds={SPEEDS} value={speed} onChange={setSpeed} labelOf={(s) => p(`speeds.${s}`)} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="mx-auto w-full max-w-2xl space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <TempChart run={run} hours={hours} seals={seals} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.handwarmer.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <HandwarmerSliders bag={bag} onBag={onBag} />
          <HandwarmerReadout bag={bag} run={run} hours={hours} shut={shut} />
        </div>
      </div>
    </WidgetCard>
  );
}
