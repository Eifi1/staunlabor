import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { BatonRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BatonComputed, BatonModel, BatonTrick } from "./baton-sections";
import { RidingView, SceneView } from "./baton-views";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/baton";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { figures, type BatonFigures, type Throw } from "./simulate/baton";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

type Speed = 0.25 | 1;
const SPEEDS: readonly Speed[] = [0.25, 1];

/** The sliders beside the mark's, in the order they stand in: the engine's bounds in the unit shown, by how many of it a metre or a
 *  kilogram has. */
const SLIDERS = [
  { key: "ball_kg", unit: "g", lowest: 0, highest: 300, by: 1000, step: 5, digits: 0 },
  { key: "tip_kg", unit: "g", lowest: 0, highest: 300, by: 1000, step: 5, digits: 0 },
  { key: "rod_kg", unit: "g", lowest: 0, highest: 300, by: 1000, step: 5, digits: 0 },
  { key: "length_m", unit: "cm", lowest: 30, highest: 100, by: 100, step: 1, digits: 0 },
  { key: "turns_s", unit: "1/s", lowest: 0, highest: 4, by: 1, step: 0.1, digits: 1 },
  { key: "up_m_s", unit: "m/s", lowest: 1, highest: 8, by: 1, step: 0.1, digits: 1 },
  { key: "along_m_s", unit: "m/s", lowest: 0, highest: 4, by: 1, step: 0.1, digits: 1 },
] as const;
/** The lightest stick, kg: the engine's bound. */
const LIGHTEST_KG = 0.01;
/** Nearer than this the mark counts as on the balance point, m: its distance reads 0.0 cm. */
const ON_M = 0.0005;
/** The preview: the flight at a quarter of real time, then the whole path stands for this long, s of the flight's time. */
const PREVIEW = { speed: 0.25, rest: 0.25 } as const;

/** Where a button puts the mark. */
const PLACES = ["ball", "middle", "balance", "tip"] as const;
function placeOf(place: (typeof PLACES)[number], b: Throw, shown: BatonFigures): number {
  return { ball: 0, middle: b.length_m / 2, balance: shown.balance_m, tip: b.length_m }[place];
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The mark on the stick and the stick not weightless, as the engine asks: a shorter stick takes the mark along. */
function fitted(b: Throw): Throw {
  const light = b.rod_kg + b.ball_kg + b.tip_kg < LIGHTEST_KG;
  return { ...b, rod_kg: light ? LIGHTEST_KG : b.rod_kg, mark_m: clamp(b.mark_m, 0, b.length_m) };
}

/** The throw a check case asks for, over the reader's. */
function setupFrom(b: Throw, setting: CheckSetting): Throw {
  const n = (key: keyof Throw) => settingNumber(setting, key, b[key]);
  return {
    length_m: n("length_m"),
    rod_kg: n("rod_kg"),
    ball_kg: n("ball_kg"),
    tip_kg: n("tip_kg"),
    up_m_s: n("up_m_s"),
    along_m_s: n("along_m_s"),
    turns_s: n("turns_s"),
    mark_m: n("mark_m"),
  };
}

/** What the marked point does beside the ball thrown along: before the throw, on the way and when both are back down. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  b: Throw,
  shown: BatonFigures,
  clock: number | null,
  locale: string,
): string {
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const on = shown.off_m < ON_M;
  const say = (key: string, values: Record<string, string>) => t(`experiments.baton.play.status.${key}`, values);
  const off = n(100 * shown.off_m, 1);
  if (clock === null) return say(on ? "ready_on" : "ready", { off });
  const phase = clock < shown.flight_s ? "flying" : "done";
  const values = { t: n(clock, 2), turns: n(b.turns_s * clock, 2), off };
  if (b.turns_s === 0) return say(`${phase}_still`, values);
  return say(on ? `${phase}_on` : phase, values);
}

/**
 * The thrown baton (`experiments.baton`): an uneven stick thrown up spinning beside a ball thrown alike, and a mark the reader moves
 * along it until its path is the ball's; from the browser port (`simulate/baton.ts`, held to the engine by `simulate.test.ts`). No
 * route: the start comes with the defaults.
 */
export function BatonPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.baton as BatonRequest | undefined) ?? null;
  const [chosen, setBaton] = useState<Throw | null>(null);
  const baton = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="baton"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.baton.at.throw")}</p>
          <p>{t("experiments.baton.at.mark")}</p>
          <p>{t("experiments.baton.at.twirl")}</p>
        </>
      }
      whatHappens={<BatonModel />}
      computed={<BatonComputed />}
      sweetSpot={<BatonTrick baton={start} />}
    >
      {defaults.isPending || !baton ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <BatonPlay baton={baton} onBaton={setBaton} />
      )}
    </ExhibitFrame>
  );
}

/** The throw again and again, in slow motion, for the overview. */
export function BatonPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.baton as BatonRequest | undefined;
  return start ? <BatonPlay baton={start} preview paused={paused} /> : <PreviewPending />;
}

/** The mark, the stick and the throw, what is seen and the figures, in the column beside the views. */
function BatonControls({
  baton,
  onMark,
  onThrow,
  shown,
  clock,
}: {
  baton: Throw;
  onMark: (mark_m: number) => void;
  onThrow: (next: Throw) => void;
  shown: BatonFigures;
  clock: number | null;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.baton.play.${key}`);
  const long = 100 * baton.length_m;
  return (
    <>
      <SliderField
        label={p("mark_m")}
        hint={p("mark_m_hint")}
        unit="cm"
        min={0}
        max={long}
        step={0.1}
        digits={1}
        value={100 * baton.mark_m}
        onChange={(v) => onMark(clamp(v, 0, long) / 100)}
      />
      <StatusLine
        className="min-h-[3lh] text-sm font-medium text-primary"
        widest={[
          statusOf(t, baton, shown, 0.9999 * shown.flight_s, locale),
          statusOf(t, baton, shown, shown.flight_s, locale),
        ]}
      >
        {statusOf(t, baton, shown, clock, locale)}
      </StatusLine>
      {SLIDERS.map(({ key, unit, lowest, highest, by, step, digits }) => (
        <SliderField
          key={key}
          label={p(key)}
          hint={p(`${key}_hint`)}
          unit={unit}
          min={lowest}
          max={highest}
          step={step}
          digits={digits}
          value={by * baton[key]}
          onChange={(v) => onThrow({ ...baton, [key]: clamp(v, lowest, highest) / by })}
        />
      ))}
      <Figures
        tiles={[
          { key: "balance", label: p("balance"), value: 100 * shown.balance_m, digits: 1, unit: "cm" },
          { key: "off", label: p("off"), value: 100 * shown.off_m, digits: 1, unit: "cm" },
          { key: "extra", label: p("extra"), value: shown.extra_m_s2, digits: 1, unit: "m/s²" },
          { key: "peak", label: p("peak"), value: shown.peak_m, digits: 2, unit: "m" },
          { key: "flight", label: p("flight"), value: shown.flight_s, digits: 2, unit: "s" },
          { key: "inertia", label: p("inertia"), value: shown.inertia_kg_m2, digits: 4, unit: "kg·m²" },
          { key: "momentum", label: p("momentum"), value: shown.momentum_kg_m2_s, digits: 3, unit: "kg·m²/s" },
        ]}
      />
    </>
  );
}

function BatonPlay({
  baton,
  onBaton,
  preview = false,
  paused = false,
}: { baton: Throw; onBaton?: (next: Throw) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [clock, setClock] = useState<number | null>(preview ? 0 : null);
  const [speed, setSpeed] = useState<Speed>(0.25);
  const shown = figures(baton);
  const end = shown.flight_s;

  useFrameLoop(running, (dt) => {
    if (preview) {
      setClock((c) => ((c ?? 0) + dt * PREVIEW.speed) % (end + PREVIEW.rest));
      return;
    }
    const next = (clock ?? 0) + dt * speed;
    if (next >= end) setRunning(false);
    setClock(Math.min(next, end));
  });

  /** A throw from the start; for a reader who asked for reduced motion, the whole path at once. */
  const toss = () => {
    const moves = startsRunning();
    setClock(moves ? 0 : end);
    setRunning(moves);
  };
  const run = (next: boolean) => {
    if (next && (clock === null || clock >= end)) toss();
    else setRunning(next);
  };
  /** Another stick or another throw: not thrown yet. */
  const change = (next: Throw) => {
    setRunning(false);
    setClock(null);
    onBaton?.(fitted(next));
  };
  /** Only the mark moves: the flight stands or goes on, and the mark's path is drawn anew. */
  const mark = (mark_m: number) => onBaton?.(fitted({ ...baton, mark_m }));

  // A check case's "Set it up": its stick, its throw and its mark.
  useCheckSetting("baton", (setting) => {
    if (preview || !onBaton) return false;
    change(setupFrom(baton, setting));
    return true;
  });

  const scene = <SceneView baton={baton} shown={shown} clock={clock === null ? null : Math.min(clock, end)} />;
  if (preview || !onBaton) return scene;

  const p = (key: string) => t(`experiments.baton.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button size="sm" onClick={toss}>
            {p("throw")}
          </Button>
          <RunPauseButton running={running} onRunningChange={run} started={clock !== null && clock < end} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} flex flex-wrap items-end gap-3`}>
          <SpeedToggle speeds={SPEEDS} value={speed} onChange={setSpeed} />
          <div className="flex flex-wrap gap-2">
            {PLACES.map((place) => (
              <Button key={place} size="sm" variant="secondary" onClick={() => mark(placeOf(place, baton, shown))}>
                {p(`places.${place}`)}
              </Button>
            ))}
          </div>
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-md space-y-1">
            <RidingView baton={baton} shown={shown} clock={clock} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.baton.riding.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <BatonControls baton={baton} onMark={mark} onThrow={change} shown={shown} clock={clock} />
        </div>
      </div>
    </WidgetCard>
  );
}
