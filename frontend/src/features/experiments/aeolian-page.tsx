import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useTones } from "@/shared/lib/use-tones";
import type { AeolianRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { AeolianComputed, AeolianModel, AeolianTrick } from "./aeolian-sections";
import { KINDS, ToneChart, WIRES, WireView, hzText, type WireKind } from "./aeolian-views";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/aeolian";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RunPauseButton, SoundSwitch } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { DIAMETERS_MM, LENGTHS_M, WAVES_MS, WINDS_MS, figures, type Wire, type WireFigures } from "./simulate/aeolian";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** One beat is drawn in so many seconds, however high the tone: slow enough to follow, far from flashing. */
const BEAT_S = 2;
/** The beats gone by as the page opens, so that the vortices are there at once. */
const BEATS_BEFORE = 10.2;
/** What the ear hears, Hz (Wikipedia, "Hearing range"). */
const HEARD_HZ = [20, 20_000] as const;
/** How loud the tone is played where it meets an own note and where not: the page's choice. */
const LOUD = { met: 1, not: 0.25 } as const;
/** The preview's wind: between these and back in so many seconds. */
const PREVIEW = { light: 2, strong: 10, loop_s: 12 } as const;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The wire a check case asks for, over the reader's. */
function wireFrom(current: Wire, setting: CheckSetting): Wire {
  const n = (key: keyof Wire) => settingNumber(setting, key, current[key]);
  return { diameter_mm: n("diameter_mm"), wind_ms: n("wind_ms"), length_m: n("length_m"), wave_ms: n("wave_ms") };
}

/** The preview's wind at `clock`: it starts halfway, getting stronger. */
function previewWind(clock: number): number {
  const middle = (PREVIEW.light + PREVIEW.strong) / 2;
  return middle + ((PREVIEW.strong - PREVIEW.light) / 2) * Math.sin((2 * Math.PI * clock) / PREVIEW.loop_s);
}

/**
 * Wires that sing in the wind (`experiments.aeolian`): the tone of a wire in any wind and the own note next to it, from
 * the browser port (`simulate/aeolian.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the
 * defaults. Nothing sounds until the visitor asks.
 */
export function AeolianPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.aeolian as AeolianRequest | undefined) ?? null;
  const [chosen, setWire] = useState<Wire | null>(null);
  const wire = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="aeolian"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.aeolian.at.wire")}</p>
          <p>{t("experiments.aeolian.at.page")}</p>
        </>
      }
      whatHappens={<AeolianModel />}
      computed={<AeolianComputed />}
      sweetSpot={<AeolianTrick />}
    >
      {defaults.isPending || !wire ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <AeolianPlay wire={wire} onWire={setWire} />
      )}
    </ExhibitFrame>
  );
}

/** A wind that freshens and drops, for the overview. */
export function AeolianPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.aeolian as AeolianRequest | undefined;
  return start ? <AeolianPlay wire={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: how high the wire sings and whether that is one of its own notes, or why it is silent. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  wire: Wire,
  shown: WireFigures,
  locale: string,
): string {
  const s = (key: string, values?: Record<string, string>) => t(`experiments.aeolian.play.status.${key}`, values);
  if (wire.wind_ms === 0) return s("calm");
  if (shown.hz === null || shown.note === null || shown.note_hz === null) {
    return s("weak", { v: formatNumber(shown.onset_ms, 2, locale) });
  }
  const hz = hzText(shown.hz, locale);
  const [low, high] = HEARD_HZ;
  const tone = s(shown.hz < low ? "low" : shown.hz > high ? "high" : "sings", { hz });
  const n = formatNumber(shown.note, 0, locale);
  return `${tone} ${shown.meets ? s("meets", { n }) : s("misses", { n, own: hzText(shown.note_hz, locale) })}`;
}

/** Wind and thickness, which make the tone; length and tension, which make the wire's own notes. */
function WireSliders({ wire, onWire }: { wire: Wire; onWire: (next: Wire) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.aeolian.play.${key}`);
  return (
    <>
      <SliderField
        label={p("wind")}
        unit="m/s"
        value={wire.wind_ms}
        min={WINDS_MS[0]}
        max={WINDS_MS[1]}
        step={0.05}
        digits={2}
        marks={[5, 10]}
        hint={p("wind_hint")}
        onChange={(v) => onWire({ ...wire, wind_ms: clamp(v, WINDS_MS) })}
      />
      <SliderField
        label={p("diameter")}
        unit="mm"
        value={wire.diameter_mm}
        min={DIAMETERS_MM[0]}
        max={DIAMETERS_MM[1]}
        step={0.1}
        digits={2}
        log
        marks={KINDS.map((kind) => WIRES[kind].diameter_mm)}
        hint={p("diameter_hint")}
        onChange={(v) => onWire({ ...wire, diameter_mm: clamp(v, DIAMETERS_MM) })}
      />
      <SliderField
        label={p("length")}
        unit="m"
        value={wire.length_m}
        min={LENGTHS_M[0]}
        max={LENGTHS_M[1]}
        step={0.1}
        digits={1}
        log
        hint={p("length_hint")}
        onChange={(v) => onWire({ ...wire, length_m: clamp(v, LENGTHS_M) })}
      />
      <SliderField
        label={p("wave")}
        unit="m/s"
        value={wire.wave_ms}
        min={WAVES_MS[0]}
        max={WAVES_MS[1]}
        step={1}
        digits={0}
        hint={p("wave_hint")}
        onChange={(v) => onWire({ ...wire, wave_ms: clamp(v, WAVES_MS) })}
      />
    </>
  );
}

/** The tone's figures and the own notes'; those that need vortices only where there are any. */
function WireTiles({ shown }: { shown: WireFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.aeolian.play.${key}`);
  const digits = (hz: number) => (hz < 100 ? 1 : 0);
  const { hz, plain_hz, path_mm, strouhal, note_hz } = shown;
  return (
    <Figures
      tiles={[
        ...(hz === null ? [] : [{ key: "tone", label: p("tone"), value: hz, digits: digits(hz), unit: "Hz" }]),
        ...(note_hz === null
          ? []
          : [{ key: "note", label: p("note"), value: note_hz, digits: digits(note_hz), unit: "Hz" }]),
        { key: "own", label: p("own"), value: shown.own_hz, digits: shown.own_hz < 10 ? 2 : 0, unit: "Hz" },
        ...(shown.off === null ? [] : [{ key: "off", label: p("off"), value: 100 * shown.off, digits: 1, unit: "%" }]),
        ...(path_mm === null ? [] : [{ key: "path", label: p("path"), value: path_mm, digits: 1, unit: "mm" }]),
        ...(plain_hz === null
          ? []
          : [{ key: "plain", label: p("plain"), value: plain_hz, digits: digits(plain_hz), unit: "Hz" }]),
        { key: "onset", label: p("onset"), value: shown.onset_ms, digits: 2, unit: "m/s" },
        { key: "reynolds", label: p("reynolds"), value: shown.reynolds, digits: 0, unit: "" },
        ...(strouhal === null ? [] : [{ key: "strouhal", label: p("strouhal"), value: strouhal, digits: 3, unit: "" }]),
      ]}
    />
  );
}

/** The wires to choose from, each in the wind that blows. */
function WireChoice({ wire, onWire }: { wire: Wire; onWire: (next: Wire) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.aeolian.play.${key}`);
  const kind = KINDS.find((one) =>
    Object.entries(WIRES[one]).every(([key, value]) => wire[key as keyof Wire] === value),
  );
  return (
    <ToggleGroup
      label={p("wires")}
      labelPlacement="above"
      size="sm"
      overflow="wrap"
      value={kind ?? ""}
      onChange={(v: string) => onWire({ ...wire, ...WIRES[v as WireKind] })}
      options={KINDS.map((one) => ({ value: one, label: p(`wire_${one}`) }))}
    />
  );
}

/** The tone aloud, for as long as the switch is on and the ear can hear it. */
function useSinging(on: boolean, shown: WireFigures): boolean {
  const hz = shown.hz ?? 0;
  const heard = hz >= HEARD_HZ[0] && hz <= HEARD_HZ[1];
  const level = shown.meets ? LOUD.met : LOUD.not;
  // A new array each time: the hook sets the level anew after a new pitch has built a new graph.
  return useTones(on && heard, [heard ? hz : HEARD_HZ[0]], [heard ? level : 0]).available;
}

function AeolianPlay({
  wire,
  onWire,
  preview = false,
  paused = false,
}: { wire: Wire; onWire?: (next: Wire) => void } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused });
  const [clock, setClock] = useState(0);
  const [sound, setSound] = useState(false);
  const wind_ms = preview ? previewWind(clock) : wire.wind_ms;
  const now = useMemo(() => ({ ...wire, wind_ms }), [wire, wind_ms]);
  const shown = useMemo(() => figures(now), [now]);
  const available = useSinging(sound && !preview, shown);

  useFrameLoop(running, (dt) => setClock((c) => c + dt));

  // A check case's "Set it up": its wire and its wind.
  useCheckSetting("aeolian", (setting) => {
    if (preview || !onWire) return false;
    onWire(wireFrom(wire, setting));
    return true;
  });

  const p = (key: string) => t(`experiments.aeolian.play.${key}`);
  const scene = <WireView wire={now} shown={shown} phase={BEATS_BEFORE + clock / BEAT_S} />;
  if (preview || !onWire) return scene;

  const noteWind = shown.note_wind_ms;
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={<RunPauseButton running={running} onRunningChange={setRunning} started={clock > 0} />}
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <WireChoice wire={wire} onWire={onWire} />
          <SoundSwitch checked={sound} onChange={setSound} available={available} hint={p("sound_hint")} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <ToneChart wire={wire} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.aeolian.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <WireSliders wire={wire} onWire={onWire} />
          <Button
            size="sm"
            disabled={noteWind === null}
            onClick={() => noteWind !== null && onWire({ ...wire, wind_ms: noteWind })}
          >
            {p("to_note")}
          </Button>
          <p className="text-sm font-medium text-primary" role="status">
            {statusOf(t, wire, shown, locale)}
          </p>
          <WireTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
