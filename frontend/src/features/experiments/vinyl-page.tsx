import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { VinylRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/vinyl";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  FREQS_HZ,
  LEVELS_DB,
  NARROWEST_UM,
  RADII_MM,
  SIDES,
  figures,
  type GrooveFigures,
  type Sides,
  type Tone,
} from "./simulate/vinyl";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";
import { VinylComputed, VinylModel, VinylTrick } from "./vinyl-sections";
import { LensView, SectionView, SwingChart } from "./vinyl-views";

/** How wide the lens may be, mm, and the one it opens with. */
const LENSES_MM = [0.2, 1, 5] as const;
type Lens = (typeof LENSES_MM)[number];
/** The slow motion: at most so many waves a second, and at most this share of the lens. */
const SLOW = { waves: 0.6, lens: 0.25 } as const;
/** A side that is full sooner than this, minutes, is told so. */
const SHORT_MIN = 10;
/** The two buttons' tones: a bass note under the wide lens, a high one at the label under the narrow one. */
const LOW = { freq_hz: 50 } as const;
const HIGH = { freq_hz: 10000, radius_mm: RADII_MM[0] } as const;
/** The preview: up and down between two tones, Hz, in so many seconds, and where in the round it begins, s. */
const PREVIEW = { low: 300, high: 3000, round: 10, start: 0.6 } as const;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** How many waves a second pass the needle here. */
const wavesPerSecond = (waveUm: number, lens: Lens) => Math.min(SLOW.waves, (SLOW.lens * lens * 1000) / waveUm);

/** The narrowest lens that shows a whole wave and a half. */
const lensFor = (waveUm: number): Lens => LENSES_MM.find((mm) => mm * 1000 >= 1.5 * waveUm) ?? 5;

/**
 * Music as a groove (`experiments.vinyl`): one tone on a record as the wave in its two walls, from the browser port
 * (`simulate/vinyl.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function VinylPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.vinyl as VinylRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="vinyl"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.vinyl.at.record")}</p>
          <p>{t("experiments.vinyl.at.page")}</p>
        </>
      }
      whatHappens={<VinylModel />}
      computed={<VinylComputed />}
      sweetSpot={<VinylTrick start={start} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <VinylPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The tone that glides up and down, for the overview: the wave gets shorter and longer under the needle. */
export function VinylPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.vinyl as VinylRequest | undefined;
  const { running } = useRunning({ preview: true, paused });
  const [at, setAt] = useState<{ clock: number; phase: number }>({ clock: PREVIEW.start, phase: 0 });
  const share = 0.5 - 0.5 * Math.cos((2 * Math.PI * at.clock) / PREVIEW.round);
  const tone = start && { ...start, freq_hz: PREVIEW.low * (PREVIEW.high / PREVIEW.low) ** share };
  const shown = tone && figures(tone);
  const rate = shown ? wavesPerSecond(shown.wave_um, 1) : 0;
  useFrameLoop(running, (dt) => setAt((was) => ({ clock: was.clock + dt, phase: was.phase + dt * rate })));
  if (!tone || !shown) return <PreviewPending />;
  return <LensView tone={tone} shown={shown} lensMm={1} phase={at.phase} slowed={tone.freq_hz / rate} />;
}

/** The tone a check case asks for, over the reader's. */
function toneFrom(now: Tone, setting: CheckSetting): Tone {
  const n = (key: "freq_hz" | "level_db" | "radius_mm") => settingNumber(setting, key, now[key]);
  return {
    freq_hz: clamp(n("freq_hz"), FREQS_HZ),
    level_db: clamp(n("level_db"), LEVELS_DB),
    radius_mm: clamp(n("radius_mm"), RADII_MM),
    curve: setting.curve === undefined ? now.curve : setting.curve === "on",
    sides: SIDES.find((s) => s === setting.sides) ?? now.sides,
  };
}

/** What the reader is told: whether there is still a groove, whether the needle follows it, and a side soon full. */
function useStatus(shown: GrooveFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const s = (key: string, values?: Record<string, string>) => t(`experiments.vinyl.play.status.${key}`, values);
  const told: string[] = [];
  if (shown.narrowest_um === 0) told.push(s("shut"));
  else {
    if (shown.narrowest_um < NARROWEST_UM) told.push(s("narrow", { um: n(shown.narrowest_um, 0) }));
    // Rounded down: a needle that cuts a corner never makes "100 %" of the swing.
    if (!shown.follows) told.push(s("cuts", { share: n(Math.floor(1000 * shown.kept) / 10, 1) }));
    else told.push(s(shown.clean ? "clean" : "tight"));
  }
  if (shown.minutes < SHORT_MIN) told.push(s("full", { min: n(shown.minutes, 1) }));
  return told.join(" ");
}

/** The tone, its loudness and its place on the side, what the needle makes of it, and the figures. */
function VinylControls({
  tone,
  onChange,
  shown,
}: {
  tone: Tone;
  onChange: (next: Partial<Tone>) => void;
  shown: GrooveFigures;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.vinyl.play.${key}`);
  const status = useStatus(shown);
  const long = shown.wave_um >= 1000;
  return (
    <>
      <p className="text-sm font-medium text-primary" role="status">
        {status}
      </p>
      <SliderField
        label={p("freq")}
        hint={p("freq_hint")}
        unit="Hz"
        value={tone.freq_hz}
        min={FREQS_HZ[0]}
        max={FREQS_HZ[1]}
        step={1}
        digits={0}
        log
        onChange={(v) => onChange({ freq_hz: clamp(v, FREQS_HZ) })}
      />
      <SliderField
        label={p("level")}
        hint={p("level_hint")}
        unit="dB"
        value={tone.level_db}
        min={LEVELS_DB[0]}
        max={LEVELS_DB[1]}
        step={1}
        digits={0}
        marks={[0]}
        onChange={(v) => onChange({ level_db: clamp(v, LEVELS_DB) })}
      />
      <SliderField
        label={p("radius")}
        hint={p("radius_hint")}
        unit="mm"
        value={tone.radius_mm}
        min={RADII_MM[0]}
        max={RADII_MM[1]}
        step={0.5}
        digits={1}
        onChange={(v) => onChange({ radius_mm: clamp(v, RADII_MM) })}
      />
      <Figures
        tiles={[
          { key: "speed", label: p("speed"), value: shown.speed_m_s, digits: 2, unit: "m/s" },
          {
            key: "wave",
            label: p("wave"),
            value: long ? shown.wave_um / 1000 : shown.wave_um,
            digits: long ? 1 : 0,
            unit: long ? "mm" : "µm",
          },
          { key: "swing", label: p("swing"), value: shown.swing_um, digits: shown.swing_um < 1 ? 2 : 1, unit: "µm" },
          { key: "gain", label: p("gain"), value: shown.gain_db, digits: 1, unit: "dB" },
          {
            key: "highest",
            label: p("highest"),
            value: shown.highest_hz === null ? null : shown.highest_hz / 1000,
            digits: 1,
            unit: "kHz",
            note: shown.highest_hz === null ? p("highest_none") : undefined,
          },
          { key: "spacing", label: p("spacing"), value: shown.spacing_um, digits: 0, unit: "µm" },
          { key: "minutes", label: p("minutes"), value: shown.minutes, digits: 1, unit: "min" },
          { key: "length", label: p("length"), value: shown.length_m, digits: 0, unit: "m" },
        ]}
      />
    </>
  );
}

/** Which walls carry the tone, the recording curve, and the lens. */
function VinylChoices({
  tone,
  onChange,
  lens,
  onLens,
}: {
  tone: Tone;
  onChange: (next: Partial<Tone>) => void;
  lens: Lens;
  onLens: (next: Lens) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.vinyl.play.${key}`);
  return (
    <div className={`${SIDE.top} flex flex-wrap items-end gap-3`}>
      <ToggleGroup
        label={p("sides")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={tone.sides}
        onChange={(sides: Sides) => onChange({ sides })}
        options={SIDES.map((s) => ({ value: s, label: p(`sides_${s}`) }))}
      />
      <ToggleGroup
        label={p("curve")}
        labelPlacement="above"
        size="sm"
        value={tone.curve ? "on" : "off"}
        onChange={(v: string) => onChange({ curve: v === "on" })}
        options={["on", "off"].map((v) => ({ value: v, label: p(`curve_${v}`) }))}
      />
      <ToggleGroup
        label={p("lens")}
        labelPlacement="above"
        size="sm"
        value={String(lens)}
        onChange={(v: string) => onLens(LENSES_MM.find((mm) => String(mm) === v) ?? 1)}
        options={LENSES_MM.map((mm) => ({
          value: String(mm),
          label: `${formatNumber(mm, mm < 1 ? 1 : 0, locale)} mm`,
        }))}
      />
    </div>
  );
}

function VinylPlay({ start }: { start: Tone }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.vinyl.play.${key}`);
  const { running, setRunning } = useRunning({});
  const [tone, setTone] = useState<Tone>(start);
  const shown = useMemo(() => figures(tone), [tone]);
  const [lens, setLens] = useState<Lens>(1);
  const [phase, setPhase] = useState(0);
  const rate = wavesPerSecond(shown.wave_um, lens);
  useFrameLoop(running, (dt) => setPhase((was) => was + dt * rate));

  const change = (next: Partial<Tone>) => setTone({ ...tone, ...next });
  /** Another tone, under the lens that shows it. */
  const show = (next: Partial<Tone>) => {
    change(next);
    setLens(lensFor(figures({ ...tone, ...next }).wave_um));
  };
  // A check case's "Set it up".
  useCheckSetting("vinyl", (setting) => {
    show(toneFrom(tone, setting));
    return true;
  });
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button variant="secondary" size="sm" onClick={() => show(LOW)}>
            {p("low")}
          </Button>
          <Button variant="secondary" size="sm" onClick={() => show(HIGH)}>
            {p("high")}
          </Button>
          <RunPauseButton running={running} started={phase > 0} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <VinylChoices tone={tone} onChange={change} lens={lens} onLens={setLens} />
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <LensView tone={tone} shown={shown} lensMm={lens} phase={phase} slowed={tone.freq_hz / rate} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <figure className="space-y-1" data-no-dock>
              <SectionView tone={tone} shown={shown} phase={phase} />
              <figcaption className="text-center text-caption text-muted">{p("section_caption")}</figcaption>
            </figure>
            <figure className="space-y-1" data-no-dock>
              <SwingChart tone={tone} shown={shown} />
              <figcaption className="text-center text-caption text-muted">
                {t("experiments.vinyl.chart.caption")}
              </figcaption>
            </figure>
          </div>
        </div>
        <div className={SIDE.column}>
          <VinylControls tone={tone} onChange={change} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
