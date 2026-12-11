import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { LoadingState, RestartButton, RunPauseButton, Switch, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { sameBuild, settingNumber, useCheckSetting, useTakeCheckRequest, type CheckSetting } from "./check-setting";
import { ExhibitFrame } from "./exhibit-frame";
import { HeldAnswer, useHeld, type Held } from "./held";
import { useRunning } from "./play";
import { SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  EPSILON_0,
  SPREAD,
  advance,
  beadChargeC,
  fieldVM,
  figures,
  liftFieldVM,
  radiiM,
  start,
  steady,
  travelM,
  type Box,
  type Dance,
} from "./simulate/dance";
import { SIDE, VIEW_FRAME } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** A tenth of real time to see the beads fly, a twentieth for each hop, and
 *  real time, where the first hops are a blur, as at the exhibit. */
const SPEEDS = [1, 0.1, 0.05] as const;
type Speed = (typeof SPEEDS)[number];
const START_SPEED: Speed = 0.1;

/** The trace under the drawing: the last this many seconds of the dance's time. */
const TRACE_S = 6;
/** The trace keeps a point every this many seconds of the dance's time. */
const SAMPLE_S = 0.01;
/** Round trips a second and the current: counted over the last this many seconds. */
const RATE_WINDOW_S = 0.25;
/** The longest a dance is followed to its end for the figures, s. */
const LONGEST_S = 120;
const FRAME_S = 1 / 60;

/** The sliders: the plate's charge in nC, the beads' middle radius and the gap in mm. */
const CHARGE_NC = { min: 10, max: 600, step: 10 } as const;
const RADIUS_MM = { min: 0.5, max: 3, step: 0.1 } as const;
const GAP_MM = { min: 10, max: 60, step: 1 } as const;

/** The drawing: 320 wide, the gap always this tall, beads to the gap's scale. */
const VIEW = { width: 320, height: 200, left: 14, right: 306, plateTop: 30, plate: 14, gap: 130, copper: 12 } as const;
/** One plus or minus on a plate for every this many coulombs, at most `MARKS`. */
const MARK_C = 5e-9;
const MARKS = 40;

const POSITIVE_HUE = 0;
const NEGATIVE_HUE = 1;
const CHARGE_HUE = 2;
const RATE_HUE = 4;
/** The trick's chart: points along the plate's charge. */
const TRICK_POINTS = 241;

type Plate = "rubbed" | "held";
const PLATES: readonly Plate[] = ["rubbed", "held"];

/** One point of the trace: the dance's time, the plate's charge, round trips and charge carried so far. */
interface Sample {
  t: number;
  plate: number;
  hops: number;
  carried: number;
}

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

/** Round trips a second and the current, over the last `RATE_WINDOW_S` of the samples up to `i`. */
function rates(samples: readonly Sample[], i: number): { rate: number; current: number } {
  const now = samples[i];
  let j = i;
  while (j > 0 && now.t - samples[j - 1].t <= RATE_WINDOW_S + 1e-9) j--;
  const span = now.t - samples[j].t;
  if (span <= 0) return { rate: 0, current: 0 };
  return { rate: (now.hops - samples[j].hops) / span, current: (now.carried - samples[j].carried) / span };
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

/** Each bead's place across the drawing: the sizes mixed, by the golden ratio's turns. */
function slots(count: number): number[] {
  const turns = Array.from({ length: count }, (_, k) => (((k * 0.6180339887498949) % 1) + 1) % 1);
  const order = turns.map((_, k) => k).sort((a, b) => turns[a] - turns[b]);
  const slot = new Array<number>(count);
  order.forEach((k, rank) => (slot[k] = rank));
  return slot;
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

/** The two plates from the side, the gap to scale, each bead lit by the sign and size of its charge. */
function DanceView({ box, dance }: { box: Box; dance: Dance }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const radii = useMemo(() => radiiM(box), [box]);
  const place = useMemo(() => slots(box.beads), [box.beads]);
  const scale = VIEW.gap / box.gap_m;
  const copperTop = VIEW.plateTop + VIEW.plate + VIEW.gap;
  const reference = beadChargeC(box.radius_m, fieldVM(box, box.plate_charge_c));
  const width = VIEW.right - VIEW.left;
  const marks = Math.min(MARKS, Math.round(dance.plate_c / MARK_C));
  const signs = (count: number, y: number, sign: string, colour: string) =>
    Array.from({ length: count }, (_, k) => (
      <text
        key={`${sign}${k}`}
        x={VIEW.left + (width * (k + 0.5)) / count}
        y={y}
        textAnchor="middle"
        fontSize={9}
        fill={colour}
      >
        {sign}
      </text>
    ));
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={t("experiments.dance.view")}
      className={VIEW_FRAME}
    >
      {/* The plastic plate, its charge on its underside; the copper with its rim, earthed. */}
      <rect
        x={VIEW.left}
        y={VIEW.plateTop}
        width={width}
        height={VIEW.plate}
        rx={2}
        className="fill-current"
        fillOpacity={0.12}
        stroke="currentColor"
        vectorEffect="non-scaling-stroke"
      />
      {signs(marks, VIEW.plateTop + VIEW.plate - 3, "+", hue(POSITIVE_HUE))}
      <rect
        x={VIEW.left - 6}
        y={copperTop}
        width={width + 12}
        height={VIEW.copper}
        rx={2}
        className="fill-current"
        fillOpacity={0.35}
      />
      <path
        d={`M ${VIEW.left - 6} ${VIEW.plateTop + VIEW.plate} V ${copperTop} M ${VIEW.right + 6} ${VIEW.plateTop + VIEW.plate} V ${copperTop}`}
        stroke="currentColor"
        strokeWidth={3}
        strokeOpacity={0.5}
        fill="none"
      />
      {signs(marks, copperTop + 9, "−", hue(NEGATIVE_HUE))}
      <path
        d={`M ${VIEW.width / 2} ${copperTop + VIEW.copper} V ${VIEW.height - 8} M ${VIEW.width / 2 - 10} ${VIEW.height - 8} H ${VIEW.width / 2 + 10} M ${VIEW.width / 2 - 6} ${VIEW.height - 5} H ${VIEW.width / 2 + 6} M ${VIEW.width / 2 - 2} ${VIEW.height - 2} H ${VIEW.width / 2 + 2}`}
        stroke="currentColor"
        fill="none"
        vectorEffect="non-scaling-stroke"
      />
      {box.held && (
        <g fill="none" stroke="currentColor" vectorEffect="non-scaling-stroke">
          <path d={`M ${VIEW.width / 2} ${VIEW.plateTop} V 14 H ${VIEW.right - 40}`} />
          <rect x={VIEW.right - 40} y={6} width={34} height={16} rx={2} />
        </g>
      )}
      {box.held && (
        <text x={VIEW.right - 23} y={17} textAnchor="middle" fontSize={8} fill="currentColor">
          {t("experiments.dance.play.supply_short")}
        </text>
      )}
      <text x={VIEW.left} y={VIEW.plateTop - 6} fontSize={9} fill="currentColor">
        {t("experiments.dance.play.plastic")}
      </text>
      <text x={VIEW.left} y={VIEW.height - 4} fontSize={9} fill="currentColor">
        {t("experiments.dance.play.copper")}
      </text>
      {radii.map((r, i) => {
        const q = dance.charges_c[i];
        const strength = reference > 0 ? Math.min(1, Math.abs(q) / reference) : 0;
        return (
          <circle
            key={i}
            cx={VIEW.left + 8 + ((width - 16) * (place[i] + 0.5)) / box.beads}
            cy={copperTop - (dance.heights_m[i] + r) * scale}
            r={Math.max(1.5, r * scale)}
            fill={hue(q >= 0 ? POSITIVE_HUE : NEGATIVE_HUE)}
            fillOpacity={0.3 + 0.7 * strength}
            stroke="currentColor"
            strokeOpacity={0.4}
            vectorEffect="non-scaling-stroke"
          />
        );
      })}
    </svg>
  );
}

/** The plate's charge and the round trips a second over the last seconds of the dance. */
function TraceView({ box, samples, clock }: { box: Box; samples: readonly Sample[]; clock: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const from = Math.max(0, clock - TRACE_S);
  const shown = samples.map((s, i) => ({ ...s, ...rates(samples, i) })).filter((s) => s.t >= from);
  const top = Math.max(box.plate_charge_c, ...shown.map((s) => s.plate));
  const fastest = Math.max(1, ...shown.map((s) => s.rate));
  const x = (s: number) => 8 + ((s - from) / TRACE_S) * 284;
  const y = (share: number) => 62 - 54 * share;
  const line = (value: (s: (typeof shown)[number]) => number) =>
    shown.map((s) => `${x(s.t).toFixed(1)},${y(value(s)).toFixed(1)}`).join(" ");
  const lift = (liftFieldVM(box, radiiM(box)[0]) * EPSILON_0 * box.plate_area_m2) / top;
  return (
    <svg
      viewBox="0 0 300 70"
      role="img"
      aria-label={t("experiments.dance.play.trace", {
        seconds: TRACE_S,
        lift: formatNumber(lift * top * 1e9, 1, locale),
      })}
      className={VIEW_FRAME}
    >
      <line x1={8} y1={62} x2={292} y2={62} stroke="currentColor" vectorEffect="non-scaling-stroke" />
      {lift <= 1 && (
        <line
          x1={8}
          y1={y(lift)}
          x2={292}
          y2={y(lift)}
          stroke={hue(CHARGE_HUE)}
          strokeDasharray="4 3"
          vectorEffect="non-scaling-stroke"
        />
      )}
      <polyline
        points={line((s) => s.plate / top)}
        fill="none"
        stroke={hue(CHARGE_HUE)}
        strokeWidth={2}
        vectorEffect="non-scaling-stroke"
      />
      <polyline
        points={line((s) => s.rate / fastest)}
        fill="none"
        stroke={hue(RATE_HUE)}
        strokeWidth={1.5}
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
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
          <p className="text-sm text-secondary" role="status">
            {status}
          </p>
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

function DanceModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.dance.model.${key}`);
  const s = (key: string) => t(`experiments.dance.symbols.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`E = \frac{Q}{\varepsilon_0\,A}`}
        reads={m("field")}
        symbols={[
          { tex: "E", meaning: s("E"), unit: "V/m" },
          { tex: "Q", meaning: s("Q"), unit: "C" },
          { tex: String.raw`\varepsilon_0`, meaning: s("eps0"), unit: "F/m" },
          { tex: "A", meaning: s("A"), unit: "m²" },
        ]}
      />
      <Equation
        tex={String.raw`q = \frac{\pi^2}{6}\,4\pi r^2\,\varepsilon_0 E = \frac{2}{3}\,\pi^3\,\varepsilon_0\,E\,r^2`}
        reads={m("charge")}
        symbols={[
          { tex: "q", meaning: s("q"), unit: "C" },
          { tex: "r", meaning: s("r"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`F_0 = \left(\zeta(3) + \tfrac16\right) 4\pi\,\varepsilon_0\,r^2 E^2 > m\,g \quad\Longleftrightarrow\quad E > \sqrt{\frac{\rho\,g\,r}{3\,\left(\zeta(3) + \tfrac16\right) \varepsilon_0}}`}
        reads={m("lift")}
        symbols={[
          { tex: "F_0", meaning: s("F0"), unit: "N" },
          { tex: String.raw`\zeta(3)`, meaning: s("zeta") },
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "kg/m³" },
        ]}
      />
      <Equation
        tex={String.raw`m\,\frac{dv}{dt} = -q\,E - m\,g - \tfrac12\,\rho_L\,c_d\,\pi r^2\,v\,|v|`}
        reads={m("flight")}
        symbols={[
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: String.raw`\rho_L`, meaning: s("rhoL"), unit: "kg/m³" },
          { tex: "c_d", meaning: s("cd") },
        ]}
      />
      <Equation
        tex={String.raw`v' = -e\,v, \qquad q' = \pm\frac{2}{3}\,\pi^3\,\varepsilon_0\,E\,r^2, \qquad \Delta Q = q - q'`}
        reads={m("touch")}
        symbols={[
          { tex: "e", meaning: s("e") },
          { tex: "v, v'", meaning: s("vv"), unit: "m/s" },
          { tex: "q, q'", meaning: s("qq"), unit: "C" },
          { tex: String.raw`\Delta Q`, meaning: s("dQ"), unit: "C" },
        ]}
      />
      <Equation
        tex={String.raw`I = \frac{2q}{\Delta t} = 2\,q\,f, \qquad \frac{dQ}{dt} = -\sum I`}
        reads={m("current")}
        symbols={[
          { tex: "I", meaning: s("I"), unit: "A" },
          { tex: String.raw`\Delta t`, meaning: s("dt"), unit: "s" },
          { tex: "f", meaning: s("f"), unit: "1/s" },
        ]}
      />
      <Equation
        tex={String.raw`q\,E_c = \frac{1 - e^2}{1 + e^2}\,m\,g`}
        reads={m("stop")}
        symbols={[{ tex: "E_c", meaning: s("Ec"), unit: "V/m" }]}
      />
      <p>{m("foam")}</p>
    </>
  );
}

function DanceComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.dance.computed.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`u(s) = \frac{u_0 + \tanh s}{1 + u_0 \tanh s}, \quad y(s) = y_0 + \frac{\ln\left(\cosh s + u_0 \sinh s\right)}{k}, \quad u = \frac{v}{V}, \quad s = \frac{a\,t}{V}, \quad V = \sqrt{\frac{a}{k}}`}
        reads={c("exact")}
        symbols={[
          { tex: "u", meaning: c("u") },
          { tex: "V", meaning: c("V"), unit: "m/s" },
          { tex: "a", meaning: c("a"), unit: "m/s²" },
          { tex: "k", meaning: c("k"), unit: "1/m" },
          { tex: "y", meaning: c("y"), unit: "m" },
        ]}
      />
      <p>{c("touches")}</p>
      <p>{c("check")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

/** One bead's round trips a second over the plate's charge: from rest it
 *  starts only at the lift-off, hopping it goes on down to the stop. */
function DanceTrick({ box }: { box: Box }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const shown = useMemo(() => figures(box), [box]);
  const rows = useMemo(() => {
    const most = Math.max(box.plate_charge_c, 3 * shown.last_lift_c);
    const perField = 1 / (EPSILON_0 * box.plate_area_m2);
    return Array.from({ length: TRICK_POINTS }, (_, k) => {
      const charge = (most * k) / (TRICK_POINTS - 1);
      const hopping = k === 0 ? null : steady(box, box.radius_m, charge * perField);
      const rate = hopping === null ? 0 : hopping.rate_per_s;
      return { q: charge * 1e9, hopping: rate, rest: charge >= shown.lift_c ? rate : 0 };
    });
  }, [box, shown]);
  const travel = travelM(box, box.radius_m) * 1000;
  // The two ends of the loop as points on it, labelled there: as labels on
  // the lines, a few nC apart, they ran into each other.
  const ends = useMemo(() => {
    const at = (field: number, charge: number, label: string) => ({
      key: label,
      x: charge * 1e9,
      y: steady(box, box.radius_m, field)?.rate_per_s ?? 0,
      label: t(`experiments.dance.chart.${label}`),
    });
    return [at(shown.stop_field_v_m, shown.stop_c, "stop"), at(shown.lift_field_v_m, shown.lift_c, "lift")];
  }, [box, shown, t]);
  return (
    <>
      <p>{t("experiments.dance.sweet.shuttle")}</p>
      <p>{t("experiments.dance.sweet.square")}</p>
      <p>{t("experiments.dance.sweet.stop")}</p>
      <p className="text-sm text-secondary">
        {t("experiments.dance.chart.hint", { travel: formatNumber(travel, 0, locale) })}
      </p>
      <SeriesChart
        rows={rows}
        series={[
          { key: "rest", label: t("experiments.dance.chart.rest"), color: hue(CHARGE_HUE), curve: "linear" },
          {
            key: "hopping",
            label: t("experiments.dance.chart.hopping"),
            color: hue(RATE_HUE),
            dashed: true,
            curve: "linear",
          },
        ]}
        axes={[
          {
            id: "y",
            title: `${t("experiments.dance.chart.rate")} (1/s)`,
            format: (v) => formatNumber(v, 0, locale),
          },
        ]}
        references={[
          { key: "lift", axis: "x", value: shown.lift_c * 1e9 },
          { key: "stop", axis: "x", value: shown.stop_c * 1e9 },
        ]}
        markers={ends}
        x={{
          key: "q",
          title: `${t("experiments.dance.chart.charge")} (nC)`,
          format: (v) => formatNumber(v, 0, locale),
        }}
        valueFormat={(v) => `${formatNumber(v, 1, locale)} 1/s`}
        animationMs={0}
      />
      <p className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-caption text-muted">
        {(
          [
            [CHARGE_HUE, "rest"],
            [RATE_HUE, "hopping"],
          ] as const
        ).map(([index, key]) => (
          <span key={key} className="flex items-center gap-1">
            <span aria-hidden className="inline-block size-2 rounded-full" style={{ backgroundColor: hue(index) }} />
            {t(`experiments.dance.chart.${key}`)}
          </span>
        ))}
      </p>
      <p>{t("experiments.dance.sweet.foam")}</p>
    </>
  );
}
