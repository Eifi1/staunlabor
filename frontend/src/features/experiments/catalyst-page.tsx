import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { CatalystRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { CatalystComputed, CatalystModel, CatalystTrick } from "./catalyst-sections";
import { AirChart, ChannelView, HeatChart } from "./catalyst-views";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/catalyst";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  COLDEST_C,
  HOTTEST_C,
  LEANEST,
  LONGEST_MS,
  RICHEST,
  SHORTEST_MS,
  figures,
  type CatalystFigures,
  type Setup,
  type Wall,
} from "./simulate/catalyst";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The button's warm wall, °C. */
const WARM_C = 400;
/** The preview: from where the wall warms up, how fast, °C a second, and how long it then stays warm, s. */
const PREVIEW = { from: 100, rate: 60, warm: 5 } as const;
/** The status: under the first part the wall counts as cold, over the second as hot; what both gases want for "right". */
const COLD = 0.1;
const HOT = 0.9;
const RIGHT = 0.8;
/** The longest half-time said in figures, years. */
const LONGEST_YEARS = 1e6;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/**
 * The helper that stays behind (`experiments.catalyst`): exhaust in the channels of a catalyst's
 * honeycomb, the wall coated or bare, from the browser port (`simulate/catalyst.ts`, held to the
 * engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function CatalystPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.catalyst as CatalystRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="catalyst"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.catalyst.at.honeycomb")}</p>
          <p>{t("experiments.catalyst.at.page")}</p>
        </>
      }
      whatHappens={<CatalystModel />}
      computed={<CatalystComputed />}
      sweetSpot={<CatalystTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <CatalystPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The wall warming up until the exhaust comes out clean, again and again, for the overview. */
export function CatalystPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.catalyst as CatalystRequest | undefined;
  return start ? <CatalystPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** Which sentence the reader is told: bare, too cold, lighting off, or hot with the right, too little or too much air. */
function stateOf(setup: Setup, shown: CatalystFigures): string {
  if (setup.wall === "bare") return "bare";
  const ready = shown.converted_co / shown.share_co;
  if (ready < COLD) return "cold";
  if (ready < HOT) return "lighting";
  if (shown.share_co < RIGHT) return "rich";
  return shown.share_no < RIGHT ? "lean" : "right";
}

function useStatus(setup: Setup, shown: CatalystFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const percent = (part: number) => formatNumber(100 * part, 0, locale);
  return t(`experiments.catalyst.play.status.${stateOf(setup, shown)}`, {
    degrees: formatNumber(setup.temperature_c, 0, locale),
    co: percent(shown.converted_co),
    no: percent(shown.converted_no),
    // Without oxygen, not all that is left: near light-off some CO with a partner has not reacted yet.
    co_left: percent(1 - shown.share_co),
    no_left: percent(1 - shown.converted_no),
  });
}

function CatalystSliders({ setup, onChange }: { setup: Setup; onChange: (next: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.catalyst.play.${key}`);
  return (
    <>
      <ToggleGroup
        label={p("wall")}
        labelPlacement="above"
        size="sm"
        value={setup.wall}
        onChange={(wall: Wall) => onChange({ wall })}
        options={[
          { value: "coated", label: p("coated") },
          { value: "bare", label: p("bare") },
        ]}
      />
      <SliderField
        label={p("temperature")}
        unit="°C"
        value={setup.temperature_c}
        min={COLDEST_C}
        max={HOTTEST_C}
        step={5}
        digits={0}
        hint={p("temperature_hint")}
        onChange={(v) => onChange({ temperature_c: clamp(v, COLDEST_C, HOTTEST_C) })}
      />
      <SliderField
        label={p("air")}
        unit=""
        value={setup.air_ratio}
        min={RICHEST}
        max={LEANEST}
        step={0.001}
        digits={3}
        marks={[1]}
        hint={p("air_hint")}
        onChange={(v) => onChange({ air_ratio: clamp(v, RICHEST, LEANEST) })}
      />
      <SliderField
        label={p("time")}
        unit="ms"
        value={setup.time_ms}
        min={SHORTEST_MS}
        max={LONGEST_MS}
        step={1}
        digits={0}
        hint={p("time_hint")}
        onChange={(v) => onChange({ time_ms: clamp(v, SHORTEST_MS, LONGEST_MS) })}
      />
    </>
  );
}

/** A time in the unit it reads best in, or nothing where it is longer than a million years. */
function useHalfTime(seconds: number): { value: number | null; digits: number; unit?: string; note?: string } {
  const { t } = useTranslation();
  const units = [
    { key: "seconds", length: 1 },
    { key: "minutes", length: 60 },
    { key: "hours", length: 3600 },
    { key: "days", length: 86_400 },
    { key: "years", length: 31_557_600 },
  ];
  const word = (key: string) => t(`experiments.catalyst.play.units.${key}`);
  if (seconds > LONGEST_YEARS * units[4].length) return { value: null, digits: 0, note: word("aeons") };
  if (seconds < 1) return { value: seconds * 1000, digits: 0, unit: word("milliseconds") };
  const unit = [...units].reverse().find(({ length }) => seconds >= length) ?? units[0];
  const value = seconds / unit.length;
  return { value, digits: value < 10 ? 1 : 0, unit: word(unit.key) };
}

function CatalystTiles({ shown }: { shown: CatalystFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.catalyst.play.${key}`);
  const half = useHalfTime(shown.bare_half_s);
  return (
    <Figures
      tiles={[
        { key: "co", label: p("converted_co"), value: 100 * shown.converted_co, digits: 0, unit: "%" },
        { key: "no", label: p("converted_no"), value: 100 * shown.converted_no, digits: 0, unit: "%" },
        { key: "light", label: p("light_off"), value: shown.light_off_c, digits: 0, unit: "°C" },
        { key: "barrier", label: p("barrier"), value: shown.barrier_j / 1000, digits: 0, unit: "kJ/mol" },
        { key: "half", label: p("bare_half"), ...half },
        { key: "area", label: p("area"), value: shown.wall_m2, digits: 1, unit: "m²" },
      ]}
    />
  );
}

/** The preview's wall: it warms up, stays warm for a while and starts again. */
function previewTemperature(clock: number): number {
  const rise = (WARM_C - PREVIEW.from) / PREVIEW.rate;
  return Math.min(WARM_C, PREVIEW.from + PREVIEW.rate * (clock % (rise + PREVIEW.warm)));
}

function CatalystPlay({ start, preview = false, paused = false }: { start: CatalystRequest } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused });
  const [reader, setSetup] = useState<Setup>(start);
  const [clock, setClock] = useState(0);
  const setup = preview ? { ...reader, temperature_c: previewTemperature(clock) } : reader;
  const shown = figures(setup);
  const status = useStatus(setup, shown);

  useFrameLoop(running, (dt) => setClock(clock + dt));
  const change = (next: Partial<Setup>) => setSetup({ ...reader, ...next });

  // A check case's "Set it up": the wall, the heat, the mixture and the time.
  useCheckSetting("catalyst", (setting) => {
    if (preview) return false;
    change({
      temperature_c: settingNumber(setting, "temperature_c", reader.temperature_c),
      air_ratio: settingNumber(setting, "air_ratio", reader.air_ratio),
      time_ms: settingNumber(setting, "time_ms", reader.time_ms),
      wall: setting.wall === "bare" ? "bare" : "coated",
    });
    return true;
  });

  const scene = <ChannelView setup={setup} shown={shown} clock={clock} />;
  if (preview) return scene;

  const p = (key: string, o?: Record<string, string>) => t(`experiments.catalyst.play.${key}`, o);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} />
          <Button variant="secondary" size="sm" onClick={() => change({ temperature_c: COLDEST_C })}>
            {p("cold", { degrees: formatNumber(COLDEST_C, 0, locale) })}
          </Button>
          <Button variant="secondary" size="sm" onClick={() => change({ temperature_c: WARM_C })}>
            {p("warm", { degrees: formatNumber(WARM_C, 0, locale) })}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">
              {p("caption", { channels: formatNumber(100 * Math.round(shown.channels / 100), 0, locale) })}
            </figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <HeatChart setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.catalyst.heat.caption")}
            </figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <AirChart setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.catalyst.mix.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <CatalystSliders setup={setup} onChange={change} />
          <CatalystTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
