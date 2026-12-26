import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { SaturnringsRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/saturnrings";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { SaturnringsComputed, SaturnringsModel, SaturnringsTrick } from "./saturnrings-sections";
import { RingView, SheetView, SightChart } from "./saturnrings-views";
import {
  figures,
  LAST_H,
  LOOK_DEG,
  MODEL_KM,
  OUTER_KM,
  RADIUS_KM,
  THICK_M,
  type Kind,
  type RingFigures,
  type Setup,
} from "./simulate/saturnrings";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

const KINDS: readonly Kind[] = ["pieces", "disc"];
/** So many hours of the rings pass in a second. */
const HOURS_PER_SECOND = 2;

/** On the slider's step and within its ends. */
const settled = (value: number, step: number, [low, high]: readonly [number, number]) =>
  Math.min(high, Math.max(low, Number((Math.round(value / step) * step).toFixed(1))));

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: Exclude<keyof Setup, "kind">) => settingNumber(setting, key, current[key]);
  return {
    kind: KINDS.find((kind) => kind === setting.kind) ?? current.kind,
    radius_km: n("radius_km"),
    look_deg: n("look_deg"),
    thick_m: n("thick_m"),
    model_km: n("model_km"),
  };
}

/**
 * Saturn's rings (`experiments.saturnrings`): a line painted across them that winds up, what a spectroscope sees of it, and the ring's
 * thickness beside a sheet of paper, from the browser port (`simulate/saturnrings.ts`, held to the engine by `simulate.test.ts`). No
 * route: the start comes with the defaults.
 */
export function SaturnringsPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.saturnrings as SaturnringsRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="saturnrings"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.saturnrings.at.ring")}</p>
          <p>{t("experiments.saturnrings.at.you")}</p>
        </>
      }
      whatHappens={<SaturnringsModel />}
      computed={<SaturnringsComputed />}
      sweetSpot={<SaturnringsTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <SaturnringsPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The painted line winding up, for the overview. */
export function SaturnringsPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.saturnrings as SaturnringsRequest | undefined;
  return start ? <SaturnringsPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: the ring gone from its edge, or which of its rims is the faster. */
function useStatus(setup: Setup, shown: RingFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (value: number, digits = 1) => formatNumber(value, digits, locale);
  const s = (key: string, values: Record<string, string>) => t(`experiments.saturnrings.play.status.${key}`, values);
  if (setup.look_deg === 0) {
    return s("edge", { thick: n(setup.thick_m, 0), far: n(100 * Math.round(shown.sheet_from_km / 100), 0) });
  }
  return s(setup.kind, { inner: n(shown.inner_km_s), outer: n(shown.outer_km_s) });
}

function SaturnringsSliders({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.saturnrings.play.${key}`);
  const fields = [
    { key: "look_deg", word: "look", unit: "°", ends: LOOK_DEG, step: 1, digits: 0 },
    { key: "radius_km", word: "radius", unit: "km", ends: RADIUS_KM, step: 10, digits: 0 },
    { key: "thick_m", word: "thick", unit: "m", ends: THICK_M, step: 1, digits: 0 },
    { key: "model_km", word: "model", unit: "km", ends: MODEL_KM, step: 0.1, digits: 1 },
  ] as const;
  return (
    <>
      {fields.map(({ key, word, unit, ends, step, digits }) => (
        <SliderField
          key={key}
          label={p(word)}
          unit={unit}
          value={setup[key]}
          min={ends[0]}
          max={ends[1]}
          step={step}
          digits={digits}
          readoutClassName={key === "radius_km" ? "w-40" : undefined}
          hint={p(`${word}_hint`)}
          onChange={(v) => onSetup({ ...setup, [key]: settled(v, step, ends) })}
        />
      ))}
    </>
  );
}

function SaturnringsTiles({ shown }: { shown: RingFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (value: number, digits = 1) => formatNumber(value, digits, locale);
  const p = (key: string, values: Record<string, string> = {}) =>
    t(`experiments.saturnrings.play.tiles.${key}`, values);
  return (
    <Figures
      title={p("title")}
      tiles={[
        {
          key: "speed",
          label: p("speed"),
          value: shown.speed_km_s,
          digits: 1,
          unit: "km/s",
          note: p("speed_note", { hours: n(shown.round_h) }),
        },
        {
          key: "sight",
          label: p("sight"),
          value: shown.sight_km_s,
          digits: 1,
          unit: "km/s",
          note: p("sight_note"),
        },
        {
          key: "ahead",
          label: p("ahead"),
          value: shown.ahead_rounds,
          digits: 1,
          note: p("ahead_note", { hours: n(LAST_H, 0) }),
        },
        {
          key: "opening",
          label: p("opening"),
          value: shown.opening_km,
          digits: 0,
          unit: "km",
          note: p("opening_note", { wide: n(2 * OUTER_KM, 0) }),
        },
        {
          key: "model",
          label: p("model"),
          value: shown.model_mm,
          digits: 3,
          unit: "mm",
          note: p("model_note"),
        },
        {
          key: "paper",
          label: p("paper"),
          value: shown.paper_km,
          digits: 1,
          unit: "km",
          note: p("paper_note"),
        },
        {
          key: "bob",
          label: p("bob"),
          value: shown.bob_mm_s,
          digits: 2,
          unit: "mm/s",
          note: p("bob_note"),
        },
        { key: "knocks", label: p("knocks"), value: shown.knocks, digits: 0, note: p("knocks_note") },
      ]}
    />
  );
}

function SaturnringsPlay({ start, preview = false, paused = false }: { start: SaturnringsRequest } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [setup, setSetup] = useState<Setup>(start);
  const [hours, setHours] = useState(0);
  const [started, setStarted] = useState(false);
  const shown = useMemo(() => figures(setup), [setup]);
  const status = useStatus(setup, shown);

  useFrameLoop(running, (dt) => {
    const next = hours + dt * HOURS_PER_SECOND;
    const over = next >= LAST_H;
    // At its end the page's clock stands; the overview's begins anew.
    if (over) setHours(preview ? 0 : LAST_H);
    else setHours(next);
    if (over && !preview) setRunning(false);
  });
  /** Started again at its end, the clock begins anew. */
  const go = (on: boolean) => {
    if (on) {
      setStarted(true);
      if (hours >= LAST_H) setHours(0);
    }
    setRunning(on);
  };

  useCheckSetting("saturnrings", (setting) => {
    if (preview) return false;
    setSetup(setupFrom(setup, setting));
    return true;
  });

  if (preview) return <RingView setup={setup} hours={hours} />;

  const p = (key: string) => t(`experiments.saturnrings.play.${key}`);
  const onEdge = setup.look_deg === 0;
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={started} onRunningChange={go} />
          <RestartButton onClick={() => setHours(0)} onRunningChange={go} />
          <Button size="sm" onClick={() => setSetup({ ...setup, look_deg: onEdge ? start.look_deg : 0 })}>
            {p(onEdge ? "aslant" : "edge")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("kind")}
            labelPlacement="above"
            size="sm"
            value={setup.kind}
            onChange={(kind: Kind) => setSetup({ ...setup, kind })}
            options={KINDS.map((kind) => ({ value: kind, label: p(`kinds.${kind}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <RingView setup={setup} hours={hours} />
            <figcaption className="text-center text-caption text-muted">{p("caption_ring")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <SightChart setup={setup} />
            <figcaption className="text-center text-caption text-muted">{p("caption_sight")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <SheetView setup={setup} />
            <figcaption className="text-center text-caption text-muted">{p("caption_sheet")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <SaturnringsSliders setup={setup} onSetup={setSetup} />
          <SaturnringsTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
