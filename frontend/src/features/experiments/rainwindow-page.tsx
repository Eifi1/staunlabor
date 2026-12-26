import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { RainwindowRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/rainwindow";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { RainwindowComputed, RainwindowModel, RainwindowTrick } from "./rainwindow-sections";
import { ForcesChart, SceneView } from "./rainwindow-views";
import {
  course,
  DROP_MM,
  figures,
  moment,
  PER_CM2,
  TILT_DEG,
  type Pane,
  type RainwindowFigures,
  type Surface,
} from "./simulate/rainwindow";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

const SURFACES: readonly Surface[] = ["glass", "acrylic", "teflon"];
/** A run shorter than this many seconds is slowed down to it, or it would be over in a blink. */
const FILM_S = 3;
/** The preview's drop, and how long it rests at the foot before the next one, in the run's seconds. */
const PREVIEW_MM = 2.5;
const PREVIEW_REST_S = 1;

const clamp = (value: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, value));

/** The pane a check case asks for, over the reader's. */
function paneFrom(current: Pane, setting: CheckSetting): Pane {
  const n = (key: Exclude<keyof Pane, "surface">) => settingNumber(setting, key, current[key]);
  return {
    surface: SURFACES.find((surface) => surface === setting.surface) ?? current.surface,
    drop_mm: n("drop_mm"),
    tilt_deg: n("tilt_deg"),
    per_cm2: n("per_cm2"),
  };
}

/**
 * The drop on the pane (`experiments.rainwindow`): a drop on a window that stays or runs and takes the small ones along, from the
 * browser port (`simulate/rainwindow.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function RainwindowPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.rainwindow as RainwindowRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="rainwindow"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.rainwindow.at.pane")}</p>
          <p>{t("experiments.rainwindow.at.you")}</p>
        </>
      }
      whatHappens={<RainwindowModel />}
      computed={<RainwindowComputed />}
      sweetSpot={<RainwindowTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <RainwindowPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** A drop large enough, again and again, for the overview. */
export function RainwindowPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.rainwindow as RainwindowRequest | undefined;
  return start ? (
    <RainwindowPlay start={{ ...start, drop_mm: PREVIEW_MM }} preview paused={paused} />
  ) : (
    <PreviewPending />
  );
}

/** What the reader is told: the weight against the hold, and how far the drop comes. */
function useStatus(pane: Pane, shown: RainwindowFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values: Record<string, string>) => t(`experiments.rainwindow.play.status.${key}`, values);
  const n = (value: number, digits: number) => formatNumber(value, digits, locale);
  // Two forces that differ are never written as the same figure.
  const apart = Math.round(100 * shown.hold_un) / 100;
  if (!shown.runs) {
    return s("stays", { weight: n(Math.min(shown.weight_un, apart - 0.01), 2), hold: n(apart, 2) });
  }
  const forces = s("runs", { weight: n(Math.max(shown.weight_un, apart + 0.01), 2), hold: n(apart, 2) });
  const alone = { s: n(shown.end_s, 2), speed: n(100 * shown.end_speed_m_s, 1) };
  let run = s("slow", {});
  if (shown.arrives) run = pane.per_cm2 > 0 ? s("foot", { ...alone, mm: n(shown.end_mm, 1) }) : s("foot_alone", alone);
  return [forces, run, ...(shown.too_fast ? [s("too_fast", {})] : [])].join(" ");
}

function RainwindowSliders({ pane, onPane }: { pane: Pane; onPane: (next: Pane) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.rainwindow.play.${key}`);
  return (
    <>
      <SliderField
        label={p("drop")}
        unit="mm"
        value={pane.drop_mm}
        min={DROP_MM[0]}
        max={DROP_MM[1]}
        step={0.01}
        digits={2}
        hint={p("drop_hint")}
        onChange={(v) => onPane({ ...pane, drop_mm: clamp(v, DROP_MM) })}
      />
      <SliderField
        label={p("tilt")}
        unit="°"
        value={pane.tilt_deg}
        min={TILT_DEG[0]}
        max={TILT_DEG[1]}
        step={1}
        digits={0}
        hint={p("tilt_hint")}
        onChange={(v) => onPane({ ...pane, tilt_deg: clamp(v, TILT_DEG) })}
      />
      <SliderField
        label={p("crowd")}
        unit="/cm²"
        value={pane.per_cm2}
        min={PER_CM2[0]}
        max={PER_CM2[1]}
        step={0.5}
        digits={1}
        hint={p("crowd_hint")}
        onChange={(v) => onPane({ ...pane, per_cm2: clamp(v, PER_CM2) })}
      />
    </>
  );
}

function RainwindowTiles({ shown }: { shown: RainwindowFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.rainwindow.play.${key}`);
  return (
    <Figures
      title={p("tiles")}
      tiles={[
        {
          key: "critical",
          label: p("critical_tile"),
          value: shown.critical_mm,
          digits: 2,
          unit: "mm",
          note: p("critical_note"),
        },
        {
          key: "critical_width",
          label: p("critical_width_tile"),
          value: shown.critical_width_mm,
          digits: 1,
          unit: "mm",
        },
        { key: "volume", label: p("volume_tile"), value: shown.volume_ul, digits: 1, unit: "µl" },
        { key: "width", label: p("width_tile"), value: shown.width_mm, digits: 1, unit: "mm" },
        { key: "height", label: p("height_tile"), value: shown.height_mm, digits: 1, unit: "mm" },
        {
          key: "tilt",
          label: p("least_tilt_tile"),
          value: shown.least_tilt_deg,
          digits: 0,
          unit: "°",
          note: shown.least_tilt_deg === null ? p("least_tilt_note") : undefined,
        },
        {
          key: "steady",
          label: p("steady_tile"),
          value: shown.runs ? 100 * shown.steady_m_s : null,
          digits: 1,
          unit: "cm/s",
          note: p(shown.runs ? "steady_note" : "stays_note"),
        },
        {
          key: "end_width",
          label: p("end_width_tile"),
          value: shown.runs ? shown.end_width_mm : null,
          digits: 1,
          unit: "mm",
          note: shown.runs ? undefined : p("stays_note"),
        },
        {
          key: "swallowed",
          label: p("swallowed_tile"),
          value: shown.runs ? shown.swallowed : null,
          digits: 0,
          note: shown.runs ? undefined : p("stays_note"),
        },
      ]}
    />
  );
}

function RainwindowPlay({ start, preview = false, paused = false }: { start: RainwindowRequest } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [pane, setPane] = useState<Pane>(start);
  const moments = useMemo(() => course(pane), [pane]);
  const shown = useMemo(() => figures(pane, moments), [pane, moments]);
  const [at, setAt] = useState(0);
  const now = clamp(at, [0, shown.end_s]);
  const done = now >= shown.end_s;
  const status = useStatus(pane, shown);

  useFrameLoop(running && shown.runs, (dt) => {
    const next = at + (dt * shown.end_s) / Math.max(FILM_S, shown.end_s);
    if (next < shown.end_s) setAt(next);
    else if (preview) setAt(next < shown.end_s + PREVIEW_REST_S ? next : 0);
    else {
      setAt(shown.end_s);
      setRunning(false);
    }
  });
  const go = (on: boolean) => {
    if (on && done) setAt(0);
    setRunning(on);
  };
  /** Another pane or drop: it sits at the top again. */
  const change = (next: Pane) => {
    setRunning(false);
    setAt(0);
    setPane(next);
  };

  useCheckSetting("rainwindow", (setting) => {
    if (preview) return false;
    change(paneFrom(pane, setting));
    return true;
  });

  const scene = <SceneView pane={pane} shown={shown} start={moments[0]} now={moment(moments, now)} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.rainwindow.${key}`);
  // The first size on the slider above the largest that stays.
  const enough = Math.floor(100 * shown.critical_mm + 1e-9) / 100 + 0.01;
  return (
    <WidgetCard
      title={p("play.title")}
      hint={p("play.hint")}
      actions={
        <>
          <RunPauseButton running={running} started={at > 0 && !done} disabled={!shown.runs} onRunningChange={go} />
          <RestartButton onClick={() => setAt(0)} onRunningChange={(on) => setRunning(on && shown.runs)} />
          <Button
            size="sm"
            disabled={enough > DROP_MM[1]}
            onClick={() => change({ ...pane, drop_mm: Math.round(100 * enough) / 100 })}
          >
            {p("play.enough")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("play.surface")}
            labelPlacement="above"
            size="sm"
            value={pane.surface}
            onChange={(surface: Surface) => change({ ...pane, surface })}
            options={SURFACES.map((surface) => ({ value: surface, label: p(`play.surfaces.${surface}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("play.caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <ForcesChart drop={pane.drop_mm} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("forces.caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <RainwindowSliders pane={pane} onPane={change} />
          {/* A reader who types a moment is not overtaken by the film. */}
          {shown.runs && (
            <div onFocus={() => setRunning(false)}>
              <SliderField
                label={p("play.at")}
                unit="s"
                value={now}
                min={0}
                max={shown.end_s}
                step={0.01}
                digits={2}
                hint={p("play.at_hint")}
                onChange={(v) => {
                  setRunning(false);
                  // The track's last step counts as the end, however the browser rounds it.
                  setAt(v > shown.end_s - 0.01 ? shown.end_s : Math.max(0, v));
                }}
              />
            </div>
          )}
          <RainwindowTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
