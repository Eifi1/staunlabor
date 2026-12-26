import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { WeighinorbitRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/weighinorbit";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  figures,
  LOOSE_HZ,
  LOOSE_KG,
  moment,
  PERSON_KG,
  SWINGS,
  type Setup,
  type WeighFigures,
} from "./simulate/weighinorbit";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";
import { WeighinorbitComputed, WeighinorbitModel, WeighinorbitTrick } from "./weighinorbit-sections";
import { ScaleAndChair, SwingChart } from "./weighinorbit-views";

/** Real time, and four times slower, where the loose part's lead can be seen. */
const SPEEDS = [1, 0.25] as const;
/** The preview's rest with the reading before the chair is let go again, s. */
const PREVIEW_REST_S = 3;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The page's words, and a number in the reader's language. */
function useWords() {
  const { t } = useTranslation();
  const locale = useLocale();
  return {
    p: (key: string, o?: Record<string, string>) => t(`experiments.weighinorbit.play.${key}`, o),
    n: (value: number, digits: number) => formatNumber(value, digits, locale),
  };
}

/**
 * Weighing by swinging (`experiments.weighinorbit`): the same person on a scale and in a chair between springs, in orbit, on the
 * Moon and on the Earth, from the browser port (`simulate/weighinorbit.ts`, held to the engine by `simulate.test.ts`). No
 * route: the start comes with the defaults.
 */
export function WeighinorbitPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.weighinorbit as WeighinorbitRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="weighinorbit"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.weighinorbit.at.float")}</p>
          <p>{t("experiments.weighinorbit.at.chair")}</p>
        </>
      }
      whatHappens={<WeighinorbitModel />}
      computed={<WeighinorbitComputed />}
      sweetSpot={<WeighinorbitTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <WeighinorbitPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The chair let go and timed, again and again, for the overview. */
export function WeighinorbitPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.weighinorbit as WeighinorbitRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused = false }: { start: Setup } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  const shown = useMemo(() => figures(start), [start]);
  useFrameLoop(running, (dt) => setClock((was) => was + dt));
  const now = clock % (shown.run_s + PREVIEW_REST_S);
  return <ScaleAndChair setup={start} shown={shown} seconds={Math.min(shown.run_s, now)} />;
}

/** The setup a check case asks for, over the reader's. */
function setupFrom(was: Setup, setting: CheckSetting): Setup {
  const n = (key: Exclude<keyof Setup, "where">) => settingNumber(setting, key, was[key]);
  return {
    person_kg: n("person_kg"),
    loose_kg: n("loose_kg"),
    loose_hz: n("loose_hz"),
    swings: n("swings"),
    where: setting.where === "moon" || setting.where === "earth" ? setting.where : "orbit",
  };
}

interface Controls {
  setup: Setup;
  onChange: (change: Partial<Setup>) => void;
}

/** Who sits in the chair, how much of it is loose, and how many swings are timed. */
function WeighSliders({ setup, onChange }: Controls) {
  const { p } = useWords();
  return (
    <>
      <SliderField
        label={p("person")}
        unit="kg"
        value={setup.person_kg}
        min={PERSON_KG[0]}
        max={PERSON_KG[1]}
        step={0.5}
        digits={1}
        hint={p("person_hint")}
        onChange={(v) => onChange({ person_kg: clamp(v, PERSON_KG) })}
      />
      <SliderField
        label={p("swings")}
        unit=""
        value={setup.swings}
        min={SWINGS[0]}
        max={SWINGS[1]}
        step={1}
        digits={0}
        hint={p("swings_hint")}
        onChange={(v) => onChange({ swings: Math.round(clamp(v, SWINGS)) })}
      />
      <SliderField
        label={p("loose")}
        unit="kg"
        value={setup.loose_kg}
        min={LOOSE_KG[0]}
        max={LOOSE_KG[1]}
        step={1}
        digits={0}
        hint={p("loose_hint")}
        onChange={(v) => onChange({ loose_kg: clamp(v, LOOSE_KG) })}
      />
      <SliderField
        label={p("own")}
        unit="Hz"
        value={setup.loose_hz}
        min={LOOSE_HZ[0]}
        max={LOOSE_HZ[1]}
        step={0.1}
        digits={1}
        hint={p("own_hint")}
        onChange={(v) => onChange({ loose_hz: clamp(v, LOOSE_HZ) })}
      />
    </>
  );
}

/** What scale and chair say; the chair's numbers only once it has been timed. */
function WeighTiles({ shown, done }: { shown: WeighFigures; done: boolean }) {
  const { p } = useWords();
  const timed = (value: number) => (done ? value : null);
  return (
    <Figures
      tiles={[
        { key: "scale_tile", label: p("scale_tile"), value: shown.scale_kg, digits: 1, unit: "kg" },
        { key: "chair_tile", label: p("chair_tile"), value: timed(shown.chair_kg), digits: 1, unit: "kg" },
        { key: "swing_tile", label: p("swing_tile"), value: timed(shown.swing_s), digits: 3, unit: "s" },
        { key: "late_tile", label: p("late_tile"), value: timed(shown.late_kg), digits: 1, unit: "kg" },
        { key: "sag_tile", label: p("sag_tile"), value: shown.sag_cm, digits: 0, unit: "cm" },
      ]}
    />
  );
}

/** The line under the drawing: held, let go, timed, and at the end what both say and why the chair errs. */
function useStatus(setup: Setup, shown: WeighFigures, seconds: number | null, done: boolean): string {
  const { p, n } = useWords();
  if (seconds === null) return p("status.held", { scale: n(shown.scale_kg, 1) });
  if (!done) {
    const at = moment(shown, seconds);
    if (at.clock_s === 0) return p("status.let_go");
    const number = String(Math.min(setup.swings, at.counted + 1));
    return p("status.timed", { number, total: String(setup.swings) });
  }
  const both = p("status.done", { chair: n(shown.chair_kg, 1), scale: n(shown.scale_kg, 1) });
  if (setup.loose_kg === 0) return both;
  // Under 0.05 the tenths shown would say 0.0.
  if (shown.extra_kg < 0.05) return `${both} ${p("status.hardly")}`;
  return `${both} ${p("status.too_much", { extra: n(shown.extra_kg, 1) })}`;
}

function WeighinorbitPlay({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const { p } = useWords();
  // The chair is held at first, so that the reader can look at the scale.
  const { running, setRunning } = useRunning({ initially: false });
  const [setup, setSetup] = useState<Setup>(start);
  const shown = useMemo(() => figures(setup), [setup]);
  /** Since the chair was let go, s; null while it is held. */
  const [clock, setClock] = useState<number | null>(null);
  const [speed, setSpeed] = useState<(typeof SPEEDS)[number]>(1);
  const done = clock !== null && clock >= shown.run_s;
  const seconds = done ? shown.run_s : clock;
  const says = useStatus(setup, shown, seconds, done);

  useFrameLoop(running, (dt) => {
    const next = (clock ?? 0) + dt * speed;
    setClock(Math.min(next, shown.run_s));
    if (next >= shown.run_s) setRunning(false);
  });

  /** Another setup holds the chair again; a running one is let go anew. */
  const change = (next: Partial<Setup>) => {
    setSetup((was) => ({ ...was, ...next }));
    setClock(null);
  };

  /** Lets go; for a reader who asked for reduced motion the reading stands at once. */
  const go = (next: Setup) => {
    const moves = startsRunning();
    setSetup(next);
    setClock(moves ? 0 : figures(next).run_s);
    setRunning(moves);
  };

  // A check case's "Set it up": its person in the chair, and let go.
  useCheckSetting("weighinorbit", (setting) => {
    go(setupFrom(setup, setting));
    return true;
  });

  const run = (on: boolean) => {
    if (on && (done || !startsRunning())) go(setup);
    else setRunning(on);
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={clock !== null && !done} onRunningChange={run} />
          <RestartButton onClick={() => setClock(null)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} space-y-4`}>
          <ToggleGroup
            label={p("where")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={setup.where}
            onChange={(where: Setup["where"]) => change({ where })}
            options={[
              { value: "orbit", label: p("where_orbit") },
              { value: "moon", label: p("where_moon") },
              { value: "earth", label: p("where_earth") },
            ]}
          />
          <SpeedToggle speeds={SPEEDS} value={speed} onChange={setSpeed} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <ScaleAndChair setup={setup} shown={shown} seconds={seconds} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <SwingChart setup={setup} shown={shown} done={done} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.weighinorbit.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {says}
          </p>
          <WeighSliders setup={setup} onChange={change} />
          <WeighTiles shown={shown} done={done} />
        </div>
      </div>
    </WidgetCard>
  );
}
