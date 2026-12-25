import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber, formatSig } from "@/shared/lib/format";
import type { ExplorerRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/explorer";
import { ExhibitFrame } from "./exhibit-frame";
import { ExplorerComputed, ExplorerModel, ExplorerTrick } from "./explorer-sections";
import { SceneView, TiltChart, timeText, turnedOn, type Turning } from "./explorer-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  DOUBLES_MIN,
  figures,
  MOST_MIN,
  SLENDER,
  SPIN_HZ,
  TILT_DEG,
  type ExplorerFigures,
  type Setup,
} from "./simulate/explorer";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** A run from the first moment to the last takes this long, whatever stretch of time it covers. */
const RUN_S = 16;
/** The preview begins this far into the run, and rests at its end before it begins again there. */
const PREVIEW = { from: 0.3, rest_s: 3 } as const;
/** From this tilt on the body counts as lying. */
const LYING_DEG = 85;
/** Three bodies to set at once: Explorer I as the page takes it, Explorer III without the whips, a flat can. */
const BODIES = {
  first: { slender: 10.57, spin_hz: 11, tilt_deg: 1, doubles_min: 13.4 },
  third: { slender: 10.57, spin_hz: 11, tilt_deg: 10, doubles_min: 1440 },
  can: { slender: 0.5, spin_hz: 11, tilt_deg: 40, doubles_min: 13.4 },
} as const;
type BodyName = keyof typeof BODIES;
const NAMES = Object.keys(BODIES) as BodyName[];

const clamp = (v: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, v));

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: keyof Setup) => settingNumber(setting, key, current[key]);
  return {
    slender: n("slender"),
    spin_hz: n("spin_hz"),
    tilt_deg: n("tilt_deg"),
    doubles_min: n("doubles_min"),
    minutes: n("minutes"),
  };
}

/**
 * The satellite that lay down (`experiments.explorer`): a slender body spins about
 * its length, loses energy inside and ends up turning end over end, from the
 * browser port (`simulate/explorer.ts`, held to the engine by `simulate.test.ts`).
 * No route: the start comes with the defaults.
 */
export function ExplorerPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.explorer as ExplorerRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="explorer"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.explorer.at.pencil")}</p>
          <p>{t("experiments.explorer.at.cone")}</p>
          <p>{t("experiments.explorer.at.you")}</p>
        </>
      }
      whatHappens={<ExplorerModel />}
      computed={<ExplorerComputed />}
      sweetSpot={<ExplorerTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <ExplorerPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** Explorer I lying down, again and again, for the overview. */
export function ExplorerPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.explorer as ExplorerRequest | undefined;
  return start ? <ExplorerPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** What is seen in words: how far the body has tipped, where it is going, and the energy left. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  setup: Setup,
  shown: ExplorerFigures,
  locale: string,
): string {
  const energy = 100 * shown.energy_left;
  const lies = shown.fate === "lies" && shown.tilt_deg >= LYING_DEG;
  return t(`experiments.explorer.play.status.${lies ? "lain" : shown.fate}`, {
    time: timeText(setup.minutes, locale),
    tilt: formatNumber(shown.tilt_deg, 1, locale),
    energy: formatNumber(energy, energy < 10 ? 1 : 0, locale),
    period: formatSig(shown.round_s, locale, 2),
  });
}

/** The body's shape, its first tilt, the leak and the spin. */
function BodyControls({ setup, onSetup }: { setup: Setup; onSetup: (next: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.explorer.play.${key}`);
  return (
    <>
      <SliderField
        label={p("slender")}
        unit=""
        value={setup.slender}
        min={SLENDER[0]}
        max={SLENDER[1]}
        step={0.01}
        digits={2}
        log
        marks={[0.87, 10.57]}
        hint={p("slender_hint")}
        onChange={(v) => onSetup({ slender: clamp(v, SLENDER) })}
      />
      <SliderField
        label={p("tilt")}
        unit="°"
        value={setup.tilt_deg}
        min={TILT_DEG[0]}
        max={TILT_DEG[1]}
        step={0.1}
        digits={1}
        log
        marks={[1, 10]}
        hint={p("tilt_hint")}
        onChange={(v) => onSetup({ tilt_deg: clamp(v, TILT_DEG) })}
      />
      <SliderField
        label={p("doubles")}
        unit="min"
        value={setup.doubles_min}
        min={DOUBLES_MIN[0]}
        max={DOUBLES_MIN[1]}
        step={0.1}
        digits={setup.doubles_min >= 100 ? 0 : 1}
        log
        marks={[13.4, 1440]}
        hint={p("doubles_hint")}
        onChange={(v) => onSetup({ doubles_min: clamp(v, DOUBLES_MIN) })}
      />
      <SliderField
        label={p("spin")}
        unit={p("turns_unit")}
        value={setup.spin_hz}
        min={SPIN_HZ[0]}
        max={SPIN_HZ[1]}
        step={0.5}
        digits={1}
        marks={[11]}
        hint={p("spin_hint")}
        onChange={(v) => onSetup({ spin_hz: clamp(v, SPIN_HZ) })}
      />
    </>
  );
}

/** What is seen in words, and the numbers of this moment and of the end. */
function BodyReadout({ setup, shown }: { setup: Setup; shown: ExplorerFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.explorer.play.${key}`);
  const seen = shown.seen_min;
  const days = seen !== null && seen >= 2880;
  const percent = (share: number) => ({ value: 100 * share, digits: share < 0.1 ? 1 : 0, unit: "%" });
  return (
    <>
      <p className="text-sm font-medium text-primary" role="status">
        {statusOf(t, setup, shown, locale)}
      </p>
      <Figures
        tiles={[
          { key: "ratio", label: p("ratio"), value: shown.ratio, digits: shown.ratio < 10 ? 2 : 0, unit: "×" },
          { key: "left", label: p("left"), ...percent(shown.energy_left) },
          { key: "end", label: p("end"), ...percent(shown.energy_end) },
          { key: "round", label: p("round"), value: shown.round_s, digits: shown.round_s < 1 ? 3 : 1, unit: "s" },
          {
            key: "seen",
            label: p("seen"),
            value: seen !== null && days ? seen / 1440 : seen,
            digits: days ? 1 : 0,
            unit: days ? "d" : "min",
            note: seen === null ? p("never") : undefined,
          },
        ]}
      />
    </>
  );
}

function ExplorerPlay({ start, preview = false, paused = false }: { start: ExplorerRequest } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [setup, setSetup] = useState<Setup>(() => {
    const first = { ...start, minutes: 0 };
    return preview ? { ...first, minutes: PREVIEW.from * figures(first).span_min } : first;
  });
  /** How the drawn body stands, and the seconds the preview has rested at the end. */
  const [turning, setTurning] = useState<Turning>({ round: 0.9, turn: 0 });
  const [rested, setRested] = useState(0);
  const shown = useMemo(() => figures(setup), [setup]);
  const span = shown.span_min;

  useFrameLoop(running, (dt) => {
    setTurning(turnedOn(turning, shown, dt));
    if (setup.minutes < span) {
      setSetup({ ...setup, minutes: Math.min(span, setup.minutes + (dt / RUN_S) * span) });
    } else if (preview) {
      const over = rested + dt >= PREVIEW.rest_s;
      setRested(over ? 0 : rested + dt);
      if (over) setSetup({ ...setup, minutes: PREVIEW.from * span });
    }
  });

  /** Another body or another leak: from the first moment on. */
  const change = (next: Partial<Setup>) => setSetup({ ...setup, ...next, minutes: 0 });

  // A check case's "Set it up": its body at its moment, standing still.
  useCheckSetting("explorer", (setting) => {
    if (preview) return false;
    setRunning(false);
    const asked = setupFrom(setup, setting);
    setSetup({ ...asked, minutes: clamp(asked.minutes, [0, MOST_MIN]) });
    return true;
  });

  const scene = <SceneView setup={setup} shown={shown} turning={turning} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.explorer.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} started={setup.minutes > 0} />
          <RestartButton onClick={() => change({})} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.top} flex flex-wrap gap-2`}>
          {NAMES.map((name) => (
            <Button key={name} variant="secondary" size="sm" onClick={() => change(BODIES[name])}>
              {p(`bodies.${name}`)}
            </Button>
          ))}
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <TiltChart setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.explorer.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <BodyReadout setup={setup} shown={shown} />
          <BodyControls setup={setup} onSetup={change} />
        </div>
      </div>
    </WidgetCard>
  );
}
