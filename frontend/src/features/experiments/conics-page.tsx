import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { ConicsComputed, ConicsModel, ConicsTrick } from "./conics-sections";
import { PlanView, ScreenView, type Show, type SpotPlace } from "./conics-views";
import { CHECKS } from "./checks/conics";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  HYPERBOLA,
  LEAST_DISTANCE_M,
  LEAST_HALF_ANGLE_DEG,
  LEAST_TILT_DEG,
  MOST_DISTANCE_M,
  MOST_HALF_ANGLE_DEG,
  MOST_TILT_DEG,
  PARABOLA,
  atSpot,
  figures,
  spheres,
  type ConicsFigures,
  type Setup,
  type SpotFigures,
} from "./simulate/conics";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";
import { RunPauseButton } from "./play-controls";

/** The beam's turn: once round in this many seconds, slow enough to follow the spot. */
const TURN_S = 4;
const FULL = 2 * Math.PI;
/** The preview: the screen swung from straight across (90°) to 20° and back in this many seconds. */
const PREVIEW_SWING_S = 12;
const SHOWS: readonly Show[] = ["foci", "directrix"];

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const radians = (deg: number) => deg * (Math.PI / 180);

type Translate = (key: string, values?: Record<string, string>) => string;

/** The setup a check case asks for, over the reader's: the cone, the screen and the axle. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  return {
    half_angle_deg: settingNumber(setting, "half_angle_deg", current.half_angle_deg),
    tilt_deg: settingNumber(setting, "tilt_deg", current.tilt_deg),
    distance_m: settingNumber(setting, "distance_m", current.distance_m),
  };
}

/** What the status line says: the curve, why, and its eccentricity. */
function statusOf(t: Translate, locale: string, setup: Setup, f: ConicsFigures): string {
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const angle = (deg: number) => n(deg, Number.isInteger(deg) ? 0 : 1);
  const values = {
    alpha: angle(setup.half_angle_deg),
    beta: angle(setup.tilt_deg),
    e: n(f.eccentricity, 3),
    r: n(f.semi_latus_m, 3),
    share: n(100 * f.plane_share, 1),
  };
  return t(`experiments.conics.play.status.${f.kind}`, values);
}

/** What the line under the views says of the spot now: its distances, or where it is not. */
function spotLine(t: Translate, locale: string, kind: string, show: Show, at: SpotFigures | null): string {
  const s = (key: string, values?: Record<string, string>) => t(`experiments.conics.play.spot.${key}`, values);
  if (!at) return s("away");
  if (!at.on_screen) return s("off");
  const n = (v: number | null) => formatNumber(v ?? 0, 3, locale);
  const [d1, d2] = at.to_foci_m;
  if (show === "directrix") {
    return at.ratio === null
      ? s("circle", { d1: n(d1) })
      : s("directrix", { d1: n(d1), dl: n(at.to_directrix_m), ratio: n(at.ratio) });
  }
  if (kind === PARABOLA) return s("one", { d1: n(d1) });
  return s(kind === HYPERBOLA ? "difference" : "sum", { d1: n(d1), d2: n(d2), focal: n(at.focal_m) });
}

/**
 * Conic sections of light (`experiments.conics`): a laser beam circling on a
 * cone, caught on a screen the reader turns and moves, the curve it draws with
 * Dandelin's spheres, the foci and the directrices, all from the browser port
 * (`simulate/conics.ts`, held to the engine by `simulate.test.ts`). No route:
 * the start comes with the defaults. Nothing is held back: "Parallel to the
 * beam" sets the page's answer (the rule of 2026-12-15).
 */
export function ConicsPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.conics ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="conics"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.conics.at.laser")}</p>
          <p>{t("experiments.conics.at.screen")}</p>
          <p>{t("experiments.conics.at.cut")}</p>
        </>
      }
      whatHappens={<ConicsModel />}
      computed={<ConicsComputed />}
      sweetSpot={setup ? <ConicsTrick setup={setup} /> : null}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <ConicsPlay setup={setup} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** The screen swinging from a circle to a hyperbola's branch and back, the beam circling, for the overview. */
export function ConicsPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.conics;
  return start ? <ConicsPlay setup={start} preview paused={paused} /> : <PreviewPending />;
}

/** The screen's angle, the beam's, the axle's distance and the beam's turn; the figures. */
function ConicsControls({
  setup,
  onSetup,
  f,
  turn,
  onTurn,
}: {
  setup: Setup;
  onSetup: (next: Setup) => void;
  f: ConicsFigures;
  turn: number;
  onTurn: (turn: number) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.conics.play.${key}`);
  return (
    <>
      <SliderField
        label={p("tilt")}
        unit="°"
        value={setup.tilt_deg}
        min={LEAST_TILT_DEG}
        max={MOST_TILT_DEG}
        step={0.5}
        digits={1}
        marks={[setup.half_angle_deg, MOST_TILT_DEG]}
        hint={p("tilt_hint")}
        onChange={(v) => onSetup({ ...setup, tilt_deg: clamp(v, LEAST_TILT_DEG, MOST_TILT_DEG) })}
      />
      <SliderField
        label={p("half_angle")}
        unit="°"
        value={setup.half_angle_deg}
        min={LEAST_HALF_ANGLE_DEG}
        max={MOST_HALF_ANGLE_DEG}
        step={0.5}
        digits={1}
        marks={[30]}
        hint={p("half_angle_hint")}
        onChange={(v) => onSetup({ ...setup, half_angle_deg: clamp(v, LEAST_HALF_ANGLE_DEG, MOST_HALF_ANGLE_DEG) })}
      />
      <SliderField
        label={p("distance")}
        unit="m"
        value={setup.distance_m}
        min={LEAST_DISTANCE_M}
        max={MOST_DISTANCE_M}
        step={0.01}
        digits={2}
        marks={[1]}
        hint={p("distance_hint")}
        onChange={(v) => onSetup({ ...setup, distance_m: clamp(v, LEAST_DISTANCE_M, MOST_DISTANCE_M) })}
      />
      <SliderField
        label={p("turn")}
        unit="°"
        value={(turn * 180) / Math.PI}
        min={0}
        max={360}
        step={1}
        digits={0}
        hint={p("turn_hint")}
        onChange={(v) => onTurn(radians(clamp(v, 0, 360)))}
      />
      <Figures
        tiles={[
          { key: "e", label: p("eccentricity"), value: f.eccentricity, digits: 3 },
          { key: "p", label: p("semi_latus"), value: f.semi_latus_m, digits: 3, unit: "m" },
          { key: "a", label: p("semi_major"), value: f.semi_major_m, digits: 3, unit: "m" },
          { key: "b", label: p("semi_minor"), value: f.semi_minor_m, digits: 3, unit: "m" },
          { key: "share", label: p("share"), value: 100 * f.plane_share, digits: 1, unit: "%" },
        ]}
      />
    </>
  );
}

function ConicsPlay({
  setup,
  onSetup,
  preview = false,
  paused = false,
}: { setup: Setup; onSetup?: (next: Setup) => void } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused });
  const [turn, setTurn] = useState(0);
  const [clock, setClock] = useState(0);
  const [show, setShow] = useState<Show>("foci");
  useFrameLoop(running, (dt) => {
    setTurn((v) => (v + (dt * FULL) / TURN_S) % FULL);
    if (preview) setClock((c) => c + dt);
  });
  // The preview swings the screen from straight across to 20° and back.
  const shown: Setup = preview ? { ...setup, tilt_deg: 55 + 35 * Math.cos((FULL * clock) / PREVIEW_SWING_S) } : setup;
  const f = figures(shown);
  const found = spheres(shown);
  const at = atSpot(shown, turn);
  const spot: SpotPlace | null = at && { u: at.u_m, v: at.v_m, onScreen: at.on_screen };

  /** The beam stopped at `next`, so its spot can be looked at. */
  const turnTo = (next: number) => {
    setTurn(next % FULL);
    setRunning(false);
  };

  // A check case's "Set it up": the case's cone, screen and axle, and the beam stopped where it says.
  useCheckSetting("conics", (setting) => {
    if (preview || !onSetup) return false;
    onSetup(setupFrom(setup, setting));
    if (typeof setting.turn_deg === "number") turnTo(radians(setting.turn_deg));
    return true;
  });

  const screen = <ScreenView figures={f} spheres={found} spot={spot} show={show} />;
  if (preview || !onSetup) return screen;

  const p = (key: string) => t(`experiments.conics.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button variant="secondary" size="sm" onClick={() => onSetup({ ...setup, tilt_deg: MOST_TILT_DEG })}>
            {p("across")}
          </Button>
          <Button variant="secondary" size="sm" onClick={() => onSetup({ ...setup, tilt_deg: setup.half_angle_deg })}>
            {p("parallel")}
          </Button>
          <RunPauseButton running={running} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <ToggleGroup
            label={p("show")}
            labelPlacement="above"
            size="sm"
            value={show}
            onChange={(v: Show) => setShow(v)}
            options={SHOWS.map((v) => ({ value: v, label: p(`shows.${v}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {/* The screen sticks on a phone, the plan docks beside it (`phone-stage.ts`). */}
            <div className="view-group grid grid-cols-1 items-center gap-4 sm:grid-cols-2">
              {screen}
              <PlanView setup={setup} spheres={found} spot={spot} turn={turn} />
            </div>
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <p className="text-sm tabular-nums">{spotLine(t, locale, f.kind, show, at)}</p>
          <p className="text-sm font-medium text-primary" role="status">
            {statusOf(t, locale, setup, f)}
          </p>
        </div>
        <div className={SIDE.column}>
          <ConicsControls setup={setup} onSetup={onSetup} f={f} turn={turn} onTurn={turnTo} />
        </div>
      </div>
    </WidgetCard>
  );
}
