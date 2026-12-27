import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { ConveyorRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/conveyor";
import { ConveyorComputed, ConveyorModel, ConveyorTrick } from "./conveyor-sections";
import { SceneView, SpeedChart } from "./conveyor-views";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  BELTS,
  figures,
  FRICTION,
  MASS_KG,
  moment,
  SPEED_M_S,
  type ConveyorFigures,
  type Drop,
  type Moment,
} from "./simulate/conveyor";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The film's seconds in a second of the reader's: at half the pace. */
const FILM = 0.5;
/** How long the preview's suitcase stands at the belt's end before the next one, in the film's seconds. */
const PREVIEW_REST_S = 0.4;

const clamp = (value: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, value));

/** The drop a check case asks for, over the reader's. */
function dropFrom(current: Drop, setting: CheckSetting): Drop {
  const n = (key: keyof Drop) => settingNumber(setting, key, current[key]);
  return {
    mass_kg: n("mass_kg"),
    speed_m_s: n("speed_m_s"),
    friction: n("friction"),
    belts: Math.round(n("belts")),
  };
}

/**
 * The suitcase on the belt (`experiments.conveyor`): a suitcase is set down on a running belt, or on several in steps, and slides
 * until it is as fast, from the browser port (`simulate/conveyor.ts`, held to the engine by `simulate.test.ts`). No route: the
 * start comes with the defaults.
 */
export function ConveyorPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.conveyor as ConveyorRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="conveyor"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.conveyor.at.belt")}</p>
          <p>{t("experiments.conveyor.at.you")}</p>
        </>
      }
      whatHappens={<ConveyorModel />}
      computed={<ConveyorComputed />}
      sweetSpot={<ConveyorTrick drop={start ?? null} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <ConveyorPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** One suitcase after another, for the overview. */
export function ConveyorPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.conveyor as ConveyorRequest | undefined;
  return start ? <ConveyorPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: what the suitcase does just now, and once it has its speed, where the motor's work went. */
function useStatus(drop: Drop, shown: ConveyorFigures, now: Moment, there: boolean): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values: Record<string, string>) => t(`experiments.conveyor.play.status.${key}`, values);
  const n = (value: number, digits: number) => formatNumber(value, digits, locale);
  const one = drop.belts === 1;
  if (there) {
    const digits = shown.motor_j < 100 ? 1 : 0;
    const work = { motor: n(shown.motor_j, digits), heat: n(shown.heat_j, digits) };
    return s(one ? "half" : "less", { ...work, share: n(100 * shown.lost, 1) });
  }
  const runs = now.belt * shown.step_m_s;
  const where = { belt: String(now.belt), belts: String(drop.belts), runs: n(runs, 2) };
  if (!now.slides) return s("rides", where);
  // Short of the belt's speed by a hundredth at least, or it would slide "at 2.00 on a belt at 2.00".
  const speed = n(Math.max(0, Math.min(now.speed_m_s, Math.round(100 * runs) / 100 - 0.01)), 2);
  return s(one ? "slides" : "slides_on", { ...where, speed });
}

function ConveyorSliders({ drop, onDrop }: { drop: Drop; onDrop: (next: Drop) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.conveyor.play.${key}`);
  return (
    <>
      <SliderField
        label={p("friction")}
        unit=""
        value={drop.friction}
        min={FRICTION[0]}
        max={FRICTION[1]}
        step={0.01}
        digits={2}
        hint={p("friction_hint")}
        onChange={(v) => onDrop({ ...drop, friction: clamp(v, FRICTION) })}
      />
      <SliderField
        label={p("belts")}
        unit=""
        value={drop.belts}
        min={BELTS[0]}
        max={BELTS[1]}
        step={1}
        digits={0}
        hint={p("belts_hint")}
        onChange={(v) => onDrop({ ...drop, belts: Math.round(clamp(v, BELTS)) })}
      />
      <SliderField
        label={p("speed")}
        unit="m/s"
        value={drop.speed_m_s}
        min={SPEED_M_S[0]}
        max={SPEED_M_S[1]}
        step={0.1}
        digits={1}
        hint={p("speed_hint")}
        onChange={(v) => onDrop({ ...drop, speed_m_s: clamp(v, SPEED_M_S) })}
      />
      <SliderField
        label={p("mass")}
        unit="kg"
        value={drop.mass_kg}
        min={MASS_KG[0]}
        max={MASS_KG[1]}
        step={1}
        digits={0}
        hint={p("mass_hint")}
        onChange={(v) => onDrop({ ...drop, mass_kg: clamp(v, MASS_KG) })}
      />
    </>
  );
}

function ConveyorTiles({ shown }: { shown: ConveyorFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.conveyor.play.${key}`);
  return (
    <Figures
      title={p("tiles")}
      tiles={[
        { key: "lost", label: p("lost_tile"), value: 100 * shown.lost, digits: 1, unit: "%", note: p("lost_note") },
        { key: "time", label: p("time_tile"), value: shown.slide_s, digits: 2, unit: "s", note: p("all_note") },
        { key: "case", label: p("case_tile"), value: shown.case_m, digits: 2, unit: "m", note: p("all_note") },
        { key: "belt", label: p("belt_tile"), value: shown.belt_m, digits: 2, unit: "m", note: p("all_note") },
        { key: "rub", label: p("rub_tile"), value: shown.rub_m, digits: 2, unit: "m", note: p("all_note") },
        { key: "force", label: p("force_tile"), value: shown.force_n, digits: 0, unit: "N" },
      ]}
    />
  );
}

function ConveyorPlay({ start, preview = false, paused = false }: { start: ConveyorRequest } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [drop, setDrop] = useState<Drop>(start);
  const shown = useMemo(() => figures(drop), [drop]);
  // Until the reader runs the film or picks a moment, the suitcase stands where it has just reached the last belt's speed.
  const [picked, setPicked] = useState<number | null>(preview ? 0 : null);
  const at = clamp(picked ?? shown.there_s, [0, shown.end_s]);
  const done = at >= shown.end_s;
  const now = moment(drop, at);
  const status = useStatus(drop, shown, now, at >= shown.there_s);

  useFrameLoop(running, (dt) => {
    const next = (picked ?? at) + dt * FILM;
    if (next < shown.end_s) setPicked(next);
    else if (preview) setPicked(next < shown.end_s + PREVIEW_REST_S ? next : 0);
    else {
      setPicked(shown.end_s);
      setRunning(false);
    }
  });
  const go = (on: boolean) => {
    if (on && (done || picked === null)) setPicked(0);
    setRunning(on);
  };
  /** Another drop: the film stops and the suitcase stands where it has its speed. */
  const change = (next: Drop) => {
    setRunning(false);
    setPicked(null);
    setDrop(next);
  };

  useCheckSetting("conveyor", (setting) => {
    if (preview) return false;
    change(dropFrom(drop, setting));
    return true;
  });

  const scene = <SceneView drop={drop} shown={shown} moment={now} at={at} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.conveyor.${key}`);
  return (
    <WidgetCard
      title={p("play.title")}
      hint={p("play.hint")}
      actions={
        <>
          <RunPauseButton running={running} started={picked !== null && !done} onRunningChange={go} />
          <RestartButton onClick={() => setPicked(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("play.caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <SpeedChart drop={drop} shown={shown} slid={now.slid_s} />
            <figcaption className="text-center text-caption text-muted">{p("speeds.caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          {/* A reader who types a moment is not overtaken by the film. */}
          <div onFocus={() => setRunning(false)}>
            <SliderField
              label={p("play.at")}
              unit="s"
              value={at}
              min={0}
              max={shown.end_s}
              step={0.01}
              digits={2}
              hint={p("play.at_hint")}
              onChange={(v) => {
                setRunning(false);
                // The track's last step counts as the end, however the browser rounds it.
                setPicked(v > shown.end_s - 0.01 ? shown.end_s : Math.max(0, v));
              }}
            />
          </div>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <ConveyorSliders drop={drop} onDrop={change} />
          <ConveyorTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
