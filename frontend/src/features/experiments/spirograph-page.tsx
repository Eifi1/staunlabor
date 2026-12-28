import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { SpirographRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine } from "@/shared/ui/status-line";
import { Figures as Tiles, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/spirograph";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { figures, type Figures, type Setup } from "./simulate/spirograph";
import { SpirographComputed, SpirographModel, SpirographTrick } from "./spirograph-sections";
import { FlowerView, PetalsChart } from "./spirograph-views";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** One round of the ring takes this long, s; a flower of many rounds is drawn faster, so that it is done after `LONGEST_S`. */
const ROUND_S = 5;
const LONGEST_S = 40;
/** The rounds already drawn as the page opens, for a reader who sees it at rest. */
const START_ROUNDS = 1.3;
/** The preview: begun this far, drawn at this many rounds a second, and shown closed for so many rounds' time. */
const PREVIEW = { start: 3.1, speed: 0.5, rest: 2 } as const;

/** The sliders, in the order they stand in. */
const SLIDERS = [
  { key: "wheel_teeth", unit: "", lowest: 20, highest: 84, marks: [48, 60] },
  { key: "ring_teeth", unit: "", lowest: 90, highest: 120, marks: [96, 105] },
  { key: "hole_pct", unit: "%", lowest: 0, highest: 100, marks: [] },
] as const;

/** The buttons: a wheel in a ring; the pen's hole stays the reader's. */
const PAIRS = [
  { wheel_teeth: 60, ring_teeth: 96 },
  { wheel_teeth: 59, ring_teeth: 96 },
  { wheel_teeth: 64, ring_teeth: 96 },
  { wheel_teeth: 48, ring_teeth: 96 },
  { wheel_teeth: 60, ring_teeth: 97 },
] as const;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The wheel and ring a check case asks for, over the reader's. */
function setupFrom(s: Setup, setting: CheckSetting): Setup {
  const n = (key: keyof Setup) => settingNumber(setting, key, s[key]);
  return { ring_teeth: n("ring_teeth"), wheel_teeth: n("wheel_teeth"), hole_pct: n("hole_pct") };
}

/** How far the drawing is, or what the closed line is: a circle, a straight line, an ellipse or a flower. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  setup: Setup,
  shown: Figures,
  drawn: number,
  locale: string,
) {
  const say = (key: string, values?: Record<string, string>) => t(`experiments.spirograph.play.status.${key}`, values);
  const n = (v: number) => formatNumber(v, 0, locale);
  const [petals, rounds] = [n(shown.petals), n(shown.rounds)];
  if (drawn < shown.rounds) {
    if (shown.petals === 0) return say("middle");
    // A petal is done when the pen is at the next tip.
    const done = Math.floor((drawn * setup.ring_teeth) / setup.wheel_teeth + 1e-9);
    return say("drawing", { round: n(Math.floor(drawn) + 1), rounds, done: n(done), petals });
  }
  if (shown.petals === 0) return say("circle");
  if (shown.petals === 2) return say(setup.hole_pct === 100 ? "line" : "ellipse");
  return say(shown.rounds === 1 ? "closed_one" : "closed", { petals, rounds });
}

/**
 * The flower drawn by a cogwheel (`experiments.spirograph`): a wheel rolling in a ring with a pen in its hole, from the browser port
 * (`simulate/spirograph.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function SpirographPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.spirograph as SpirographRequest | undefined) ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="spirograph"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.spirograph.at.wheel")}</p>
          <p>{t("experiments.spirograph.at.watch")}</p>
        </>
      }
      whatHappens={<SpirographModel />}
      computed={<SpirographComputed />}
      sweetSpot={<SpirographTrick setup={start} />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <SpirographPlay setup={setup} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** The wheel drawing its flower again and again, for the overview. */
export function SpirographPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.spirograph as SpirographRequest | undefined;
  return start ? <SpirographPlay setup={start} preview paused={paused} /> : <PreviewPending />;
}

/** The sliders, what is being drawn, and the figures, in the column beside the views. */
function SpirographControls({
  setup,
  shown,
  drawn,
  onSetup,
}: {
  setup: Setup;
  shown: Figures;
  drawn: number;
  onSetup: (next: Setup) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.spirograph.play.${key}`);
  const tile = (key: string, value: number | null, digits: number, unit?: string) => ({
    key,
    label: p(key),
    value,
    digits,
    unit,
  });
  const whole = (v: number) => formatNumber(v, 0, locale);
  const widest = { round: whole(shown.rounds), done: whole(shown.petals) };
  return (
    <>
      {SLIDERS.map(({ key, unit, lowest, highest, marks }) => (
        <SliderField
          key={key}
          label={p(key)}
          hint={p(`${key}_hint`)}
          unit={unit}
          value={setup[key]}
          min={lowest}
          max={highest}
          step={1}
          digits={0}
          marks={[...marks]}
          onChange={(v) => onSetup({ ...setup, [key]: Math.round(clamp(v, lowest, highest)) })}
        />
      ))}
      {/* Three lines kept free: the sentences differ in length, and the figures below would jump. */}
      <StatusLine
        className="min-h-[3lh] text-sm font-medium text-primary"
        room={{ at: "experiments.spirograph.play.status", widest: { drawing: widest } }}
      >
        {statusOf(t, setup, shown, drawn, locale)}
      </StatusLine>
      <Tiles
        tiles={[
          tile("petals", shown.petals, 0),
          tile("rounds", shown.rounds, 0),
          tile("shared", shown.shared, 0),
          tile("own_turns", shown.own_turns, Number.isInteger(shown.own_turns) ? 0 : 2),
          tile("teeth", shown.teeth, 0),
          // A circle has no tips to go between.
          tile("step_deg", shown.petals === 0 ? null : shown.step_deg, 1, "°"),
          tile("far_pct", shown.far_pct, 1, "%"),
          tile("near_pct", shown.near_pct, 1, "%"),
        ]}
      />
    </>
  );
}

function SpirographPlay({
  setup,
  onSetup,
  preview = false,
  paused = false,
}: { setup: Setup; onSetup?: (next: Setup) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  /** The rounds drawn; `Infinity` for a flower shown closed, whatever its rounds. */
  const [rounds, setRounds] = useState<number>(preview ? PREVIEW.start : START_ROUNDS);
  const shown = figures(setup);
  const drawn = Math.min(rounds, shown.rounds);
  const closed = drawn >= shown.rounds;

  useFrameLoop(running, (dt) => {
    if (preview) {
      setRounds((now) => (now + dt * PREVIEW.speed) % (shown.rounds + PREVIEW.rest));
      return;
    }
    const next = drawn + dt * Math.max(1 / ROUND_S, shown.rounds / LONGEST_S);
    if (next >= shown.rounds) setRunning(false);
    setRounds(next >= shown.rounds ? Infinity : next);
  });

  /** All of it at once. */
  const finish = () => {
    setRunning(false);
    setRounds(Infinity);
  };
  /** Run: on from here, or once more from the start when the line is closed. */
  const run = (next: boolean) => {
    if (next && closed) setRounds(0);
    setRunning(next);
  };
  /** Another wheel, ring or hole: its flower whole, so that it changes under the reader's hand. */
  const change = (next: Setup) => {
    finish();
    onSetup?.(next);
  };

  // A check case's "Set it up": its wheel, ring and hole.
  useCheckSetting("spirograph", (setting) => {
    if (preview || !onSetup) return false;
    change(setupFrom(setup, setting));
    return true;
  });

  const scene = <FlowerView setup={setup} shown={shown} drawn={drawn} />;
  if (preview || !onSetup) return scene;

  const p = (key: string, o?: Record<string, string>) => t(`experiments.spirograph.play.${key}`, o);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={run} started={!closed && drawn > 0} />
          <Button size="sm" disabled={closed} onClick={finish}>
            {p("finish")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.top} space-y-1`}>
          <p className="text-sm font-medium">{p("pairs")}</p>
          <div className="flex flex-wrap gap-2" role="group" aria-label={p("pairs")}>
            {PAIRS.map((pair) => (
              <Button
                key={`${pair.wheel_teeth}-${pair.ring_teeth}`}
                size="sm"
                variant="secondary"
                onClick={() => change({ ...setup, ...pair })}
              >
                {p("pair", { wheel: String(pair.wheel_teeth), ring: String(pair.ring_teeth) })}
              </Button>
            ))}
          </div>
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-1">
            <PetalsChart setup={setup} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.spirograph.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SpirographControls setup={setup} shown={shown} drawn={drawn} onSetup={change} />
        </div>
      </div>
    </WidgetCard>
  );
}
