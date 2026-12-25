import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber, formatSig } from "@/shared/lib/format";
import type { ContrastchartRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/contrastchart";
import { ContrastchartComputed, ContrastchartModel, ContrastchartTrick } from "./contrastchart-sections";
import { ChartView } from "./contrastchart-views";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  DISTANCE_CM,
  figures,
  WIDTH_CM,
  type ContrastchartFigures,
  type Setup,
  type Who,
} from "./simulate/contrastchart";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The two buttons' distances, cm: at a desk, and across a room. */
const NEAR_CM = 60;
const FAR_CM = 300;
/** The preview: from arm's length to across the room and back, once in so many seconds. */
const PREVIEW = { near: 40, far: 600, period: 12 } as const;

/** What the page draws over the stripes. */
type Shown = "none" | Who;

const clamp = (v: number, [lowest, highest]: readonly [number, number]) => Math.min(highest, Math.max(lowest, v));

/**
 * The hill everyone sees differently (`experiments.contrastchart`): stripes finer to the right and
 * fainter upwards. The visitor marks the highest place where he still sees them, says how far away he
 * sits and how wide the picture is, and lays the average hill of 96 adults over it, as they drew it
 * and as it was measured; all from the browser port (`simulate/contrastchart.ts`, held to the engine
 * by `simulate.test.ts`). No route: the start comes with the defaults. Nothing is kept or sent.
 */
export function ContrastchartPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.contrastchart as ContrastchartRequest | undefined) ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="contrastchart"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.contrastchart.at.picture")}</p>
          <p>{t("experiments.contrastchart.at.try")}</p>
          <p>{t("experiments.contrastchart.at.history")}</p>
        </>
      }
      whatHappens={<ContrastchartModel />}
      computed={<ContrastchartComputed />}
      sweetSpot={<ContrastchartTrick />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <ContrastchartPlay setup={setup} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** The measured hill wandering over the stripes as one steps back and forth, for the overview. */
export function ContrastchartPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.contrastchart as ContrastchartRequest | undefined;
  return start ? <PreviewRun start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewRun({ start, paused }: { start: Setup; paused: boolean }) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((c) => c + dt));
  const { near, far, period } = PREVIEW;
  const away = (1 - Math.cos((2 * Math.PI * clock) / period)) / 2;
  const distance_cm = clamp(near * (far / near) ** away, DISTANCE_CM);
  return <ChartView setup={{ ...start, distance_cm }} hill="measured" />;
}

/** What to look for; with a hill shown, where on the screen its top is, or that it is off the picture. */
function useStatus(shown: Shown, now: ContrastchartFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, o?: Record<string, string>) => t(`experiments.contrastchart.play.status.${key}`, o);
  if (shown === "none") return s("look");
  const { place, peak_mm } = now[shown];
  const mm = formatSig(peak_mm, locale, 2);
  if (place < 0) return s("left", { mm });
  if (place > 1) return s("right", { mm });
  return s(shown, { mm });
}

/** The distance and the picture's width, and the mark for whoever does not click. */
function ContrastchartSliders({ setup, onChange }: { setup: Setup; onChange: (next: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.contrastchart.play.${key}`);
  return (
    <>
      <SliderField
        label={p("distance")}
        unit="cm"
        value={setup.distance_cm}
        min={DISTANCE_CM[0]}
        max={DISTANCE_CM[1]}
        step={1}
        digits={0}
        log
        hint={p("distance_hint")}
        onChange={(v) => onChange({ distance_cm: clamp(v, DISTANCE_CM) })}
      />
      <SliderField
        label={p("width")}
        unit="cm"
        value={setup.width_cm}
        min={WIDTH_CM[0]}
        max={WIDTH_CM[1]}
        step={0.5}
        digits={1}
        hint={p("width_hint")}
        onChange={(v) => onChange({ width_cm: clamp(v, WIDTH_CM) })}
      />
      <SliderField
        label={p("across")}
        unit="%"
        value={setup.across * 100}
        min={0}
        max={100}
        step={1}
        digits={0}
        hint={p("across_hint")}
        onChange={(v) => onChange({ across: clamp(v / 100, [0, 1]) })}
      />
      <SliderField
        label={p("up")}
        unit="%"
        value={setup.up * 100}
        min={0}
        max={100}
        step={1}
        digits={0}
        hint={p("up_hint")}
        onChange={(v) => onChange({ up: clamp(v / 100, [0, 1]) })}
      />
    </>
  );
}

/** What the mark says of the visitor's eye, and which stripes the 96 adults saw best from here. */
function ContrastchartTiles({ now }: { now: ContrastchartFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.contrastchart.play.${key}`, o);
  return (
    <Figures
      tiles={[
        {
          key: "rate",
          label: p("rate_tile"),
          value: now.per_deg,
          digits: 1,
          unit: "",
          note: p("contrast", { c: formatSig(100 * now.contrast, locale, 2) }),
        },
        {
          key: "sensitivity",
          label: p("sensitivity_tile"),
          value: now.sensitivity,
          digits: 0,
          unit: "",
          note: now.average >= 1 ? p("average", { s: formatSig(now.average, locale, 2) }) : p("unseen"),
        },
        {
          key: "peak",
          label: p("peak_tile"),
          value: now.measured.peak_mm,
          digits: 1,
          unit: "mm",
          note: p("finest", { mm: formatNumber(now.measured.finest_mm, 2, locale) }),
        },
      ]}
    />
  );
}

function ContrastchartPlay({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const [shown, setShown] = useState<Shown>("none");
  const now = figures(setup);
  const status = useStatus(shown, now);
  const change = (next: Partial<Setup>) => onSetup({ ...setup, ...next });

  // A check case's "Set it up": its distance, picture and mark, with the measured hill it is about.
  useCheckSetting("contrastchart", (setting) => {
    setShown("measured");
    onSetup({
      distance_cm: settingNumber(setting, "distance_cm", setup.distance_cm),
      width_cm: settingNumber(setting, "width_cm", setup.width_cm),
      across: settingNumber(setting, "across", setup.across),
      up: settingNumber(setting, "up", setup.up),
    });
    return true;
  });

  const p = (key: string) => t(`experiments.contrastchart.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button variant="secondary" size="sm" onClick={() => change({ distance_cm: FAR_CM })}>
            {p("far")}
          </Button>
          <Button variant="secondary" size="sm" onClick={() => change({ distance_cm: NEAR_CM })}>
            {p("near")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("line")}
            labelPlacement="above"
            size="sm"
            value={shown}
            onChange={(v: Shown) => setShown(v)}
            options={[
              { value: "none", label: p("line_none") },
              { value: "drawn", label: p("line_drawn") },
              { value: "measured", label: p("line_measured") },
            ]}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <ChartView
              setup={setup}
              hill={shown === "none" ? null : shown}
              onMark={(across, up) => change({ across, up })}
            />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <ContrastchartSliders setup={setup} onChange={change} />
          <ContrastchartTiles now={now} />
        </div>
      </div>
    </WidgetCard>
  );
}
