import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { LoadingState, Switch, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine } from "@/shared/ui/status-line";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { sameBuild, settingNumber, useCheckSetting, useTakeCheckRequest, type CheckSetting } from "./check-setting";
import { DanceComputed, DanceModel, DanceTrick } from "./dance-sections";
import {
  CHARGE_HUE,
  DanceView,
  NEGATIVE_HUE,
  POSITIVE_HUE,
  RATE_HUE,
  RATE_WINDOW_S,
  type Sample,
  TRACE_S,
  TraceView,
  rates,
} from "./dance-views";
import { CHECKS } from "./checks/dance";
import { ExhibitFrame } from "./exhibit-frame";
import { HeldAnswer, useHeld, type Held } from "./held";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { SPREAD, advance, fieldVM, figures, start, type Box, type Dance } from "./simulate/dance";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** A tenth of real time to see the beads fly, a twentieth for each hop, and
 *  real time, where the first hops are a blur, as at the exhibit. */
const SPEEDS = [1, 0.1, 0.05] as const;
type Speed = (typeof SPEEDS)[number];
const START_SPEED: Speed = 0.1;
/** The trace keeps a point every this many seconds of the dance's time. */
const SAMPLE_S = 0.01;
/** The longest a dance is followed to its end for the figures, s. */
const LONGEST_S = 120;
const FRAME_S = 1 / 60;

/** The sliders: the plate's charge in nC, the beads' middle radius and the gap in mm. */
const CHARGE_NC = { min: 10, max: 600, step: 10 } as const;
const RADIUS_MM = { min: 0.5, max: 3, step: 0.1 } as const;
const GAP_MM = { min: 10, max: 60, step: 1 } as const;

type Plate = "rubbed" | "held";
const PLATES: readonly Plate[] = ["rubbed", "held"];

interface Sim {
  dance: Dance;
  /** Since the plate was laid on, s. */
  clock: number;
  samples: Sample[];
  /** The dance has ended: every bead lies still after some have hopped. */
  over: boolean;
}

/** The plate laid on: the beads its field lifts are off the copper at once (a step of no time). */
function freshSim(box: Box): Sim {
  const dance = advance(box, start(box), 0);
  return { dance, clock: 0, samples: [{ t: 0, plate: dance.plate_c, hops: 0, carried: 0 }], over: false };
}

/** The build a check case's setting asks for, the rest as `box`. */
function boxOf(box: Box, setting: CheckSetting): Box {
  return {
    ...box,
    plate_charge_c: settingNumber(setting, "plate_charge_c", box.plate_charge_c),
    radius_m: settingNumber(setting, "radius_m", box.radius_m),
    gap_m: settingNumber(setting, "gap_m", box.gap_m),
    held: typeof setting.plate === "string" ? setting.plate === "held" : box.held,
    air: typeof setting.air === "string" ? setting.air === "air" : box.air,
  };
}

/** The rubbed plate's dance from the start to its end, frame by frame as the
 *  page steps it: when it ends, what the plate keeps, how many round trips. */
function ending(box: Box): { time: number; left: number; hops: number } {
  const rubbed = { ...box, held: false };
  let dance = start(rubbed);
  for (let frame = 1; frame * FRAME_S <= LONGEST_S; frame++) {
    dance = advance(rubbed, dance, FRAME_S);
    if (dance.resting.every(Boolean)) return { time: frame * FRAME_S, left: dance.plate_c, hops: dance.hops };
  }
  return { time: LONGEST_S, left: dance.plate_c, hops: dance.hops };
}

/**
 * The electrostatic dance (`experiments.dance`): beads hopping between a
 * rubbed plate and earthed copper, stepped touch by touch by the browser port
 * (`simulate/dance.ts`, held to the engine by `simulate.test.ts`). No route.
 */
export function DancePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const [built, setBuild] = useState<Box | null>(null);
  // A check case's "Set it up" rubs the plate anew: a new dance.
  const [rubs, setRubs] = useState(0);
  const held = useHeld();
  const box: Box | null = built ?? defaults.data?.dance ?? null;
  useTakeCheckRequest("dance", box, (setting, current) => {
    const next = boxOf(current, setting);
    if (!sameBuild(next, current)) setBuild(next);
    setRubs((n) => n + 1);
  });
  return (
    <ExhibitFrame
      exhibit="dance"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.dance.at.build")}</p>
          <p>{t("experiments.dance.at.dance")}</p>
          <p>{t("experiments.dance.at.beads")}</p>
        </>
      }
      whatHappens={<DanceModel />}
      computed={<DanceComputed />}
      sweetSpot={box ? <DanceTrick box={box} /> : <LoadingState className="py-6" label={t("common.loading")} />}
    >
      {defaults.isPending || !box ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          {/* Another plate, bead or gap is a new dance: the plate rubbed and laid on again. */}
          <DancePlay key={`${JSON.stringify(box)}-${rubs}`} box={box} onChange={setBuild} onOver={held.show} />
          <DanceFigures box={box} held={held} />
        </>
      )}
    </ExhibitFrame>
  );
}

/** The page's box at a tenth of real time, rubbed again once the dance is over. */
export function DancePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const box = defaults.data?.dance;
  return box ? <DancePlay box={box} preview paused={paused} /> : <PreviewPending />;
}

function DancePlay({
  box,
  onChange,
  onOver,
  preview = false,
  paused = false,
}: {
  box: Box;
  onChange?: (next: Box) => void;
  onOver?: () => void;
} & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const sim = useRef<Sim | null>(null);
  const [view, setView] = useState<Sim>(() => freshSim(box));
  const { running, setRunning } = useRunning({ preview, paused });
  const [speedHere, setSpeed] = useState<Speed>(START_SPEED);
  const speed = preview ? START_SPEED : speedHere;
  const shown = useMemo(() => figures(box), [box]);

  const show = (s: Sim) => setView({ ...s, samples: [...s.samples] });
  const rub = () => {
    sim.current = freshSim(box);
    show(sim.current);
  };

  useFrameLoop(running, (dt) => {
    sim.current ??= freshSim(box);
    const s = sim.current;
    if (s.over && preview) {
      rub();
      return;
    }
    const h = dt * speed;
    s.dance = advance(box, s.dance, h);
    s.clock += h;
    const last = s.samples[s.samples.length - 1];
    if (s.clock - last.t >= SAMPLE_S)
      s.samples.push({ t: s.clock, plate: s.dance.plate_c, hops: s.dance.hops, carried: s.dance.carried_c });
    const keep = s.samples.findIndex((p) => p.t >= s.clock - TRACE_S - RATE_WINDOW_S);
    if (keep > 0) s.samples = s.samples.slice(keep);
    if (!s.over && !box.held && s.dance.hops > 0 && s.dance.resting.every(Boolean)) {
      s.over = true;
      onOver?.();
    }
    show(s);
  });

  // The case's dance: the plate rubbed anew on the case's box.
  useCheckSetting("dance", (setting) => {
    if (preview || !sameBuild(boxOf(box, setting), box)) return false;
    rub();
    setRunning(true);
    return true;
  });

  const drawing = <DanceView box={box} dance={view.dance} />;
  if (preview) return drawing;

  const dancing = view.dance.resting.filter((lying) => !lying).length;
  const now = rates(view.samples, view.samples.length - 1);
  const weak = box.plate_charge_c <= shown.first_lift_c;
  const status = weak
    ? t("experiments.dance.play.weak", { first: formatNumber(shown.first_lift_c * 1e9, 1, locale) })
    : view.over
      ? t("experiments.dance.play.over", { time: formatNumber(view.clock, 1, locale) })
      : box.held
        ? t("experiments.dance.play.held_status", { dancing, total: box.beads })
        : t("experiments.dance.play.dancing", { dancing, total: box.beads });
  const swatch = (index: number) => (
    <span aria-hidden className="inline-block size-2 rounded-full" style={{ backgroundColor: hue(index) }} />
  );
  const tiles: Tile[] = [
    { key: "time", label: t("experiments.dance.play.time"), value: view.clock, digits: 2, unit: "s" },
    { key: "plate", label: t("experiments.dance.play.plate"), value: view.dance.plate_c * 1e9, digits: 1, unit: "nC" },
    {
      key: "field",
      label: t("experiments.dance.play.field"),
      value: fieldVM(box, view.dance.plate_c) / 1000,
      digits: 0,
      unit: "kV/m",
    },
    { key: "rate", label: t("experiments.dance.play.rate"), value: now.rate, digits: 0, unit: "1/s" },
    { key: "current", label: t("experiments.dance.play.current"), value: now.current * 1e9, digits: 1, unit: "nA" },
  ];
  return (
    <WidgetCard
      title={t("experiments.dance.play.title")}
      hint={t("experiments.dance.play.hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} />
          <RestartButton
            onClick={() => {
              rub();
              setRunning(true);
            }}
            labels={{ restart: t("experiments.dance.play.rub") }}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <SpeedToggle speeds={SPEEDS} value={speedHere} onChange={setSpeed} />
          <ToggleGroup
            label={t("experiments.dance.play.plate_mode")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={box.held ? "held" : "rubbed"}
            onChange={(v: string) => onChange?.({ ...box, held: v === "held" })}
            options={PLATES.map((p) => ({ value: p, label: t(`experiments.dance.play.plates.${p}`) }))}
          />
          <Switch
            label={t("experiments.dance.play.air")}
            description={t("experiments.dance.play.air_hint")}
            checked={box.air}
            onCheckedChange={(on: boolean) => onChange?.({ ...box, air: on })}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            {drawing}
            <TraceView box={box} samples={view.samples} clock={view.clock} />
            <figcaption className="space-y-1 text-center text-caption text-muted">
              <span className="flex flex-wrap justify-center gap-x-4 gap-y-1">
                <span className="flex items-center gap-1">
                  {swatch(POSITIVE_HUE)}
                  {t("experiments.dance.play.positive")}
                </span>
                <span className="flex items-center gap-1">
                  {swatch(NEGATIVE_HUE)}
                  {t("experiments.dance.play.negative")}
                </span>
                <span className="flex items-center gap-1">
                  {swatch(CHARGE_HUE)}
                  {t("experiments.dance.play.plate")}
                </span>
                <span className="flex items-center gap-1">
                  {swatch(RATE_HUE)}
                  {t("experiments.dance.play.rate")}
                </span>
              </span>
              <span className="block">{t("experiments.dance.play.caption", { seconds: TRACE_S })}</span>
            </figcaption>
          </figure>
          <StatusLine className="text-sm text-secondary">{status}</StatusLine>
        </div>
        <div className={SIDE.column}>
          <SliderField
            label={t("experiments.dance.play.charge")}
            unit="nC"
            value={box.plate_charge_c * 1e9}
            min={CHARGE_NC.min}
            max={CHARGE_NC.max}
            step={CHARGE_NC.step}
            digits={0}
            hint={t("experiments.dance.play.charge_hint")}
            onChange={(v) => onChange?.({ ...box, plate_charge_c: v * 1e-9 })}
          />
          <SliderField
            label={t("experiments.dance.play.radius")}
            unit="mm"
            value={box.radius_m * 1000}
            min={RADIUS_MM.min}
            max={RADIUS_MM.max}
            step={RADIUS_MM.step}
            digits={1}
            hint={t("experiments.dance.play.radius_hint", { spread: formatNumber(SPREAD * 100, 0, locale) })}
            onChange={(v) => onChange?.({ ...box, radius_m: v / 1000 })}
          />
          <SliderField
            label={t("experiments.dance.play.gap")}
            unit="mm"
            value={box.gap_m * 1000}
            min={GAP_MM.min}
            max={GAP_MM.max}
            step={GAP_MM.step}
            digits={0}
            hint={t("experiments.dance.play.gap_hint")}
            onChange={(v) => onChange?.({ ...box, gap_m: v / 1000 })}
          />
          <Figures tiles={tiles} />
        </div>
      </div>
    </WidgetCard>
  );
}

/** What the box gives: the field, a bead's charge, the lift-off and the stop,
 *  one bead's round trips; the rubbed plate's dance to its end, held back. */
function DanceFigures({ box, held }: { box: Box; held: Held }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const shown = useMemo(() => figures(box), [box]);
  const end = useMemo(() => ending(box), [box]);
  const tiles: Tile[] = [
    {
      key: "field",
      label: t("experiments.dance.figures.field"),
      value: shown.field_v_m / 1000,
      digits: 0,
      unit: "kV/m",
    },
    { key: "bead", label: t("experiments.dance.figures.bead"), value: shown.bead_c * 1e12, digits: 0, unit: "pC" },
    { key: "lift", label: t("experiments.dance.figures.lift"), value: shown.lift_c * 1e9, digits: 1, unit: "nC" },
    {
      key: "across",
      label: t("experiments.dance.figures.across"),
      value: (shown.across_s ?? NaN) * 1000,
      digits: 1,
      unit: "ms",
    },
    { key: "rate", label: t("experiments.dance.figures.rate"), value: shown.rate_per_s, digits: 1, unit: "1/s" },
    {
      key: "current",
      label: t("experiments.dance.figures.current"),
      value: shown.current_a === null ? null : shown.current_a * 1e9,
      digits: 1,
      unit: "nA",
    },
    {
      key: "stop",
      label: t("experiments.dance.figures.stop"),
      value: shown.stop_c * 1e9,
      digits: 1,
      unit: "nC",
      held: !held.shown,
    },
    {
      key: "still",
      label: t("experiments.dance.figures.still"),
      value: end.time,
      digits: 1,
      unit: "s",
      held: !held.shown,
    },
    {
      key: "left",
      label: t("experiments.dance.figures.left"),
      value: end.left * 1e9,
      digits: 1,
      unit: "nC",
      held: !held.shown,
    },
  ];
  const weak = end.hops === 0;
  return (
    <WidgetCard title={t("experiments.dance.figures.title")} hint={t("experiments.dance.figures.hint")}>
      <Figures tiles={tiles} />
      <HeldAnswer held={held}>
        <p className="text-sm font-medium text-primary">
          {weak
            ? t("experiments.dance.figures.verdict_weak", { first: formatNumber(shown.first_lift_c * 1e9, 1, locale) })
            : t("experiments.dance.figures.verdict", {
                left: formatNumber(end.left * 1e9, 1, locale),
                start: formatNumber(box.plate_charge_c * 1e9, 0, locale),
                share: formatNumber((end.left / box.plate_charge_c) * 100, 0, locale),
                first: formatNumber(shown.first_lift_c * 1e9, 1, locale),
              })}
        </p>
      </HeldAnswer>
    </WidgetCard>
  );
}
