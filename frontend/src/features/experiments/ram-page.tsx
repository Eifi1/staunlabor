import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { RamRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/ram";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { RamComputed, RamModel, RamTrick } from "./ram-sections";
import { BeatChart, SceneView } from "./ram-views";
import { LIFT, OPEN, RUN, figures, moment, type Moment, type Ram, type RamFigures } from "./simulate/ram";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The sliders' ends: the fall and the lift in m, the drive pipe in m and mm, the valve's speed in m/s. */
const SUPPLY = { lowest: 0.5, highest: 5 } as const;
const DELIVERY = { lowest: 6, highest: 200 } as const;
const LENGTH = { lowest: 2, highest: 40 } as const;
const DIAMETER_MM = { lowest: 20, highest: 110 } as const;
const CLOSING = { lowest: 0.2, highest: 3 } as const;
/** How fast the twin's clock runs: real time, slowed four and twenty times. */
const SPEEDS = [1, 0.25, 0.05] as const;
type Speed = (typeof SPEEDS)[number];
/** The preview's clock, times real time, and how long it runs before it starts again, s of the ram's time. */
const PREVIEW_RATE = 0.25;
const PREVIEW_LOOP_S = 4;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The ram a check case asks for, over the reader's. */
function setupFrom(current: Ram, setting: CheckSetting): Ram {
  const n = (key: keyof Ram) => settingNumber(setting, key, current[key]);
  return {
    supply_m: n("supply_m"),
    delivery_m: n("delivery_m"),
    length_m: n("length_m"),
    diameter_m: n("diameter_m"),
    closing_m_s: n("closing_m_s"),
  };
}

/**
 * The pump without a motor (`experiments.ram`): a hydraulic ram beating by
 * itself, its water speeding up, the waste valve slamming and the hammer
 * lifting part of it to a tank far above the source. From the browser port
 * (`simulate/ram.ts`, held to the engine by `simulate.test.ts`). No route: the
 * start comes with the defaults.
 */
export function RamPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.ram as RamRequest | undefined) ?? null;
  const [chosen, setRam] = useState<Ram | null>(null);
  const ram = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="ram"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.ram.at.pipe")}</p>
          <p>{t("experiments.ram.at.hammer")}</p>
          <p>{t("experiments.ram.at.no_motor")}</p>
        </>
      }
      whatHappens={<RamModel />}
      computed={<RamComputed />}
      sweetSpot={<RamTrick ram={ram} />}
    >
      {defaults.isPending || !ram ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <RamPlay ram={ram} onRam={setRam} />
      )}
    </ExhibitFrame>
  );
}

/** The page's ram beating, slowed four times, again and again, for the overview. */
export function RamPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.ram as RamRequest | undefined;
  return start ? <RamPlay ram={start} preview paused={paused} /> : <PreviewPending />;
}

type Say = (key: string, o?: Record<string, string>) => string;

/** What the reader is told: at rest, rising, lifting, both shut, too weak, never shutting. */
function statusOf(s: Say, ram: Ram, shown: RamFigures, now: Moment, started: boolean, locale: string) {
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  if (!started) return s("rest");
  if (now.phase === RUN) return s("run", { top: n(shown.top_m_s, 2), vc: n(ram.closing_m_s, 2) });
  if (shown.surges === 0) return s("weak", { hammer: n(shown.hammer_m, 0), hd: n(ram.delivery_m, 0) });
  if (now.phase === OPEN) return s("open", { v: n(now.speed_m_s, 2), vc: n(ram.closing_m_s, 2) });
  if (now.phase === LIFT) return s("lift", { hd: n(ram.delivery_m, 0), v: n(now.speed_m_s, 3) });
  return s("shut");
}

/** The sliders, the status and the figures, in the column beside the views. */
function RamControls({
  ram,
  onRam,
  shown,
  now,
  started,
}: {
  ram: Ram;
  onRam: (next: Ram) => void;
  shown: RamFigures;
  now: Moment;
  started: boolean;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.ram.play.${key}`);
  const slider = (key: string, unit: string, value: number, range: { lowest: number; highest: number }) => ({
    label: p(key),
    hint: p(`${key}_hint`),
    unit,
    value,
    min: range.lowest,
    max: range.highest,
  });
  // The tank always half a metre above the source, as the engine asks.
  const fall = (v: number) => {
    const supply = clamp(v, SUPPLY.lowest, SUPPLY.highest);
    onRam({ ...ram, supply_m: supply, delivery_m: Math.max(ram.delivery_m, supply + 0.5) });
  };
  return (
    <>
      <SliderField {...slider("supply", "m", ram.supply_m, SUPPLY)} step={0.1} digits={1} marks={[3]} onChange={fall} />
      <SliderField
        {...slider("delivery", "m", ram.delivery_m, DELIVERY)}
        step={1}
        digits={0}
        marks={[35]}
        onChange={(v) =>
          onRam({ ...ram, delivery_m: clamp(v, Math.max(DELIVERY.lowest, ram.supply_m + 0.5), DELIVERY.highest) })
        }
      />
      <SliderField
        {...slider("length", "m", ram.length_m, LENGTH)}
        step={0.1}
        digits={1}
        marks={[11.9]}
        onChange={(v) => onRam({ ...ram, length_m: clamp(v, LENGTH.lowest, LENGTH.highest) })}
      />
      <SliderField
        {...slider("diameter", "mm", ram.diameter_m * 1000, DIAMETER_MM)}
        step={1}
        digits={0}
        marks={[38]}
        onChange={(v) => onRam({ ...ram, diameter_m: clamp(v, DIAMETER_MM.lowest, DIAMETER_MM.highest) / 1000 })}
      />
      <SliderField
        {...slider("closing", "m/s", ram.closing_m_s, CLOSING)}
        step={0.05}
        digits={2}
        marks={[1.2]}
        onChange={(v) => onRam({ ...ram, closing_m_s: clamp(v, CLOSING.lowest, CLOSING.highest) })}
      />
      <StatusLine>
        {statusOf((key, o) => t(`experiments.ram.play.status.${key}`, o), ram, shown, now, started, locale)}
      </StatusLine>
      <Figures
        tiles={[
          { key: "beats", label: p("beats_tile"), value: shown.per_minute, digits: 1, unit: p("per_minute_unit") },
          { key: "lifted", label: p("lifted_tile"), value: shown.lifted_l * 1000, digits: 1, unit: "mL" },
          { key: "day", label: p("day_tile"), value: shown.lifted_l_day, digits: 0, unit: "L" },
          { key: "share", label: p("share_tile"), value: 100 * shown.share, digits: 2, unit: "%" },
          { key: "efficiency", label: p("efficiency_tile"), value: 100 * shown.efficiency, digits: 0, unit: "%" },
          { key: "hammer", label: p("hammer_tile"), value: shown.hammer_m, digits: 0, unit: "m" },
          { key: "ceiling", label: p("ceiling_tile"), value: shown.ceiling_m, digits: 1, unit: "m" },
          { key: "drawn", label: p("drawn_tile"), value: shown.drawn_l_min, digits: 1, unit: "L/min" },
        ]}
      />
    </>
  );
}

function RamPlay({
  ram,
  onRam,
  preview = false,
  paused = false,
}: { ram: Ram; onRam?: (next: Ram) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [clock, setClock] = useState(0);
  const [started, setStarted] = useState(preview);
  const [speed, setSpeed] = useState<Speed>(0.25);
  const shown = useMemo(() => figures(ram), [ram]);
  const now = started ? moment(ram, clock) : moment(ram, 0);

  useFrameLoop(running, (dt) => {
    if (preview) {
      setClock((c) => (c + dt * PREVIEW_RATE) % PREVIEW_LOOP_S);
      return;
    }
    setClock((c) => c + dt * speed);
  });

  // A check case's "Set it up": its ram, started from rest.
  useCheckSetting("ram", (setting) => {
    if (preview || !onRam) return false;
    onRam(setupFrom(ram, setting));
    setClock(0);
    setStarted(true);
    setRunning(true);
    return true;
  });

  const scene = <SceneView ram={ram} shown={shown} now={now} />;
  if (preview || !onRam) return scene;

  const p = (key: string) => t(`experiments.ram.play.${key}`);
  /** At rest, the run starts the ram: the waste valve opened by hand. */
  const run = (on: boolean) => {
    if (on) setStarted(true);
    setRunning(on);
  };
  const restart = () => {
    setClock(0);
    setStarted(false);
  };
  /** Another ram starts anew from rest, running on if it ran. */
  const change = (next: Ram) => {
    setClock(0);
    onRam(next);
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={run} started={started} />
          <RestartButton onClick={restart} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <SpeedToggle speeds={SPEEDS} value={speed} onChange={setSpeed} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-2">
            <BeatChart ram={ram} shown={shown} now={now} clock={started ? clock : 0} />
            <figcaption className="text-center text-caption text-muted">{p("chart_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <RamControls ram={ram} onRam={change} shown={shown} now={now} started={started} />
        </div>
      </div>
    </WidgetCard>
  );
}
