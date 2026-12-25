import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { CochleaRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/cochlea";
import { CochleaComputed, CochleaModel, CochleaTrick } from "./cochlea-sections";
import { CochleaView, SpiralView } from "./cochlea-views";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { figures, SEMITONES, TONE_HZ, type CochleaFigures, type Setting } from "./simulate/cochlea";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The preview: one tone from the highest pitch to the lowest and back, once a `loop` of seconds. */
const PREVIEW = { high: 8000, low: 60, loop: 16 } as const;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));
/** A pitch as its slider gives it: whole hertz, tenths below 100. */
const roundHz = (hz: number) => (hz < 100 ? Math.round(10 * hz) / 10 : Math.round(hz));

/** The setting a check case asks for, over the reader's. */
function settingFrom(current: Setting, setting: CheckSetting): Setting {
  return {
    tone_hz: settingNumber(setting, "tone_hz", current.tone_hz),
    semitones: settingNumber(setting, "semitones", current.semitones),
    amplifier: setting.amplifier === undefined ? current.amplifier : setting.amplifier === "on",
  };
}

/**
 * A piano in the ear (`experiments.cochlea`): one or two tones as waves on the
 * inner ear's membrane, each swinging most at a place of its own, from the
 * browser port (`simulate/cochlea.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults. No sound
 * either: the page measures nobody's hearing.
 */
export function CochleaPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.cochlea as CochleaRequest | undefined;
  const [chosen, setChosen] = useState<Setting | null>(null);
  const setting = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="cochlea"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.cochlea.at.ear")}</p>
          <p>{t("experiments.cochlea.at.unrolled")}</p>
        </>
      }
      whatHappens={<CochleaModel />}
      computed={<CochleaComputed />}
      sweetSpot={<CochleaTrick />}
    >
      {defaults.isPending || !setting ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <CochleaPlay setting={setting} onSetting={setChosen} />
      )}
    </ExhibitFrame>
  );
}

/** One tone sliding down the piano and up again, its wave running further in and back, for the overview. */
export function CochleaPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.cochlea as CochleaRequest | undefined;
  return start ? <SlidingTone preview paused={paused} /> : <PreviewPending />;
}

function SlidingTone({ preview, paused }: PreviewMode) {
  const { running } = useRunning({ preview, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((c) => (c + dt) % PREVIEW.loop));
  const share = 1 - Math.abs(1 - (2 * clock) / PREVIEW.loop);
  const hz = Math.round(PREVIEW.high * (PREVIEW.low / PREVIEW.high) ** share);
  const shown = useMemo(() => figures({ tone_hz: hz, semitones: 0, amplifier: true }), [hz]);
  return <CochleaView shown={shown} amplifier running={running} />;
}

/** What the reader is told: where one tone swings most, or whether two share a filter; and what the amplifier did. */
function useStatus(shown: CochleaFigures, amplifier: boolean): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const [first, second] = shown.tones;
  const s = (key: string) =>
    t(`experiments.cochlea.play.status.${key}`, {
      hz: formatNumber(first.hz, first.hz < 100 ? 1 : 0, locale),
      place: formatNumber(first.peak_mm, 1, locale),
      apart: formatNumber(shown.apart_mm, 2, locale),
      filters: formatNumber(shown.filters, 1, locale),
      height: formatNumber(first.height_pct, 0, locale),
    });
  const places = second ? s(shown.filters < 1 ? "near" : "far") : s("one");
  const parts = [places, ...(shown.beyond ? [s("beyond")] : []), ...(amplifier ? [] : [s("off")])];
  // Chinese sets no space between sentences.
  return parts.join(locale.startsWith("zh") ? "" : " ");
}

/** The figures: the first tone's, then what lies between the two. */
function useTiles(shown: CochleaFigures, amplifier: boolean): Tile[] {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.cochlea.play.${key}`);
  const [first, second] = shown.tones;
  const one: Tile[] = [
    { key: "place", label: p("place"), value: first.place_mm, digits: 1, unit: "mm" },
    { key: "key", label: p("key"), value: first.key, digits: 0 },
    { key: "filter_hz", label: p("filter_hz"), value: first.erb_hz, digits: 0, unit: "Hz" },
    { key: "filter_mm", label: p("filter_mm"), value: first.erb_mm, digits: 2, unit: "mm" },
    { key: "periods", label: p("periods"), value: first.periods, digits: 1 },
  ];
  if (!amplifier) one.push({ key: "height", label: p("height"), value: first.height_pct, digits: 0, unit: "%" });
  if (!second) return one;
  return [
    ...one,
    { key: "apart", label: p("apart"), value: shown.apart_mm, digits: 2, unit: "mm" },
    { key: "cells", label: p("cells"), value: shown.cells, digits: shown.cells < 100 ? 1 : 0 },
  ];
}

/** The two pitches, what the page says of them, and the figures. */
function PitchControls({
  setting,
  onSetting,
  shown,
}: {
  setting: Setting;
  onSetting: (next: Setting) => void;
  shown: CochleaFigures;
}) {
  const { t } = useTranslation();
  const status = useStatus(shown, setting.amplifier);
  const tiles = useTiles(shown, setting.amplifier);
  const p = (key: string) => t(`experiments.cochlea.play.${key}`);
  return (
    <>
      <SliderField
        label={p("tone")}
        unit="Hz"
        value={setting.tone_hz}
        min={TONE_HZ[0]}
        max={TONE_HZ[1]}
        step={1}
        digits={setting.tone_hz < 100 ? 1 : 0}
        log
        marks={[100, 1000, 10_000]}
        onChange={(v) => onSetting({ ...setting, tone_hz: roundHz(clamp(v, TONE_HZ)) })}
      />
      <SliderField
        // The unit in the label: beside the number it leaves the field no room for its digits.
        label={`${p("second")} (${p("semitones")})`}
        unit=""
        value={setting.semitones}
        min={SEMITONES[0]}
        max={SEMITONES[1]}
        step={1}
        digits={1}
        marks={[12, 24]}
        hint={p("second_hint")}
        onChange={(v) => onSetting({ ...setting, semitones: clamp(v, SEMITONES) })}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {status}
      </p>
      <Figures tiles={tiles} />
    </>
  );
}

function CochleaPlay({ setting, onSetting }: { setting: Setting; onSetting: (next: Setting) => void }) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({});
  const shown = useMemo(() => figures(setting), [setting]);
  const p = (key: string) => t(`experiments.cochlea.play.${key}`);

  // A check case's "Set it up": its tone, the second one, and the amplifier.
  useCheckSetting("cochlea", (asked) => {
    onSetting(settingFrom(setting, asked));
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} />
          <Button
            size="sm"
            disabled={setting.tone_hz / 2 < TONE_HZ[0]}
            onClick={() => onSetting({ ...setting, tone_hz: setting.tone_hz / 2 })}
          >
            {p("lower")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup<"on" | "off">
            label={p("amplifier")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={setting.amplifier ? "on" : "off"}
            onChange={(value) => onSetting({ ...setting, amplifier: value === "on" })}
            options={(["on", "off"] as const).map((value) => ({ value, label: p(`amplifier_${value}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <CochleaView shown={shown} amplifier={setting.amplifier} running={running} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-sm space-y-2">
            <SpiralView tones={shown.tones} />
            <figcaption className="text-center text-caption text-muted">{p("coil_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <PitchControls setting={setting} onSetting={onSetting} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
