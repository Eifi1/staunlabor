import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Eraser } from "lucide-react";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { PhiRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/phi";
import { ExhibitFrame } from "./exhibit-frame";
import { PhiComputed, PhiModel, PhiTrick } from "./phi-sections";
import { SceneView, SightMark, StrengthChart, type Sight } from "./phi-views";
import { IconAction, RunPauseButton } from "./play-controls";
import type { PreviewProps } from "./preview-mode";
import { figures, lit, REST_MS, type FlashFigures, type Flashes, type Seen } from "./simulate/phi";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The sliders' ends: the delay, the flash and the cell's memory, ms; the lights' distance, percent of the picture. */
const DELAY = { lowest: 0, highest: 400 } as const;
const FLASH = { lowest: 20, highest: 200 } as const;
const CELL = { lowest: 20, highest: 200 } as const;
const APART = { lowest: 10, highest: 80, start: 30 } as const;
/** The three things one can see, in the order of the delays. */
const SIGHTS: readonly Seen[] = ["together", "moves", "after"];
/** A frame that comes a hair before its time still counts as on time, ms. */
const EARLY_MS = 2;
/** The preview: each light shines this long, then the other; seconds. */
const PREVIEW_S = 0.6;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/**
 * The passes under way: which one, when its first frame came, how far into it this frame is, and the
 * last frame in which a light shone, ms. The last outlives a stop: it holds the next pass back.
 */
interface Run {
  on: boolean;
  pass: number;
  began: number | null;
  into_ms: number;
  shone: number | null;
}
const FIRST = { pass: 0, began: null, into_ms: 0 } as const;

/**
 * Two lights, one movement (`experiments.phi`): two small spots light up one after the other,
 * to and fro with a dark second between the passes; the reader sets how much later the second
 * comes and says what he sees, beside what a cell that compares two places would answer. From
 * the browser port (`simulate/phi.ts`, held to the engine by `simulate.test.ts`). No route:
 * the start comes with the defaults. Nothing blinks until the reader starts it, whatever his
 * browser says of motion, and no second holds more than two flashes, a slider dragged or a stop
 * and start included; his answers stay in the page's state and are gone with it.
 */
export function PhiPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.phi as PhiRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="phi"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.phi.at.look")}</p>
          <p>{t("experiments.phi.at.find")}</p>
          <p>{t("experiments.phi.at.own")}</p>
        </>
      }
      whatHappens={<PhiModel />}
      computed={<PhiComputed />}
      sweetSpot={<PhiTrick start={start} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <PhiPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The light to and fro for the overview, slowly and without the dark second, so that a held picture shows it. */
export function PhiPreview({ paused }: PreviewProps) {
  const [seconds, setSeconds] = useState(0);
  useFrameLoop(!paused, (dt) => setSeconds((s) => (s + dt) % (2 * PREVIEW_S)));
  const left = seconds < PREVIEW_S;
  return <SceneView apart={APART.start} left={left} right={!left} rings />;
}

/** The run at the frame `now`. A first pass waits until a dark second has gone by since a light last shone. */
function stepped(run: Run, now: number, flashes: Flashes, pass_ms: number): Run {
  if (!run.on) return run;
  let next: Run;
  if (run.began === null) {
    if (run.shone !== null && now - run.shone <= REST_MS) return run;
    next = { ...run, began: now, into_ms: 0 };
  } else {
    const into_ms = now - run.began + EARLY_MS;
    next = into_ms >= pass_ms ? { ...run, pass: run.pass + 1, began: now, into_ms: 0 } : { ...run, into_ms };
  }
  const { first, second } = lit(flashes, next.into_ms);
  return first || second ? { ...next, shone: now } : next;
}

/**
 * The passes' clock. A pass begins with a frame, so every pass shows the same pictures. Begun again by a
 * moved slider or a stop and start, it is dark for a second first: a drag across a slider would otherwise
 * begin a flash with every step.
 */
function usePasses(flashes: Flashes, pass_ms: number) {
  const [run, setRun] = useState<Run>({ on: false, ...FIRST, shone: null });
  useFrameLoop(run.on, (_dt, now) => setRun((r) => stepped(r, now, flashes, pass_ms)));
  // Before its first frame a pass is dark: its flash would last a frame too long.
  const shining = run.began !== null ? lit(flashes, run.into_ms) : { first: false, second: false };
  const back = run.pass % 2 === 1;
  return {
    running: run.on,
    left: back ? shining.second : shining.first,
    right: back ? shining.first : shining.second,
    set: (on: boolean) => setRun((r) => ({ ...r, ...FIRST, on })),
    /** Another setting: what runs begins again with it. */
    again: () => setRun((r) => ({ ...r, ...FIRST })),
  };
}

/** The delay, the flash, the distance and the cell's memory. */
function PhiSliders({ flashes, apart, onFlashes, onApart }: SlidersProps) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.phi.play.${key}`);
  return (
    <>
      <SliderField
        label={p("delay")}
        unit="ms"
        value={flashes.delay_ms}
        min={DELAY.lowest}
        max={DELAY.highest}
        step={10}
        digits={0}
        marks={[30, 80, 180]}
        hint={p("delay_hint")}
        onChange={(v) => onFlashes({ ...flashes, delay_ms: clamp(v, DELAY.lowest, DELAY.highest) })}
      />
      <SliderField
        label={p("flash")}
        unit="ms"
        value={flashes.flash_ms}
        min={FLASH.lowest}
        max={FLASH.highest}
        step={10}
        digits={0}
        marks={[40, 150]}
        hint={p("flash_hint")}
        onChange={(v) => onFlashes({ ...flashes, flash_ms: clamp(v, FLASH.lowest, FLASH.highest) })}
      />
      <SliderField
        label={p("apart")}
        unit="%"
        value={apart}
        min={APART.lowest}
        max={APART.highest}
        step={5}
        digits={0}
        marks={[APART.start]}
        hint={p("apart_hint")}
        onChange={(v) => onApart(clamp(v, APART.lowest, APART.highest))}
      />
      <SliderField
        label={p("cell")}
        unit="ms"
        value={flashes.cell_ms}
        min={CELL.lowest}
        max={CELL.highest}
        step={10}
        digits={0}
        marks={[80]}
        hint={p("cell_hint")}
        onChange={(v) => onFlashes({ ...flashes, cell_ms: clamp(v, CELL.lowest, CELL.highest) })}
      />
    </>
  );
}
interface SlidersProps {
  flashes: Flashes;
  apart: number;
  onFlashes: (next: Flashes) => void;
  onApart: (next: number) => void;
}

/** The three answers, each with the mark it leaves in the chart. */
function SightButtons({ disabled, onSight }: { disabled: boolean; onSight: (seen: Seen) => void }) {
  const { t } = useTranslation();
  return (
    <div className="space-y-2" role="group" aria-label={t("experiments.phi.play.you_see")}>
      <p className="text-sm text-muted">{t("experiments.phi.play.you_see")}</p>
      <div className="flex flex-wrap gap-2">
        {SIGHTS.map((seen) => (
          <Button key={seen} variant="secondary" size="sm" disabled={disabled} onClick={() => onSight(seen)}>
            <svg viewBox="0 0 12 12" className="size-3" aria-hidden>
              <SightMark seen={seen} x={6} y={6} />
            </svg>
            {t(`experiments.phi.words.${seen}`)}
          </Button>
        ))}
      </div>
    </div>
  );
}

function PhiTiles({ shown }: { shown: FlashFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.phi.play.${key}`);
  return (
    <Figures
      tiles={[
        { key: "strength", label: p("strength_tile"), value: 100 * shown.strength, digits: 0, unit: "%" },
        { key: "pause", label: p("pause_tile"), value: shown.pause_ms, digits: 0, unit: "ms" },
        { key: "from", label: p("from_tile"), value: shown.from_ms, digits: 0, unit: "ms" },
        { key: "until", label: p("until_tile"), value: shown.until_ms, digits: 0, unit: "ms" },
        { key: "best", label: p("best_tile"), value: shown.best_ms, digits: 0, unit: "ms" },
        { key: "rate", label: p("rate_tile"), value: shown.per_second, digits: 1, unit: "1/s" },
      ]}
    />
  );
}

function PhiPlay({ start }: { start: Flashes }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const [flashes, setFlashes] = useState<Flashes>(start);
  const [apart, setApart] = useState<number>(APART.start);
  const [sights, setSights] = useState<readonly Sight[]>([]);
  const [answer, setAnswer] = useState<Seen | null>(null);
  const shown = figures(flashes);
  const passes = usePasses(flashes, shown.pass_ms);

  /** Another pair of lights. Answers given for other flashes or another distance are not this chart's. */
  const change = (next: Flashes, nextApart = apart) => {
    if (next.flash_ms !== flashes.flash_ms || nextApart !== apart) setSights([]);
    setFlashes(next);
    setApart(nextApart);
    setAnswer(null);
    passes.again();
  };

  // A check case's "Set it up": its three times; the lights stay as far apart as they are.
  useCheckSetting("phi", (setting) => {
    change({
      delay_ms: settingNumber(setting, "delay_ms", flashes.delay_ms),
      flash_ms: settingNumber(setting, "flash_ms", flashes.flash_ms),
      cell_ms: settingNumber(setting, "cell_ms", flashes.cell_ms),
    });
    return true;
  });

  const see = (seen: Seen) => {
    const { delay_ms } = flashes;
    setSights((all) => [...all.filter((sight) => sight.delay_ms !== delay_ms), { delay_ms, seen }]);
    setAnswer(seen);
  };

  const p = (key: string, o?: Record<string, string>) => t(`experiments.phi.play.${key}`, o);
  const word = (seen: Seen) => t(`experiments.phi.words.${seen}`);
  const status = answer
    ? p("status.yours", { own: word(answer), model: word(shown.seen) })
    : p(`status.${shown.seen}`, { s: formatNumber(flashes.delay_ms, 0, locale) });
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={passes.running}
            onRunningChange={passes.set}
            started={false}
            labels={{ start: p("start"), pause: p("stop") }}
          />
          {sights.length > 0 && (
            <IconAction
              icon={Eraser}
              label={p("forget")}
              variant="secondary"
              onClick={() => {
                setSights([]);
                setAnswer(null);
              }}
            />
          )}
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            <SceneView apart={apart} left={passes.left} right={passes.right} rings={!passes.running} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-1">
            <StrengthChart flashes={flashes} shown={shown} longest={DELAY.highest} sights={sights} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.phi.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SightButtons disabled={!passes.running} onSight={see} />
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <p className="text-sm text-muted">{p("safety")}</p>
          <PhiSliders flashes={flashes} apart={apart} onFlashes={change} onApart={(v) => change(flashes, v)} />
          <PhiTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
