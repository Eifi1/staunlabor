import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { HollowwireRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/hollowwire";
import { ExhibitFrame } from "./exhibit-frame";
import { HollowwireComputed, HollowwireModel, HollowwireTrick } from "./hollowwire-sections";
import { BarsView, HoleChart } from "./hollowwire-views";
import { useRunning } from "./play";
import { RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  curve,
  DIAMETER_MM,
  figures,
  FREQUENCY_HZ,
  HOLE_PCT,
  layers,
  METAL_NAMES,
  steadyShare,
  type HollowwireFigures,
  type Setup,
} from "./simulate/hollowwire";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** One cycle of the drawn current, whatever its frequency, seconds. */
const CYCLE_S = 4;
/** The frequencies the buttons set. */
const PRESETS = [
  { key: "mains", hz: 50 },
  { key: "hob", hz: 25_000 },
  { key: "radio", hz: 1_000_000 },
] as const;
/** The middle counts as fully used from this share of the edge's density on, and as empty below that one. */
const EVEN = 0.9;
const EMPTY = 0.01;
/** A resistance changed by less than this share counts as unchanged. */
const SAME = 0.005;
/** The preview's frequencies, each for one cycle, with a hole of two fifths. */
const PREVIEW_HZ = [1, 50, 400, 5000] as const;
const PREVIEW_HOLE = 40;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));
const phaseAt = (seconds: number) => (2 * Math.PI * seconds) / CYCLE_S;

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: "diameter_mm" | "frequency_hz" | "hole_pct") => settingNumber(setting, key, current[key]);
  return {
    diameter_mm: n("diameter_mm"),
    frequency_hz: n("frequency_hz"),
    hole_pct: Math.round(n("hole_pct")),
    metal: METAL_NAMES.find((metal) => metal === setting.metal) ?? current.metal,
  };
}

/**
 * Current runs on the outside (`experiments.hollowwire`): a thick bar, solid and drilled out, with an alternating current in it, from the browser
 * port (`simulate/hollowwire.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function HollowwirePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.hollowwire as HollowwireRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="hollowwire"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.hollowwire.at.bar")}</p>
          <p>{t("experiments.hollowwire.at.page")}</p>
        </>
      }
      whatHappens={<HollowwireModel />}
      computed={<HollowwireComputed />}
      sweetSpot={<HollowwireTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <HollowwirePlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The same drilled bar at ever higher frequencies, for the overview. */
export function HollowwirePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.hollowwire as HollowwireRequest | undefined;
  return start ? <HollowwireLoop start={start} paused={paused} /> : <PreviewPending />;
}

function HollowwireLoop({ start, paused = false }: { start: Setup } & Omit<PreviewMode, "preview">) {
  const { running } = useRunning({ preview: true, paused });
  const [seconds, setSeconds] = useState(0);
  const hz = PREVIEW_HZ[Math.floor(seconds / CYCLE_S) % PREVIEW_HZ.length];
  const setup = useMemo(() => ({ ...start, frequency_hz: hz, hole_pct: PREVIEW_HOLE }), [start, hz]);
  useFrameLoop(running, (dt) => setSeconds((s) => s + dt));
  return <Bars setup={setup} seconds={seconds} />;
}

/** The two bars at a moment: the layers change only with the setup, the phase every frame. */
function Bars({ setup, seconds }: { setup: Setup; seconds: number }) {
  const shown = useMemo(() => figures(setup), [setup]);
  const [solid, hollow] = useMemo(() => [layers(setup, 0), layers(setup, setup.hole_pct)], [setup]);
  return <BarsView setup={setup} shown={shown} solid={solid} hollow={hollow} phase={phaseAt(seconds)} />;
}

/** Which of the page's sentences fits the bars. */
function phraseOf(setup: Setup, shown: HollowwireFigures): string {
  if (setup.hole_pct === 0) {
    if (shown.middle >= EVEN) return "solid_even";
    return shown.middle < EMPTY ? "solid_empty" : "solid_less";
  }
  const change = shown.hollow_share - 1;
  if (Math.abs(change) < SAME) return "same";
  if (change < 0) return "falls";
  return change <= (steadyShare(setup.hole_pct) - 1) / 2 ? "cheap" : "dear";
}

function useStatus(setup: Setup, shown: HollowwireFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const percent = (share: number) => formatNumber(100 * share, 100 * share < 10 ? 1 : 0, locale);
  const values: Record<string, string> = {
    middle: percent(shown.middle),
    saved: percent(shown.saved),
    change: percent(Math.abs(shown.hollow_share - 1)),
    steady: percent(steadyShare(setup.hole_pct) - 1),
  };
  return t(`experiments.hollowwire.play.status.${phraseOf(setup, shown)}`, values);
}

/** The sliders: each one's bounds are the engine's. */
const SLIDERS = [
  { key: "hole_pct", unit: "%", ends: HOLE_PCT, digits: 0, log: false, hint: false },
  { key: "frequency_hz", unit: "Hz", ends: FREQUENCY_HZ, digits: 0, log: true, hint: true },
  { key: "diameter_mm", unit: "mm", ends: DIAMETER_MM, digits: 0, log: false, hint: false },
] as const;

function Controls({ setup, onChange }: { setup: Setup; onChange: (next: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.hollowwire.play.${key}`);
  return (
    <>
      {SLIDERS.map(({ key, unit, ends, digits, log, hint }) => (
        <SliderField
          key={key}
          label={p(key)}
          unit={unit}
          value={setup[key]}
          min={ends[0]}
          max={ends[1]}
          step={1}
          digits={digits}
          log={log}
          hint={hint ? p(`${key}_hint`) : undefined}
          onChange={(v) => onChange({ [key]: key === "hole_pct" ? Math.round(clamp(v, ends)) : clamp(v, ends) })}
        />
      ))}
      <div className="flex flex-wrap gap-2">
        {METAL_NAMES.map((metal) => (
          <Button
            key={metal}
            variant={setup.metal === metal ? "default" : "secondary"}
            size="sm"
            aria-pressed={setup.metal === metal}
            onClick={() => onChange({ metal })}
          >
            {p(`metals.${metal}`)}
          </Button>
        ))}
      </div>
    </>
  );
}

/** What stands behind the two resistances. */
function HollowwireTiles({ shown }: { shown: HollowwireFigures }) {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.hollowwire.play.tiles.${key}`);
  return (
    <Figures
      tiles={[
        { key: "skin", label: w("skin"), value: shown.skin_mm, digits: 2, unit: "mm" },
        { key: "wall", label: w("wall"), value: shown.wall_mm, digits: 2, unit: "mm" },
        { key: "middle", label: w("middle"), value: 100 * shown.middle, digits: 0, unit: "%" },
        { key: "times", label: w("times"), value: shown.solid_times, digits: 2, unit: "×" },
      ]}
    />
  );
}

function HollowwirePlay({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({});
  const [setup, setSetup] = useState(start);
  const [seconds, setSeconds] = useState(0);
  const shown = useMemo(() => figures(setup), [setup]);
  // The curve goes over every hole: only the bar and the frequency change it, not the reader's own hole.
  const { diameter_mm, frequency_hz, metal } = setup;
  const shares = useMemo(
    () => curve({ diameter_mm, frequency_hz, metal, hole_pct: 0 }),
    [diameter_mm, frequency_hz, metal],
  );
  const status = useStatus(setup, shown);

  useFrameLoop(running, (dt) => setSeconds((s) => s + dt));

  const change = (next: Partial<Setup>) => setSetup((current) => ({ ...current, ...next }));

  // A check case's "Set it up": its bar, hole and frequency.
  useCheckSetting("hollowwire", (setting) => {
    setSetup(setupFrom(setup, setting));
    return true;
  });

  const p = (key: string) => t(`experiments.hollowwire.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={<RunPauseButton running={running} started={seconds > 0} onRunningChange={setRunning} />}
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} flex flex-wrap gap-2`}>
          {PRESETS.map(({ key, hz }) => (
            <Button
              key={key}
              variant={setup.frequency_hz === hz ? "default" : "secondary"}
              size="sm"
              aria-pressed={setup.frequency_hz === hz}
              onClick={() => change({ frequency_hz: hz })}
            >
              {p(`presets.${key}`)}
            </Button>
          ))}
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <Bars setup={setup} seconds={seconds} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-2" data-no-dock>
            <HoleChart setup={setup} shown={shown} curve={shares} />
            <figcaption className="text-center text-caption text-muted">{p("chart_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <Controls setup={setup} onChange={change} />
          <HollowwireTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
