import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { ChimneyspiralRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/chimneyspiral";
import { ChimneyspiralComputed, ChimneyspiralModel, ChimneyspiralTrick } from "./chimneyspiral-sections";
import { ChimneyView, TRACE_S, TraceChart, WindChart, type Scene } from "./chimneyspiral-views";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  advance,
  BOUNDS,
  CALM,
  DIAMETER_M,
  figures,
  LEAST_BAND_M_S,
  reachMm,
  type ChimneyFigures,
  type Setup,
} from "./simulate/chimneyspiral";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The chimney as it runs: its clock, its state, how far the air has gone in diameters, and the sway every quarter second. */
interface Live extends Omit<Scene, "setup"> {
  t: number;
  trace: [number, number][];
}

const START: Live = { t: 0, state: CALM, drift: 0, trace: [[0, 0]] };
const SAMPLE_S = 0.25;
/** What the button skips, and how long until a swing has settled. */
const MINUTE_S = 60;
const SETTLED_S = 300;
/** The preview's start: two minutes on, all but settled, and quick to reckon. */
const PREVIEW_S = 120;
/** The vortices run off a little slower than the wind (the vortex street's page). */
const STREET_SPEED = 0.81;

const clamp = (v: number, low: number, high: number) => Math.min(high, Math.max(low, v));

/** The chimney `seconds` later, its sway noted at every full quarter of a second. */
function later(setup: Setup, live: Live, seconds: number): Live {
  let { t, state } = live;
  const trace = [...live.trace];
  const end = t + seconds;
  while (t < end) {
    const next = (Math.floor(t / SAMPLE_S + 1e-6) + 1) * SAMPLE_S;
    const to = Math.min(end, next);
    state = advance(setup, state, to - t);
    t = to;
    if (to === next) trace.push([t, reachMm(setup, state)]);
  }
  const drift = live.drift + (seconds * STREET_SPEED * setup.wind_m_s) / DIAMETER_M;
  return { t, state, drift, trace: trace.filter(([s]) => s >= end - TRACE_S - SAMPLE_S) };
}

/**
 * The chimney with the spiral (`experiments.chimneyspiral`): a steel chimney in a breeze whose vortices fall in with its own
 * swinging, and a spiral that keeps them from it, from the browser port (`simulate/chimneyspiral.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function ChimneyspiralPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.chimneyspiral as ChimneyspiralRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="chimneyspiral"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.chimneyspiral.at.chimney")}</p>
          <p>{t("experiments.chimneyspiral.at.you")}</p>
        </>
      }
      whatHappens={<ChimneyspiralModel />}
      computed={<ChimneyspiralComputed />}
      sweetSpot={<ChimneyspiralTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <ChimneyPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The bare chimney in its full swing, for the overview. */
export function ChimneyspiralPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.chimneyspiral as ChimneyspiralRequest | undefined;
  return start ? <Swinging start={start} preview paused={paused} /> : <PreviewPending />;
}

function Swinging({ start, preview, paused }: { start: Setup } & PreviewMode) {
  const { running } = useRunning({ preview, paused });
  const [live, setLive] = useState(() => later(start, START, PREVIEW_S));
  useFrameLoop(running, (dt) => setLive((was) => later(start, was, dt)));
  return <ChimneyView scene={{ setup: start, ...live }} />;
}

/** Beats closer than this read alike, Hz; a swing this many times the steady one is left over from before. */
const ALIKE_HZ = 0.015;
const LEFT_OVER = { times: 3, mm: 2 };

/** Which of the status lines holds. */
function statusKey(f: ChimneyFigures, reach: number): string {
  if (f.locked) return f.other_mm === null ? "locked" : "either";
  if (reach > LEFT_OVER.times * f.sway_mm && reach > LEFT_OVER.mm) return "left_over";
  if (Math.abs(f.vortex_hz - f.own_hz) < ALIKE_HZ) return "near";
  return f.vortex_hz < f.own_hz ? "slow" : "fast";
}

function Status({ f, reach }: { f: ChimneyFigures; reach: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const mm = (v: number) => n(v, v < 10 ? 1 : 0);
  const values: Record<string, string> = {
    own: n(f.own_hz, 2),
    vortex: n(f.vortex_hz, 2),
    sway: mm(f.sway_mm),
  };
  return (
    <p className="text-sm font-medium text-primary" role="status">
      {t(`experiments.chimneyspiral.play.status.${statusKey(f, reach)}`, values)}
    </p>
  );
}

/** A slider's setting: its key, unit, step, digits and marks. */
interface SliderRow {
  key: keyof Setup;
  unit: string;
  step: number;
  digits: number;
  marks: number[];
}

const SLIDERS: SliderRow[] = [
  { key: "wind_m_s", unit: "m/s", step: 0.01, digits: 2, marks: [3.39] },
  { key: "spiral_pct", unit: "%", step: 1, digits: 0, marks: [30] },
  { key: "decrement", unit: "", step: 0.001, digits: 3, marks: [0.02] },
  { key: "height_m", unit: "m", step: 0.5, digits: 1, marks: [18] },
];

function Sliders({ setup, onChange }: { setup: Setup; onChange: (next: Setup) => void }) {
  const { t } = useTranslation();
  return SLIDERS.map(({ key, unit, step, digits, marks }) => {
    const [low, high] = BOUNDS[key];
    return (
      <SliderField
        key={key}
        label={t(`experiments.chimneyspiral.play.${key}`)}
        unit={unit}
        value={setup[key]}
        min={low}
        max={high}
        step={step}
        digits={digits}
        marks={marks}
        hint={t(`experiments.chimneyspiral.play.${key}_hint`)}
        onChange={(v) => onChange({ ...setup, [key]: clamp(v, low, high) })}
      />
    );
  });
}

/** Below this Scruton number the chimney standard's rule for spirals does not hold. */
const LEAST_SCRUTON = 8;

function Tiles({ setup, f, reach }: { setup: Setup; f: ChimneyFigures; reach: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.chimneyspiral.play.${key}`, o);
  const band = { low: formatNumber(f.lowest_m_s, 2, locale), high: formatNumber(f.highest_m_s, 2, locale) };
  const outside = setup.spiral_pct > 0 && f.scruton < LEAST_SCRUTON;
  return (
    <Figures
      tiles={[
        { key: "now", label: p("now"), value: reach, digits: 1, unit: "mm" },
        { key: "steady", label: p("steady"), value: f.sway_mm, digits: 1, unit: "mm" },
        { key: "own", label: p("own"), value: f.own_hz, digits: 2, unit: "Hz" },
        { key: "vortex", label: p("vortex"), value: f.vortex_hz, digits: 2, unit: "Hz" },
        {
          key: "band",
          label: p("band"),
          value: f.highest_m_s - f.lowest_m_s,
          digits: 2,
          unit: "m/s",
          note: f.highest_m_s - f.lowest_m_s > LEAST_BAND_M_S ? p("band_note", band) : p("band_none"),
        },
        { key: "push", label: p("push"), value: 100 * f.push, digits: 0, unit: "%" },
        {
          key: "scruton",
          label: p("scruton"),
          value: f.scruton,
          digits: 1,
          note: outside ? p("scruton_low") : undefined,
        },
      ]}
    />
  );
}

function ChimneyPlay({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({});
  const [setup, setSetup] = useState<Setup>(start);
  const [live, setLive] = useState<Live>(START);
  const f = useMemo(() => figures(setup), [setup]);
  const reach = reachMm(setup, live.state);
  const scene: Scene = { setup, state: live.state, drift: live.drift };
  const p = (key: string) => t(`experiments.chimneyspiral.play.${key}`);

  useFrameLoop(running, (dt) => setLive((was) => later(setup, was, dt)));

  // A check case's "Set it up": its chimney in its wind, the swing settled from rest.
  useCheckSetting("chimneyspiral", (setting) => {
    const next: Setup = { ...setup };
    for (const { key } of SLIDERS) next[key] = clamp(settingNumber(setting, key, setup[key]), ...BOUNDS[key]);
    setSetup(next);
    setLive(later(next, START, SETTLED_S));
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} started={live.t > 0} />
          <RestartButton onClick={() => setLive(START)} onRunningChange={setRunning} />
          <Button variant="secondary" size="sm" onClick={() => setLive((was) => later(setup, was, MINUTE_S))}>
            {p("minute")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setSetup({ ...setup, wind_m_s: clamp(f.critical_m_s, ...BOUNDS.wind_m_s) })}
          >
            {p("to_critical")}
          </Button>
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <ChimneyView scene={scene} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <WindChart scene={scene} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.chimneyspiral.chart.wind_caption")}
            </figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <TraceChart trace={live.trace} now={live.t} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.chimneyspiral.chart.time_caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <Status f={f} reach={reach} />
          <Sliders setup={setup} onChange={setSetup} />
          <Tiles setup={setup} f={f} reach={reach} />
        </div>
      </div>
    </WidgetCard>
  );
}
