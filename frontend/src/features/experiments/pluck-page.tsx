import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Guitar } from "lucide-react";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { useGlidingTones, type Voice } from "./doppler-sound";
import { CHECKS } from "./checks/pluck";
import { ExhibitFrame } from "./exhibit-frame";
import { HeldAnswer, useHeld } from "./held";
import { useRunning } from "./play";
import { RunPauseButton, SoundSwitch } from "./play-controls";
import { PluckBuild, PluckComputed, PluckModel, PluckTrick } from "./pluck-sections";
import { HarmonicsView, StringView, TALLER } from "./pluck-views";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  AT,
  DECAY_S,
  HIGHEST_M,
  NEAREST_END,
  PLAYED,
  SHORTEST_STOP,
  STEEPEST,
  figures,
  heard,
  ringDown,
  waveSpeedMS,
  type Pluck,
  type PluckedString,
} from "./simulate/pluck";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The page's start, as the defaults carry it: the string and its first pluck. */
type PluckStart = PluckedString & { at: number; height_m: number };

/** The drawing runs this many times slower than the string: at 110 Hz a period
 *  would last a sixth of a frame. */
const SLOW = 250;
/** The pluck point and the fret move on a grid of 1/120 of the length: it holds
 *  every simple share a halving, a third or a fifth names (2, 3, 4, 5, 6, 8 …). */
const GRID = 120;
/** The held answer comes out once the string has been plucked near its middle
 *  and near an end: within this share of the middle, within this share of an end. */
const NEAR_MIDDLE = 0.05;
const NEAR_END = 0.15;

/** A share on the page's grid. */
const onGrid = (share: number) => Math.round(share * GRID) / GRID;

/** The highest a pluck at `at` may be under the fret `stop`, m: a centimetre,
 *  and a tenth of the way to the nearer end (the engine's bounds). */
function highest(string: PluckedString, at: number, stop: number): number {
  return Math.min(HIGHEST_M, STEEPEST * Math.min(at, 1 - at) * stop * string.length_m);
}

/** A pluck held to the engine's bounds as the reader moves one of its parts:
 *  its point and the fret on the grid, its height under the slope's bound and
 *  never nothing, its sign kept. */
function fitted(string: PluckedString, next: Pluck): Pluck {
  const at = Math.min(1 - NEAREST_END, Math.max(NEAREST_END, onGrid(next.at)));
  const stop = Math.min(1, Math.max(SHORTEST_STOP, onGrid(next.stop)));
  const most = highest(string, at, stop);
  const least = Math.min(most, 0.0001);
  // On a tenth of a millimetre, as the slider steps: a finger's pixel is a
  // hundredth of one.
  const size = Math.min(most, Math.max(least, Math.round(Math.abs(next.height_m) * 1e4) / 1e4));
  return { at, stop, height_m: next.height_m < 0 ? -size : size };
}

/** A share as the reader would say it: "1/5" where it is one of the simple
 *  ones, else in per cent. */
function shareText(share: number, locale: string): string {
  for (let d = 2; d <= 12; d++) {
    const k = Math.round(share * d);
    if (Math.abs(share * d - k) < 1e-9) {
      const g = gcd(k, d);
      return `${k / g}/${d / g}`;
    }
  }
  return `${formatNumber(share * 100, 1, locale)} %`;
}

function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b);
}

/**
 * The plucked string (`experiments.pluck`): a steel string under a fret,
 * plucked where the reader pulls it. From the browser port (`simulate/pluck.ts`,
 * held to the engine by `simulate.test.ts`): the tone, the harmonics and the
 * string's exact shape, closed forms. No route.
 */
export function PluckPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.pluck as PluckStart | undefined) ?? null;
  const [built, setBuilt] = useState<PluckedString | null>(null);
  const [chosen, setChosen] = useState<Pluck | null>(null);
  const string = built ?? start;
  const pluck = chosen ?? (start ? { at: start.at, height_m: start.height_m, stop: 1 } : null);
  return (
    <ExhibitFrame
      exhibit="pluck"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.pluck.at.string")}</p>
          <p>{t("experiments.pluck.at.pluck")}</p>
        </>
      }
      whatHappens={<PluckModel />}
      computed={<PluckComputed />}
      sweetSpot={<PluckTrick at={pluck?.at ?? AT} />}
    >
      {defaults.isPending || !string || !start || !pluck ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <PluckPlay string={string} start={start} pluck={pluck} onPluck={(next) => setChosen(fitted(string, next))} />
          <PluckBuild
            string={string}
            pluck={pluck}
            onChange={(next) => {
              setBuilt(next);
              setChosen(fitted(next, pluck));
            }}
          />
        </>
      )}
    </ExhibitFrame>
  );
}

/** The string plucked as the page starts, swinging slowed down, for the overview. */
export function PluckPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.pluck as PluckStart | undefined;
  if (!start) return <PreviewPending />;
  return (
    <PluckPlay
      string={start}
      start={start}
      pluck={{ at: start.at, height_m: start.height_m, stop: 1 }}
      preview
      paused={paused}
    />
  );
}

/** The speaker's voices: each harmonic as strong as its pull on the bridge,
 *  over the strongest, as loud as the pluck is high, rung down since the pluck;
 *  silent while the string is held or the clock stands. */
function voicesOf(string: PluckedString, pluck: Pluck, since: number, sounding: boolean): Voice[] {
  const f1 = waveSpeedMS(string) / (2 * pluck.stop * string.length_m);
  const loud = Math.abs(pluck.height_m) / HIGHEST_M;
  return heard(string, pluck).map((share, i) => ({
    hz: (i + 1) * f1,
    level: sounding ? share * loud * ringDown(i + 1, since) : 0,
  }));
}

function PluckPlay({
  string,
  start,
  pluck,
  onPluck,
  preview = false,
  paused = false,
}: { string: PluckedString; start: PluckStart; pluck: Pluck; onPluck?: (next: Pluck) => void } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const [cycles, setCycles] = useState(0);
  const [since, setSince] = useState(0);
  const [holding, setHolding] = useState(false);
  const [soundOn, setSound] = useState(false);
  const [volume, setVolume] = useState(50);
  const plucked = useRef({ middle: false, end: false });
  const held = useHeld();
  const { running, setRunning } = useRunning({ preview, paused });
  const shown = figures(string, pluck);
  const f1 = shown.fundamental_hz;

  useFrameLoop(running && !holding, (dt) => {
    setCycles((c) => (c + (f1 * dt) / SLOW) % 1);
    setSince((s) => s + dt);
  });

  /** Lets go of the string where it is held: it swings from its triangle, the
   *  sound from the start of its ring-down. */
  const letGo = (at: number) => {
    setHolding(false);
    setCycles(0);
    setSince(0);
    setRunning(true);
    if (Math.abs(at - 0.5) <= NEAR_MIDDLE) plucked.current.middle = true;
    if (Math.min(at, 1 - at) <= NEAR_END) plucked.current.end = true;
    if (plucked.current.middle && plucked.current.end) held.show();
  };

  // A check case's "Set it up": the case's pluck point, height and fret, and
  // the string let go; given `cycles`, stopped that many periods after.
  useCheckSetting("pluck", (setting) => {
    if (preview) return false;
    const next = {
      at: settingNumber(setting, "at", pluck.at),
      height_m: settingNumber(setting, "height_m", pluck.height_m),
      stop: settingNumber(setting, "stop", 1),
    };
    onPluck?.(next);
    setHolding(false);
    if (typeof setting.cycles === "number") {
      setCycles(setting.cycles);
      setSince(DECAY_S * 10);
      setRunning(false);
    } else {
      letGo(next.at);
    }
    return true;
  });

  const voices = useMemo(
    () => voicesOf(string, pluck, since, running && !holding && !preview),
    [string, pluck, since, running, holding, preview],
  );
  const tones = useGlidingTones(soundOn && !preview, voices, volume / 100, PLAYED);

  const view = (
    <StringView
      string={string}
      pluck={pluck}
      cycles={cycles}
      holding={holding}
      onHold={
        preview
          ? undefined
          : (at, height) => {
              setHolding(true);
              onPluck?.({ ...pluck, at, height_m: height });
            }
      }
      onLetGo={preview ? undefined : () => letGo(pluck.at)}
    />
  );
  if (preview) return view;

  const status = holding
    ? t("experiments.pluck.play.status.held", {
        at: shareText(pluck.at, locale),
        h: formatNumber(Math.abs(pluck.height_m) * 1000, 1, locale),
      })
    : shown.missing.length > 0
      ? t("experiments.pluck.play.status.missing", {
          hz: formatNumber(f1, 1, locale),
          at: shareText(pluck.at, locale),
          list: shown.missing.join(", "),
        })
      : t("experiments.pluck.play.status.none", {
          hz: formatNumber(f1, 1, locale),
          at: shareText(pluck.at, locale),
        });
  const pulls = heard(string, pluck, 3);

  return (
    <WidgetCard
      title={t("experiments.pluck.play.title")}
      hint={t("experiments.pluck.play.hint")}
      actions={
        <>
          <Button variant="secondary" size="sm" onClick={() => letGo(pluck.at)}>
            <Guitar className="size-4" aria-hidden />
            {t("experiments.pluck.play.pluck")}
          </Button>
          <RunPauseButton running={running} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        {/* The string's figure and the harmonics' stand straight in the views,
            so on a phone the string is the view that sticks and the bars the
            picture that docks beside it (`app.css`, `phone-stage.ts`). */}
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {view}
            <p className="text-center text-sm font-medium text-primary" role="status">
              {status}
            </p>
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.pluck.play.caption", {
                slow: formatNumber(SLOW, 0, locale),
                taller: formatNumber(TALLER, 0, locale),
              })}
            </figcaption>
          </figure>
          {/* No wider than a chart is read: across the views' full width on a
              wide screen its labels stood twice the page's text. */}
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <HarmonicsView string={string} pluck={pluck} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.pluck.harmonics.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SliderField
            label={t("experiments.pluck.play.at")}
            unit="%"
            value={pluck.at * 100}
            min={NEAREST_END * 100}
            max={(1 - NEAREST_END) * 100}
            step={100 / GRID}
            digits={1}
            marks={[100 / 5, 100 / 3, 50]}
            hint={t("experiments.pluck.play.at_hint")}
            onChange={(v) => onPluck?.({ ...pluck, at: v / 100 })}
          />
          <SliderField
            label={t("experiments.pluck.play.height")}
            unit="mm"
            value={Math.abs(pluck.height_m) * 1000}
            min={0.1}
            max={HIGHEST_M * 1000}
            step={0.1}
            digits={1}
            marks={[start.height_m * 1000]}
            hint={t("experiments.pluck.play.height_hint")}
            onChange={(v) => onPluck?.({ ...pluck, height_m: Math.sign(pluck.height_m || 1) * (v / 1000) })}
          />
          <SliderField
            label={t("experiments.pluck.play.fret")}
            unit="%"
            value={pluck.stop * 100}
            min={SHORTEST_STOP * 100}
            max={100}
            step={100 / GRID}
            digits={1}
            marks={[50, 200 / 3, 75, 100]}
            hint={t("experiments.pluck.play.fret_hint")}
            onChange={(v) => onPluck?.({ ...pluck, stop: v / 100 })}
          />
          <SoundSwitch
            checked={soundOn}
            onChange={setSound}
            available={tones.available}
            hint={t("experiments.pluck.play.sound_hint", { count: PLAYED })}
          />
          {soundOn && (
            <SliderField
              label={t("experiments.pluck.play.volume")}
              unit="%"
              value={volume}
              min={0}
              max={100}
              step={5}
              digits={0}
              onChange={(v) => setVolume(Math.min(100, Math.max(0, v)))}
            />
          )}
          <Figures
            tiles={[
              { key: "tone", label: t("experiments.pluck.play.tone"), value: f1, digits: 1, unit: "Hz" },
              { key: "ratio", label: t("experiments.pluck.play.ratio"), value: shown.ratio, digits: 3 },
              {
                key: "cents",
                label: t("experiments.pluck.play.interval"),
                value: shown.cents,
                digits: 1,
                unit: "Cent",
              },
              {
                key: "swing",
                label: t("experiments.pluck.play.swing"),
                value: Math.abs(shown.swings_m[0]) * 1000,
                digits: 2,
                unit: "mm",
              },
            ]}
          />
        </div>
      </div>
      <HeldAnswer held={held}>
        <p className="text-sm font-medium text-primary">{t("experiments.pluck.play.verdict")}</p>
        <Figures
          tiles={[
            { key: "second", label: t("experiments.pluck.play.second"), value: pulls[1] * 100, digits: 0, unit: "%" },
            { key: "third", label: t("experiments.pluck.play.third"), value: pulls[2] * 100, digits: 0, unit: "%" },
          ]}
        />
      </HeldAnswer>
    </WidgetCard>
  );
}
