import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { SeashellRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/seashell";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RunPauseButton, SoundSwitch } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { SeashellComputed, SeashellModel, SeashellTrick } from "./seashell-sections";
import { useShellNoise } from "./seashell-sound";
import { BandChart, CUP, EarView } from "./seashell-views";
import { BAND_COUNT, bands, figures, RANGES, type Held, type HeldFigures, type Vessel } from "./simulate/seashell";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

const VESSELS: readonly Vessel[] = ["shell", "cup"];
/** A room built for silence: the level Wikipedia has for the University of Salford's. */
const SILENT_DB = -12.4;
/** The buttons: what each changes of the page's start. */
const PICTURES: readonly { key: string; change: Partial<Held> }[] = [
  { key: "shell", change: {} },
  { key: "cup", change: CUP },
  { key: "silent", change: { room_db: SILENT_DB } },
];
type Size = Exclude<keyof Held, "vessel">;
const SLIDERS: readonly { key: Size; unit: string; step: number; digits: number }[] = [
  { key: "opening_cm2", unit: "cm²", step: 0.1, digits: 1 },
  { key: "room_db", unit: "dB", step: 0.1, digits: 1 },
  { key: "length_cm", unit: "cm", step: 1, digits: 0 },
  { key: "mouth_cm", unit: "cm", step: 0.1, digits: 1 },
  { key: "skin_percent", unit: "%", step: 1, digits: 0 },
];
/** How long the opening takes to go from narrow to wide and back, s. */
const ROCK_S = 8;

const clamp = (v: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, v));

/** The opening after `turn` of a rock (0 narrow, π wide), in even ratios: twice as wide counts the same everywhere. */
function openingAt(turn: number): number {
  const [low, high] = RANGES.opening_cm2;
  return clamp(low * (high / low) ** ((1 - Math.cos(turn)) / 2), RANGES.opening_cm2);
}

/** Where in its rock an opening stands, on the way to wider. */
function turnOf(opening: number): number {
  const [low, high] = RANGES.opening_cm2;
  return Math.acos(clamp(1 - (2 * Math.log(opening / low)) / Math.log(high / low), [-1, 1]));
}

/** What a check case asks for, over the page's. */
function heldFrom(current: Held, setting: CheckSetting): Held {
  const next: Held = { ...current, vessel: setting.vessel === "cup" ? "cup" : "shell" };
  for (const key of Object.keys(RANGES) as Size[])
    next[key] = clamp(settingNumber(setting, key, current[key]), RANGES[key]);
  return next;
}

/** The page's words, and a number in the reader's language. */
function useWords() {
  const { t } = useTranslation();
  const locale = useLocale();
  return {
    p: (key: string, o?: Record<string, string>) => t(`experiments.seashell.play.${key}`, o),
    n: (value: number, digits: number) => formatNumber(value, digits, locale),
  };
}

/**
 * The sea in the shell (`experiments.seashell`): what a shell or a cup at the ear makes of the room's noise, from the browser port
 * (`simulate/seashell.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults. The sound is
 * silent until switched on, and nothing is stored.
 */
export function SeashellPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.seashell as SeashellRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="seashell"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.seashell.at.shell")}</p>
          <p>{t("experiments.seashell.at.you")}</p>
        </>
      }
      whatHappens={<SeashellModel />}
      computed={<SeashellComputed />}
      sweetSpot={<SeashellTrick held={start ?? null} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <SeashellPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The shell rocking at the ear, for the overview. */
export function SeashellPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.seashell as SeashellRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused = false }: { start: Held } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [turn, setTurn] = useState(() => turnOf(start.opening_cm2));
  useFrameLoop(running, (dt) => setTurn((was) => (was + (2 * Math.PI * dt) / ROCK_S) % (2 * Math.PI)));
  const held = useMemo(() => ({ ...start, opening_cm2: openingAt(turn) }), [start, turn]);
  return <EarView held={held} />;
}

/** Which sentence says what is heard. */
function verdictOf(shown: HeldFigures): string {
  if (shown.heard === 0 && !shown.strongest_heard) return "silent";
  if (!shown.strongest_heard) return "faint";
  if (shown.raised === 0) return "none";
  return shown.raised === 1 ? "one" : "many";
}

function Verdict({ shown }: { shown: HeldFigures }) {
  const { p, n } = useWords();
  // The widest numbers a rock from the start comes to.
  const widest = { hz: n(331, 0), db: n(15.5, 1) };
  return (
    <StatusLine room={{ at: "experiments.seashell.play.status", widest: { many: widest, one: widest } }}>
      {p(`status.${verdictOf(shown)}`, {
        tones: n(shown.raised, 0),
        hz: n(shown.strongest_hz, 0),
        db: n(shown.strongest_db, 1),
      })}
    </StatusLine>
  );
}

function Tiles({ shown }: { shown: HeldFigures }) {
  const { p } = useWords();
  const tile = (key: string, value: number, digits: number, unit: string, note?: Record<string, string>) => ({
    key,
    label: p(`tiles.${key}`),
    value,
    digits,
    unit,
    note: p(`tiles.${key}_note`, note),
  });
  return (
    <Figures
      tiles={[
        tile("raised", shown.raised, 0, ""),
        tile("strongest", shown.strongest_hz, 0, "Hz"),
        tile("louder", shown.strongest_db, 1, "dB"),
        tile("lowest", shown.lowest_hz, 0, "Hz"),
        tile("heard", shown.heard, 0, "", { all: String(BAND_COUNT) }),
        tile("volume", shown.volume_cm3, 0, "cm³"),
      ]}
    />
  );
}

/** The noise at the ear, and for comparison without a vessel; silent until switched on, and where nothing would be heard. */
function Sound({ held, heard }: { held: Held; heard: boolean }) {
  const { p } = useWords();
  const [on, setOn] = useState(false);
  const [listen, setListen] = useState<"vessel" | "bare">("vessel");
  const bare = listen === "bare";
  const silent = bare ? !bands(held).some(({ room_db, quiet_db }) => room_db >= quiet_db) : !heard;
  const { available } = useShellNoise(on, bare ? null : held, silent);
  return (
    <div className="space-y-3">
      <SoundSwitch checked={on} onChange={setOn} available={available} hint={p("sound_hint")} />
      <ToggleGroup<"vessel" | "bare">
        label={p("listen")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={listen}
        onChange={setListen}
        options={(["vessel", "bare"] as const).map((value) => ({ value, label: p(`listens.${value}`) }))}
      />
    </div>
  );
}

function SeashellPlay({ start }: { start: Held }) {
  const { t } = useTranslation();
  const { p } = useWords();
  const { running, setRunning } = useRunning({ initially: false });
  const [held, setHeld] = useState<Held>(start);
  const [turn, setTurn] = useState(() => turnOf(start.opening_cm2));
  const shown = useMemo(() => figures(held), [held]);

  useFrameLoop(running, (dt) => {
    const next = (turn + (2 * Math.PI * dt) / ROCK_S) % (2 * Math.PI);
    setTurn(next);
    setHeld({ ...held, opening_cm2: openingAt(next) });
  });

  /** A new vessel, room or opening; a hand on the opening ends the rocking, or the next frame would take it away. */
  const change = (to: Partial<Held>) => {
    setHeld({ ...held, ...to });
    if (to.opening_cm2 === undefined) return;
    setRunning(false);
    setTurn(turnOf(to.opening_cm2));
  };

  useCheckSetting("seashell", (setting) => {
    change(heldFrom(held, setting));
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={<RunPauseButton running={running} started={false} onRunningChange={setRunning} />}
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} flex flex-wrap gap-2`}>
          {PICTURES.map(({ key, change: to }) => (
            <Button key={key} variant="secondary" size="sm" onClick={() => change({ ...start, ...to })}>
              {p(`pictures.${key}`)}
            </Button>
          ))}
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <EarView held={held} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <BandChart held={held} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.seashell.chart.bands_caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <Verdict shown={shown} />
          <ToggleGroup<Vessel>
            label={p("vessel")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={held.vessel}
            onChange={(vessel) => change({ vessel })}
            options={VESSELS.map((value) => ({ value, label: p(`vessels.${value}`) }))}
          />
          {SLIDERS.map(({ key, unit, step, digits }) => (
            // The rocking moves the gap: it ends once the reader is in that field, or it would type over him.
            <div key={key} onFocusCapture={key === "opening_cm2" ? () => setRunning(false) : undefined}>
              <SliderField
                label={p(`sliders.${key}`)}
                hint={p(`sliders.${key}_hint`)}
                unit={unit}
                value={held[key]}
                min={RANGES[key][0]}
                max={RANGES[key][1]}
                step={step}
                digits={digits}
                onChange={(v) => change({ [key]: clamp(v, RANGES[key]) })}
              />
            </div>
          ))}
          <Tiles shown={shown} />
          <Sound held={held} heard={shown.heard > 0} />
        </div>
      </div>
    </WidgetCard>
  );
}
