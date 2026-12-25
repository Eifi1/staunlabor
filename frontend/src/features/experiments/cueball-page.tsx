import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { CueballRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/cueball";
import { CueballComputed, CueballModel, CueballTrick } from "./cueball-sections";
import { SceneView, SpeedChart, slides } from "./cueball-views";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  FRICTIONS,
  HEIGHTS,
  RESTITUTIONS,
  SPEEDS_M_S,
  WAYS_M,
  course as courseOf,
  figures,
  type Course,
  type CueballFigures,
  type Shot,
} from "./simulate/cueball";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** While the cue ball slides, the drawing's clock runs at a fifth of real time; while it rolls, at real time. */
const SLOW = 0.2;
/** The three strokes the buttons set, in radii above the middle. */
const STROKES = { low: -0.4, middle: 0, high: 0.4 } as const;
type Stroke = keyof typeof STROKES;
/** The preview shoots again this long after the balls lie still. */
const REST_S = 1;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** `t` moved on by `dt` of the reader's time, slowly while the ball slides, no farther than `end`. */
function onward(course: Course, t: number, dt: number, end: number): number {
  return Math.min(end, t + dt * (slides(course, t) ? SLOW : 1));
}

/** The shot a check case asks for, over the reader's. */
function shotFrom(current: Shot, setting: CheckSetting): Shot {
  const n = (key: keyof Shot) => settingNumber(setting, key, current[key]);
  return {
    height: n("height"),
    speed_m_s: n("speed_m_s"),
    way_m: n("way_m"),
    friction: n("friction"),
    restitution: n("restitution"),
  };
}

/**
 * The shot that brings the ball back (`experiments.cueball`): a ball struck low, its way to another, the full hit
 * and what its spin does then, from the browser port (`simulate/cueball.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function CueballPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.cueball as CueballRequest | undefined) ?? null;
  const [chosen, setShot] = useState<Shot | null>(null);
  const shot = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="cueball"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.cueball.at.table")}</p>
          <p>{t("experiments.cueball.at.page")}</p>
        </>
      }
      whatHappens={<CueballModel />}
      computed={<CueballComputed />}
      sweetSpot={<CueballTrick />}
    >
      {defaults.isPending || !shot ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <CueballPlay shot={shot} onShot={setShot} />
      )}
    </ExhibitFrame>
  );
}

/** The low shot, again and again, for the overview. */
export function CueballPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.cueball as CueballRequest | undefined;
  return start ? <CueballPlay shot={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: how far the shot is, and at its end where the ball lies. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  shot: Shot,
  shown: CueballFigures,
  clock: number | null,
  locale: string,
) {
  const s = (key: string, values?: Record<string, string>) => t(`experiments.cueball.play.status.${key}`, values);
  // Under a centimetre with a decimal, or a ball a few millimetres off would lie at naught.
  const cm = (m: number) => formatNumber(Math.abs(100 * m), Math.abs(m) < 0.0095 ? 1 : 0, locale);
  if (clock === null) return s("ready", { cm: cm(shot.way_m) });
  if (clock < shown.end_s) return s(shown.hit_s === null || clock < shown.hit_s ? "coming" : "after");
  if (shown.outcome === "stop") return s("stop");
  return s(shown.cushion ? `${shown.outcome}_cushion` : shown.outcome, { cm: cm(shown.rest_m) });
}

/** The shot's sliders, what is seen and the figures, in the column beside the views. */
function CueballControls({
  shot,
  onShot,
  shown,
  clock,
}: {
  shot: Shot;
  onShot: (next: Shot) => void;
  shown: CueballFigures;
  clock: number | null;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.cueball.play.${key}`);
  const over = clock !== null && clock >= shown.end_s;
  const [nearest, farthest] = WAYS_M;
  return (
    <>
      <SliderField
        label={p("height")}
        unit="R"
        value={shot.height}
        min={HEIGHTS[0]}
        max={HEIGHTS[1]}
        step={0.05}
        digits={2}
        marks={[-0.4, 0, 0.4]}
        hint={p("height_hint")}
        onChange={(v) => onShot({ ...shot, height: clamp(v, HEIGHTS) })}
      />
      <SliderField
        label={p("speed")}
        unit="m/s"
        value={shot.speed_m_s}
        min={SPEEDS_M_S[0]}
        max={SPEEDS_M_S[1]}
        step={0.1}
        digits={1}
        marks={[1.5, 3]}
        hint={p("speed_hint")}
        onChange={(v) => onShot({ ...shot, speed_m_s: clamp(v, SPEEDS_M_S) })}
      />
      <SliderField
        label={p("way")}
        unit="cm"
        value={100 * shot.way_m}
        min={100 * nearest}
        max={100 * farthest}
        step={1}
        digits={0}
        marks={[60]}
        hint={p("way_hint")}
        onChange={(v) => onShot({ ...shot, way_m: clamp(v / 100, WAYS_M) })}
      />
      <SliderField
        label={p("friction")}
        unit=""
        value={shot.friction}
        min={FRICTIONS[0]}
        max={FRICTIONS[1]}
        step={0.01}
        digits={2}
        marks={[0.2]}
        hint={p("friction_hint")}
        onChange={(v) => onShot({ ...shot, friction: clamp(v, FRICTIONS) })}
      />
      <SliderField
        label={p("restitution")}
        unit=""
        value={shot.restitution}
        min={RESTITUTIONS[0]}
        max={RESTITUTIONS[1]}
        step={0.01}
        digits={2}
        marks={[0.95]}
        hint={p("restitution_hint")}
        onChange={(v) => onShot({ ...shot, restitution: clamp(v, RESTITUTIONS) })}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {statusOf(t, shot, shown, clock, locale)}
      </p>
      <Figures
        tiles={[
          { key: "spin", label: p("spin_tile"), value: shown.spin_m_s, digits: 2, unit: "m/s" },
          { key: "hit_speed", label: p("hit_speed"), value: shown.hit_speed_m_s, digits: 2, unit: "m/s" },
          { key: "hit_spin", label: p("hit_spin"), value: shown.hit_spin_m_s, digits: 2, unit: "m/s" },
          { key: "after", label: p("after_speed"), value: shown.after_speed_m_s, digits: 2, unit: "m/s" },
          { key: "target", label: p("target_speed"), value: shown.target_speed_m_s, digits: 2, unit: "m/s" },
          { key: "roll", label: p("roll_speed"), value: shown.roll_speed_m_s, digits: 2, unit: "m/s" },
          {
            key: "rest",
            label: p("rest"),
            value: over ? 100 * shown.rest_m : null,
            digits: 0,
            unit: "cm",
            note: over ? (shown.cushion ? p("at_cushion") : undefined) : p("not_yet"),
          },
          {
            key: "turn",
            label: p("turn"),
            value: shown.turn_m === null ? null : 100 * shown.turn_m,
            digits: 0,
            unit: "cm",
            note: shown.turn_m === null ? p("never") : undefined,
          },
          { key: "roll_from", label: p("roll_from"), value: 100 * shown.roll_from_m, digits: 0, unit: "cm" },
        ]}
      />
    </>
  );
}

function CueballPlay({
  shot,
  onShot,
  preview = false,
  paused = false,
}: { shot: Shot; onShot?: (next: Shot) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  // The seconds since the stroke, none before it; and how long a preview's balls have lain still.
  const [clock, setClock] = useState<number | null>(preview ? 0 : null);
  const [rested, setRested] = useState(0);
  const course = useMemo(() => courseOf(shot), [shot]);
  const shown = useMemo(() => figures(shot), [shot]);
  const over = clock !== null && clock >= shown.end_s;

  useFrameLoop(running && clock !== null && (preview || !over), (dt) => {
    if (clock === null) return;
    if (!over) return setClock(onward(course, clock, dt, shown.end_s));
    setRested(rested + dt < REST_S ? rested + dt : 0);
    if (rested + dt >= REST_S) setClock(0);
  });

  /** Any change lays both balls back. */
  const change = (next: Shot) => {
    setRunning(false);
    setClock(null);
    onShot?.(next);
  };
  /** The stroke; for a reader who asked for reduced motion straight to where the balls lie still. */
  const shoot = () => {
    const moves = startsRunning();
    setClock(moves ? 0 : shown.end_s);
    setRunning(moves);
  };

  // A check case's "Set it up": its shot, both balls laid back.
  useCheckSetting("cueball", (setting) => {
    if (preview || !onShot) return false;
    change(shotFrom(shot, setting));
    return true;
  });

  const p = (key: string) => t(`experiments.cueball.play.${key}`);
  const now = clock ?? 0;
  const tempo = clock === null || over ? p("still") : slides(course, now) ? p("slides") : p("rolls");
  const scene = <SceneView shot={shot} course={course} t={now} ready={clock === null} tempo={tempo} />;
  if (preview || !onShot) return scene;

  const stroke = (Object.keys(STROKES) as Stroke[]).find((key) => Math.abs(STROKES[key] - shot.height) < 1e-9);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button size="sm" onClick={shoot}>
            {p("shoot")}
          </Button>
          <RunPauseButton
            running={running && !over}
            onRunningChange={setRunning}
            started={now > 0}
            disabled={clock === null || over}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <ToggleGroup
            label={p("stroke")}
            labelPlacement="above"
            size="sm"
            value={stroke ?? ""}
            onChange={(v: string) => change({ ...shot, height: STROKES[v as Stroke] })}
            options={[
              { value: "low", label: p("low") },
              { value: "middle", label: p("middle") },
              { value: "high", label: p("high") },
            ]}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <SpeedChart course={course} t={now} end={shown.end_s} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.cueball.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <CueballControls shot={shot} onShot={change} shown={shown} clock={clock} />
        </div>
      </div>
    </WidgetCard>
  );
}
