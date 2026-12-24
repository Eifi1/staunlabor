import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { RacketRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/racket";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { RacketComputed, RacketModel, RacketTrick } from "./racket-sections";
import { BodyView, OmegaChart, type Row } from "./racket-views";
import {
  SHAPES,
  advanceTo,
  energyDrift,
  figures,
  start,
  timeS,
  type Axis,
  type RacketFigures,
  type Shape,
  type State,
  type Throw,
} from "./simulate/racket";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The sliders' ends: turns a second, the wobble in degrees (log), a box's sides in cm. */
const SPIN = { lowest: 0.5, highest: 5 } as const;
const WOBBLE = { lowest: 1e-4, highest: 30 } as const;
const SIDE_CM = { lowest: 1, highest: 50, gap: 0.5 } as const;
/** How fast the twin's clock runs: slow motion first, the throw is quick. */
const SPEEDS = [0.25, 1] as const;
type Speed = (typeof SPEEDS)[number];
/** The chart samples every this many seconds and keeps this many seconds. */
const SAMPLE_S = 0.02;
const WINDOW_S = 6;
/** The preview throws the racket again after this many of its seconds, at a quarter speed. */
const PREVIEW = { rate: 0.25, loop: 6 } as const;
const AXES: Axis[] = [1, 2, 3];

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The twin since the throw: its clock, the stepped state and the chart's samples. */
interface Twin {
  clock: number;
  state: State;
  rows: Row[];
}

const rowOf = (s: State): Row => ({ t: timeS(s), w1: s.w[0], w2: s.w[1], w3: s.w[2] });

function thrown(t: Throw): Twin {
  const state = start(t);
  return { clock: 0, state, rows: [rowOf(state)] };
}

/** The twin `dt` of its seconds on: stepped, sampled, its oldest samples let go. */
function onwards(t: Throw, twin: Twin, dt: number): Twin {
  const clock = twin.clock + dt;
  const state = advanceTo(t, twin.state, clock);
  const last = twin.rows[twin.rows.length - 1];
  if (last && timeS(state) - last.t < SAMPLE_S) return { ...twin, clock, state };
  const rows = [...twin.rows.filter((r) => r.t >= timeS(state) - WINDOW_S), rowOf(state)];
  return { clock, state, rows };
}

/** A box's sides kept in order, each at least half a centimetre under the one before. */
function boxed(t: Throw, side: "length_m" | "width_m" | "thickness_m", cm: number): Throw {
  const next = { ...t, [side]: cm / 100 };
  const length = clamp(next.length_m * 100, SIDE_CM.lowest + 2 * SIDE_CM.gap, SIDE_CM.highest);
  const width = clamp(next.width_m * 100, SIDE_CM.lowest + SIDE_CM.gap, length - SIDE_CM.gap);
  const thickness = clamp(next.thickness_m * 100, SIDE_CM.lowest, width - SIDE_CM.gap);
  return { ...t, length_m: length / 100, width_m: width / 100, thickness_m: thickness / 100 };
}

/** The throw a check case asks for, over the reader's. */
function setupFrom(current: Throw, setting: CheckSetting): Throw {
  const n = (key: keyof Throw) => settingNumber(setting, key, current[key] as number);
  const shape = SHAPES.find((s) => s === setting.shape) ?? current.shape;
  return {
    ...current,
    shape,
    axis: AXES.find((a) => a === n("axis")) ?? current.axis,
    spin_hz: n("spin_hz"),
    wobble_deg: n("wobble_deg"),
  };
}

/**
 * The racket that turns over (`experiments.racket`): a racket, a phone, a book
 * or a box thrown spinning about one of its three axes, stepped frame by frame
 * by the browser port (`simulate/racket.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function RacketPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const first = (defaults.data?.racket as RacketRequest | undefined) ?? null;
  const [chosen, setThrow] = useState<Throw | null>(null);
  const current = chosen ?? first;
  return (
    <ExhibitFrame
      exhibit="racket"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.racket.at.throw")}</p>
          <p>{t("experiments.racket.at.over")}</p>
          <p>{t("experiments.racket.at.space")}</p>
        </>
      }
      whatHappens={<RacketModel />}
      computed={<RacketComputed />}
      sweetSpot={<RacketTrick first={first} />}
    >
      {defaults.isPending || !current ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <RacketPlay throwing={current} onThrow={setThrow} />
      )}
    </ExhibitFrame>
  );
}

/** The page's racket thrown end over end, again and again, for the overview. */
export function RacketPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const first = defaults.data?.racket as RacketRequest | undefined;
  return first ? <RacketPlay throwing={first} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: not yet over, over so often, or steady. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  shown: RacketFigures,
  state: State,
  locale: string,
): string {
  const s = (key: string, o?: Record<string, string>) => t(`experiments.racket.play.status.${key}`, o);
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  if (!shown.flips || shown.first_flip_s === null || shown.between_s === null) {
    return s("steady", { tilt: n(shown.tilt_deg, 1) });
  }
  if (state.flips === 0 || state.last_flip_s === null) return s("waiting", { first: n(shown.first_flip_s, 2) });
  return s("over", { n: String(state.flips), last: n(state.last_flip_s, 2), between: n(shown.between_s, 2) });
}

/** The body, the axis and the clock's speed, above the views. */
function RacketChoices({
  throwing,
  onThrow,
  speed,
  onSpeed,
}: {
  throwing: Throw;
  onThrow: (next: Throw) => void;
  speed: Speed;
  onSpeed: (s: Speed) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.racket.play.${key}`);
  return (
    <div className="flex flex-wrap items-end gap-3">
      <ToggleGroup
        label={p("shape")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={throwing.shape}
        onChange={(v: Shape) => onThrow({ ...throwing, shape: v })}
        options={SHAPES.map((s) => ({ value: s, label: p(`shapes.${s}`) }))}
      />
      <ToggleGroup
        label={p("axis")}
        labelPlacement="above"
        size="sm"
        value={String(throwing.axis)}
        onChange={(v: string) => onThrow({ ...throwing, axis: AXES.find((a) => String(a) === v) ?? throwing.axis })}
        options={AXES.map((a) => ({ value: String(a), label: p(`axes.${a}`) }))}
      />
      <SpeedToggle speeds={SPEEDS} value={speed} onChange={onSpeed} />
    </div>
  );
}

/** The spin, the wobble and a box's sides, in the column beside the views. */
function RacketSliders({ throwing, onThrow }: { throwing: Throw; onThrow: (next: Throw) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.racket.play.${key}`);
  const side = (key: "length_m" | "width_m" | "thickness_m", mark: number) => (
    <SliderField
      label={p(key)}
      unit="cm"
      value={throwing[key] * 100}
      min={SIDE_CM.lowest}
      max={SIDE_CM.highest}
      step={0.5}
      digits={1}
      marks={[mark]}
      hint={p(`${key}_hint`)}
      onChange={(v) => onThrow(boxed(throwing, key, v))}
    />
  );
  return (
    <>
      <SliderField
        label={p("spin")}
        unit={p("turns_unit")}
        value={throwing.spin_hz}
        min={SPIN.lowest}
        max={SPIN.highest}
        step={0.1}
        digits={1}
        marks={[2]}
        hint={p("spin_hint")}
        onChange={(v) => onThrow({ ...throwing, spin_hz: clamp(v, SPIN.lowest, SPIN.highest) })}
      />
      <SliderField
        label={p("wobble")}
        unit="°"
        value={throwing.wobble_deg}
        min={WOBBLE.lowest}
        max={WOBBLE.highest}
        step={0.0001}
        digits={4}
        log
        marks={[0.001, 3]}
        hint={p("wobble_hint")}
        onChange={(v) => onThrow({ ...throwing, wobble_deg: clamp(v, WOBBLE.lowest, WOBBLE.highest) })}
      />
      {throwing.shape === "box" && (
        <>
          {side("length_m", 20)}
          {side("width_m", 10)}
          {side("thickness_m", 4)}
        </>
      )}
    </>
  );
}

/** The throw's figures, how often it has turned over so far, and what the steps have
 *  lost or gained of its energy, in billionths. */
function RacketFigureTiles({ shown, state, drift }: { shown: RacketFigures; state: State; drift: number }) {
  const { t } = useTranslation();
  const f = (key: string) => t(`experiments.racket.figures.${key}`);
  const none = f("none");
  const middleOnly = f("middle_only");
  const gcm2 = (i: number) => shown.moments_kg_m2[i] * 1e7;
  return (
    <Figures
      tiles={[
        { key: "i1", label: f("i1"), value: gcm2(0), digits: 0, unit: "g·cm²" },
        { key: "i2", label: f("i2"), value: gcm2(1), digits: 0, unit: "g·cm²" },
        { key: "i3", label: f("i3"), value: gcm2(2), digits: 0, unit: "g·cm²" },
        shown.growth_per_s !== null
          ? { key: "growth", label: f("growth"), value: shown.growth_per_s, digits: 1, unit: "1/s" }
          : { key: "swing", label: f("swing"), value: shown.swing_s, digits: 2, unit: "s" },
        {
          key: "first",
          label: f("first"),
          value: shown.first_flip_s,
          digits: 2,
          unit: "s",
          note: shown.flips ? undefined : none,
        },
        { key: "between", label: f("between"), value: shown.between_s, digits: 2, unit: "s" },
        { key: "turns", label: f("turns"), value: shown.turns_between, digits: 2 },
        {
          key: "catch",
          label: f("catch"),
          value: shown.catch_deg,
          digits: 0,
          unit: "°",
          note: shown.catch_deg === null ? middleOnly : undefined,
        },
        { key: "ideal", label: f("ideal"), value: shown.ideal_deg, digits: 1, unit: "°" },
        { key: "tilt", label: f("tilt"), value: shown.tilt_deg, digits: 1, unit: "°" },
        { key: "flips", label: f("flips"), value: state.flips, digits: 0 },
        { key: "drift", label: f("drift"), value: drift, digits: 3, unit: "ppb" },
      ]}
    />
  );
}

function RacketPlay({
  throwing,
  onThrow,
  preview = false,
  paused = false,
}: { throwing: Throw; onThrow?: (next: Throw) => void } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused });
  const [twin, setTwin] = useState<Twin>(() => thrown(throwing));
  const [speedHere, setSpeed] = useState<Speed>(SPEEDS[0]);
  const speed = preview ? PREVIEW.rate : speedHere;
  const shown = useMemo(() => figures(throwing), [throwing]);

  useFrameLoop(running, (dt) => {
    if (preview && twin.clock > PREVIEW.loop) setTwin(thrown(throwing));
    else setTwin((now) => onwards(throwing, now, dt * speed));
  });

  /** A new throw: the body thrown afresh as the reader set it. */
  const rethrow = (next: Throw) => {
    onThrow?.(next);
    setTwin(thrown(next));
  };

  // A check case's "Set it up": its body, axis, spin and wobble, thrown afresh.
  useCheckSetting("racket", (setting) => {
    if (preview || !onThrow) return false;
    rethrow(setupFrom(throwing, setting));
    setRunning(true);
    return true;
  });

  const view = <BodyView t={throwing} state={twin.state} />;
  if (preview || !onThrow) return view;
  const p = (key: string) => t(`experiments.racket.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} started={twin.clock > 0} />
          <RestartButton onClick={() => setTwin(thrown(throwing))} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <RacketChoices throwing={throwing} onThrow={rethrow} speed={speedHere} onSpeed={setSpeed} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            {view}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <RacketSliders throwing={throwing} onThrow={rethrow} />
          <p className="text-sm font-medium text-primary" role="status">
            {statusOf(t, shown, twin.state, locale)}
          </p>
          <RacketFigureTiles
            shown={shown}
            state={twin.state}
            drift={Math.abs(energyDrift(throwing, twin.state)) * 1e9}
          />
        </div>
      </div>
      <OmegaChart rows={twin.rows} spinRadS={shown.spin_rad_s} />
    </WidgetCard>
  );
}
