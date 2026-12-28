import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { LightcogwheelRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/lightcogwheel";
import { ExhibitFrame } from "./exhibit-frame";
import { LightcogwheelComputed, LightcogwheelModel, LightcogwheelTrick } from "./lightcogwheel-sections";
import { LightView, TurnsChart, stepDigits } from "./lightcogwheel-views";
import { useRunning } from "./play";
import { RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  DARK_PCT,
  DISTANCE_KM,
  FIZEAU_MOST,
  TEETH,
  TURNS,
  figures,
  type Setup,
  type WheelFigures,
} from "./simulate/lightcogwheel";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The film: there and back takes the light so long; and so many gaps a second pass the beam at most, or it would flicker. */
const TRIP_S = 2.5;
const MOST_GAPS_S = 0.6;
/** Where the film starts: a gap in the beam, light on both ways. */
const FIRST_GAP = 3.3;
/** The preview speeds the wheel up from rest to Fizeau's fastest in so many seconds, again and again. */
const SPEED_UP_S = 16;

/** How many gaps have gone by a moment later. */
const later = (setup: Setup, passed: number, dt: number) =>
  passed + dt * Math.min(MOST_GAPS_S, figures(setup).widths / 2 / TRIP_S);

/** A typed number is kept by the field even beyond the slider's ends; the page takes the nearest it can be. */
const clamp = (v: number, [least, most]: readonly [number, number]) => Math.min(most, Math.max(least, v));

/**
 * The cogwheel that times light (`experiments.lightcogwheel`): the wheel, the light slowed down and the star it leaves in the eye, from the
 * browser port (`simulate/lightcogwheel.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function LightcogwheelPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.lightcogwheel as LightcogwheelRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="lightcogwheel"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.lightcogwheel.at.light")}</p>
          <p>{t("experiments.lightcogwheel.at.find")}</p>
        </>
      }
      whatHappens={<LightcogwheelModel />}
      computed={<LightcogwheelComputed />}
      sweetSpot={<LightcogwheelTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <LightcogwheelPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The wheel speeding up, the star going out and coming back, for the overview. */
export function LightcogwheelPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.lightcogwheel as LightcogwheelRequest | undefined;
  return start ? <LightcogwheelLoop start={start} paused={paused} /> : <PreviewPending />;
}

function LightcogwheelLoop({ start, paused = false }: { start: Setup } & Omit<PreviewMode, "preview">) {
  const { running } = useRunning({ preview: true, paused });
  const [at, setAt] = useState({ clock: 0, passed: FIRST_GAP });
  const turning = (clock: number): Setup => ({
    ...start,
    turns: TURNS[0] + ((FIZEAU_MOST - TURNS[0]) * clock) / SPEED_UP_S,
  });
  useFrameLoop(running, (dt) =>
    setAt(({ clock, passed }) => ({
      clock: (clock + dt) % SPEED_UP_S,
      passed: later(turning(clock), passed, dt),
    })),
  );
  return <LightView setup={turning(at.clock)} passed={at.passed} />;
}

/** Which sentence fits: dark, and then how far off the reading is; never dark on this slider; or getting darker or brighter. */
function statusKey(shown: WheelFigures): string {
  if (shown.brightness_pct <= DARK_PCT) {
    if (Math.abs(shown.error_pct) < 0.05) return "exact";
    return shown.error_pct > 0 ? "over" : "under";
  }
  if (shown.first_dark > TURNS[1]) return "never";
  return shown.error_pct < 0 ? "darker" : "brighter";
}

/** The three sliders, what the eye sees and the figures, in the column beside the views. */
function LightcogwheelControls({ setup, onChange }: { setup: Setup; onChange: (next: Setup) => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, values?: Record<string, string>) => t(`experiments.lightcogwheel.play.${key}`, values);
  const shown = figures(setup);
  const said = p(`status.${statusKey(shown)}`, {
    order: formatNumber(shown.order, 0, locale),
    speed: formatNumber(shown.reading_km_s, 0, locale),
    error: formatNumber(Math.abs(shown.error_pct), 1, locale),
    widths: formatNumber(shown.widths, 2, locale),
    first: formatNumber(shown.first_dark, 1, locale),
    most: formatNumber(TURNS[1], 0, locale),
  });
  return (
    <>
      <SliderField
        label={p("turns")}
        unit="1/s"
        value={setup.turns}
        min={TURNS[0]}
        max={TURNS[1]}
        step={0.1}
        digits={1}
        hint={p("turns_hint")}
        onChange={(v) => onChange({ ...setup, turns: clamp(v, TURNS) })}
      />
      <SliderField
        label={p("distance")}
        unit="km"
        value={setup.distance_km}
        min={DISTANCE_KM[0]}
        max={DISTANCE_KM[1]}
        step={0.1}
        digits={stepDigits(setup.distance_km)}
        hint={p("distance_hint")}
        onChange={(v) => onChange({ ...setup, distance_km: clamp(v, DISTANCE_KM) })}
      />
      <SliderField
        label={p("teeth")}
        unit=""
        value={setup.teeth}
        min={TEETH[0]}
        max={TEETH[1]}
        step={10}
        digits={0}
        hint={p("teeth_hint")}
        onChange={(v) => onChange({ ...setup, teeth: Math.round(clamp(v, TEETH)) })}
      />
      {/* Four lines kept free: the sentences differ in length, and the figures below would jump. */}
      <p role="status" className="min-h-[4lh] text-sm font-medium text-primary md:min-h-[2lh] 2xl:min-h-[4lh]">
        {said}
      </p>
      <Figures
        tiles={[
          { key: "travel", label: p("travel"), value: shown.travel_us, digits: 1, unit: "µs" },
          { key: "tooth", label: p("tooth"), value: shown.tooth_us, digits: 1, unit: "µs" },
          { key: "widths", label: p("widths"), value: shown.widths, digits: 2, unit: "" },
          { key: "flashes", label: p("flashes"), value: shown.flashes, digits: 0, unit: "1/s" },
          {
            key: "blur",
            label: p("blur", { order: String(shown.order) }),
            value: shown.blur_pct,
            digits: 1,
            unit: "%",
          },
        ]}
      />
    </>
  );
}

function LightcogwheelPlay({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.lightcogwheel.play.${key}`);
  const { running, setRunning } = useRunning({});
  const [setup, setSetup] = useState<Setup>(start);
  const [passed, setPassed] = useState(FIRST_GAP);
  useFrameLoop(running, (dt) => setPassed((before) => later(setup, before, dt)));

  // A check case's "Set it up": its wheel, its way and its turns.
  useCheckSetting("lightcogwheel", (setting) => {
    setSetup({
      turns: settingNumber(setting, "turns", setup.turns),
      distance_km: settingNumber(setting, "distance_km", setup.distance_km),
      teeth: settingNumber(setting, "teeth", setup.teeth),
    });
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={<RunPauseButton running={running} onRunningChange={setRunning} started={passed > FIRST_GAP} />}
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <LightView setup={setup} passed={passed} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-2">
            <TurnsChart setup={setup} />
            <figcaption className="text-center text-caption text-muted">{p("chart_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <LightcogwheelControls setup={setup} onChange={setSetup} />
        </div>
      </div>
    </WidgetCard>
  );
}
