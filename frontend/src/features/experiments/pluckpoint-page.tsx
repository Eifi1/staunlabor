import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { PluckpointRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/pluckpoint";
import { useGlidingTones } from "./doppler-sound";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RunPauseButton, SoundSwitch } from "./play-controls";
import { shareText, TALLER } from "./pluckpoint-marks";
import { PluckpointComputed, PluckpointModel, PluckpointTrick } from "./pluckpoint-sections";
import { PartialsView, StringView, type Ringing } from "./pluckpoint-views";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { NEAREST_END } from "./simulate/pluck";
import { figures, levels, PARTIALS, type PluckpointFigures, type Setup } from "./simulate/pluckpoint";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The drawing swings this many times slower than the string: at 110 Hz a swing would last half a frame. */
const SLOW = 250;
/** Both places move on a grid of 1/120 of the length, which holds halves, thirds, quarters, fifths, sixths and eighths. */
const GRID = 120;
/** The places on buttons, as parts of the length. */
const PARTS = [2, 3, 4, 5] as const;
/** How long the string is followed, s: by then its longest partial is down to a fiftieth. */
const RINGS_S = 8;
/** The preview: plucked at a quarter, the finger on a third after so many seconds, all over again after `loop`. */
const PREVIEW = { pluck_at: 1 / 4, touch_at: 1 / 3, finger: 1.5, loop: 6 } as const;

const PLUCKED: Ringing = { since: 0, touched: 0, cycles: 0, finger: false };

/** A share held to the grid and to the engine's bounds. */
const onGrid = (share: number) => Math.min(1 - NEAREST_END, Math.max(NEAREST_END, Math.round(share * GRID) / GRID));

/** The string `dt` seconds on, the finger resting on it or not. */
function later(ringing: Ringing, dt: number, hz: number): Ringing {
  // The last step ends on RINGS_S itself: summed up to it, the clock could stop a last bit short and never end.
  const since = Math.min(RINGS_S, ringing.since + dt);
  return {
    ...ringing,
    since,
    touched: ringing.finger ? Math.min(since, ringing.touched + dt) : ringing.touched,
    cycles: (hz * since) / SLOW,
  };
}

/**
 * The string plucked and touched (`experiments.pluckpoint`): plucked at one place, touched lightly at another, from the browser
 * port (`simulate/pluckpoint.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function PluckpointPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.pluckpoint as PluckpointRequest | undefined;
  const [chosen, setChosen] = useState<Setup | null>(null);
  const setup = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="pluckpoint"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.pluckpoint.at.string")}</p>
          <p>{t("experiments.pluckpoint.at.finger")}</p>
        </>
      }
      whatHappens={<PluckpointModel />}
      computed={<PluckpointComputed />}
      sweetSpot={<PluckpointTrick at={setup?.pluck_at ?? 1 / 2} />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <PluckpointPlay setup={setup} onSetup={setChosen} />
      )}
    </ExhibitFrame>
  );
}

/** The string plucked, then touched at a third, again and again, for the overview. */
export function PluckpointPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  return defaults.data ? <TouchedString preview paused={paused} /> : <PreviewPending />;
}

function TouchedString({ preview, paused }: PreviewMode) {
  const { running } = useRunning({ preview, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((c) => (c + dt) % PREVIEW.loop));
  const setup = { pluck_at: PREVIEW.pluck_at, touch_at: PREVIEW.touch_at };
  const touched = Math.max(0, clock - PREVIEW.finger);
  const cycles = (figures(setup).fundamental_hz * clock) / SLOW;
  return <StringView setup={setup} ringing={{ since: clock, touched, cycles, finger: touched > 0 }} />;
}

/** What the reader is told: what the pluck left out, what the finger leaves, or that the string has died away. */
function useStatus(setup: Setup, shown: PluckpointFigures, { since, touched, finger }: Ringing): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string) =>
    t(`experiments.pluckpoint.play.status.${key}`, {
      pluck: shareText(setup.pluck_at, locale),
      touch: shareText(setup.touch_at, locale),
      hz: formatNumber(shown.fundamental_hz, 0, locale),
      tone: formatNumber(shown.tone_hz ?? 0, 0, locale),
      gone: shown.missing.join(", "),
      left: shown.left.join(", "),
      slowest: String(shown.slowest),
    });
  if (since >= RINGS_S) return s("ended");
  if (!finger) {
    if (touched > 0) return s("lifted");
    return shown.missing.length > 0 ? s("missing") : s("all_there");
  }
  if (shown.left.length > 0) return s(shown.left.length > 1 ? "left" : "left_one");
  return shown.spared.length > 0 ? s("silent") : s("no_node");
}

/** One of the two places: the simple parts on buttons, any other on a slider. */
function PlaceField({
  which,
  value,
  onChange,
}: {
  which: "pluck_at" | "touch_at";
  value: number;
  onChange: (at: number) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.pluckpoint.play.${key}`);
  const part = PARTS.find((d) => Math.abs(value * d - 1) < 1e-9);
  return (
    <div className="space-y-2">
      <ToggleGroup<string>
        label={p(`${which}_parts`)}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={part ? String(part) : ""}
        onChange={(d) => {
          if (d) onChange(1 / Number(d));
        }}
        options={PARTS.map((d) => ({ value: String(d), label: `1/${d}` }))}
      />
      <SliderField
        label={p(which)}
        unit="%"
        value={value * 100}
        min={NEAREST_END * 100}
        max={(1 - NEAREST_END) * 100}
        // A hair under the grid: at the grid itself the last step rounds to just past `max`, and the right end stays out of reach.
        step={100 / GRID - 1e-9}
        digits={1}
        marks={PARTS.map((d) => 100 / d)}
        hint={p(`${which}_hint`)}
        onChange={(v) => onChange(onGrid(v / 100))}
      />
    </div>
  );
}

function PluckpointTiles({ shown }: { shown: PluckpointFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.pluckpoint.play.${key}`);
  return (
    <Figures
      tiles={[
        { key: "tone", label: p("tone_tile"), value: shown.tone_hz, digits: 0, unit: "Hz", note: p("tone_note") },
        {
          key: "share",
          label: p("share_tile"),
          value: 100 * shown.left_share,
          digits: 1,
          unit: "%",
          note: p("share_note"),
        },
        {
          key: "fades",
          label: p("fades_tile"),
          value: 1000 * shown.fundamental_fades_s,
          digits: 0,
          unit: "ms",
          note: p("fades_note"),
        },
      ]}
    />
  );
}

/** The switch, silent until asked, and its volume: each partial a sine as strong as it pulls on the bridge now. */
function PluckpointSound({
  setup,
  shown,
  ringing,
  sounding,
}: {
  setup: Setup;
  shown: PluckpointFigures;
  ringing: Ringing;
  sounding: boolean;
}) {
  const { t } = useTranslation();
  const [on, setOn] = useState(false);
  const [volume, setVolume] = useState(50);
  const { since, touched } = ringing;
  const voices = useMemo(
    () =>
      levels(setup, since, touched).map((level, i) => ({
        hz: (i + 1) * shown.fundamental_hz,
        level: sounding ? level : 0,
      })),
    [setup, shown.fundamental_hz, since, touched, sounding],
  );
  const { available } = useGlidingTones(on, voices, volume / 100, PARTIALS);
  return (
    <>
      <SoundSwitch
        checked={on}
        onChange={setOn}
        available={available}
        hint={t("experiments.pluckpoint.play.sound_hint")}
      />
      {on && (
        <SliderField
          label={t("experiments.pluckpoint.play.volume")}
          unit="%"
          value={volume}
          min={0}
          max={100}
          step={5}
          digits={0}
          onChange={(v) => setVolume(Math.min(100, Math.max(0, v)))}
        />
      )}
    </>
  );
}

function PluckpointPlay({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({});
  const [ringing, setRinging] = useState<Ringing>(PLUCKED);
  const shown = useMemo(() => figures(setup), [setup]);
  const status = useStatus(setup, shown, ringing);
  const p = (key: string, o?: Record<string, string>) => t(`experiments.pluckpoint.play.${key}`, o);
  const ended = ringing.since >= RINGS_S;

  useFrameLoop(running && !ended, (dt) => setRinging((r) => later(r, dt, shown.fundamental_hz)));

  /** Plucks the string anew, the finger where it is, on the string or off it. */
  const pluck = (finger = ringing.finger) => {
    setRinging({ ...PLUCKED, finger });
    setRunning(true);
  };
  /** A new place plucks anew; one for a finger that has not touched the string yet only moves it. */
  const place = (next: Partial<Setup>) => {
    onSetup({ ...setup, ...next });
    if (next.pluck_at !== undefined || ringing.finger || ringing.touched > 0) pluck();
  };
  const touch = () => {
    setRinging({ ...ringing, finger: !ringing.finger });
    setRunning(true);
  };

  // A check case's "Set it up": its two places, the finger resting as the string is plucked.
  useCheckSetting("pluckpoint", (setting) => {
    onSetup({
      pluck_at: settingNumber(setting, "pluck_at", setup.pluck_at),
      touch_at: settingNumber(setting, "touch_at", setup.touch_at),
    });
    pluck(true);
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button size="sm" onClick={() => pluck()}>
            {p("pluck")}
          </Button>
          <Button variant="secondary" size="sm" onClick={touch}>
            {p(ringing.finger ? "finger_off" : "finger_on")}
          </Button>
          <RunPauseButton
            running={running && !ended}
            started={ringing.since > 0}
            disabled={ended}
            onRunningChange={setRunning}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <StringView setup={setup} ringing={ringing} />
            <p className="text-center text-sm font-medium text-primary" role="status">
              {status}
            </p>
            <figcaption className="text-center text-caption text-muted">
              {p("caption", { slow: String(SLOW), taller: String(TALLER) })}
            </figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <PartialsView setup={setup} ringing={ringing} />
            <figcaption className="text-center text-caption text-muted">{p("partials_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <PlaceField which="pluck_at" value={setup.pluck_at} onChange={(pluck_at) => place({ pluck_at })} />
          <PlaceField which="touch_at" value={setup.touch_at} onChange={(touch_at) => place({ touch_at })} />
          <PluckpointSound setup={setup} shown={shown} ringing={ringing} sounding={running && !ended} />
          <PluckpointTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
