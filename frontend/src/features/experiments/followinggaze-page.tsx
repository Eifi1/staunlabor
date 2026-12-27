import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { FollowinggazeRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/followinggaze";
import { ExhibitFrame } from "./exhibit-frame";
import { FollowinggazeComputed, FollowinggazeModel, FollowinggazeTrick } from "./followinggaze-sections";
import { FacesView, GazeChart, RoomView } from "./followinggaze-views";
import { useRunning } from "./play";
import { RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  ANGLE_DEG,
  BREAKS_DEG,
  CONE_DEG,
  DISTANCE_M,
  figures,
  GAZE_DEG,
  LISA_DEG,
  type GazeFigures,
  type Visit,
} from "./simulate/followinggaze";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Past the wall and back again in so many seconds. */
const WALK_S = 16;
/** Where on the way the overview's walk begins: so that its first frame is not the view from straight ahead. */
const PREVIEW_PHASE = -0.4;

const clamp = (v: number, [lowest, highest]: readonly [number, number]) => Math.min(highest, Math.max(lowest, v));
/** The visitor's place on his way to and fro, and the place on the way that a place in front of the wall belongs to. */
const angleAt = (phase: number) => ANGLE_DEG[1] * Math.sin(phase);
const phaseOf = (angle: number) => Math.asin(clamp(angle / ANGLE_DEG[1], [-1, 1]));

/**
 * The picture that keeps looking (`experiments.followinggaze`): the visitor walks past a portrait and a head of clay with the
 * same face; the painted eyes follow, the head's do not. From the browser port (`simulate/followinggaze.ts`, held to the
 * engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function FollowinggazePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.followinggaze as FollowinggazeRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="followinggaze"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.followinggaze.at.wall")}</p>
          <p>{t("experiments.followinggaze.at.walk")}</p>
        </>
      }
      whatHappens={<FollowinggazeModel />}
      computed={<FollowinggazeComputed />}
      sweetSpot={<FollowinggazeTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <FollowinggazePlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The walk past both, to and fro, for the overview. */
export function FollowinggazePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.followinggaze as FollowinggazeRequest | undefined;
  return start ? <PreviewWalk start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewWalk({ start, paused = false }: { start: Visit } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [phase, setPhase] = useState(PREVIEW_PHASE);
  useFrameLoop(running, (dt) => setPhase((was) => was + (2 * Math.PI * dt) / WALK_S));
  const visit = { ...start, angle_deg: angleAt(phase) };
  return <FacesView visit={visit} shown={figures(visit)} />;
}

/** Whether the two look at the visitor, or by how much past him and on which side; and where people's impression ended. */
function useStatus(visit: Visit, shown: GazeFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.followinggaze.play.status.${key}`, values);
  const meets = (deg: number) => Math.abs(deg) <= CONE_DEG;
  const told = (which: "picture" | "head", deg: number) =>
    meets(deg)
      ? s(`${which}_meets`)
      : s(`${which}_${deg > 0 ? "right" : "left"}`, { deg: formatNumber(Math.abs(deg), 1, locale) });
  const lines = [told("picture", shown.picture_deg), told("head", shown.head_deg)];
  if (meets(shown.picture_deg) && Math.abs(visit.angle_deg) > BREAKS_DEG)
    lines.push(s("beyond", { deg: formatNumber(BREAKS_DEG, 0, locale) }));
  return lines.join(" ");
}

function GazeSliders({ visit, onChange }: { visit: Visit; onChange: (change: Partial<Visit>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.followinggaze.play.${key}`);
  return (
    <>
      {/* The clock moves this one: it stands once the reader is in the field, or it would type over him. */}
      <div onFocus={() => onChange({ angle_deg: visit.angle_deg })}>
        <SliderField
          label={p("angle")}
          unit="°"
          value={visit.angle_deg}
          min={ANGLE_DEG[0]}
          max={ANGLE_DEG[1]}
          step={1}
          digits={0}
          hint={p("angle_hint")}
          onChange={(v) => onChange({ angle_deg: clamp(v, ANGLE_DEG) })}
        />
      </div>
      <SliderField
        label={p("gaze")}
        unit="°"
        value={visit.gaze_deg}
        min={GAZE_DEG[0]}
        max={GAZE_DEG[1]}
        step={0.1}
        digits={1}
        hint={p("gaze_hint")}
        onChange={(v) => onChange({ gaze_deg: clamp(v, GAZE_DEG) })}
      />
      <SliderField
        label={p("distance")}
        unit="m"
        value={visit.distance_m}
        min={DISTANCE_M[0]}
        max={DISTANCE_M[1]}
        step={0.01}
        digits={2}
        hint={p("distance_hint")}
        onChange={(v) => onChange({ distance_m: clamp(v, DISTANCE_M) })}
      />
    </>
  );
}

function GazeTiles({ shown }: { shown: GazeFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.followinggaze.play.${key}`);
  return (
    <Figures
      tiles={[
        { key: "width", label: p("width_tile"), value: shown.width_pct, digits: 0, unit: "%" },
        { key: "reach", label: p("reach_tile"), value: shown.reach_cm, digits: 0, unit: "cm" },
        { key: "picture_iris", label: p("picture_iris_tile"), value: shown.picture_iris_pct, digits: 0, unit: "%" },
        { key: "head_iris", label: p("head_iris_tile"), value: shown.head_iris_pct, digits: 0, unit: "%" },
        { key: "picture_past", label: p("picture_past_tile"), value: shown.picture_past_cm, digits: 0, unit: "cm" },
        { key: "head_past", label: p("head_past_tile"), value: shown.head_past_cm, digits: 0, unit: "cm" },
      ]}
    />
  );
}

function FollowinggazePlay({ start }: { start: Visit }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, values?: Record<string, string>) => t(`experiments.followinggaze.play.${key}`, values);
  // Still until the reader walks: he may as well take the slider.
  const { running, setRunning } = useRunning({ initially: false });
  const [walked, setWalked] = useState(false);
  const [visit, setVisit] = useState<Visit>(start);
  // The way as the frames add to it: several can come before React draws again.
  const phase = useRef(0);
  const shown = figures(visit);
  const status = useStatus(visit, shown);

  useFrameLoop(running, (dt) => {
    phase.current += (2 * Math.PI * dt) / WALK_S;
    const angle_deg = angleAt(phase.current);
    setVisit((was) => ({ ...was, angle_deg }));
  });

  /** The walk goes on from where the visitor stands. */
  const walk = (on: boolean) => {
    if (on) phase.current = phaseOf(visit.angle_deg);
    setWalked(true);
    setRunning(on);
  };

  /** A place chosen by hand ends the walk; the other two sliders leave it alone. */
  const change = (part: Partial<Visit>) => {
    if (part.angle_deg !== undefined) setRunning(false);
    setVisit((was) => ({ ...was, ...part }));
  };

  // A check case's "Set it up": where the visitor stands and how the eyes were painted.
  useCheckSetting("followinggaze", (setting) => {
    change({
      angle_deg: settingNumber(setting, "angle_deg", visit.angle_deg),
      gaze_deg: settingNumber(setting, "gaze_deg", visit.gaze_deg),
      distance_m: settingNumber(setting, "distance_m", visit.distance_m),
    });
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={<RunPauseButton running={running} onRunningChange={walk} started={walked} />}
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={SIDE.top}>
          <div className="flex flex-wrap items-end gap-3">
            <Button variant="secondary" size="sm" onClick={() => change({ gaze_deg: 0 })}>
              {p("straight")}
            </Button>
            <Button variant="secondary" size="sm" onClick={() => change({ gaze_deg: LISA_DEG })}>
              {p("lisa", { deg: formatNumber(LISA_DEG, 1, locale) })}
            </Button>
          </div>
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            <FacesView visit={visit} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-1" data-no-dock>
            <RoomView visit={visit} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("room_caption")}</figcaption>
          </figure>
          <figure className="space-y-1" data-no-dock>
            <GazeChart visit={visit} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.followinggaze.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <GazeSliders visit={visit} onChange={change} />
          <GazeTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
