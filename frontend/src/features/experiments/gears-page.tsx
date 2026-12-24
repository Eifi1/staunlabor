import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { GearsRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/gears";
import { ExhibitFrame } from "./exhibit-frame";
import { GearsComputed, GearsModel, GearsTrick } from "./gears-sections";
import { CloseView, PaceChart, PairView } from "./gears-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { FEWEST, figures, MOST, RPM, type Flank, type GearFigures, type Pair } from "./simulate/gears";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

const SPEEDS = [0.25, 1] as const;
type Speed = (typeof SPEEDS)[number];
const FLANKS: readonly Flank[] = ["involute", "pegs"];

const teethOf = (value: number) => Math.min(MOST, Math.max(FEWEST, Math.round(value)));

/** The pair a check case asks for, over the reader's. */
function pairFrom(current: Pair, setting: CheckSetting): Pair {
  return {
    teeth_1: teethOf(settingNumber(setting, "teeth_1", current.teeth_1)),
    teeth_2: teethOf(settingNumber(setting, "teeth_2", current.teeth_2)),
    flank: FLANKS.find((flank) => flank === setting.flank) ?? current.flank,
    passed: settingNumber(setting, "passed", current.passed),
  };
}

/**
 * The gears (`experiments.gears`): one toothed wheel turning another, with
 * curved teeth or round pegs, from the browser port (`simulate/gears.ts`, held
 * to the engine by `simulate.test.ts`). No route: the start comes with the
 * defaults.
 */
export function GearsPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.gears as GearsRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="gears"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.gears.at.wheels")}</p>
          <p>{t("experiments.gears.at.teeth")}</p>
          <p>{t("experiments.gears.at.here")}</p>
        </>
      }
      whatHappens={<GearsModel />}
      computed={<GearsComputed />}
      sweetSpot={<GearsTrick start={start} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <GearsPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The two wheels turning, for the overview. */
export function GearsPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.gears as GearsRequest | undefined;
  return start ? <GearsPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** The teeth, where the first wheel stands, what comes of it and the figures, in the column beside the views. */
function GearsControls({
  pair,
  shown,
  onTeeth,
  onPassed,
}: {
  pair: Pair;
  shown: GearFigures;
  onTeeth: (next: Partial<Pair>) => void;
  onPassed: (passed: number) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.gears.play.${key}`, o);
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const teeth = { min: FEWEST, max: MOST, step: 1, digits: 0, unit: "" };
  return (
    <>
      <SliderField
        label={p("teeth_1")}
        hint={p("teeth_1_hint")}
        value={pair.teeth_1}
        marks={[18]}
        onChange={(v) => onTeeth({ teeth_1: teethOf(v) })}
        {...teeth}
      />
      <SliderField
        label={p("teeth_2")}
        hint={p("teeth_2_hint")}
        value={pair.teeth_2}
        marks={[36]}
        onChange={(v) => onTeeth({ teeth_2: teethOf(v) })}
        {...teeth}
      />
      <SliderField
        label={p("passed")}
        hint={p("passed_hint")}
        unit=""
        value={pair.passed % 1}
        min={0}
        max={0.99}
        step={0.01}
        digits={2}
        onChange={(v) => onPassed(Math.min(0.99, Math.max(0, v)))}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {p(`status.${pair.flank}`, {
          z1: n(pair.teeth_1, 0),
          z2: n(pair.teeth_2, 0),
          speed: n(shown.speed_ratio, 2),
          torque: n(shown.torque_ratio, 2),
          slow: n(100 * shown.slowest, 1),
          fast: n(100 * shown.fastest, 1),
        })}
      </p>
      <Figures
        tiles={[
          { key: "speed", label: p("speed"), value: shown.speed_ratio, digits: 2 },
          { key: "torque", label: p("torque"), value: shown.torque_ratio, digits: 2, note: p("torque_note") },
          { key: "pace", label: p("pace"), value: 100 * shown.pace, digits: 1, unit: "%" },
          {
            key: "slide",
            label: p("slide"),
            value: shown.slide_mm_s,
            digits: 1,
            unit: "mm/s",
            note: p("slide_note", { most: n(shown.most_slide_mm_s, 1), rpm: n(RPM, 0) }),
          },
          { key: "contact", label: p("contact"), value: shown.contact_ratio, digits: 2 },
          {
            key: "partners",
            label: p("partners"),
            value: shown.partners,
            digits: 0,
            note: p("partners_note", { z2: n(pair.teeth_2, 0) }),
          },
        ]}
      />
    </>
  );
}

function GearsPlay({ start, preview = false, paused = false }: { start: GearsRequest } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [pair, setPair] = useState<Pair>(start);
  const [speed, setSpeed] = useState<Speed>(1);
  const shown = figures(pair);

  useFrameLoop(running, (dt) => {
    // Round again after as many teeth as bring both wheels back to where they began.
    setPair((now) => {
      const passed = now.passed + (dt * speed * RPM * now.teeth_1) / 60;
      return { ...now, passed: passed % (now.teeth_1 * now.teeth_2) };
    });
  });

  // A check case's "Set it up": its teeth, their shape and where they stand, at rest.
  useCheckSetting("gears", (setting) => {
    if (preview) return false;
    setRunning(false);
    setPair((now) => pairFrom(now, setting));
    return true;
  });

  if (preview) return <PairView pair={pair} shown={shown} />;

  const p = (key: string) => t(`experiments.gears.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} />
          <RestartButton
            onClick={() => {
              setPair(start);
              setSpeed(1);
            }}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} flex flex-wrap items-end gap-3`}>
          <ToggleGroup
            label={p("flank")}
            labelPlacement="above"
            size="sm"
            value={pair.flank}
            onChange={(flank: Flank) => setPair((now) => ({ ...now, flank }))}
            options={FLANKS.map((flank) => ({ value: flank, label: p(flank) }))}
          />
          <SpeedToggle speeds={SPEEDS} value={speed} onChange={setSpeed} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <PairView pair={pair} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("caption_pair")}</figcaption>
          </figure>
          <figure className="space-y-2">
            <CloseView pair={pair} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("caption_close")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <PaceChart pair={pair} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.gears.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <GearsControls
            pair={pair}
            shown={shown}
            onTeeth={(next) => setPair((now) => ({ ...now, ...next, passed: now.passed % 1 }))}
            onPassed={(passed) => {
              setRunning(false);
              setPair((now) => ({ ...now, passed }));
            }}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
