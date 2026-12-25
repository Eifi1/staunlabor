import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { FogmirrorRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/fogmirror";
import { ExhibitFrame } from "./exhibit-frame";
import { FogmirrorComputed, FogmirrorModel, FogmirrorTrick } from "./fogmirror-sections";
import { CourseView, SceneView } from "./fogmirror-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  HUMIDITY_PCT,
  OUTSIDE_C,
  OUTSIDE_PCT,
  ROOM_C,
  SURFACE_C,
  figures,
  type FogmirrorFigures,
  type Setup,
} from "./simulate/fogmirror";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How long a run takes on the page, s, whether the glass needs minutes or hours. */
const RUN_S = 20;
/** The preview rests at its end this long, in the reader's seconds. */
const PREVIEW_REST_S = 2;
/** What the buttons set: glasses that come in from the cold, and the bathroom's mirror after a shower. */
const PRESETS = [
  { key: "cold", set: { thing: "glasses", room_c: 21, humidity_pct: 50, surface_c: 0 } },
  { key: "shower", set: { thing: "mirror", room_c: 24, humidity_pct: 90, surface_c: 20 } },
] as const;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The room's humidity once it is aired and warm again, down to a tenth, so that its air never holds more than it did. */
const airedPct = (shown: FogmirrorFigures) => clamp(Math.floor(shown.aired_pct * 10) / 10, HUMIDITY_PCT);

/**
 * When the mirror fogs (`experiments.fogmirror`): a cold pair of glasses, or a mirror, in a room's air; how much water that
 * air can hold, and the glass warming past the dew point. From the browser port (`simulate/fogmirror.ts`, held to the
 * engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function FogmirrorPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.fogmirror as FogmirrorRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="fogmirror"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.fogmirror.at.glasses")}</p>
          <p>{t("experiments.fogmirror.at.air")}</p>
          <p>{t("experiments.fogmirror.at.computed")}</p>
        </>
      }
      whatHappens={<FogmirrorModel />}
      computed={<FogmirrorComputed />}
      sweetSpot={<FogmirrorTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <FogmirrorPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The glasses fogging and clearing, again and again, for the overview. */
export function FogmirrorPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.fogmirror as FogmirrorRequest | undefined;
  return start ? <FogmirrorLoop start={start} paused={paused} /> : <PreviewPending />;
}

function FogmirrorLoop({ start, paused = false }: { start: Setup } & Pick<PreviewMode, "paused">) {
  const { running } = useRunning({ preview: true, paused });
  const [seconds, setSeconds] = useState(start.seconds);
  const shown = figures({ ...start, seconds });
  const pace = shown.end_s / RUN_S;
  useFrameLoop(running, (dt) => {
    const next = seconds + dt * pace;
    setSeconds(next > shown.end_s + PREVIEW_REST_S * pace ? 0 : next);
  });
  return <SceneView setup={start} shown={shown} />;
}

type Say = (key: string, o?: Record<string, string>) => string;

/** What the reader is told: whether the glass is under the dew point, and what the water on it does. */
function statusOf(p: Say, f: FogmirrorFigures, locale: string) {
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  return p(`status.${f.stage}`, {
    t: n(f.glass_c, 1),
    dew: n(f.dew_c, 1),
    film: n(f.film_g_m2, 2),
    clear: n((f.clear_s ?? 0) / 60, 1),
  });
}

/** The room, the glass and the clock. */
function RoomSliders({
  setup,
  onSetup,
  shown,
}: {
  setup: Setup;
  onSetup: (next: Setup) => void;
  shown: FogmirrorFigures;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.fogmirror.play.${key}`);
  const longest = Math.ceil(shown.end_s / 6) / 10;
  return (
    <>
      <SliderField
        label={p("humidity")}
        unit="%"
        value={setup.humidity_pct}
        min={HUMIDITY_PCT[0]}
        max={HUMIDITY_PCT[1]}
        step={0.1}
        digits={1}
        marks={[50]}
        hint={p("humidity_hint")}
        onChange={(v) => onSetup({ ...setup, humidity_pct: clamp(v, HUMIDITY_PCT) })}
      />
      <SliderField
        label={p("surface")}
        unit="°C"
        value={setup.surface_c}
        min={SURFACE_C[0]}
        max={SURFACE_C[1]}
        step={0.5}
        digits={1}
        hint={p("surface_hint")}
        onChange={(v) => onSetup({ ...setup, surface_c: clamp(v, SURFACE_C) })}
      />
      <SliderField
        label={p("room")}
        unit="°C"
        value={setup.room_c}
        min={ROOM_C[0]}
        max={ROOM_C[1]}
        step={0.5}
        digits={1}
        onChange={(v) => onSetup({ ...setup, room_c: clamp(v, ROOM_C) })}
      />
      <SliderField
        label={p("minutes")}
        unit="min"
        value={Math.min(setup.seconds, shown.end_s) / 60}
        min={0}
        max={longest}
        step={0.1}
        digits={1}
        hint={p("minutes_hint")}
        onChange={(v) => onSetup({ ...setup, seconds: Math.min(clamp(v, [0, longest]) * 60, shown.end_s) })}
      />
    </>
  );
}

/** The air outside, and what airing the room with it would do. */
function OutsideSliders({
  setup,
  onSetup,
  shown,
}: {
  setup: Setup;
  onSetup: (next: Setup) => void;
  shown: FogmirrorFigures;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.fogmirror.play.${key}`, o);
  return (
    <>
      <SliderField
        label={p("outside")}
        unit="°C"
        value={setup.outside_c}
        min={OUTSIDE_C[0]}
        max={OUTSIDE_C[1]}
        step={0.5}
        digits={1}
        hint={p("outside_hint")}
        onChange={(v) => onSetup({ ...setup, outside_c: clamp(v, OUTSIDE_C) })}
      />
      <SliderField
        label={p("outside_pct")}
        unit="%"
        value={setup.outside_pct}
        min={OUTSIDE_PCT[0]}
        max={OUTSIDE_PCT[1]}
        step={1}
        digits={0}
        marks={[80]}
        onChange={(v) => onSetup({ ...setup, outside_pct: clamp(v, OUTSIDE_PCT) })}
      />
      <p className="text-sm" data-testid="airing">
        {p(`airing.${shown.airing}`, {
          room: formatNumber(setup.room_c, setup.room_c % 1 === 0 ? 0 : 1, locale),
          aired: formatNumber(shown.aired_pct, 1, locale),
        })}
      </p>
    </>
  );
}

/** The figures: the dew point first, then the water on the glass and what airing leaves. */
function FogmirrorTiles({ shown }: { shown: FogmirrorFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.fogmirror.play.${key}`);
  const never = shown.stage === "clear" ? p("never_wet") : p("not_yet");
  return (
    <Figures
      tiles={[
        { key: "dew", label: p("dew_tile"), value: shown.dew_c, digits: 1, unit: "°C" },
        { key: "at_glass", label: p("at_glass_tile"), value: shown.at_glass_pct, digits: 0, unit: "%" },
        { key: "film", label: p("film_tile"), value: shown.film_g_m2, digits: 2, unit: "g/m²" },
        { key: "peak", label: p("peak_tile"), value: shown.peak_g_m2, digits: 2, unit: "g/m²" },
        {
          key: "clear",
          label: p("clear_tile"),
          value: shown.clear_s === null ? null : shown.clear_s / 60,
          digits: 1,
          unit: "min",
          note: shown.clear_s === null ? never : undefined,
        },
        { key: "water", label: p("water_tile"), value: shown.water_g_kg, digits: 1, unit: "g/kg" },
        { key: "outside", label: p("outside_tile"), value: shown.outside_g_kg, digits: 1, unit: "g/kg" },
        {
          key: "aired",
          label: p("aired_tile"),
          value: Math.min(100, shown.aired_pct),
          digits: 1,
          unit: "%",
          note: shown.airing === "drips" ? p("over") : undefined,
        },
      ]}
    />
  );
}

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: keyof Omit<Setup, "thing">) => settingNumber(setting, key, current[key]);
  return {
    thing: setting.thing === "mirror" ? "mirror" : setting.thing === "glasses" ? "glasses" : current.thing,
    room_c: n("room_c"),
    humidity_pct: n("humidity_pct"),
    surface_c: n("surface_c"),
    outside_c: n("outside_c"),
    outside_pct: n("outside_pct"),
    seconds: n("seconds"),
  };
}

function FogmirrorPlay({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ initially: false });
  const [setup, setSetup] = useState<Setup>(start);
  const shown = figures(setup);
  const over = setup.seconds >= shown.end_s;

  useFrameLoop(running, (dt) => {
    const seconds = setup.seconds + (dt * shown.end_s) / RUN_S;
    setSetup({ ...setup, seconds: Math.min(seconds, shown.end_s) });
    if (seconds >= shown.end_s) setRunning(false);
  });

  /** By hand: the clock stands. */
  const change = (next: Setup) => {
    setRunning(false);
    setSetup(next);
  };

  // A check case's "Set it up": its room, its glass and its moment.
  useCheckSetting("fogmirror", (setting) => {
    change(setupFrom(setup, setting));
    return true;
  });

  const p = (key: string, o?: Record<string, string>) => t(`experiments.fogmirror.play.${key}`, o);
  /** At its end already: the same glass once more. */
  const run = (on: boolean) => {
    if (on && over) setSetup({ ...setup, seconds: 0 });
    setRunning(on);
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={run} started={setup.seconds > 0} />
          <RestartButton onClick={() => change({ ...setup, seconds: 0 })} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} flex flex-wrap gap-2`}>
          {PRESETS.map(({ key, set }) => (
            <Button
              key={key}
              size="sm"
              variant="secondary"
              aria-pressed={Object.entries(set).every(([name, value]) => setup[name as keyof Setup] === value)}
              onClick={() => change({ ...setup, ...set, seconds: 0 })}
            >
              {p(`preset.${key}`)}
            </Button>
          ))}
          <Button
            size="sm"
            variant="secondary"
            disabled={shown.airing === "same"}
            onClick={() => change({ ...setup, humidity_pct: airedPct(shown), seconds: 0 })}
          >
            {p("preset.air")}
          </Button>
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <SceneView setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <CourseView seconds={setup.seconds} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.fogmirror.course.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <RoomSliders setup={setup} onSetup={change} shown={shown} />
          <p className="text-sm font-medium text-primary" role="status">
            {statusOf(p, shown, locale)}
          </p>
          <OutsideSliders setup={setup} onSetup={change} shown={shown} />
          <FogmirrorTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
