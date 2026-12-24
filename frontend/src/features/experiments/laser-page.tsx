import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { LaserRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/laser";
import { ExhibitFrame } from "./exhibit-frame";
import { LaserComputed, LaserModel, LaserTrick } from "./laser-sections";
import { countedBeam, MOST_P, opened, played, PumpChart, SceneView, type Play } from "./laser-views";
import { useRunning } from "./play";
import { RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { ATOMS, figures, MIRRORS, STRONG, TRIP_STEPS, WEAK, type Laser, type LaserFigures } from "./simulate/laser";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The mirror slider's ends, %. */
const MIRROR = { lowest: 4, highest: 90 } as const;
/** The picture's pace: steps a second, so that the light goes there and back in one. */
const PACE = TRIP_STEPS;
/** A tab that slept, or a slow frame, moves the box by this much at most, s. */
const LONGEST_S = 0.1;

type Mirror = keyof typeof MIRRORS;
const MIRROR_NAMES = Object.keys(MIRRORS) as Mirror[];

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/**
 * Light that makes light (`experiments.laser`): atoms between a full mirror and one
 * that lets part of the light out, pumped as hard as the reader likes; below the
 * threshold a glimmer to all sides, above it a beam whose photons were called by
 * others. From the browser port (`simulate/laser.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function LaserPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.laser as LaserRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="laser"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.laser.at.box")}</p>
          <p>{t("experiments.laser.at.play")}</p>
          <p>{t("experiments.laser.at.real")}</p>
        </>
      }
      whatHappens={<LaserModel />}
      computed={<LaserComputed />}
      sweetSpot={<LaserTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <LaserPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The box with its beam standing, for the overview. */
export function LaserPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.laser as LaserRequest | undefined;
  if (!start) return <PreviewPending />;
  return <LaserPlay start={{ ...start, pump: STRONG }} preview paused={paused} />;
}

/** What the reader is told: on which side of the threshold the box is, and how much of the light is called. */
function useStatus(laser: Laser, shown: LaserFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, o?: Record<string, string>) => t(`experiments.laser.play.status.${key}`, o);
  if (laser.pump === 0) return s("off");
  if (shown.threshold_pump === null) {
    return s("never", { need: formatNumber(shown.threshold_atoms, 0, locale), all: String(ATOMS) });
  }
  return s(shown.lasing ? "above" : "below", { share: formatNumber(100 * shown.called_share, 0, locale) });
}

/** The pump and the mirror. */
function LaserSliders({ laser, mark, onLaser }: { laser: Laser; mark: number | null; onLaser: (next: Laser) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.laser.play.${key}`);
  return (
    <>
      <SliderField
        label={p("pump")}
        unit=""
        value={laser.pump}
        min={0}
        max={MOST_P}
        step={0.01}
        digits={2}
        marks={mark !== null && mark <= MOST_P ? [mark] : undefined}
        hint={p("pump_hint")}
        onChange={(v) => onLaser({ ...laser, pump: clamp(v, 0, MOST_P) })}
      />
      <SliderField
        label={p("mirror")}
        unit="%"
        value={Math.round(100 * laser.mirror)}
        min={MIRROR.lowest}
        max={MIRROR.highest}
        step={1}
        digits={0}
        hint={p("mirror_hint")}
        onChange={(v) => onLaser({ ...laser, mirror: clamp(Math.round(v), MIRROR.lowest, MIRROR.highest) / 100 })}
      />
    </>
  );
}

/** What is seen in words, and the figures: now in the box, on average by the equations, counted. */
function LaserReadings({ laser, shown, play }: { laser: Laser; shown: LaserFigures; play: Play }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.laser.play.${key}`, o);
  const said = useStatus(laser, shown);
  const need = formatNumber(shown.threshold_atoms, 1, locale);
  return (
    <>
      <p className="text-sm font-medium text-primary" role="status">
        {said}
      </p>
      <Figures
        tiles={[
          {
            key: "excited",
            label: p("excited_tile"),
            value: play.box.up.filter(Boolean).length,
            digits: 0,
            note: p("excited_note", { need }),
          },
          { key: "inside", label: p("inside_tile"), value: play.box.light.length, digits: 0 },
          { key: "called", label: p("called_tile"), value: 100 * shown.called_share, digits: 0, unit: "%" },
          { key: "threshold", label: p("threshold_tile"), value: shown.threshold_pump, digits: 2 },
          { key: "beam", label: p("beam_tile"), value: shown.beam, digits: 1 },
          { key: "counted", label: p("counted_tile"), value: countedBeam(play), digits: 1 },
        ]}
      />
    </>
  );
}

function LaserPlay({ start, preview = false, paused = false }: { start: LaserRequest } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [laser, setLaser] = useState<Laser>({ pump: start.pump, mirror: start.mirror });
  const [play, setPlay] = useState(() => opened(start.seed, laser));

  useFrameLoop(running, (dt) => setPlay((now) => played(now, laser, Math.min(dt, LONGEST_S) * PACE)));

  // A check case's "Set it up": its pump and mirror, and the box running.
  useCheckSetting("laser", (setting) => {
    if (preview) return false;
    setLaser({
      pump: settingNumber(setting, "pump", laser.pump),
      mirror: settingNumber(setting, "mirror", laser.mirror),
    });
    setRunning(true);
    return true;
  });

  const scene = <SceneView play={play} laser={laser} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.laser.play.${key}`);
  const shown = figures(laser);
  const mirror = MIRROR_NAMES.find((name) => MIRRORS[name] === laser.mirror) ?? "";
  const pumpAt = (pump: number) => {
    setLaser({ ...laser, pump });
    setRunning(true);
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} started />
          <Button variant="secondary" size="sm" onClick={() => pumpAt(WEAK)}>
            {p("weak")}
          </Button>
          <Button size="sm" onClick={() => pumpAt(STRONG)}>
            {p("strong")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <ToggleGroup<Mirror | "">
            label={p("mirror_pick")}
            labelPlacement="above"
            size="sm"
            value={mirror}
            onChange={(name) => name && setLaser({ ...laser, mirror: MIRRORS[name] })}
            options={MIRROR_NAMES.map((name) => ({ value: name, label: p(`mirrors.${name}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <PumpChart laser={laser} shown={shown} counted={countedBeam(play)} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.laser.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <LaserSliders laser={laser} mark={shown.threshold_pump} onLaser={setLaser} />
          <LaserReadings laser={laser} shown={shown} play={play} />
        </div>
      </div>
    </WidgetCard>
  );
}
