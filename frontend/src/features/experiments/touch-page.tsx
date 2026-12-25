import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Shuffle } from "lucide-react";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { TouchRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/touch";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { IconAction } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  START_DROP,
  START_FINGERS,
  figures,
  type Place,
  type Read,
  type Setup as Glass,
  type TouchFigures,
} from "./simulate/touch";
import { SIDE } from "./stage";
import { TouchComputed, TouchModel, TouchTrick } from "./touch-sections";
import { PanelView, ProfileChart, kept } from "./touch-views";
import { useExperimentsDefaults } from "./use-experiments";

/** Everything the reader sets: the glass and its wires, where the fingers and the drop lie, which of them are there. */
interface Setup {
  glass: Glass;
  places: readonly [Place, Place];
  two: boolean;
  drop: Place;
  wet: boolean;
}

/** The glove the button puts on, mm. */
const GLOVE_MM = 1;

const startOf = (start: TouchRequest): Setup => ({
  glass: start,
  places: START_FINGERS,
  two: false,
  drop: START_DROP,
  wet: false,
});

/** The setup a check case asks for, over the reader's. */
function setupFrom({ glass, places, two, drop, wet }: Setup, setting: CheckSetting): Setup {
  const n = (key: string, fallback: number) => settingNumber(setting, key, fallback);
  const pitch_mm = n("pitch_mm", glass.pitch_mm);
  const read = setting.read === "lines" || setting.read === "crossings" ? setting.read : glass.read;
  return {
    glass: {
      cover_mm: n("cover_mm", glass.cover_mm),
      glove_mm: n("glove_mm", glass.glove_mm),
      pitch_mm,
      noise_ff: n("noise_ff", glass.noise_ff),
      threshold_pct: n("threshold_pct", glass.threshold_pct),
      seed: glass.seed,
      read,
    },
    places: [
      kept([n("x1", places[0][0]), n("y1", places[0][1])], pitch_mm),
      kept([n("x2", places[1][0]), n("y2", places[1][1])], pitch_mm),
    ],
    two: n("fingers", two ? 2 : 1) === 2,
    drop: kept(drop, pitch_mm),
    wet: setting.drop === "off" ? false : wet,
  };
}

const fingersOf = ({ places, two }: Setup): readonly Place[] => (two ? places : places.slice(0, 1));

/**
 * The finger in the field (`experiments.touch`): a phone's crossing wires under glass, a finger
 * that is dragged over them, a glove, a drop and a second finger, from the browser port
 * (`simulate/touch.ts`, held to the engine by `simulate.test.ts`). No route.
 */
export function TouchPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.touch as TouchRequest | undefined) ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? (start ? startOf(start) : null);
  return (
    <ExhibitFrame
      exhibit="touch"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.touch.at.grid")}</p>
          <p>{t("experiments.touch.at.finger")}</p>
          <p>{t("experiments.touch.at.do")}</p>
        </>
      }
      whatHappens={<TouchModel />}
      computed={<TouchComputed />}
      sweetSpot={<TouchTrick start={start} />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <TouchPlay setup={setup} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** Two fingers wandering over the glass, for the overview. */
export function TouchPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.touch as TouchRequest | undefined;
  return start ? <TouchWander glass={start} preview paused={paused} /> : <PreviewPending />;
}

function TouchWander({ glass, preview, paused }: { glass: Glass } & PreviewMode) {
  const { running } = useRunning({ preview, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((c) => c + dt));
  const fingers: Place[] = [
    [18 + 9 * Math.sin(0.9 * clock), 24 + 10 * Math.cos(1.3 * clock)],
    [43 + 8 * Math.cos(0.7 * clock), 22 + 11 * Math.sin(1.1 * clock)],
  ];
  const at = { ...glass, seed: Math.floor(clock * 6) };
  return (
    <PanelView
      shown={figures(at, fingers, null)}
      read={at.read}
      pitch={at.pitch_mm}
      gloved={false}
      fingers={fingers}
      drop={null}
    />
  );
}

/** What the reader is told: which fingers are found and how well, the places without one, the drop. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  { glass, wet }: Setup,
  shown: TouchFigures,
  locale: string,
): string {
  const s = (key: string, o?: Record<string, string>) => t(`experiments.touch.play.status.${key}`, o);
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const found = shown.misses_mm.filter((mm) => mm !== null);
  const all = shown.misses_mm.length;
  const parts: string[] = [];
  if (found.length === all) parts.push(s(all === 1 ? "one" : "two", { mm: n(Math.max(...found), 1) }));
  else if (found.length > 0) parts.push(s("half"));
  else if (100 * shown.share < glass.threshold_pct)
    parts.push(s("under", { share: n(100 * shown.share, 1), threshold: n(glass.threshold_pct, 0) }));
  else parts.push(s("hidden"));
  if (shown.extra > 0) parts.push(s(glass.read === "lines" ? "ghosts" : "extra", { n: n(shown.extra, 0) }));
  if (wet) parts.push(s(glass.read === "lines" ? "drop_lines" : "drop"));
  return parts.join(" ");
}

/** How the wires are read, and how many fingers, above the views. */
function TouchChoices({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.touch.play.${key}`);
  return (
    <div className="flex flex-wrap items-end gap-3">
      <ToggleGroup
        label={p("read")}
        labelPlacement="above"
        size="sm"
        value={setup.glass.read}
        onChange={(read: Read) => onSetup({ ...setup, glass: { ...setup.glass, read } })}
        options={[
          { value: "crossings", label: p("reads.crossings") },
          { value: "lines", label: p("reads.lines") },
        ]}
      />
      <ToggleGroup
        label={p("fingers")}
        labelPlacement="above"
        size="sm"
        value={setup.two ? "2" : "1"}
        onChange={(v: string) => onSetup({ ...setup, two: v === "2" })}
        options={[
          { value: "1", label: "1" },
          { value: "2", label: "2" },
        ]}
      />
    </div>
  );
}

/** The sliders, what is found and the figures, in the column beside the views. */
function TouchControls({
  setup,
  onSetup,
  shown,
}: {
  setup: Setup;
  onSetup: (next: Setup) => void;
  shown: TouchFigures;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.touch.play.${key}`);
  const { glass } = setup;
  const withGlass = (next: Partial<Glass>) => onSetup({ ...setup, glass: { ...glass, ...next } });
  /** Other wires reach elsewhere: whatever lies too near the edge now moves in. */
  const rewired = (pitch_mm: number) =>
    onSetup({
      ...setup,
      glass: { ...glass, pitch_mm },
      places: [kept(setup.places[0], pitch_mm), kept(setup.places[1], pitch_mm)],
      drop: kept(setup.drop, pitch_mm),
    });
  const slider = (
    key: "glove" | "threshold" | "cover" | "noise" | "pitch",
    field: "glove_mm" | "threshold_pct" | "cover_mm" | "noise_ff" | "pitch_mm",
    unit: string,
    [min, max, step, digits]: readonly [number, number, number, number],
    marks: number[],
  ) => (
    <SliderField
      label={p(key)}
      unit={unit}
      value={glass[field]}
      min={min}
      max={max}
      step={step}
      digits={digits}
      marks={marks}
      hint={p(`${key}_hint`)}
      onChange={(v) => {
        const value = Math.min(max, Math.max(min, v));
        if (field === "pitch_mm") rewired(value);
        else withGlass({ [field]: value });
      }}
    />
  );
  return (
    <>
      {slider("glove", "glove_mm", "mm", [0, 3, 0.1, 1], [1])}
      {slider("threshold", "threshold_pct", "%", [10, 90, 1, 0], [50])}
      {slider("noise", "noise_ff", "fF", [0, 50, 1, 0], [5])}
      {slider("pitch", "pitch_mm", "mm", [4, 10, 0.5, 1], [5])}
      {slider("cover", "cover_mm", "mm", [0.3, 3, 0.1, 1], [1])}
      <p className="text-sm font-medium text-primary" role="status">
        {statusOf(t, setup, shown, locale)}
      </p>
      <Figures
        tiles={[
          { key: "share", label: p("share"), value: 100 * shown.share, digits: 0, unit: "%", note: p("share_note") },
          {
            key: "most",
            label: p("most"),
            value: Math.max(...(glass.read === "lines" ? shown.column_ff : shown.crossings_ff.flat())),
            digits: 0,
            unit: "fF",
          },
          { key: "readings", label: p("readings"), value: shown.readings, digits: 0 },
          { key: "scan", label: p("scan"), value: shown.scan_ms, digits: 1, unit: "ms", note: p("scan_note") },
        ]}
      />
    </>
  );
}

function TouchPlay({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.touch.play.${key}`);
  const { glass, places } = setup;
  const fingers = fingersOf(setup);
  const drop = setup.wet ? setup.drop : null;
  const shown = figures(glass, fingers, drop);
  const gloved = glass.glove_mm > 0;

  useCheckSetting("touch", (setting) => {
    onSetup(setupFrom(setup, setting));
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button
            size="sm"
            variant={gloved ? "default" : "secondary"}
            aria-pressed={gloved}
            onClick={() => onSetup({ ...setup, glass: { ...glass, glove_mm: gloved ? 0 : GLOVE_MM } })}
          >
            {p("glove_on")}
          </Button>
          <Button
            size="sm"
            variant={setup.wet ? "default" : "secondary"}
            aria-pressed={setup.wet}
            onClick={() => onSetup({ ...setup, wet: !setup.wet })}
          >
            {p("drop_on")}
          </Button>
          <IconAction
            icon={Shuffle}
            variant="secondary"
            label={p("again")}
            onClick={() => onSetup({ ...setup, glass: { ...glass, seed: glass.seed + 1 } })}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={SIDE.top}>
          <TouchChoices setup={setup} onSetup={onSetup} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <PanelView
              shown={shown}
              read={glass.read}
              pitch={glass.pitch_mm}
              gloved={gloved}
              fingers={fingers}
              drop={drop}
              onFinger={(which, place) =>
                onSetup({ ...setup, places: which === 0 ? [place, places[1]] : [places[0], place] })
              }
              onDrop={(place) => onSetup({ ...setup, drop: place })}
            />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <ProfileChart shown={shown} read={glass.read} finger={places[0]} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.touch.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <TouchControls setup={setup} onSetup={onSetup} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
