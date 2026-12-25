import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { RotateCcw } from "lucide-react";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { FluteholesRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/fluteholes";
import { useGlidingTones } from "./doppler-sound";
import { ExhibitFrame } from "./exhibit-frame";
import { FluteholesComputed, FluteholesModel, FluteholesTrick } from "./fluteholes-sections";
import { FluteView, ScaleChart, useNoteName } from "./fluteholes-views";
import { useRunning } from "./play";
import { IconAction, RunPauseButton, SoundSwitch } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  FURTHEST_MM,
  GAP_MM,
  HOLES,
  NARROWEST_MM,
  NEAREST_MM,
  WIDEST_MM,
  figures,
  fingering,
  tunedMm,
  type Flute,
  type ToneHoleFigures,
} from "./simulate/fluteholes";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How long each tone of the scale sounds, s, and the preview's rounds: the seven tones and a rest on the last. */
const EACH_S = 0.8;
const ROUND = HOLES + 3;

const NUMBERS = Array.from({ length: HOLES }, (_, hole) => hole);

/** What the drill works on: all holes at once, or one of them by its index. */
type Drilled = "all" | `${number}`;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The flute a check case asks for, over the reader's: lists are written with blanks between, fingers as 1 and 0. */
function fluteFrom(current: Flute, setting: CheckSetting): Flute {
  const list = (key: string, fallback: readonly number[]) => {
    const value = setting[key];
    return typeof value === "string" ? value.split(" ").map(Number) : fallback;
  };
  const { closed } = setting;
  return {
    places_mm: list("places_mm", current.places_mm),
    widths_mm: list("widths_mm", current.widths_mm),
    closed: typeof closed === "string" ? [...closed].map((finger) => finger === "1") : current.closed,
    upper: settingNumber(setting, "upper", current.upper ? 1 : 0) === 1,
  };
}

/**
 * The hole that shortens the flute (`experiments.fluteholes`): a pipe with six holes, the fingers on them, and a drill
 * that moves and widens them, from the browser port (`simulate/fluteholes.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function FluteholesPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.fluteholes as FluteholesRequest | undefined) ?? null;
  const [chosen, setFlute] = useState<Flute | null>(null);
  const flute = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="fluteholes"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.fluteholes.at.pipe")}</p>
          <p>{t("experiments.fluteholes.at.fingers")}</p>
        </>
      }
      whatHappens={<FluteholesModel />}
      computed={<FluteholesComputed />}
      sweetSpot={<FluteholesTrick start={start} />}
    >
      {defaults.isPending || !flute || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <FluteholesPlay flute={flute} start={start} onFlute={setFlute} />
      )}
    </ExhibitFrame>
  );
}

/** The scale from all holes closed to all open, again and again, for the overview. */
export function FluteholesPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.fluteholes as FluteholesRequest | undefined;
  return start ? <PlayingFlute flute={start} preview paused={paused} /> : <PreviewPending />;
}

function PlayingFlute({ flute, preview, paused }: { flute: Flute } & PreviewMode) {
  const { running } = useRunning({ preview, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((c) => c + dt));
  const opened = Math.min(HOLES, Math.floor(clock / EACH_S) % ROUND);
  const now = useMemo(() => ({ ...flute, closed: fingering(opened) }), [flute, opened]);
  const shown = useMemo(() => figures(now), [now]);
  return <FluteView flute={now} shown={shown} />;
}

/** What the reader is told: the tone, where the tube seems to end, and what fingers below an open hole do. */
function useStatus(flute: Flute, shown: ToneHoleFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const named = useNoteName();
  const n = (v: number) => formatNumber(v, 0, locale);
  const s = (key: string, values?: Record<string, string>) => t(`experiments.fluteholes.play.status.${key}`, values);
  const { first_open: first } = shown;
  const tone = { note: named(shown.key, shown.octave), hz: n(shown.tone_hz) };
  const below = Math.round(-shown.octave_cents);
  const main = () => {
    if (flute.upper) return below < 1 ? s("octave", tone) : s("flat", { ...tone, cents: n(below) });
    if (first === null) return s("whole", tone);
    return s("beyond", { ...tone, hole: String(first + 1), mm: n(shown.sawn_mm - flute.places_mm[first]) });
  };
  const lowered = Math.round(-shown.fork_cents);
  return lowered < 1 ? main() : `${main()} ${s("fork", { cents: n(lowered) })}`;
}

/** The six fingers, each a button that lays it on its hole or lifts it, and how hard the flute is blown. */
function FluteChoices({
  flute,
  onTurn,
  onUpper,
}: {
  flute: Flute;
  onTurn: (hole: number) => void;
  onUpper: (upper: boolean) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.fluteholes.play.${key}`, o);
  return (
    <div className="flex flex-wrap items-end gap-3">
      <div role="group" aria-label={p("fingers")} className="space-y-1">
        <p className="text-sm text-secondary">{p("fingers")}</p>
        <div className="flex flex-wrap gap-1">
          {NUMBERS.map((hole) => (
            <Button
              key={hole}
              size="sm"
              variant="secondary"
              pressed={flute.closed[hole]}
              aria-label={p("finger", { n: String(hole + 1) })}
              onClick={() => onTurn(hole)}
            >
              {hole + 1}
            </Button>
          ))}
        </div>
      </div>
      <ToggleGroup<"low" | "high">
        label={p("blow")}
        labelPlacement="above"
        size="sm"
        value={flute.upper ? "high" : "low"}
        onChange={(value) => onUpper(value === "high")}
        options={(["low", "high"] as const).map((value) => ({ value, label: p(`blow_${value}`) }))}
      />
    </div>
  );
}

/** Which hole is drilled, its width and, for one hole, its place between its neighbours. */
function Drill({ flute, onFlute }: { flute: Flute; onFlute: (next: Flute) => void }) {
  const { t } = useTranslation();
  const [drilled, setDrilled] = useState<Drilled>("all");
  const p = (key: string) => t(`experiments.fluteholes.play.${key}`);
  const { places_mm: places, widths_mm: widths } = flute;
  const hole = drilled === "all" ? null : Number(drilled);
  const nearest = hole ? places[hole - 1] + GAP_MM : NEAREST_MM;
  const furthest = hole !== null && hole < HOLES - 1 ? places[hole + 1] - GAP_MM : FURTHEST_MM;
  const swap = (list: readonly number[], value: number) => list.map((old, i) => (i === hole ? value : old));
  const widen = (width: number) =>
    onFlute({ ...flute, widths_mm: hole === null ? widths.map(() => width) : swap(widths, width) });
  return (
    <>
      <ToggleGroup<Drilled>
        label={p("drill")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={drilled}
        onChange={setDrilled}
        options={[
          { value: "all", label: p("drill_all") },
          ...NUMBERS.map((i) => ({ value: `${i}` as Drilled, label: String(i + 1) })),
        ]}
      />
      <SliderField
        label={p("width")}
        unit="mm"
        value={widths[hole ?? 0]}
        min={NARROWEST_MM}
        max={WIDEST_MM}
        step={0.1}
        digits={1}
        hint={p(hole === null ? "width_all_hint" : "width_hint")}
        onChange={(v) => widen(clamp(v, NARROWEST_MM, WIDEST_MM))}
      />
      {hole !== null && (
        <SliderField
          label={p("place")}
          unit="mm"
          value={places[hole]}
          min={nearest}
          max={furthest}
          step={1}
          digits={0}
          hint={p("place_hint")}
          onChange={(v) => onFlute({ ...flute, places_mm: swap(places, clamp(v, nearest, furthest)) })}
        />
      )}
    </>
  );
}

/** The switch, silent until asked, and how loud. */
function FluteSound({ hz }: { hz: number }) {
  const { t } = useTranslation();
  const [on, setOn] = useState(false);
  const [volume, setVolume] = useState(50);
  const p = (key: string) => t(`experiments.fluteholes.play.${key}`);
  const voices = useMemo(() => [{ hz, level: 1 }], [hz]);
  const { available } = useGlidingTones(on, voices, volume / 100, 1);
  return (
    <>
      <SoundSwitch checked={on} onChange={setOn} available={available} hint={p("sound_hint")} />
      {on && (
        <SliderField
          label={p("loud")}
          unit="%"
          value={volume}
          min={0}
          max={100}
          step={5}
          digits={0}
          onChange={(v) => setVolume(clamp(v, 0, 100))}
        />
      )}
    </>
  );
}

/** The figures under the controls. */
function FluteTiles({ flute, shown }: { flute: Flute; shown: ToneHoleFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const named = useNoteName();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.fluteholes.play.${key}`, o);
  const { first_open: first } = shown;
  const off = Math.round(shown.note_cents) || 0;
  const signed = `${off > 0 ? "+" : ""}${formatNumber(off, 0, locale)}`;
  return (
    <Figures
      tiles={[
        {
          key: "tone",
          label: p("tone"),
          value: shown.tone_hz,
          digits: 1,
          unit: "Hz",
          note: p("tone_note", { note: named(shown.key, shown.octave), cents: signed }),
        },
        {
          key: "beyond",
          label: p("beyond"),
          value: first === null ? null : shown.sawn_mm - flute.places_mm[first],
          digits: 1,
          unit: "mm",
        },
        { key: "fork", label: p("fork"), value: shown.fork_cents, digits: 0, unit: p("cents") },
        { key: "octave", label: p("octave"), value: shown.octave_cents, digits: 0, unit: p("cents") },
        {
          key: "worst",
          label: p("worst"),
          value: Math.max(...shown.scale_cents.map(Math.abs)),
          digits: 0,
          unit: p("cents"),
        },
      ]}
    />
  );
}

function FluteholesPlay({ flute, start, onFlute }: { flute: Flute; start: Flute; onFlute: (next: Flute) => void }) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ initially: false });
  const [clock, setClock] = useState(0);
  const shown = useMemo(() => figures(flute), [flute]);
  const status = useStatus(flute, shown);
  const p = (key: string) => t(`experiments.fluteholes.play.${key}`);

  // The scale: one hole more every `EACH_S`, once through, then the fingers stay as they are.
  useFrameLoop(running, (dt) => {
    const next = clock + dt;
    if (next >= (HOLES + 1) * EACH_S) {
      setClock(0);
      setRunning(false);
      return;
    }
    const opened = Math.floor(next / EACH_S);
    if (clock === 0 || opened !== Math.floor(clock / EACH_S)) onFlute({ ...flute, closed: fingering(opened) });
    setClock(next);
  });

  /** The reader's own fingers end the scale. */
  const finger = (next: Flute) => {
    setClock(0);
    setRunning(false);
    onFlute(next);
  };
  const turn = (hole: number) =>
    finger({ ...flute, closed: flute.closed.map((shut, i) => (i === hole ? !shut : shut)) });

  // A check case's "Set it up": its holes, its fingers and how it is blown.
  useCheckSetting("fluteholes", (setting) => {
    finger(fluteFrom(flute, setting));
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} started={clock > 0} />
          <Button
            variant="secondary"
            size="sm"
            onClick={() => onFlute({ ...flute, places_mm: tunedMm(flute.widths_mm) })}
          >
            {p("tune")}
          </Button>
          <IconAction icon={RotateCcw} label={p("again")} variant="secondary" onClick={() => finger(start)} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <FluteChoices flute={flute} onTurn={turn} onUpper={(upper) => onFlute({ ...flute, upper })} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <FluteView flute={flute} shown={shown} onTurn={turn} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <ScaleChart flute={flute} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.fluteholes.scale.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <Drill flute={flute} onFlute={onFlute} />
          <FluteSound hz={shown.tone_hz} />
          <FluteTiles flute={flute} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
