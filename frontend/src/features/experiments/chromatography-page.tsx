import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Shuffle } from "lucide-react";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { ChromatographyRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { ChromatographyComputed, ChromatographyModel, ChromatographyTrick } from "./chromatography-sections";
import { StripView } from "./chromatography-views";
import { CHECKS } from "./checks/chromatography";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { IconAction, RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  APART,
  HOLD,
  PENS,
  STEP,
  STROKE,
  TIME,
  figures,
  type Pen,
  type Strip,
  type StripFigures,
} from "./simulate/chromatography";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The widest numbers the status line comes to from the start, so that its line breaks stay (measured 2026-12-27). */
const ROOM: Room = {
  at: "experiments.chromatography.play.status",
  widest: {
    below: { front: "00.0" },
    together: { way: "000.0", gap: "00.0", width: "00.0", percent: "0.00" },
  },
};

/** The clock: two minutes in every second. */
const FAST = 2;
/** The preview: begun with the stroke coming apart, held a while at the end, then from the dry strip. */
const PREVIEW = { from: 12, to: TIME[1] + 6 } as const;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The strip a check case asks for, over the reader's. */
function stripFrom(current: Strip, setting: CheckSetting): Strip {
  const n = (key: "time_min" | "hold" | "step_mm" | "stroke_mm") => settingNumber(setting, key, current[key]);
  return {
    pen: typeof setting.pen === "string" && setting.pen in PENS ? (setting.pen as Pen) : current.pen,
    time_min: n("time_min"),
    hold: n("hold"),
    step_mm: n("step_mm"),
    stroke_mm: n("stroke_mm"),
  };
}

/** The strip alone out of the page's start, which has the seed beside it. */
const stripOf = ({ pen, time_min, hold, step_mm, stroke_mm }: ChromatographyRequest): Strip => ({
  pen,
  time_min,
  hold,
  step_mm,
  stroke_mm,
});

/**
 * The black pen drawn apart by water (`experiments.chromatography`): water climbs
 * a strip of paper and carries each dye of a pen's stroke on in its own measure,
 * from the browser port (`simulate/chromatography.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function ChromatographyPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.chromatography as ChromatographyRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="chromatography"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.chromatography.at.stroke")}</p>
          <p>{t("experiments.chromatography.at.pens")}</p>
          <p>{t("experiments.chromatography.at.tsvet")}</p>
        </>
      }
      whatHappens={<ChromatographyModel />}
      computed={<ChromatographyComputed />}
      sweetSpot={<ChromatographyTrick strip={start ? stripOf(start) : null} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <ChromatographyPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The black stroke coming apart, again and again, for the overview. */
export function ChromatographyPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.chromatography as ChromatographyRequest | undefined;
  return start ? (
    <ChromatographyPlay start={{ ...start, time_min: PREVIEW.from }} preview paused={paused} />
  ) : (
    <PreviewPending />
  );
}

type Say = (key: string, o?: Record<string, string>) => string;

/** What the reader is told: where the water is, and whether the two closest dyes are apart. */
function statusOf(s: Say, strip: Strip, f: StripFigures, locale: string): string {
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  if (strip.time_min === 0) return s("start");
  if (f.way_mm === 0) return s("below", { front: n(f.front_mm, 1) });
  const way = n(f.way_mm, 1);
  if (f.resolution === null || f.gap_mm === null || f.width_mm === null || f.astray === null || f.apart_min === null) {
    return s("single", { way, width: n(f.spots[0].width_mm, 1) });
  }
  // The button sets the very minute, which may come back a rounding short.
  const apart = f.resolution >= APART - 1e-9;
  const now = s(apart ? "apart" : "together", {
    way,
    gap: n(f.gap_mm, 1),
    width: n(f.width_mm, 1),
    percent: n(100 * f.astray, f.astray < 0.01 ? 2 : 0),
  });
  return !apart && f.apart_min > TIME[1] ? `${now} ${s("never")}` : now;
}

/** The time, the paper and the stroke, what is seen and the figures, in the column beside the view. */
function ChromatographyControls({
  strip,
  onStrip,
  onTime,
  shown,
}: {
  strip: Strip;
  onStrip: (next: Strip) => void;
  onTime: (minutes: number) => void;
  shown: StripFigures;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.chromatography.play.${key}`, o);
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const mm = { digits: 1, unit: "mm" };
  return (
    <>
      <SliderField
        label={p("time")}
        unit="min"
        value={strip.time_min}
        min={TIME[0]}
        max={TIME[1]}
        step={0.1}
        digits={1}
        hint={p("time_hint")}
        onChange={(v) => onTime(clamp(v, ...TIME))}
      />
      <SliderField
        label={p("hold")}
        unit="×"
        value={strip.hold}
        min={HOLD[0]}
        max={HOLD[1]}
        step={0.1}
        digits={2}
        log
        marks={[1]}
        hint={p("hold_hint")}
        onChange={(v) => onStrip({ ...strip, hold: clamp(v, ...HOLD) })}
      />
      <SliderField
        label={p("stroke")}
        unit="mm"
        value={strip.stroke_mm}
        min={STROKE[0]}
        max={STROKE[1]}
        step={0.1}
        digits={1}
        hint={p("stroke_hint")}
        onChange={(v) => onStrip({ ...strip, stroke_mm: clamp(v, ...STROKE) })}
      />
      <SliderField
        label={p("step")}
        unit="mm"
        value={strip.step_mm}
        min={STEP[0]}
        max={STEP[1]}
        step={0.1}
        digits={1}
        hint={p("step_hint")}
        onChange={(v) => onStrip({ ...strip, step_mm: clamp(v, ...STEP) })}
      />
      <StatusLine room={ROOM}>{statusOf((key, o) => p(`status.${key}`, o), strip, shown, locale)}</StatusLine>
      <Figures
        tiles={[
          { key: "way", label: p("way_tile"), value: shown.way_mm, ...mm },
          ...shown.spots.map(({ dye, rf, way_mm }) => ({
            key: dye,
            label: p("dye_tile", { dye: t(`experiments.chromatography.dyes.${dye}`) }),
            value: way_mm,
            ...mm,
            note: p("rf_note", { rf: n(rf, 2) }),
          })),
          ...(shown.resolution === null
            ? []
            : [
                { key: "gap", label: p("gap_tile"), value: shown.gap_mm, ...mm },
                { key: "width", label: p("width_tile"), value: shown.width_mm, ...mm },
                { key: "resolution", label: p("resolution_tile"), value: shown.resolution, digits: 2 },
                { key: "apart", label: p("apart_tile"), value: shown.apart_min, digits: 1, unit: "min" },
              ]),
        ]}
      />
    </>
  );
}

function ChromatographyPlay({
  start,
  preview = false,
  paused = false,
}: { start: ChromatographyRequest } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [clock, setClock] = useState(start.time_min);
  const [choice, setChoice] = useState<Strip>(stripOf(start));
  const [seed, setSeed] = useState(start.seed);
  const strip: Strip = { ...choice, time_min: Math.min(clock, TIME[1]) };
  const shown = figures(strip);

  useFrameLoop(running, (dt) => {
    const next = clock + dt * FAST;
    if (preview) {
      setClock(next > PREVIEW.to ? 0 : next);
      return;
    }
    setClock(Math.min(next, TIME[1]));
    if (next >= TIME[1]) setRunning(false);
  });

  /** A time by hand: the clock stops. */
  const setTime = (minutes: number) => {
    setRunning(false);
    setClock(minutes);
  };

  // A check case's "Set it up": its strip at its time.
  useCheckSetting("chromatography", (setting) => {
    if (preview) return false;
    const next = stripFrom(strip, setting);
    setChoice(next);
    setTime(next.time_min);
    return true;
  });

  const scene = <StripView strip={strip} shown={shown} seed={seed} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.chromatography.play.${key}`);
  /** At the end, a fresh strip. */
  const run = (on: boolean) => {
    if (on && strip.time_min >= TIME[1]) setClock(0);
    setRunning(on);
  };
  const apart = shown.apart_min;
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={run} started={strip.time_min > 0} />
          <RestartButton onClick={() => setClock(0)} onRunningChange={setRunning} />
          <IconAction
            icon={Shuffle}
            label={p("draw")}
            variant="secondary"
            onClick={() => setSeed((seed + 10_000) % 2 ** 32)}
          />
          <Button
            size="sm"
            disabled={apart === null || apart > TIME[1] || strip.time_min === apart}
            onClick={() => apart !== null && setTime(apart)}
          >
            {p("to_apart")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("pen")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={strip.pen}
            onChange={(pen: Pen) => setChoice({ ...choice, pen })}
            options={(Object.keys(PENS) as Pen[]).map((pen) => ({ value: pen, label: p(`pens.${pen}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <ChromatographyControls strip={strip} onStrip={setChoice} onTime={setTime} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
