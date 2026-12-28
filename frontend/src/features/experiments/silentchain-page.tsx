import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { SilentchainRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/silentchain";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { SilentchainComputed, SilentchainModel, SilentchainTrick } from "./silentchain-sections";
import { ArrivalChart, ChainView, percent } from "./silentchain-views";
import { BOUNDS, figures, type ChainFigures, type Setup } from "./simulate/silentchain";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The page runs so many times slower than the hand: at the fastest beat some two swings a second are left. */
const SLOWER = 4;
/** The buttons' beats, Hz: with the balls of the start one runs through, one lies in the gap, one runs through again. */
const BEATS = { slow: 1.5, middle: 3.5, fast: 5 } as const;
/** The preview's beats, Hz, the gap's first, and how long each is shown, s. */
const PREVIEW_BEATS = [3.5, 1.5, 4.8];
const PREVIEW_S = 5;
/** From this share on a swing counts as having come through. */
const THROUGH = 0.5;

const clamp = (v: number, low: number, high: number) => Math.min(high, Math.max(low, v));

/**
 * Tones a chain will not pass (`experiments.silentchain`): a hand shakes a cord with light and heavy balls in turn, beside one with
 * equal balls, from the browser port (`simulate/silentchain.ts`, held to the engine by `simulate.test.ts`). No route: the start comes
 * with the defaults.
 */
export function SilentchainPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.silentchain as SilentchainRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="silentchain"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.silentchain.at.chain")}</p>
          <p>{t("experiments.silentchain.at.you")}</p>
        </>
      }
      whatHappens={<SilentchainModel />}
      computed={<SilentchainComputed />}
      sweetSpot={<SilentchainTrick start={start ?? null} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <ChainPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The gap's beat, a slow one and a fast one, one after the other, for the overview. */
export function SilentchainPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.silentchain as SilentchainRequest | undefined;
  return start ? <Beats start={start} preview paused={paused} /> : <PreviewPending />;
}

/** Where in the hand's beat it is after `dt` seconds more on the screen, radians. */
const turned = (phase: number, beatHz: number, dt: number) =>
  (phase + (2 * Math.PI * beatHz * dt) / SLOWER) % (2 * Math.PI);

function Beats({ start, preview, paused }: { start: Setup } & PreviewMode) {
  const { running } = useRunning({ preview, paused });
  const [clock, setClock] = useState({ s: 0, phase: 0 });
  const beatAt = (s: number) => PREVIEW_BEATS[Math.floor(s / PREVIEW_S) % PREVIEW_BEATS.length];
  useFrameLoop(running, (dt) =>
    setClock((was) => ({
      s: (was.s + dt) % (PREVIEW_S * PREVIEW_BEATS.length),
      phase: turned(was.phase, beatAt(was.s), dt),
    })),
  );
  const beat_hz = beatAt(clock.s);
  const setup = useMemo(() => ({ ...start, beat_hz }), [start, beat_hz]);
  return <ChainView setup={setup} phase={clock.phase} />;
}

/** Which of the status lines holds. */
function statusKey(f: ChainFigures): string {
  if (f.region === "gap") return f.arrives < THROUGH ? "gap" : "thin";
  if (f.region === "above") return "above";
  if (f.arrives < THROUGH) return "edge";
  return f.region;
}

function Status({ setup, f }: { setup: Setup; f: ChainFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const values: Record<string, string> = {
    hz: formatNumber(setup.beat_hz, 2, locale),
    pair: formatNumber(100 * f.per_pair, 0, locale),
    pct: percent(f.arrives, locale),
  };
  return (
    <p className="text-sm font-medium text-primary" role="status">
      {t(`experiments.silentchain.play.status.${statusKey(f)}`, values)}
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
  { key: "beat_hz", unit: "Hz", step: 0.01, digits: 2, marks: Object.values(BEATS) },
  { key: "heavy_g", unit: "g", step: 1, digits: 0, marks: [150] },
  { key: "light_g", unit: "g", step: 1, digits: 0, marks: [50] },
];

function Sliders({ setup, onChange }: { setup: Setup; onChange: (next: Setup) => void }) {
  const { t } = useTranslation();
  return SLIDERS.map(({ key, unit, step, digits, marks }) => {
    const [low, high] = BOUNDS[key];
    return (
      <SliderField
        key={key}
        label={t(`experiments.silentchain.play.${key}`)}
        unit={unit}
        value={setup[key]}
        min={low}
        max={high}
        step={step}
        digits={digits}
        marks={marks}
        hint={t(`experiments.silentchain.play.${key}_hint`)}
        onChange={(v) => onChange({ ...setup, [key]: clamp(v, low, high) })}
      />
    );
  });
}

/** A share's digits in a tile: as `percent` writes it. */
const shareDigits = (share: number) => (share < 0.1 ? 1 : 0);

function Tiles({ f }: { f: ChainFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.silentchain.play.${key}`, o);
  const share = (key: string, value: number, note?: string) => ({
    key,
    label: p(key),
    value: 100 * value,
    digits: shareDigits(value),
    unit: "%",
    note,
  });
  return (
    <Figures
      tiles={[
        share("arrives", f.arrives),
        share("even_arrives", f.even_arrives, p("even_note", { hz: formatNumber(f.even_top_hz, 2, locale) })),
        share("per_pair", f.per_pair),
        { key: "heavy_swing", label: p("heavy_swing"), value: f.heavy_swing, digits: 2, unit: "×" },
        { key: "low_end", label: p("low_end"), value: f.low_end_hz, digits: 2, unit: "Hz" },
        { key: "high_start", label: p("high_start"), value: f.high_start_hz, digits: 2, unit: "Hz" },
        { key: "top", label: p("top"), value: f.top_hz, digits: 2, unit: "Hz" },
        { key: "power", label: p("power"), value: f.power_mw, digits: 2, unit: "mW" },
      ]}
    />
  );
}

function ChainPlay({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({});
  const [setup, setSetup] = useState<Setup>(start);
  const [phase, setPhase] = useState(0);
  const f = useMemo(() => figures(setup), [setup]);
  const p = (key: string, o?: Record<string, string>) => t(`experiments.silentchain.play.${key}`, o);

  useFrameLoop(running, (dt) => setPhase((was) => turned(was, setup.beat_hz, dt)));

  // A check case's "Set it up": its balls and its beat.
  useCheckSetting("silentchain", (setting) => {
    const next = { ...setup };
    for (const { key } of SLIDERS) next[key] = clamp(settingNumber(setting, key, setup[key]), ...BOUNDS[key]);
    setSetup(next);
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={<RunPauseButton running={running} onRunningChange={setRunning} started={phase > 0} />}
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} flex flex-wrap gap-2`}>
          {(Object.keys(BEATS) as (keyof typeof BEATS)[]).map((key) => (
            <Button key={key} variant="secondary" size="sm" onClick={() => setSetup({ ...setup, beat_hz: BEATS[key] })}>
              {p(`beats.${key}`, { hz: formatNumber(BEATS[key], 1, locale) })}
            </Button>
          ))}
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <ChainView setup={setup} phase={phase} />
            <figcaption className="text-center text-caption text-muted">
              {p("caption", { slower: formatNumber(SLOWER, 0, locale) })}
            </figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <ArrivalChart setup={setup} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.silentchain.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <Status setup={setup} f={f} />
          <Sliders setup={setup} onChange={setSetup} />
          <Tiles f={f} />
        </div>
      </div>
    </WidgetCard>
  );
}
