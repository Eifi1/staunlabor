import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { useTranslation } from "react-i18next";
import { Play } from "lucide-react";
import { Button, Switch, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import type { CoilExhibitRequest } from "@/shared/types";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { CoilBuild, CoilComputed, CoilModel, CoilTrick } from "./coil-sections";
import { BUTTON_HUE, CoilTrack, Meter } from "./coil-track";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { sameBuild, settingNumber, useCheckSetting, useTakeCheckRequest, type CheckSetting } from "./check-setting";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { CHECKS } from "./checks/coil";
import { ExhibitFrame } from "./exhibit-frame";
import { BuildPending } from "./build-pending";
import {
  STEP_S,
  endOf,
  frame,
  pressOf,
  start,
  topHeight,
  type CoilExhibit,
  type CoilSim,
  type Press,
  type PressRule,
} from "./simulate/coil";
import { useCoilAnalysis, useExperimentsDefaults } from "./use-experiments";

/** The auto mode's rule: perfect timing. Plus from the foot of one ramp to
 *  the middle, minus from the middle to the foot of the other — switched
 *  exactly as the car passes the middle, which the timing curve shows is best,
 *  and over the whole flat, because a pull that starts further out gains more
 *  (the engine: 13.0 mJ a pass against 11.4 for a window of 6 cm). */
function perfectRule(ex: CoilExhibit): PressRule {
  return { kind: "rule", window_m: ex.track.flat_length_m / 2, late_s: 0, reversed: false };
}
/** The second meter's range: the default build draws about 0.1 A, and a
 *  build the sliders allow up to a few times that. */
const BUTTON_METER_RANGE_A = 1;

/** The keys that work as the two buttons. */
const PLUS_KEYS = new Set(["+", "ArrowLeft"]);
const MINUS_KEYS = new Set(["-", "−", "ArrowRight"]);

/** How much slower than life the reader may run it: the car takes about fifty
 *  milliseconds between the two moments to press, which is the game at full
 *  speed and a lesson at a tenth. */
const SPEEDS = [1, 0.25, 0.1] as const;

/** What the page draws from the running simulation, a frame at a time. */
interface View {
  t: number;
  x: number;
  i: number;
  press: Press;
  lastPeak: number | null;
  tops: number;
  /** Which ramp the car last turned on, −1 left or +1 right: where the page
   *  marks how high it came. */
  peakSide: number;
  /** The flags the car has reached since the start, left and right. */
  reached: [boolean, boolean];
}

/** What the loop notices between frames: a new turn-around, a new top. */
interface Marks {
  peaks: number;
  tops: number;
  peakSide: number;
  reached: [boolean, boolean];
}

const NO_MARKS: Marks = { peaks: 0, tops: 0, peakSide: 0, reached: [false, false] };

/** After a step: a turn-around or a top since the last one is on the side the car is on. */
function notice(marks: Marks, sim: CoilSim): Marks {
  if (sim.peaks.length === marks.peaks && sim.tops === marks.tops) return marks;
  const side = sim.y[0] < 0 ? -1 : 1;
  const reached: [boolean, boolean] =
    sim.tops > marks.tops ? (side < 0 ? [true, marks.reached[1]] : [marks.reached[0], true]) : marks.reached;
  return { peaks: sim.peaks.length, tops: sim.tops, peakSide: side, reached };
}

function viewOf(sim: CoilSim, press: Press, marks: Marks = NO_MARKS): View {
  return {
    t: sim.n * STEP_S,
    x: sim.y[0],
    i: sim.y[2],
    press,
    lastPeak: sim.peaks.length > 0 ? sim.peaks[sim.peaks.length - 1] : null,
    tops: sim.tops,
    peakSide: marks.peakSide,
    reached: marks.reached,
  };
}

/**
 * The magnet car and the coil (`experiments.coil`): two buttons, a meter, and
 * a car to pump up two ramps. The run is the engine's loop ported to the
 * browser (`simulate/coil.ts`, held to the engine by `simulate.test.ts`),
 * stepped as many times per animation frame as the time that passed asks —
 * at the engine's own step, so what the reader plays is what the engine
 * computes. The figures and the curves are the server's, for the build the
 * sliders describe.
 */
/** The build a check case asks for, on the exhibit's defaults. */
function coilOf(base: CoilExhibitRequest, setting: CheckSetting): CoilExhibitRequest {
  return {
    ...base,
    idle: setting.idle === "open" ? "open" : setting.idle === "closed" ? "closed" : base.idle,
    track: {
      ...base.track,
      car_mass_kg: settingNumber(setting, "car_mass_kg", base.track.car_mass_kg),
      rolling_resistance: settingNumber(setting, "rolling_resistance", base.track.rolling_resistance),
    },
  };
}

export function CoilPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const [build, setBuild] = useState<CoilExhibitRequest | null>(null);
  const exhibit = build ?? defaults.data?.coil ?? null;
  // A check case's "Set it up": the build here; the twin, built anew for it,
  // starts the car where the case lets it go.
  // The case on the defaults, not on the build as the reader left it, and set
  // always: a case is the exhibit as it stands with the case's changes.
  useTakeCheckRequest("coil", defaults.data, (setting, data) => setBuild(coilOf(data.coil, setting)));
  const analysis = useCoilAnalysis(exhibit);

  return (
    <ExhibitFrame
      exhibit="coil"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.coil.at.track")}</p>
          <p>{t("experiments.coil.at.buttons")}</p>
        </>
      }
      whatHappens={<CoilModel exhibit={exhibit} analysis={analysis.data ?? null} />}
      computed={<CoilComputed />}
      sweetSpot={<CoilTrick exhibit={exhibit} analysis={analysis.data ?? null} />}
    >
      {defaults.isPending || !exhibit ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          {/* A changed build starts the car again: keyed on the build. */}
          <CoilPlay key={JSON.stringify(exhibit)} exhibit={exhibit} meterRangeA={defaults.data?.meter_range_a ?? 0.1} />
          <CoilBuild exhibit={exhibit} onChange={setBuild} />
        </>
      )}
    </ExhibitFrame>
  );
}

/** The exhibit's auto mode alone, for the overview's previews
 *  (`preview-mode.tsx`): the rule pressing at the right moments, the car
 *  climbing higher with every pass. */
export function CoilPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const exhibit = defaults.data?.coil;
  return exhibit ? (
    <CoilPlay exhibit={exhibit} meterRangeA={defaults.data?.meter_range_a ?? 0.1} preview paused={paused} />
  ) : (
    <PreviewPending />
  );
}

function CoilPlay({
  exhibit,
  meterRangeA,
  preview = false,
  paused = false,
}: { exhibit: CoilExhibitRequest; meterRangeA: number } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const ex = exhibit as CoilExhibit;
  const halfway = -(ex.track.flat_length_m / 2 + ex.track.ramp_length_m / 2);
  const [startX, setStartX] = useState(halfway);
  const sim = useRef<CoilSim | null>(null);
  if (sim.current === null) sim.current = start(ex);
  const held = useRef<Press>(0);
  const marks = useRef<Marks>(NO_MARKS);
  const [view, setView] = useState<View>(() => viewOf(start(ex), 0));
  const { running, setRunning } = useRunning({ preview, paused });
  const [speed, setSpeed] = useState<(typeof SPEEDS)[number]>(1);
  const [autopilot, setAutopilot] = useState(preview);
  const [pressed, setPressed] = useState<Press>(0);

  // The loop: as many engine steps per animation frame as the time that
  // passed asks for, at the chosen speed, each with the button as it is held
  // (or as the rule would press). A frame that took long — a background tab —
  // counts as at most a twentieth of a second, so the car never jumps.
  const rule = useMemo(() => perfectRule(ex), [ex]);
  useFrameLoop(running, (dt) => {
    const current = sim.current;
    if (!current) return;
    const steps = Math.round((dt * speed) / STEP_S);
    let press: Press = 0;
    for (let k = 0; k < steps; k++) {
      press = autopilot
        ? pressOf(rule, current.n * STEP_S, current.y[0], current.y[1], current.crossedAt)
        : held.current;
      frame(ex, current, press);
      marks.current = notice(marks.current, current);
    }
    setView(viewOf(current, press, marks.current));
  });

  const hold = (press: Press) => {
    held.current = press;
    setPressed(press);
  };

  // The keyboard as the two buttons, for a desktop where a mouse cannot jump
  // between them in fifty milliseconds: + or ← for plus (the left button), −
  // or → for minus (the right one), held as long as the key is — and not
  // while typing into a field, nor while the rule presses, nor in a preview,
  // where the keys belong to the page the preview stands on.
  useEffect(() => {
    if (autopilot || preview) return;
    const typing = (e: globalThis.KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      return !!el && (el.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName));
    };
    const pressFor = (key: string): Press => (PLUS_KEYS.has(key) ? 1 : MINUS_KEYS.has(key) ? -1 : 0);
    const down = (e: globalThis.KeyboardEvent) => {
      const press = pressFor(e.key);
      if (press === 0 || typing(e)) return;
      e.preventDefault();
      if (e.repeat) return;
      held.current = press;
      setPressed(press);
    };
    const up = (e: globalThis.KeyboardEvent) => {
      const press = pressFor(e.key);
      if (press !== 0 && held.current === press) {
        held.current = 0;
        setPressed(0);
      }
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, [autopilot, preview]);
  const restart = (from: number = startX) => {
    sim.current = start(ex, from);
    marks.current = NO_MARKS;
    hold(0);
    setView(viewOf(sim.current, 0));
  };
  useCheckSetting("coil", (setting) => {
    if (preview) return false;
    // Built for another case: the page builds this twin anew, and the new one takes it.
    if (!sameBuild(coilOf(exhibit, setting), exhibit)) return false;
    const from = Math.max(-endOf(ex.track), Math.min(0, settingNumber(setting, "start_x_m", halfway)));
    setStartX(from);
    setAutopilot(setting.autopilot === "on");
    restart(from);
    setRunning(true);
    return true;
  });
  const top = topHeight(ex.track);
  const shownPress = autopilot ? view.press : pressed;

  if (preview) return <CoilTrack exhibit={exhibit} x={view.x} press={shownPress} />;
  return (
    <WidgetCard
      title={t("experiments.coil.play.title")}
      hint={t("experiments.coil.play.hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} />
          <RestartButton onRunningChange={setRunning} onClick={() => restart()} />
        </>
      }
    >
      {/* One column at most 64rem wide: across a wide screen the two buttons
          stood over 1000 px apart, too far for a hand on a mouse and an eye on
          the coil (the review of 2026-11-19). */}
      <div className="flat mx-auto flex w-full max-w-5xl flex-col gap-4">
        {/* Who presses comes first, above the track, as on the sphere's page:
          under the readings it went unnoticed, and with it the perfect timing
          the auto mode offers. On a phone it follows the track and the row of
          buttons kept under it (`side-top`, `phone-stage.ts`; Marcel,
          2026-12-05: the controls always under the drawing there). */}
        <div className="side-top flex flex-wrap items-end gap-x-6 gap-y-3">
          <Switch
            label={t("experiments.coil.play.autopilot")}
            description={t("experiments.coil.play.autopilot_hint")}
            checked={autopilot}
            onCheckedChange={(on) => {
              setAutopilot(on);
              hold(0);
            }}
          />
          <SliderField
            label={t("experiments.coil.play.start")}
            unit="cm"
            value={-startX * 100}
            min={0}
            max={endOf(ex.track) * 100}
            step={0.5}
            digits={1}
            hint={t("experiments.coil.play.start_hint", {
              top: formatNumber(endOf(ex.track) * 100, 0, locale),
              half: formatNumber(-halfway * 100, 0, locale),
            })}
            onChange={(cm) => {
              setStartX(-cm / 100);
              restart(-cm / 100);
            }}
          />
          <SpeedToggle speeds={SPEEDS} value={speed} onChange={setSpeed} />
        </div>
        {/* The aim in words, where the eye is (the review of 2026-11-19: "Oben
          angekommen 0" in the figures was too abstract). */}
        <p className={`text-sm font-medium ${view.reached[0] && view.reached[1] ? "text-success" : "text-primary"}`}>
          {t(view.reached[0] && view.reached[1] ? "experiments.coil.play.done" : "experiments.coil.play.aim")}
        </p>
        <div className="sticky-view relative">
          <CoilTrack
            exhibit={exhibit}
            x={view.x}
            press={shownPress}
            peak={view.lastPeak === null || view.peakSide === 0 ? null : { height: view.lastPeak, side: view.peakSide }}
            reached={view.reached}
          />
          {/* Standing still at the start (a reader who asked for less motion):
            the way to begin is on the track, not only in the header's "Run". */}
          {!running && view.t === 0 && (
            <div className="absolute inset-0 flex items-center justify-center">
              <Button variant="accent" onClick={() => setRunning(true)}>
                <Play className="size-4" aria-hidden />
                {t("experiments.coil.play.let_go")}
              </Button>
            </div>
          )}
        </div>
        {/* Left and right at every width, as at the exhibit: one hand, one button. */}
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 sm:gap-4">
          <ExhibitButton
            sign={1}
            active={shownPress === 1}
            disabled={autopilot}
            label={t("experiments.coil.play.plus")}
            caption={t("experiments.coil.play.plus_caption")}
            onHold={hold}
          />
          <div className="flex flex-col items-center gap-1">
            {/* What the car induces only: a button switches the coil from the
              meter to the battery, so the meter reads zero while one is held
              (at the exhibit, too, nothing shows while a button is pressed). */}
            <Meter currentA={view.press === 0 ? view.i : 0} rangeA={meterRangeA} />
            <span className="text-caption text-muted">{t("experiments.coil.meter.caption")}</span>
            {/* The page's second meter, which the exhibit does not have: the
              current the buttons drive, while one is held — so one meter
              shows what the car induces and the other what the pushing does. */}
            <Meter
              currentA={view.press === 0 ? 0 : view.i}
              rangeA={BUTTON_METER_RANGE_A}
              label={t("experiments.coil.meter.buttons_label")}
            />
            <span className="text-caption text-muted">{t("experiments.coil.meter.buttons_caption")}</span>
          </div>
          <ExhibitButton
            sign={-1}
            active={shownPress === -1}
            disabled={autopilot}
            label={t("experiments.coil.play.minus")}
            caption={t("experiments.coil.play.minus_caption")}
            onHold={hold}
          />
        </div>
        {!autopilot && <p className="text-center text-caption text-muted">{t("experiments.coil.play.keys")}</p>}
        <Figures
          tiles={[
            {
              key: "peak",
              label: t("experiments.coil.play.last_peak"),
              value: view.lastPeak === null ? null : view.lastPeak * 1000,
              digits: 0,
              unit: "mm",
            },
            { key: "top", label: t("experiments.coil.play.goal"), value: top * 1000, digits: 0, unit: "mm" },
            {
              key: "tops",
              label: t("experiments.coil.play.tops"),
              value: view.tops,
              digits: 0,
              tone: view.tops > 0 ? "success" : "neutral",
            },
            { key: "time", label: t("experiments.coil.play.time"), value: view.t, digits: 1, unit: "s" },
          ]}
        />
      </div>
    </WidgetCard>
  );
}

/** One of the exhibit's two buttons: held, not clicked — pressed while the
 *  pointer or the key is down. */
function ExhibitButton({
  sign,
  active,
  disabled,
  label,
  caption,
  onHold,
}: {
  sign: 1 | -1;
  active: boolean;
  disabled: boolean;
  label: string;
  caption: string;
  onHold: (press: Press) => void;
}) {
  const hue = useChartHue();
  const colour = hue(BUTTON_HUE[sign]);
  return (
    <div className="flex flex-col items-center gap-1">
      <Button
        variant="secondary"
        disabled={disabled}
        aria-label={label}
        aria-pressed={active}
        className="h-20 w-full max-w-48 touch-none text-4xl font-semibold select-none"
        style={{ borderColor: colour, color: colour, backgroundColor: active ? `${colour}33` : undefined }}
        onPointerDown={(e) => {
          // Kept while held, even if the finger slides off. Not every
          // pointer has capture (jsdom has none), so only where it exists.
          e.currentTarget.setPointerCapture?.(e.pointerId);
          onHold(sign);
        }}
        onPointerUp={() => onHold(0)}
        onPointerCancel={() => onHold(0)}
        onContextMenu={(e) => e.preventDefault()}
        // Held from a keyboard too: down on Space or Enter, up on release.
        onKeyDown={(e: KeyboardEvent) => {
          if ((e.key === " " || e.key === "Enter") && !e.repeat) {
            e.preventDefault();
            onHold(sign);
          }
        }}
        onKeyUp={(e: KeyboardEvent) => {
          if (e.key === " " || e.key === "Enter") onHold(0);
        }}
      >
        {sign === 1 ? "+" : "−"}
      </Button>
      <span className="text-caption text-muted">{caption}</span>
    </div>
  );
}
