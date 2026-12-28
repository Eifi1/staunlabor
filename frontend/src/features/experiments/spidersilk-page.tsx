import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { SpidersilkRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine } from "@/shared/ui/status-line";
import { Figures as FigureTiles, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/spidersilk";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  figures,
  flight,
  moment,
  ON_M,
  type Figures,
  type Flight,
  type Moment,
  type Setup,
} from "./simulate/spidersilk";
import { SpidersilkComputed, SpidersilkModel, SpidersilkTrick } from "./spidersilk-sections";
import { SceneView, StretchChart } from "./spidersilk-views";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

type Speed = 0.05 | 0.25 | 1;
const SPEEDS: readonly Speed[] = [0.05, 0.25, 1];

/** The sliders, in the order they stand in: the engine's bounds. */
const SLIDERS = [
  { key: "mass_mg", unit: "mg", lowest: 5, highest: 750, step: 1, digits: 0 },
  { key: "speed_m_s", unit: "m/s", lowest: 0.5, highest: 4, step: 0.05, digits: 2 },
  { key: "threads", unit: "", lowest: 1, highest: 4, step: 1, digits: 0 },
  { key: "diameter_um", unit: "µm", lowest: 1, highest: 6, step: 0.01, digits: 2 },
  { key: "loss_pct", unit: "%", lowest: 5, highest: 70, step: 1, digits: 0 },
] as const;
/** The buttons: what each changes on the page's start. */
const PLACES = [
  ["start", {}],
  ["heavy", { mass_mg: 300 }],
  ["two", { mass_mg: 300, threads: 2 }],
  ["rubber", { loss_pct: 5 }],
] as const;
/** The preview: a twentieth of real time, then the insect hangs there for this long, s of the catch's time. */
const PREVIEW = { speed: 0.05, rest: 0.1 } as const;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
/** When the insect sets out for the web: this long before it touches, below naught. */
const setsOut = (s: Setup) => -ON_M / s.speed_m_s;

/** The catch a check case asks for, over the reader's. */
function setupFrom(s: Setup, setting: CheckSetting): Setup {
  const n = (key: keyof Setup) => settingNumber(setting, key, s[key]);
  return {
    mass_mg: n("mass_mg"),
    speed_m_s: n("speed_m_s"),
    threads: Math.round(n("threads")),
    diameter_um: n("diameter_um"),
    loss_pct: n("loss_pct"),
  };
}

/** Which sentence fits the moment. */
function sentenceOf(f: Flight, now: Moment, clock: number | null): string {
  if (clock === null) return "ready";
  if (clock < 0) return "coming";
  if (now.torn) return "torn";
  if (clock >= f.end_s) return "caught";
  if (now.back) return "back";
  return f.torn || clock < f.pulls[1].start_s ? "out" : "through";
}

function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  f: Flight,
  shown: Figures,
  clock: number | null,
  locale: string,
): string {
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const now = moment(f, clock ?? setsOut(f.setup));
  return t(`experiments.spidersilk.play.status.${sentenceOf(f, now, clock)}`, {
    energy: n(shown.energy_uj, shown.energy_uj < 10 ? 1 : 0),
    capacity: n(shown.capacity_uj, 0),
    cm: n(100 * Math.abs(now.offset_m), 1),
    most: n(100 * shown.reach_m, 1),
    v: n(now.speed_m_s, 2),
    heat: n((100 * now.heat_uj) / shown.energy_uj, 0),
    pulls: n(shown.pulls, 0),
    needed: n(shown.needed, 0),
  });
}

/**
 * The web that swallows an impact (`experiments.spidersilk`): an insect flies into an orb web, the struck radial stretches, brakes it and
 * turns its energy to heat, or tears; from the browser port (`simulate/spidersilk.ts`, held to the engine by `simulate.test.ts`). No
 * route: the start comes with the defaults.
 */
export function SpidersilkPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.spidersilk as SpidersilkRequest | undefined) ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="spidersilk"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.spidersilk.at.web")}</p>
          <p>{t("experiments.spidersilk.at.thread")}</p>
          <p>{t("experiments.spidersilk.at.real")}</p>
        </>
      }
      whatHappens={<SpidersilkModel />}
      computed={<SpidersilkComputed />}
      sweetSpot={<SpidersilkTrick setup={start} />}
    >
      {defaults.isPending || !setup || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <SpidersilkPlay start={start} setup={setup} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** The insect caught again and again, in slow motion, for the overview. */
export function SpidersilkPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.spidersilk as SpidersilkRequest | undefined;
  return start ? <SpidersilkPlay start={start} setup={start} preview paused={paused} /> : <PreviewPending />;
}

/** What is happening, the insect and the web, and the figures, in the column beside the views. */
function SpidersilkControls({
  caught,
  onSetup,
  shown,
  clock,
}: {
  caught: Flight;
  onSetup: (next: Setup) => void;
  shown: Figures;
  clock: number | null;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { setup } = caught;
  const p = (key: string) => t(`experiments.spidersilk.play.${key}`);
  return (
    <>
      {/* Three lines kept free: the sentences on the way are shorter, and the sliders below would jump. */}
      <StatusLine
        className="min-h-[3lh] text-sm font-medium text-primary"
        widest={[statusOf(t, caught, shown, 0, locale), statusOf(t, caught, shown, 0.9999 * shown.stop_s, locale)]}
      >
        {statusOf(t, caught, shown, clock, locale)}
      </StatusLine>
      {SLIDERS.map(({ key, unit, lowest, highest, step, digits }) => (
        <SliderField
          key={key}
          label={p(key)}
          hint={p(`${key}_hint`)}
          unit={unit}
          min={lowest}
          max={highest}
          step={step}
          digits={digits}
          value={setup[key]}
          onChange={(v) => {
            const next = clamp(v, lowest, highest);
            onSetup({ ...setup, [key]: key === "threads" ? Math.round(next) : next });
          }}
        />
      ))}
      <FigureTiles
        tiles={[
          {
            key: "energy",
            label: p("energy"),
            value: shown.energy_uj,
            digits: shown.energy_uj < 10 ? 1 : 0,
            unit: "µJ",
          },
          { key: "capacity", label: p("capacity"), value: shown.capacity_uj, digits: 0, unit: "µJ" },
          { key: "needed", label: p("needed"), value: shown.needed, digits: 0 },
          { key: "reach", label: p("reach"), value: 100 * shown.reach_m, digits: 1, unit: "cm" },
          { key: "strain", label: p("strain"), value: shown.strain_pct, digits: 1, unit: "%" },
          {
            key: "stop",
            label: p(shown.holds ? "stop" : "stop_torn"),
            value: 1000 * shown.stop_s,
            digits: 0,
            unit: "ms",
          },
          { key: "force", label: p("force"), value: shown.force_mn, digits: 1, unit: "mN" },
          { key: "weights", label: p("weights"), value: shown.weights, digits: 1 },
          {
            key: "after",
            label: p(shown.holds ? "after" : "after_torn"),
            value: shown.after_m_s,
            digits: 2,
            unit: "m/s",
          },
        ]}
      />
    </>
  );
}

function SpidersilkPlay({
  start,
  setup,
  onSetup,
  preview = false,
  paused = false,
}: { start: Setup; setup: Setup; onSetup?: (next: Setup) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [clock, setClock] = useState<number | null>(null);
  const [speed, setSpeed] = useState<Speed>(0.05);
  const caught = useMemo(() => flight(setup), [setup]);
  const shown = figures(caught);
  const end = caught.end_s;
  const begin = setsOut(setup);

  useFrameLoop(running, (dt) => {
    const next = (clock ?? begin) + dt * (preview ? PREVIEW.speed : speed);
    if (preview) {
      setClock(next > end + PREVIEW.rest ? begin : next);
      return;
    }
    if (next >= end) setRunning(false);
    setClock(Math.min(next, end));
  });

  /** The insect sets out; for a reader who asked for reduced motion, the end of it at once. */
  const fly = () => {
    const moves = startsRunning();
    setClock(moves ? begin : end);
    setRunning(moves);
  };
  const run = (next: boolean) => {
    if (next && (clock === null || clock >= end)) fly();
    else setRunning(next);
  };
  /** Another catch: the web is whole again and the insect before it. */
  const change = (next: Setup) => {
    setRunning(false);
    setClock(null);
    onSetup?.(next);
  };

  // A check case's "Set it up": its insect and its web.
  useCheckSetting("spidersilk", (setting) => {
    if (preview || !onSetup) return false;
    change(setupFrom(setup, setting));
    return true;
  });

  const now = moment(caught, clock ?? begin);
  const scene = <SceneView setup={setup} now={now} />;
  if (preview || !onSetup) return scene;

  const p = (key: string) => t(`experiments.spidersilk.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button size="sm" onClick={fly}>
            {p("fly")}
          </Button>
          <RunPauseButton running={running} onRunningChange={run} started={clock !== null && clock < end} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} flex flex-wrap items-end gap-3`}>
          <SpeedToggle speeds={SPEEDS} value={speed} onChange={setSpeed} />
          <div className="flex flex-wrap gap-2">
            {PLACES.map(([key, place]) => (
              <Button key={key} size="sm" variant="secondary" onClick={() => change({ ...start, ...place })}>
                {p(`places.${key}`)}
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
            <StretchChart caught={caught} now={now} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.spidersilk.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SpidersilkControls caught={caught} onSetup={change} shown={shown} clock={clock} />
        </div>
      </div>
    </WidgetCard>
  );
}
