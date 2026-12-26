import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { PhotochromRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/photochrom";
import { ExhibitFrame } from "./exhibit-frame";
import { PhotochromComputed, PhotochromModel, PhotochromTrick } from "./photochrom-sections";
import { GlassesView, LAST_S, TimeChart } from "./photochrom-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { figures, type Lens, type PhotochromFigures } from "./simulate/photochrom";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The run: so many of the lens's seconds in one of the reader's. */
const PACE = 15;
/** The slider's ends, °C. */
const TEMPERATURES_C = [-10, 40] as const;
/** Where the reader takes the glasses, as shares of the simulated sun's ultraviolet: the two windows let through what 34 cars'
 *  windscreens and driver's windows did on average (Axelson and others 2025). */
const PLACES = [
  { key: "sun", uv: 1 },
  { key: "side_window", uv: 0.1122 },
  { key: "windscreen", uv: 0.0075 },
  { key: "indoors", uv: 0 },
] as const;
/** The preview: so many of the lens's seconds in the sun, then as many without, each second as many; it opens part of the way in. */
const PREVIEW = { half_s: 120, per_s: 20, from_s: 60, clear: 0.15 } as const;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The lens `dt` seconds of the run later, at the clock's end at the latest. */
const later = (lens: Lens, dt: number): Lens => ({ ...lens, seconds: Math.min(LAST_S, lens.seconds + PACE * dt) });

/** The lens after a change: its clock begins anew with the molecules that are open at this moment. */
const changed = (lens: Lens, part: Partial<Lens>): Lens => ({
  ...lens,
  seconds: 0,
  start: figures(lens).open_now,
  ...part,
});

/** The lens a check case asks for, over the reader's. */
const lensFrom = (setting: CheckSetting, now: Lens): Lens => ({
  temperature_c: settingNumber(setting, "temperature_c", now.temperature_c),
  uv: settingNumber(setting, "uv", now.uv),
  seconds: settingNumber(setting, "seconds", now.seconds),
  start: settingNumber(setting, "start", now.start),
});

/**
 * Glasses that darken by themselves (`experiments.photochrom`): ultraviolet light opens the dye, warmth closes it again, from the
 * browser port (`simulate/photochrom.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function PhotochromPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.photochrom as PhotochromRequest | undefined) ?? null;
  const [chosen, setChosen] = useState<Lens | null>(null);
  const lens = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="photochrom"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.photochrom.at.glasses")}</p>
          <p>{t("experiments.photochrom.at.page")}</p>
        </>
      }
      whatHappens={<PhotochromModel />}
      computed={<PhotochromComputed />}
      sweetSpot={<PhotochromTrick lens={lens} />}
    >
      {defaults.isPending || !lens ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <PhotochromPlay lens={lens} onLens={(step) => setChosen((now) => step(now ?? lens))} />
      )}
    </ExhibitFrame>
  );
}

/** The glasses darkening in the sun and clearing without it, for the overview. */
export function PhotochromPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.photochrom as PhotochromRequest | undefined;
  return start ? <PhotochromLoop lens={start} paused={paused} /> : <PreviewPending />;
}

function PhotochromLoop({ lens, paused = false }: { lens: Lens } & Omit<PreviewMode, "preview">) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((c) => c + dt));
  const at = (PREVIEW.from_s + PREVIEW.per_s * clock) % (2 * PREVIEW.half_s);
  const sunny = { ...lens, uv: 1, start: PREVIEW.clear };
  const darkest = figures({ ...sunny, seconds: PREVIEW.half_s }).open_now;
  const now =
    at < PREVIEW.half_s ? { ...sunny, seconds: at } : { ...lens, uv: 0, start: darkest, seconds: at - PREVIEW.half_s };
  return <GlassesView lens={now} shown={figures(now)} />;
}

/** Where the lens stands, by the whole per cents the line shows: clear without ultraviolet, at its end, or on the way. */
function statusOf(lens: Lens, shown: PhotochromFigures): "clear" | "still" | "darker" | "lighter" {
  const [now, end] = [shown.light_now, shown.light_end].map((light) => Math.round(100 * light));
  if (now === end) return lens.uv === 0 ? "clear" : "still";
  return end < now ? "darker" : "lighter";
}

function PhotochromSliders({ lens, onChange }: { lens: Lens; onChange: (part: Partial<Lens>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.photochrom.play.${key}`);
  const [coldest, hottest] = TEMPERATURES_C;
  return (
    <>
      <SliderField
        label={p("temperature")}
        unit="°C"
        value={lens.temperature_c}
        min={coldest}
        max={hottest}
        step={1}
        digits={0}
        hint={p("temperature_hint")}
        onChange={(v) => onChange({ temperature_c: Math.round(clamp(v, coldest, hottest)) })}
      />
      <SliderField
        label={p("uv")}
        unit="%"
        value={100 * lens.uv}
        min={0}
        max={100}
        step={1}
        digits={2}
        hint={p("uv_hint")}
        onChange={(v) => onChange({ uv: clamp(v, 0, 100) / 100 })}
      />
    </>
  );
}

function PhotochromTiles({ shown }: { shown: PhotochromFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.photochrom.play.${key}`);
  /** A time in seconds, from two minutes on in minutes. */
  const time = (key: string, seconds: number) => {
    const minutes = seconds >= 120;
    const value = minutes ? seconds / 60 : seconds;
    return { key, label: p(key), value, digits: minutes && value < 9.95 ? 1 : 0, unit: minutes ? "min" : "s" };
  };
  return (
    <Figures
      tiles={[
        { key: "light_now", label: p("light_now"), value: 100 * shown.light_now, digits: 0, unit: "%" },
        { key: "light_end", label: p("light_end"), value: 100 * shown.light_end, digits: 0, unit: "%" },
        { key: "open", label: p("open"), value: 100 * shown.open_now, digits: 0, unit: "%" },
        time("most_of_the_way", shown.most_of_the_way_s),
        time("half_life", shown.half_life_s),
        { key: "quarter", label: p("quarter"), value: shown.quarter_c, digits: 1, unit: "°C" },
      ]}
    />
  );
}

function PhotochromPlay({ lens, onLens }: { lens: Lens; onLens: (step: (now: Lens) => Lens) => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.photochrom.play.${key}`);
  const { running, setRunning } = useRunning({ initially: false });
  const shown = figures(lens);
  const ended = lens.seconds >= LAST_S;

  useFrameLoop(running && !ended, (dt) => onLens((now) => later(now, dt)));

  // A check case's "Set it up": its lens at the moment its figure is read.
  useCheckSetting("photochrom", (setting) => {
    setRunning(false);
    onLens((now) => lensFrom(setting, now));
    return true;
  });

  /** A clear lens at the start of the clock, in the light and warmth that are set. */
  const afresh = () => onLens((now) => ({ ...now, seconds: 0, start: 0 }));
  const setRunningOrAgain = (on: boolean) => {
    if (on && ended) afresh();
    setRunning(on);
  };
  const take = (uv: number) => {
    onLens((now) => changed(now, { uv }));
    setRunning(true);
  };
  const percent = (light: number) => formatNumber(100 * light, 0, locale);

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={running && !ended}
            onRunningChange={setRunningOrAgain}
            started={lens.seconds > 0 && !ended}
          />
          <RestartButton onClick={afresh} onRunningChange={setRunning} />
          <Button
            variant="secondary"
            size="sm"
            disabled={ended}
            onClick={() => onLens((now) => ({ ...now, seconds: LAST_S }))}
          >
            {p("to_the_end")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <GlassesView lens={lens} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <TimeChart lens={lens} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("chart_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <div className="flex flex-wrap gap-2" role="group" aria-label={p("places")}>
            {PLACES.map(({ key, uv }) => (
              <Button
                key={key}
                variant={lens.uv === uv ? "accent" : "secondary"}
                size="sm"
                aria-pressed={lens.uv === uv}
                onClick={() => take(uv)}
              >
                {p(key)}
              </Button>
            ))}
          </div>
          <p className="text-sm font-medium text-primary" role="status">
            {t(`experiments.photochrom.play.status.${statusOf(lens, shown)}`, {
              light: percent(shown.light_now),
              end: percent(shown.light_end),
            })}
          </p>
          <div className="space-y-4">
            <PhotochromSliders lens={lens} onChange={(part) => onLens((now) => changed(now, part))} />
          </div>
          <PhotochromTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
