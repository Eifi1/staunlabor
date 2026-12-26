import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { RollingshutterRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/rollingshutter";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import { RollingshutterComputed, RollingshutterModel, RollingshutterTrick } from "./rollingshutter-sections";
import { FilmView, TimeView } from "./rollingshutter-views";
import {
  DUTY,
  EXPOSURE_MS,
  FPS,
  LIGHT_HZ,
  READOUT_MS,
  figures,
  type Light,
  type Setup,
  type ShutterFigures,
} from "./simulate/rollingshutter";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Light on 50 Hz mains comes a hundred times a second: what choosing the lamp sets. */
const MAINS_LIGHT_HZ = 100;
/** Stripes that lack less than half a hundredth of the light would be told as lacking 0 %. */
const UNSEEN = 0.005;
/** Slower than this a stripe's passing would be written 0.00 a second: it stands. */
const STILL_HZ = 0.005;
/** So near to half a period a picture the stripes' way is as long up as down. */
const HALF = 1e-9;
/** Rounding, so that the last picture of a second is not counted as the one before. */
const ROUNDING = 1e-9;

/** So long the film rests on its first picture after a change of the light or the frame rate, s: 2.5 jumps a second at most. */
const REST_S = 0.4;

const clamp = (v: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, v));

/** A change to the setup; neither read-out nor exposure may last longer than a picture's turn. */
function changed(setup: Setup, part: Partial<Setup>): Setup {
  const next = { ...setup, ...part };
  const turn = 1000 / next.fps;
  return {
    ...next,
    readout_ms: clamp(next.readout_ms, [READOUT_MS[0], Math.min(READOUT_MS[1], turn)]),
    exposure_ms: clamp(next.exposure_ms, [EXPOSURE_MS[0], Math.min(EXPOSURE_MS[1], turn)]),
  };
}

/**
 * The stripe across the screen (`experiments.rollingshutter`): a camera that reads its picture line by line films a light that goes
 * on and off too fast to see; from the browser port (`simulate/rollingshutter.ts`, held to the engine by `simulate.test.ts`). No
 * route: the start comes with the defaults.
 */
export function RollingshutterPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.rollingshutter as RollingshutterRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="rollingshutter"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.rollingshutter.at.phone")}</p>
          <p>{t("experiments.rollingshutter.at.here")}</p>
        </>
      }
      whatHappens={<RollingshutterModel />}
      computed={<RollingshutterComputed />}
      sweetSpot={<RollingshutterTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <RollingshutterCard start={start} />
      )}
    </ExhibitFrame>
  );
}

/**
 * The film running, slowly enough that nothing flashes, and which of its pictures is shown. `rewind` goes back to the first picture
 * and rests there: after some seconds of film a tenth of a hertz moves the stripes by a good part of their distance, so that a
 * dragged slider would make every place of the picture flash.
 */
function useFilm(running: boolean, setup: Setup, slower: number) {
  const [film, setFilm] = useState({ at: 0, rest: 0 });
  useFrameLoop(running, (dt) =>
    setFilm(({ at, rest }) => (rest > 0 ? { at, rest: rest - dt } : { at: at + dt / slower, rest })),
  );
  return { frame: Math.floor(film.at * setup.fps + ROUNDING), rewind: () => setFilm({ at: 0, rest: REST_S }) };
}

/** The stripes climbing over the filmed screen, for the overview. */
export function RollingshutterPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.rollingshutter as RollingshutterRequest | undefined;
  return start ? <PreviewFilm start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewFilm({ start, paused }: { start: Setup; paused: boolean }) {
  const { running } = useRunning({ preview: true, paused });
  const { slower } = useMemo(() => figures(start), [start]);
  const { frame } = useFilm(running, start, slower);
  return <FilmView setup={start} frame={frame} />;
}

/** Which line tells what the film shows; its words are `experiments.rollingshutter.play.status.<key>`. */
function statusKey(setup: Setup, shown: ShutterFigures): string {
  const still = Math.abs(shown.passes_hz) < STILL_HZ;
  if (shown.lacking < UNSEEN) return "none";
  if (shown.stripes < 1) return still ? "part_still" : "part";
  if (still) return "still";
  if (Math.abs(shown.passes_hz) > setup.fps / 2 - HALF) return "half";
  return shown.passes_hz > 0 ? "up" : "down";
}

/** The light's and the camera's sliders, and what follows from them. */
function Controls({
  setup,
  onSetup,
  shown,
}: {
  setup: Setup;
  onSetup: (change: Partial<Setup>) => void;
  shown: ShutterFigures;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.rollingshutter.play.${key}`);
  const turn = 1000 / setup.fps;
  return (
    <>
      <p className="text-sm font-medium text-primary" role="status">
        {t(`experiments.rollingshutter.play.status.${statusKey(setup, shown)}`, {
          passes: formatNumber(Math.abs(shown.passes_hz), 2, locale),
          dark: formatNumber(100 * shown.lacking, 0, locale),
          whole: formatNumber(Math.round(setup.light_hz / setup.fps), 0, locale),
          periods: formatNumber(shown.periods, 2, locale),
        })}
      </p>
      <p className="text-sm text-muted">
        {shown.slower === 1
          ? p("real_time")
          : t("experiments.rollingshutter.play.slowed", { times: formatNumber(shown.slower, 0, locale) })}
      </p>
      <SliderField
        label={p("light_hz")}
        unit="Hz"
        value={setup.light_hz}
        min={LIGHT_HZ[0]}
        max={LIGHT_HZ[1]}
        step={0.1}
        digits={1}
        hint={p("light_hz_hint")}
        onChange={(v) => onSetup({ light_hz: clamp(v, LIGHT_HZ) })}
      />
      <SliderField
        label={p("duty")}
        unit="%"
        value={100 * setup.duty}
        min={100 * DUTY[0]}
        max={100 * DUTY[1]}
        step={1}
        digits={0}
        hint={p("duty_hint")}
        disabled={setup.light === "lamp"}
        onChange={(v) => onSetup({ duty: clamp(v / 100, DUTY) })}
      />
      <SliderField
        label={p("exposure")}
        unit="ms"
        value={setup.exposure_ms}
        min={EXPOSURE_MS[0]}
        max={Math.min(EXPOSURE_MS[1], turn)}
        step={0.1}
        digits={2}
        hint={p("exposure_hint")}
        onChange={(v) => onSetup({ exposure_ms: v })}
      />
      <SliderField
        label={p("readout")}
        unit="ms"
        value={setup.readout_ms}
        min={READOUT_MS[0]}
        max={Math.min(READOUT_MS[1], turn)}
        step={0.1}
        digits={1}
        hint={p("readout_hint")}
        onChange={(v) => onSetup({ readout_ms: v })}
      />
      <Figures
        tiles={[
          { key: "stripes", label: p("stripes_tile"), value: shown.stripes, digits: 1, unit: "" },
          { key: "lacking", label: p("lacking_tile"), value: 100 * shown.lacking, digits: 0, unit: "%" },
          { key: "passes", label: p("passes_tile"), value: Math.abs(shown.passes_hz), digits: 2, unit: "1/s" },
          { key: "speed", label: p("speed_tile"), value: Math.abs(shown.speed), digits: 2, unit: "1/s" },
        ]}
      />
    </>
  );
}

/** Which light is filmed, and with how many pictures a second. */
function Choices({
  setup,
  onSetup,
  screenHz,
}: {
  setup: Setup;
  onSetup: (change: Partial<Setup>) => void;
  /** How often the screen of the page's start lights up in a second. */
  screenHz: number;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.rollingshutter.play.${key}`);
  return (
    <>
      <ToggleGroup
        label={p("light")}
        labelPlacement="above"
        size="sm"
        value={setup.light}
        onChange={(v: string) =>
          onSetup(v === "lamp" ? { light: "lamp", light_hz: MAINS_LIGHT_HZ } : { light: "screen", light_hz: screenHz })
        }
        options={(["screen", "lamp"] satisfies Light[]).map((light) => ({ value: light, label: p(`lights.${light}`) }))}
      />
      <ToggleGroup
        label={p("fps")}
        labelPlacement="above"
        size="sm"
        value={String(setup.fps)}
        onChange={(v: string) => onSetup({ fps: FPS.find((fps) => String(fps) === v) ?? setup.fps })}
        options={FPS.map((fps) => ({ value: String(fps), label: String(fps) }))}
      />
    </>
  );
}

function RollingshutterCard({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.rollingshutter.play.${key}`);
  const [setup, setSetup] = useState<Setup>(start);
  const { running, setRunning } = useRunning({});
  const shown = useMemo(() => figures(setup), [setup]);
  const { frame, rewind } = useFilm(running, setup, shown.slower);
  const change = (part: Partial<Setup>) => {
    const next = changed(setup, part);
    // What sets the stripes' way from picture to picture; the other sliders leave the film running.
    if (next.light_hz !== setup.light_hz || next.fps !== setup.fps || next.light !== setup.light) rewind();
    setSetup(next);
  };

  useCheckSetting("rollingshutter", (setting) => {
    change({
      light: setting.light === "lamp" ? "lamp" : "screen",
      light_hz: settingNumber(setting, "light_hz", setup.light_hz),
      duty: settingNumber(setting, "duty", setup.duty),
      fps: settingNumber(setting, "fps", setup.fps),
      readout_ms: settingNumber(setting, "readout_ms", setup.readout_ms),
      exposure_ms: settingNumber(setting, "exposure_ms", setup.exposure_ms),
    });
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} started={frame > 0} />
          <Button size="sm" variant="secondary" onClick={() => change({ exposure_ms: shown.clean_ms })}>
            {p("clean")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <Choices setup={setup} onSetup={change} screenHz={start.light_hz} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            <FilmView setup={setup} frame={frame} />
            <figcaption className="text-center text-caption text-muted">{p("caption_film")}</figcaption>
          </figure>
          <figure className="space-y-1">
            <TimeView setup={setup} frame={frame} />
            <figcaption className="text-center text-caption text-muted">{p("caption_time")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <Controls setup={setup} onSetup={change} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
