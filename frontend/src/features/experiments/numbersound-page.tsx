import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { NumbersoundRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/numbersound";
import { ExhibitFrame } from "./exhibit-frame";
import { NumbersoundComputed, NumbersoundModel, NumbersoundTrick } from "./numbersound-sections";
import { useLadderSound, type Sound } from "./numbersound-sound";
import { LadderView, ToneChart } from "./numbersound-views";
import { useRunning } from "./play";
import { RunPauseButton, SoundSwitch } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  BITS,
  figures,
  levelsV,
  OFF_PCT,
  REFERENCE_V,
  toneNumber,
  type LadderFigures,
  type Setup,
} from "./simulate/numbersound";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The widest numbers the status line comes to while the tone runs, so that its line breaks stay. */
const ROOM: Room = {
  at: "experiments.numbersound.play.status",
  widest: { output: { number: "000", binary: "00000000", volts: "0.000" } },
};
/** The run: so many of the tone's numbers a second, slow enough that no switch flickers faster than three times a second. */
const NUMBERS_S = 2.5;
const SOUNDS: readonly Sound[] = ["smooth", "steps", "tune"];

const within = (v: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, v));
/** To a tenth, as the sliders write it. */
const tenth = (v: number) => Math.round(10 * v) / 10;

/** `setup` with another count of digits: the number keeps its share of the whole. */
function withBits(setup: Setup, bits: number): Setup {
  const next = Math.round(within(bits, BITS));
  return { ...setup, bits: next, number: Math.floor(setup.number * 2 ** (next - setup.bits)) };
}

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: keyof Setup) => settingNumber(setting, key, current[key]);
  const bits = Math.round(within(n("bits"), BITS));
  return {
    bits,
    number: Math.round(within(n("number"), [0, 2 ** bits - 1])),
    reference_v: within(n("reference_v"), REFERENCE_V),
    off_pct: within(n("off_pct"), OFF_PCT),
  };
}

/** What stands at the output, and what the top resistor does to the step where the highest digit takes over. */
function useStatus(setup: Setup, shown: LadderFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const say = (key: string, values: Record<string, string>) => t(`experiments.numbersound.play.status.${key}`, values);
  const output = say("output", {
    number: String(setup.number),
    binary: setup.number.toString(2).padStart(setup.bits, "0"),
    volts: n(shown.voltage_v, 3),
  });
  const step = n(1000 * shown.step_v, 1);
  if (setup.off_pct === 0) return `${output} ${say("even", { step })}`;
  const half = 2 ** (setup.bits - 1);
  const crossing = { below: String(half - 1), half: String(half), jump: n(1000 * Math.abs(shown.jump_v), 1), step };
  return `${output} ${say(shown.jump_v < 0 ? "falls" : "rises", crossing)}`;
}

/**
 * Steps that turn into music (`experiments.numbersound`): switches and a ladder of resistors that make a voltage of a number, and a
 * tone's numbers one after the other, from the browser port (`simulate/numbersound.ts`, held to the engine by `simulate.test.ts`); its
 * sound, muted until switched on. No route: the start comes with the defaults.
 */
export function NumbersoundPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.numbersound as NumbersoundRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="numbersound"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.numbersound.at.plug")}</p>
          <p>{t("experiments.numbersound.at.page")}</p>
        </>
      }
      whatHappens={<NumbersoundModel />}
      computed={<NumbersoundComputed />}
      sweetSpot={<NumbersoundTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <NumbersoundPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The tone's numbers on the switches, one after the other, for the overview. */
export function NumbersoundPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.numbersound as NumbersoundRequest | undefined;
  return start ? <NumbersoundPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** A button for each digit's switch, the highest at the left as in the drawing. */
function Switches({ setup, onNumber }: { setup: Setup; onNumber: (number: number) => void }) {
  const { t } = useTranslation();
  const label = t("experiments.numbersound.play.switches");
  return (
    <div>
      <p className="mb-1 text-sm font-medium">{label}</p>
      <div className="grid max-w-md grid-cols-8 gap-1" role="group" aria-label={label}>
        {Array.from({ length: setup.bits }, (_, i) => 2 ** (setup.bits - 1 - i)).map((worth) => {
          const on = (setup.number & worth) !== 0;
          return (
            <Button
              key={worth}
              size="sm"
              variant={on ? "accent" : "secondary"}
              className="min-w-0 px-0"
              aria-pressed={on}
              aria-label={t("experiments.numbersound.play.switch", { worth: String(worth) })}
              onClick={() => onNumber(setup.number ^ worth)}
            >
              {worth}
            </Button>
          );
        })}
      </div>
    </div>
  );
}

interface Controls {
  setup: Setup;
  shown: LadderFigures;
  /** A number set by hand: the tone no longer runs. */
  onNumber: (number: number) => void;
  /** Another ladder: the tone goes on over it. */
  onLadder: (next: Setup) => void;
  /** Whether the tone's numbers run: then the line is not read out at every one. */
  running: boolean;
  /** The reader is in the number's field. */
  onHold: () => void;
}

/** The number and the ladder, what stands at the output and the figures, in the column beside the views. */
function NumbersoundControls({ setup, shown, running, onNumber, onLadder, onHold }: Controls) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.numbersound.play.${key}`);
  const status = useStatus(setup, shown);
  const highest = 2 ** setup.bits - 1;
  return (
    <>
      <div onFocusCapture={onHold}>
        <SliderField
          label={p("number")}
          hint={p("number_hint")}
          unit=""
          value={setup.number}
          min={0}
          max={highest}
          step={1}
          digits={0}
          onChange={(v) => onNumber(Math.round(within(v, [0, highest])))}
        />
      </div>
      <SliderField
        label={p("bits")}
        hint={p("bits_hint")}
        unit=""
        value={setup.bits}
        min={BITS[0]}
        max={BITS[1]}
        step={1}
        digits={0}
        onChange={(v) => onLadder(withBits(setup, v))}
      />
      <SliderField
        label={p("off")}
        hint={p("off_hint")}
        unit="%"
        value={setup.off_pct}
        min={OFF_PCT[0]}
        max={OFF_PCT[1]}
        step={0.1}
        digits={1}
        marks={[0]}
        onChange={(v) => onLadder({ ...setup, off_pct: tenth(within(v, OFF_PCT)) })}
      />
      <SliderField
        label={p("reference")}
        hint={p("reference_hint")}
        unit="V"
        value={setup.reference_v}
        min={REFERENCE_V[0]}
        max={REFERENCE_V[1]}
        step={0.1}
        digits={1}
        onChange={(v) => onLadder({ ...setup, reference_v: tenth(within(v, REFERENCE_V)) })}
      />
      <StatusLine room={ROOM} aria-live={running ? "off" : "polite"}>
        {status}
      </StatusLine>
      <Figures
        tiles={[
          { key: "voltage", label: p("voltage"), value: shown.voltage_v, digits: 3, unit: "V" },
          { key: "levels", label: p("levels"), value: shown.levels, digits: 0 },
          { key: "step", label: p("step"), value: 1000 * shown.step_v, digits: 1, unit: "mV" },
          { key: "jump", label: p("jump"), value: 1000 * shown.jump_v, digits: 1, unit: "mV" },
          { key: "lead", label: p("lead"), value: shown.tone_db, digits: 1, unit: "dB" },
        ]}
      />
    </>
  );
}

function NumbersoundPlay({ start, preview = false, paused = false }: { start: NumbersoundRequest } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [ladder, setLadder] = useState<Setup>(start);
  // How long the tone has run, s; null while a number set by hand stands on the switches.
  const [clock, setClock] = useState<number | null>(preview ? 0 : null);
  const [on, setOn] = useState(false);
  const { available, play, stop } = useLadderSound(on && !preview);

  const at = clock === null ? null : Math.floor(clock * NUMBERS_S);
  const { bits, reference_v, off_pct } = ladder;
  const number = at === null ? ladder.number : toneNumber(bits, at);
  const setup = useMemo<Setup>(() => ({ number, bits, reference_v, off_pct }), [number, bits, reference_v, off_pct]);
  const shown = useMemo(() => figures(setup), [setup]);
  const levels = useMemo(() => levelsV({ number: 0, bits, reference_v, off_pct }), [bits, reference_v, off_pct]);

  useFrameLoop(running, (dt) => setClock((s) => (s ?? 0) + dt));

  const setNumber = (next: number) => {
    setRunning(false);
    setClock(null);
    setLadder({ ...ladder, number: next });
  };
  const changeLadder = (next: Setup) => {
    stop();
    setLadder(next);
  };

  // A check case's "Set it up": its number on its ladder.
  useCheckSetting("numbersound", (setting) => {
    if (preview) return false;
    setRunning(false);
    setClock(null);
    changeLadder(setupFrom(setup, setting));
    return true;
  });

  const scene = <LadderView setup={setup} voltage={shown.voltage_v} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.numbersound.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={<RunPauseButton running={running} onRunningChange={setRunning} started={clock !== null} />}
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <Switches setup={setup} onNumber={setNumber} />
          <SoundSwitch checked={on} onChange={setOn} available={available} hint={p("sound_hint")} />
          <div className="flex flex-wrap gap-2">
            {SOUNDS.map((sound) => (
              <Button key={sound} size="sm" variant="secondary" disabled={!on} onClick={() => play(setup, sound)}>
                {p(`sounds.${sound}`)}
              </Button>
            ))}
          </div>
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <ToneChart setup={setup} levels={levels} at={at} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.numbersound.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <NumbersoundControls
            setup={setup}
            shown={shown}
            running={running}
            onNumber={setNumber}
            onLadder={changeLadder}
            onHold={() => setRunning(false)}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
