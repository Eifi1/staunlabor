import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { ConcreteRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { ConcreteComputed, ConcreteModel, ConcreteTrick } from "./concrete-sections";
import { CourseChart, SceneView, isDry, wallAt } from "./concrete-views";
import { CHECKS } from "./checks/concrete";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  AIR_C,
  END_H,
  THICK_M,
  WATER,
  WET_D,
  course,
  cube,
  figures,
  type ConcreteFigures,
  type Course,
  type Setup,
} from "./simulate/concrete";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How fast the twin's clock runs: hours a second. */
const SPEEDS = [6, 24, 96] as const;
type Speed = (typeof SPEEDS)[number];
/** The preview's clock: where it starts, h, and its hours a second, in a loop over the 28 days. */
const PREVIEW = { from: 18, rate: 24 } as const;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const of = (key: keyof Setup) => settingNumber(setting, key, current[key]);
  return { water: of("water"), thick_m: of("thick_m"), air_c: of("air_c"), wet_d: of("wet_d") };
}

/** The wall's course, worked out once a setting: the cube's days in water do not touch it. */
function useWall({ water, thick_m, air_c }: Setup): Course {
  return useMemo(() => course({ water, thick_m, air_c, wet_d: WET_D[1] }), [water, thick_m, air_c]);
}

/** The page's words, and a number in the reader's language. */
function useWords() {
  const { t } = useTranslation();
  const locale = useLocale();
  return {
    p: (key: string, o?: Record<string, string>) => t(`experiments.concrete.play.${key}`, o),
    n: (value: number, digits: number) => formatNumber(value, digits, locale),
  };
}

/**
 * Concrete that hardens under water (`experiments.concrete`): a test cube in water, taken out and dried when the
 * reader says, and a wall that warms itself, over 28 days; from the browser port (`simulate/concrete.ts`, held to the
 * engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function ConcretePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.concrete as ConcreteRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="concrete"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.concrete.at.cube")}</p>
          <p>{t("experiments.concrete.at.wall")}</p>
          <p>{t("experiments.concrete.at.model")}</p>
        </>
      }
      whatHappens={<ConcreteModel />}
      computed={<ConcreteComputed />}
      sweetSpot={<ConcreteTrick setup={start} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <ConcretePlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The wall warming and the cube hardening, again and again, for the overview. */
export function ConcretePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.concrete as ConcreteRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused = false }: { start: Setup } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [hour, setHour] = useState<number>(PREVIEW.from);
  const wall = useWall(start);
  useFrameLoop(running, (dt) => setHour((was) => (was + dt * PREVIEW.rate) % END_H));
  return <SceneView setup={start} wall={wall} hour={hour} />;
}

/** What the reader is told: how the cube stands, and then the wall. */
function useStatus(setup: Setup, wall: Course, hour: number, shown: ConcreteFigures): string {
  const { p, n } = useWords();
  if (hour === 0) return p("status.mixed", { t: n(setup.air_c, 0) });
  const mpa = n(cube(setup, hour).strength_mpa, 1);
  const days = n(hour / 24, 1);
  const kept = n(shown.wet_mpa, 1);
  const middle = wallAt(wall, hour)[0];
  const over = p("status.wall", { t: n(middle, 1), over: n(Math.max(0, middle - setup.air_c), 1) });
  if (isDry(setup, hour)) return `${p("status.dry", { d: n(setup.wet_d, 0), f: mpa, wet: kept })} ${over}`;
  return `${p(hour >= END_H ? "status.end" : "status.wet", { d: days, f: mpa })} ${over}`;
}

/** The cube's days in water, the mix, the wall and the air. */
function ConcreteSliders({ setup, onChange }: { setup: Setup; onChange: (change: Partial<Setup>) => void }) {
  const { p } = useWords();
  return (
    <>
      <SliderField
        label={p("wet")}
        unit={p("days")}
        value={setup.wet_d}
        min={WET_D[0]}
        max={WET_D[1]}
        step={1}
        digits={0}
        marks={[7, 28]}
        hint={p("wet_hint")}
        onChange={(v) => onChange({ wet_d: clamp(v, WET_D) })}
      />
      <SliderField
        label={p("water")}
        unit="kg/kg"
        value={setup.water}
        min={WATER[0]}
        max={WATER[1]}
        step={0.01}
        digits={2}
        marks={[0.42]}
        hint={p("water_hint")}
        onChange={(v) => onChange({ water: clamp(v, WATER) })}
      />
      <SliderField
        label={p("thick")}
        unit="m"
        value={setup.thick_m}
        min={THICK_M[0]}
        max={THICK_M[1]}
        step={0.05}
        digits={2}
        marks={[1, 2]}
        hint={p("thick_hint")}
        onChange={(v) => onChange({ thick_m: clamp(v, THICK_M) })}
      />
      <SliderField
        label={p("air")}
        unit="°C"
        value={setup.air_c}
        min={AIR_C[0]}
        max={AIR_C[1]}
        step={1}
        digits={0}
        marks={[20]}
        hint={p("air_hint")}
        onChange={(v) => onChange({ air_c: clamp(v, AIR_C) })}
      />
    </>
  );
}

function ConcreteTiles({ setup, hour, shown }: { setup: Setup; hour: number; shown: ConcreteFigures }) {
  const { p } = useWords();
  const now = cube(setup, hour);
  return (
    <>
      <Figures
        title={p("cube_title")}
        tiles={[
          { key: "now", label: p("now_tile"), value: now.strength_mpa, digits: 1, unit: "MPa" },
          { key: "end", label: p("end_tile"), value: shown.end.strength_mpa, digits: 1, unit: "MPa" },
          { key: "reacted", label: p("reacted_tile"), value: 100 * now.reacted, digits: 0, unit: "%" },
          { key: "solid", label: p("solid_tile"), value: now.solid_kg, digits: 0, unit: "kg/m³" },
        ]}
      />
      <Figures
        title={p("wall_title")}
        tiles={[
          { key: "peak", label: p("peak_tile"), value: shown.peak_c, digits: 1, unit: "°C" },
          { key: "when", label: p("when_tile"), value: shown.peak_h, digits: 0, unit: "h" },
          { key: "gap", label: p("gap_tile"), value: shown.gap_k, digits: 1, unit: "K" },
          { key: "most", label: p("most_tile"), value: shown.most_rise_k, digits: 0, unit: "K" },
        ]}
      />
    </>
  );
}

function ConcretePlay({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const { p } = useWords();
  const { running, setRunning } = useRunning({ initially: false });
  const [setup, setSetup] = useState<Setup>(start);
  const [hour, setHour] = useState(0);
  const [speed, setSpeed] = useState<Speed>(24);
  const wall = useWall(setup);
  const shown = useMemo(() => figures(setup, wall), [setup, wall]);
  const status = useStatus(setup, wall, hour, shown);

  useFrameLoop(running, (dt) => {
    // The clock stops after the 28 days concrete is tested at.
    const next = hour + dt * speed;
    setHour(Math.min(next, END_H));
    if (next >= END_H) setRunning(false);
  });

  const toEnd = () => {
    setRunning(false);
    setHour(END_H);
  };

  // A check case's "Set it up": its mix, its wall and its air, at the end of the 28 days.
  useCheckSetting("concrete", (setting) => {
    setSetup(setupFrom(setup, setting));
    toEnd();
    return true;
  });

  /** Run from the start again where the 28 days are over. */
  const run = (on: boolean) => {
    if (on && hour >= END_H) setHour(0);
    setRunning(on);
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={run} started={hour > 0} />
          <RestartButton onClick={() => setHour(0)} onRunningChange={setRunning} />
          <Button variant="secondary" size="sm" onClick={toEnd} disabled={hour >= END_H}>
            {p("to_end")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <SpeedToggle speeds={SPEEDS} value={speed} onChange={setSpeed} labelOf={(s) => p(`speeds.${s}`)} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            <SceneView setup={setup} wall={wall} hour={hour} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-2">
            <CourseChart setup={setup} wall={wall} hour={hour} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.concrete.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <ConcreteSliders setup={setup} onChange={(change) => setSetup((was) => ({ ...was, ...change }))} />
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <ConcreteTiles setup={setup} hour={hour} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
