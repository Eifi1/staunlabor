import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { RowingboatRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/rowingboat";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { RowingboatComputed, RowingboatModel, RowingboatTrick } from "./rowingboat-sections";
import { BoatView, StrokeChart } from "./rowingboat-views";
import { at, figures, run, type Run, type Setup } from "./simulate/rowingboat";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

type Speed = 0.1 | 0.25 | 1;
const SPEEDS: readonly Speed[] = [0.1, 0.25, 1];
const RATE = { lowest: 16, highest: 44 } as const;
const TRAVEL_CM = { lowest: 0, highest: 70 } as const;
const SPEED_M_S = { lowest: 2.5, highest: 6 } as const;
const CREW_KG = { lowest: 40, highest: 120 } as const;
const HULL_KG = { lowest: 10, highest: 100 } as const;
/** The buttons over the page's start: the sliding seat, a rower who sits still, a boat heavier than he. */
const STARTS = [
  ["slides", {}],
  ["still", { travel_m: 0 }],
  ["heavy", { hull_kg: 100 }],
] as const;
/** The preview: a quarter of real time, from the moment, as a share of the stroke, at which the rower glides back. */
const PREVIEW = { speed: 0.25, from: 0.6 } as const;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const strokeOf = (shown: Run) => shown.moments[shown.moments.length - 1].t_s;

/** What a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: keyof Setup) => settingNumber(setting, key, current[key]);
  return {
    crew_kg: n("crew_kg"),
    hull_kg: n("hull_kg"),
    travel_m: n("travel_m"),
    rate: n("rate"),
    speed_m_s: n("speed_m_s"),
  };
}

/** When the boat is fastest, between the strokes or still in the drive, and when slowest. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  setup: Setup,
  shown: Run,
  locale: string,
): string {
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const f = figures(setup, shown);
  const after = f.fastest_s - shown.drive_s;
  return t(`experiments.rowingboat.play.status.${after > 0 ? "glide" : "drive"}`, {
    fast: n(f.fastest_m_s, 1),
    when: n(Math.abs(after), 2),
    slow: n(f.slowest_m_s, 1),
    since: n(f.slowest_s, 2),
  });
}

/**
 * The boat that is fastest while nobody pulls (`experiments.rowingboat`): a sculler on a sliding seat, stroke after stroke, from the
 * browser port (`simulate/rowingboat.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function RowingboatPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.rowingboat as RowingboatRequest | undefined) ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="rowingboat"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.rowingboat.at.boat")}</p>
          <p>{t("experiments.rowingboat.at.watch")}</p>
        </>
      }
      whatHappens={<RowingboatModel />}
      computed={<RowingboatComputed />}
      sweetSpot={<RowingboatTrick setup={start} />}
    >
      {defaults.isPending || !setup || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <RowingboatPlay setup={setup} start={start} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** The sculler at a quarter of real time, for the overview. */
export function RowingboatPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.rowingboat as RowingboatRequest | undefined;
  return start ? <RowingboatPlay setup={start} start={start} preview paused={paused} /> : <PreviewPending />;
}

/** The five sliders: the crew's way in the boat, the stroke, the mean speed and the two masses. */
function Sliders({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.rowingboat.play.${key}`);
  /** One slider; `by` is the slider's unit in the setup's, as centimetres are hundredths of a metre. */
  const slider = (key: keyof Setup, unit: string, range: { lowest: number; highest: number }, by = 1) => ({
    label: p(key),
    hint: p(`${key}_hint`),
    unit,
    min: range.lowest,
    max: range.highest,
    // Rounded: 0.55 m are 55 cm, not 55.00001.
    value: Math.round((1000 * setup[key]) / by) / 1000,
    onChange: (v: number) =>
      onSetup({ ...setup, [key]: Math.round(1e5 * by * clamp(v, range.lowest, range.highest)) / 1e5 }),
  });
  return (
    <>
      <SliderField {...slider("travel_m", "cm", TRAVEL_CM, 0.01)} step={1} digits={0} marks={[50]} />
      <SliderField {...slider("rate", "/min", RATE)} step={0.5} digits={1} marks={[34]} />
      <SliderField {...slider("speed_m_s", "m/s", SPEED_M_S)} step={0.1} digits={1} marks={[4.3]} />
      <SliderField {...slider("hull_kg", "kg", HULL_KG)} step={1} digits={0} marks={[14]} />
      <SliderField {...slider("crew_kg", "kg", CREW_KG)} step={1} digits={0} marks={[84]} />
    </>
  );
}

/** The speeds of boat and rower, and what the unevenness costs. */
function StrokeFigures({ setup, shown }: { setup: Setup; shown: Run }) {
  const { t } = useTranslation();
  const f = figures(setup, shown);
  const tile = (key: string, value: number, digits: number, unit: string) => ({
    key,
    label: t(`experiments.rowingboat.play.${key}`),
    value,
    digits,
    unit,
  });
  return (
    <>
      <Figures
        tiles={[
          tile("fastest", f.fastest_m_s, 1, "m/s"),
          tile("slowest", f.slowest_m_s, 1, "m/s"),
          tile("scatter", f.scatter_pct, 1, "%"),
          tile("crew_fastest", f.crew_fastest_m_s, 1, "m/s"),
          tile("crew_slowest", f.crew_slowest_m_s, 1, "m/s"),
        ]}
      />
      <Figures
        title={t("experiments.rowingboat.play.cost")}
        tiles={[
          tile("drag", f.drag_w, 0, "W"),
          tile("steady", f.steady_w, 0, "W"),
          tile("waste", f.waste_pct, 1, "%"),
          tile("loss", f.loss_pct, 1, "%"),
          tile("race", f.race_s, 1, "s"),
        ]}
      />
    </>
  );
}

function RowingboatPlay({
  setup,
  start,
  onSetup,
  preview = false,
  paused = false,
}: { setup: Setup; start: Setup; onSetup?: (next: Setup) => void } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const shown = useMemo(() => run(setup), [setup]);
  const { running, setRunning } = useRunning({ preview, paused, initially: startsRunning });
  // In strokes, not seconds: so the picture does not jump when another stroke rate is set on the way.
  const [clock, setClock] = useState({ strokes: preview ? PREVIEW.from : 0, metres: 0 });
  const [speed, setSpeed] = useState<Speed>(0.25);

  useFrameLoop(running, (dt) => {
    const seconds = dt * (preview ? PREVIEW.speed : speed);
    setClock(({ strokes, metres }) => ({
      strokes: strokes + seconds / strokeOf(shown),
      metres: metres + seconds * setup.speed_m_s,
    }));
  });

  // A check case's "Set it up": its boat, rower and stroke.
  useCheckSetting("rowingboat", (setting) => {
    if (preview || !onSetup) return false;
    onSetup(setupFrom(setup, setting));
    return true;
  });

  const now = at(shown, (clock.strokes % 1) * strokeOf(shown));
  const scene = <BoatView setup={setup} shown={shown} now={now} metres={clock.metres} />;
  if (preview || !onSetup) return scene;

  const p = (key: string) => t(`experiments.rowingboat.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={<RunPauseButton running={running} onRunningChange={setRunning} started={clock.strokes > 0} />}
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} flex flex-wrap items-end gap-3`}>
          <SpeedToggle speeds={SPEEDS} value={speed} onChange={setSpeed} />
          <div className="flex flex-wrap gap-2">
            {STARTS.map(([key, over]) => (
              <Button key={key} size="sm" variant="secondary" onClick={() => onSetup({ ...start, ...over })}>
                {p(`starts.${key}`)}
              </Button>
            ))}
          </div>
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <StrokeChart setup={setup} shown={shown} clock={now.t_s} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.rowingboat.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <Sliders setup={setup} onSetup={onSetup} />
          {/* Not a `StatusLine`: only the reader's hand changes it. Four lines kept free, or the figures below would jump. */}
          <p className="min-h-[4lh] text-sm font-medium text-primary" role="status">
            {statusOf(t, setup, shown, locale)}
          </p>
          <StrokeFigures setup={setup} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
