import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import type { CentrifugeRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { CentrifugeComputed, CentrifugeModel, CentrifugeTrick } from "./centrifuge-sections";
import { ClearChart, percent, SpinView, timeParts, type Scene } from "./centrifuge-views";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/centrifuge";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  BOUNDS,
  clearPct,
  edgeMm,
  figures,
  paceMmS,
  TUBE_MM,
  type CentrifugeFigures,
  type Setup,
} from "./simulate/centrifuge";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The two tubes since they were mixed: the clock, and how far a lone clump would have sunk in each, mm. */
type Live = Omit<Scene, "setup">;

const MIXED: Live = { t: 0, spun: 0, rack: 0 };
/** Twenty seconds of the tubes pass in one of the page's. */
const TIME_LAPSE = 20;
const TEN_MINUTES_S = 600;
const DAY_S = 86400;
/** The clock stops after two months, where the chart ends too. */
const LAST_S = 60 * DAY_S;
/** The preview starts after a minute and a half, half separated, and begins again after ten. */
const PREVIEW_S = 90;

const clamp = (v: number, low: number, high: number) => Math.min(high, Math.max(low, v));

/** Both tubes `seconds` later, the spun one at the rotor's present speed. */
function later(setup: Setup, { t, spun, rack }: Live, seconds: number): Live {
  const passed = Math.min(seconds, LAST_S - t);
  const { pull } = figures(setup);
  return {
    t: t + passed,
    spun: spun + paceMmS(setup.cells, pull) * passed,
    rack: rack + paceMmS(setup.cells, 1) * passed,
  };
}

/**
 * Heavier than on Earth (`experiments.centrifuge`): a tube of blood in a centrifuge beside the same tube in a rack, from the
 * browser port (`simulate/centrifuge.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function CentrifugePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.centrifuge as CentrifugeRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="centrifuge"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.centrifuge.at.blood")}</p>
          <p>{t("experiments.centrifuge.at.you")}</p>
        </>
      }
      whatHappens={<CentrifugeModel />}
      computed={<CentrifugeComputed />}
      sweetSpot={start ? <CentrifugeTrick start={start} /> : null}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <SpinPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The two tubes as they separate, over and over, for the overview. */
export function CentrifugePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.centrifuge as CentrifugeRequest | undefined;
  return start ? <Spinning start={start} preview paused={paused} /> : <PreviewPending />;
}

function Spinning({ start, preview, paused }: { start: Setup } & PreviewMode) {
  const { running } = useRunning({ preview, paused });
  const [live, setLive] = useState(() => later(start, MIXED, PREVIEW_S));
  useFrameLoop(running, (dt) => setLive((was) => (was.t > TEN_MINUTES_S ? MIXED : later(start, was, dt * TIME_LAPSE))));
  return <SpinView scene={{ setup: start, ...live }} />;
}

/** From this share of clear plasma on a tube is called all but separated, %. */
const NEARLY_ALL = 80;

/** Which of the status lines holds. */
function statusKey(setup: Setup, live: Live, spun: number): string {
  if (live.t === 0) return "mixed";
  if (setup.rpm === 0) return "standing";
  return spun >= NEARLY_ALL ? "separated" : "spinning";
}

function Status({ scene }: { scene: Scene }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const spun = clearPct(scene.spun, scene.setup.haematocrit_pct);
  const values: Record<string, string> = {
    spun: percent(spun, locale),
    rack: percent(clearPct(scene.rack, scene.setup.haematocrit_pct), locale),
  };
  return (
    <StatusLine>{t(`experiments.centrifuge.play.status.${statusKey(scene.setup, scene, spun)}`, values)}</StatusLine>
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

/** The turns' unit is a word of the language and comes from the catalogue. */
const SLIDERS: SliderRow[] = [
  { key: "rpm", unit: "", step: 10, digits: 0, marks: [3000] },
  { key: "radius_cm", unit: "cm", step: 0.5, digits: 1, marks: [14] },
  { key: "cells", unit: "", step: 1, digits: 0, marks: [15] },
  { key: "haematocrit_pct", unit: "%", step: 1, digits: 0, marks: [45] },
];

function Sliders({ setup, onChange }: { setup: Setup; onChange: (key: keyof Setup, value: number) => void }) {
  const { t } = useTranslation();
  return SLIDERS.map(({ key, unit, step, digits, marks }) => {
    const [low, high] = BOUNDS[key];
    return (
      <SliderField
        key={key}
        label={t(`experiments.centrifuge.play.${key}`)}
        unit={key === "rpm" ? t("experiments.centrifuge.units.rpm") : unit}
        value={setup[key]}
        min={low}
        max={high}
        step={step}
        digits={digits}
        marks={marks}
        readoutClassName={key === "rpm" ? "w-36" : undefined}
        hint={t(`experiments.centrifuge.play.${key}_hint`)}
        onChange={(v) => onChange(key, clamp(v, low, high))}
      />
    );
  });
}

function Tiles({ scene, f }: { scene: Scene; f: CentrifugeFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.centrifuge.play.${key}`);
  const time = (key: string, seconds: number) => {
    const { value, digits, unit } = timeParts(seconds);
    return { key, label: p(key), value, digits, unit: t(`experiments.centrifuge.units.${unit}`) };
  };
  const clear = TUBE_MM - edgeMm(scene.spun, scene.setup.haematocrit_pct);
  return (
    <Figures
      tiles={[
        { key: "rcf", label: p("rcf"), value: f.rcf, digits: f.rcf < 9.95 ? 1 : 0, unit: "g" },
        { key: "crowd", label: p("crowd"), value: f.crowd_um_s, digits: f.crowd_um_s < 9.95 ? 2 : 0, unit: "µm/s" },
        { key: "alone", label: p("alone"), value: f.alone_um_s, digits: f.alone_um_s < 9.95 ? 2 : 0, unit: "µm/s" },
        { key: "clear", label: p("clear"), value: clear, digits: 1, unit: "mm" },
        time("half", f.half_s),
        time("rack_half", f.rack_half_s),
        time("same", scene.spun / paceMmS(scene.setup.cells, 1)),
      ]}
    />
  );
}

function SpinPlay({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({});
  const [setup, setSetup] = useState<Setup>(start);
  const [live, setLive] = useState<Live>(MIXED);
  const f = useMemo(() => figures(setup), [setup]);
  const scene: Scene = { setup, ...live };
  const p = (key: string) => t(`experiments.centrifuge.play.${key}`);

  useFrameLoop(running, (dt) => setLive((was) => later(setup, was, dt * TIME_LAPSE)));

  /** Other blood is freshly mixed; the rotor's speed and size may change while the tubes go on. */
  const change = (key: keyof Setup, value: number) => {
    setSetup({ ...setup, [key]: value });
    if (key === "cells" || key === "haematocrit_pct") setLive(MIXED);
  };

  // A check case's "Set it up": its blood in its rotor, after its minutes, held there.
  useCheckSetting("centrifuge", (setting) => {
    const next: Setup = { ...setup };
    for (const { key } of SLIDERS) next[key] = clamp(settingNumber(setting, key, setup[key]), ...BOUNDS[key]);
    setSetup(next);
    setLive(later(next, MIXED, 60 * clamp(settingNumber(setting, "minutes", 10), 0, 60)));
    setRunning(false);
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} started={live.t > 0} />
          <RestartButton onClick={() => setLive(MIXED)} onRunningChange={setRunning} />
          <Button variant="secondary" size="sm" onClick={() => setLive((was) => later(setup, was, TEN_MINUTES_S))}>
            {p("ten_minutes")}
          </Button>
          <Button variant="secondary" size="sm" onClick={() => setLive((was) => later(setup, was, DAY_S))}>
            {p("one_day")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <SpinView scene={scene} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <ClearChart scene={scene} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.centrifuge.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <Status scene={scene} />
          <Sliders setup={setup} onChange={change} />
          <Tiles scene={scene} f={f} />
        </div>
      </div>
    </WidgetCard>
  );
}
