import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { Hand } from "lucide-react";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/superconductor";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  COOLING_MAX_M,
  COOLING_MIN_M,
  CRITICAL_K,
  MASS_MAX_KG,
  MASS_MIN_KG,
  NITROGEN_K,
  SIDES,
  WARMEST_K,
  bounceM,
  fallenGapM,
  figures,
  type Setup,
  type Side,
  type SuperconductorFigures,
} from "./simulate/superconductor";
import { SIDE } from "./stage";
import {
  ForceChart,
  SuperconductorComputed,
  SuperconductorModel,
  SuperconductorTrick,
} from "./superconductor-sections";
import { DiscView, type DiscState } from "./superconductor-views";
import { useExperimentsDefaults } from "./use-experiments";

/** The twin's clock against real time: a tenth first, as a bounce of some 20 a
 *  second and a fall of 44 ms are a blur in real time. */
const SPEEDS = [0.1, 1] as const;
type Speed = (typeof SPEEDS)[number];
/** The preview pushes the disc this often, in the twin's seconds. */
const PREVIEW_PUSH_S = 0.25;

/** Where the disc is: the twin's clock, when it was pushed, when it let go and
 *  from where, which side it was on, and its gap the last frame, m. */
interface Motion {
  clock: number;
  push: number | null;
  fall: { at: number; from: number } | null;
  side: Side;
  gap: number;
}

const restingGap = (setup: Setup, f: SuperconductorFigures) => f.gap_m ?? setup.cooling_gap_m;

const atRest = (setup: Setup, f: SuperconductorFigures, clock = 0): Motion => ({
  clock,
  push: null,
  fall: null,
  side: setup.side,
  gap: restingGap(setup, f),
});

/** The motion `dt` later: at its balance and bouncing after a push while it
 *  holds; once it does not, falling freely from where it was. Turned over, it
 *  starts at rest; cooled again after a fall, it is back at its balance. */
function advance(m: Motion, setup: Setup, f: SuperconductorFigures, dt: number): Motion {
  const clock = m.clock + dt;
  if (setup.side !== m.side) return atRest(setup, f, clock);
  if (f.holds && f.gap_m !== null && f.frequency_hz !== null) {
    const bounce = m.push === null ? 0 : bounceM(f.frequency_hz, clock - m.push);
    return { ...m, clock, fall: null, gap: f.gap_m - bounce };
  }
  const fall = m.fall ?? { at: clock, from: m.gap };
  return { ...m, clock, push: null, fall, gap: fallenGapM(fall.from, setup.side, clock - fall.at) };
}

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const side = SIDES.find((s) => s === setting.side) ?? current.side;
  return {
    cooling_gap_m: settingNumber(setting, "cooling_gap_m", current.cooling_gap_m),
    mass_kg: settingNumber(setting, "mass_kg", current.mass_kg),
    side,
    temperature_k: settingNumber(setting, "temperature_k", current.temperature_k),
  };
}

/**
 * The floating superconductor (`experiments.superconductor`): a disc cooled over
 * a magnet floats above it or hangs below it, from the browser port
 * (`simulate/superconductor.ts`, held to the engine by `simulate.test.ts`). No
 * route: the setup comes with the defaults.
 */
export function SuperconductorPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const [chosen, setChosen] = useState<Setup | null>(null);
  const setup = chosen ?? defaults.data?.superconductor ?? null;
  useCheckSetting("superconductor", (setting) => {
    if (!setup) return false;
    setChosen(setupFrom(setup, setting));
    return true;
  });
  const f = useMemo(() => (setup ? figures(setup) : null), [setup]);
  return (
    <ExhibitFrame
      exhibit="superconductor"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.superconductor.at.disc")}</p>
          <p>{t("experiments.superconductor.at.float")}</p>
          <p>{t("experiments.superconductor.at.warm")}</p>
        </>
      }
      whatHappens={<SuperconductorModel />}
      computed={<SuperconductorComputed />}
      sweetSpot={setup ? <SuperconductorTrick setup={setup} /> : null}
    >
      {defaults.isPending || !setup || !f ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <SuperconductorPlay setup={setup} f={f} onSetup={setChosen} />
          <WidgetCard
            title={t("experiments.superconductor.forces.title")}
            hint={t("experiments.superconductor.forces.hint")}
          >
            <ForceChart setup={setup} f={f} />
          </WidgetCard>
        </>
      )}
    </ExhibitFrame>
  );
}

/** The disc floating at the page's start, pushed again and again, for the overview. */
export function SuperconductorPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const setup = defaults.data?.superconductor;
  if (!setup) return <PreviewPending />;
  return <SuperconductorPlay setup={setup} f={figures(setup)} preview paused={paused} />;
}

/** The motion, stepped each frame at the chosen speed; the preview pushes it again and again. */
function useMotion(setup: Setup, f: SuperconductorFigures, running: boolean, speed: number, preview: boolean) {
  const [motion, setMotion] = useState<Motion>(() => atRest(setup, f));
  useFrameLoop(running, (dt) =>
    setMotion((m) => {
      const next = advance(m, setup, f, dt * speed);
      const due = preview && (next.push === null || next.clock - next.push > PREVIEW_PUSH_S);
      return due ? { ...next, push: next.clock } : next;
    }),
  );
  // Paused, a changed setup still shows at once.
  const shown = advance(motion, setup, f, 0);
  const push = () => setMotion((m) => ({ ...advance(m, setup, f, 0), push: m.clock }));
  return { shown, push };
}

function SuperconductorPlay({
  setup,
  f,
  onSetup,
  preview = false,
  paused = false,
}: { setup: Setup; f: SuperconductorFigures; onSetup?: (next: Setup) => void } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const [speed, setSpeed] = useState<Speed>(0.1);
  const { running, setRunning } = useRunning({ preview, paused });
  const { shown, push } = useMotion(setup, f, running, preview ? 0.1 : speed, preview);
  const state: DiscState = {
    side: setup.side,
    gapMm: shown.gap * 1000,
    coolingMm: setup.cooling_gap_m * 1000,
    temperatureK: setup.temperature_k,
    holds: f.holds && shown.fall === null,
  };
  const label = t(`experiments.superconductor.view.label_${setup.side}`, {
    gap: formatNumber(state.gapMm, 2, locale),
    cooled: formatNumber(state.coolingMm, 0, locale),
  });
  const view = <DiscView state={state} label={label} />;
  if (preview || !onSetup) return view;
  const set = (next: Partial<Setup>) => {
    onSetup({ ...setup, ...next });
    setRunning(true);
  };
  return (
    <WidgetCard
      title={t("experiments.superconductor.play.title")}
      hint={t("experiments.superconductor.play.hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} />
          <Button
            variant="accent"
            size="sm"
            disabled={!f.holds}
            onClick={() => {
              push();
              setRunning(true);
            }}
          >
            <Hand className="size-4" aria-hidden />
            {t("experiments.superconductor.play.push")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.md}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={t("experiments.superconductor.play.side")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={setup.side}
            onChange={(v: Side) => set({ side: v })}
            options={SIDES.map((side) => ({ value: side, label: t(`experiments.superconductor.play.sides.${side}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-md`}>
          <figure className="space-y-1">
            {view}
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.superconductor.play.caption")}
            </figcaption>
          </figure>
          <Status setup={setup} f={f} />
        </div>
        <div className={SIDE.column}>
          <SetupSliders setup={setup} set={set} />
          <SpeedToggle speeds={SPEEDS} value={speed} onChange={setSpeed} />
          <PlayFigures f={f} />
        </div>
      </div>
    </WidgetCard>
  );
}

/** What the disc does, in words. */
function Status({ setup, f }: { setup: Setup; f: SuperconductorFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, values: Record<string, string>) => t(`experiments.superconductor.play.status.${key}`, values);
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  let words: string;
  if (!f.superconducting) words = p(`warm_${setup.side}`, { tc: n(CRITICAL_K, 0) });
  else if (f.gap_m === null || f.sag_m === null) words = p("too_heavy", { most: n(f.heaviest_kg * 1000, 0) });
  else words = p(setup.side === "above" ? "floats" : "hangs", { gap: n(f.gap_m * 1000, 2), sag: n(f.sag_m * 1000, 2) });
  return (
    <p className="text-sm font-medium text-primary" role="status">
      {words}
    </p>
  );
}

/** The cooling gap, the disc's mass and its temperature. */
function SetupSliders({ setup, set }: { setup: Setup; set: (next: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.superconductor.play.${key}`);
  return (
    <>
      <SliderField
        label={p("cooling")}
        unit="mm"
        value={setup.cooling_gap_m * 1000}
        min={COOLING_MIN_M * 1000}
        max={COOLING_MAX_M * 1000}
        step={0.5}
        digits={1}
        marks={[10]}
        hint={p("cooling_hint")}
        onChange={(mm) => set({ cooling_gap_m: clamp(mm, COOLING_MIN_M * 1000, COOLING_MAX_M * 1000) / 1000 })}
      />
      <SliderField
        label={p("mass")}
        unit="g"
        value={setup.mass_kg * 1000}
        min={MASS_MIN_KG * 1000}
        max={MASS_MAX_KG * 1000}
        step={1}
        digits={0}
        marks={[20]}
        hint={p("mass_hint")}
        onChange={(g) => set({ mass_kg: clamp(Math.round(g), MASS_MIN_KG * 1000, MASS_MAX_KG * 1000) / 1000 })}
      />
      <SliderField
        label={p("temperature")}
        unit="K"
        value={setup.temperature_k}
        min={NITROGEN_K}
        max={WARMEST_K}
        step={0.5}
        digits={1}
        marks={[{ value: CRITICAL_K, label: "Tc" }]}
        hint={p("temperature_hint")}
        onChange={(k) => set({ temperature_k: clamp(k, NITROGEN_K, WARMEST_K) })}
      />
    </>
  );
}

/** The play's figures: where the disc rests, the two images' forces and their
 *  sum against the weight, the bounce, the heaviest disc that hangs, the
 *  warming left. */
function PlayFigures({ f }: { f: SuperconductorFigures }) {
  const { t } = useTranslation();
  const n = (key: string) => t(`experiments.superconductor.figures.${key}`);
  const mm = (v: number | null) => (v === null ? null : v * 1000);
  const tiles: Tile[] = [
    { key: "gap", label: n("gap"), value: mm(f.gap_m), digits: 2, unit: "mm" },
    { key: "sag", label: n("sag"), value: mm(f.sag_m), digits: 2, unit: "mm" },
    { key: "push", label: n("push"), value: f.push_n, digits: 2, unit: "N" },
    { key: "pull", label: n("pull"), value: f.pull_n, digits: 2, unit: "N" },
    { key: "net", label: n("net"), value: f.net_n, digits: 3, unit: "N" },
    { key: "weight", label: n("weight"), value: f.weight_n, digits: 3, unit: "N" },
    { key: "frequency", label: n("frequency"), value: f.frequency_hz, digits: 1, unit: "Hz" },
    { key: "heaviest", label: n("heaviest"), value: f.heaviest_kg * 1000, digits: 0, unit: "g" },
    { key: "margin", label: n("margin"), value: f.margin_k, digits: 1, unit: "K" },
  ];
  return <Figures tiles={tiles} />;
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
