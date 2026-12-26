import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { FretsRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/frets";
import { ExhibitFrame } from "./exhibit-frame";
import { FretsComputed, FretsModel, FretsTrick } from "./frets-sections";
import { MissesView, NeckView } from "./frets-views";
import { useRunning } from "./play";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import { ACTION_MM, FRETS, RULES, SCALE_MM, SETBACK_MM, figures, type Setup } from "./simulate/frets";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

const STRING_KEYS = ["1", "2", "3", "4", "5", "6"] as const;
/** A note within so many cents of the wanted one is called right. */
const RIGHT_CT = 1;
/** In the preview the finger goes up one fret every so many seconds. */
const PREVIEW_S = 0.65;

const clamp = (v: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, v));
/** The saddle's shift as its slider takes it, in tenths of a millimetre. */
const tenths = (mm: number) => Math.round(mm * 10) / 10;

/**
 * The frets move closer (`experiments.frets`): a guitar's neck with its frets laid by the twelfth root of two, by the old rule
 * of 18 or evenly, a finger on one of them, and how far every note misses once the string is pressed; from the browser port
 * (`simulate/frets.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function FretsPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.frets as FretsRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="frets"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.frets.at.neck")}</p>
          <p>{t("experiments.frets.at.guess")}</p>
        </>
      }
      whatHappens={<FretsModel />}
      computed={<FretsComputed />}
      sweetSpot={start && <FretsTrick scale={start.scale_mm} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <NeckCard start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The neck for the overview, the finger going up fret by fret. */
export function FretsPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.frets as FretsRequest | undefined;
  return start ? <PreviewNeck start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewNeck({ start, paused }: { start: Setup; paused: boolean }) {
  const { running } = useRunning({ preview: true, paused });
  const [seconds, setSeconds] = useState(0);
  useFrameLoop(running, (dt) => setSeconds((s) => (s + dt) % (PREVIEW_S * FRETS)));
  return <NeckView setup={{ ...start, fret: 1 + Math.min(FRETS - 1, Math.floor(seconds / PREVIEW_S)) }} />;
}

/** What the reader is told of the pressed note. */
function useStatus(setup: Setup): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const { miss, wanted_hz } = figures(setup);
  const key = Math.abs(miss) < RIGHT_CT ? "right" : miss > 0 ? "sharp" : "flat";
  const says = t(`experiments.frets.play.status.${key}`, {
    fret: String(setup.fret),
    hz: formatNumber(wanted_hz, 1, locale),
    cents: formatNumber(Math.abs(miss), 1, locale),
  });
  return setup.rule === "even" ? `${says} ${t("experiments.frets.play.status.even")}` : says;
}

/** The rule, the finger, the string and the saddle, and what follows for the pressed note. */
function Controls({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.frets.play.${key}`);
  const shown = figures(setup);
  const cured = clamp(tenths(shown.needed_mm), SETBACK_MM);
  return (
    <>
      <p className="text-sm font-medium text-primary" role="status" data-testid="note-says">
        {useStatus(setup)}
      </p>
      <SliderField
        label={p("fret")}
        unit=""
        value={setup.fret}
        min={1}
        max={FRETS}
        step={1}
        digits={0}
        marks={[12]}
        onChange={(v) => onSetup({ ...setup, fret: Math.round(clamp(v, [1, FRETS])) })}
      />
      <SliderField
        label={p("setback")}
        unit="mm"
        value={setup.setback_mm}
        min={SETBACK_MM[0]}
        max={SETBACK_MM[1]}
        step={0.1}
        digits={1}
        marks={[0]}
        hint={p("setback_hint")}
        onChange={(v) => onSetup({ ...setup, setback_mm: clamp(v, SETBACK_MM) })}
      />
      <Button
        size="sm"
        variant="secondary"
        disabled={setup.setback_mm === cured}
        onClick={() => onSetup({ ...setup, setback_mm: cured })}
      >
        {p("cure")}
      </Button>
      <ToggleGroup
        label={p("string")}
        labelPlacement="above"
        size="sm"
        value={String(setup.string)}
        onChange={(v: string) => onSetup({ ...setup, string: Number(v) })}
        options={STRING_KEYS.map((key) => ({ value: key, label: key }))}
      />
      <SliderField
        label={p("action")}
        unit="mm"
        value={setup.action_mm}
        min={ACTION_MM[0]}
        max={ACTION_MM[1]}
        step={0.1}
        digits={1}
        hint={p("action_hint")}
        onChange={(v) => onSetup({ ...setup, action_mm: clamp(v, ACTION_MM) })}
      />
      <SliderField
        label={p("scale")}
        unit="mm"
        value={setup.scale_mm}
        min={SCALE_MM[0]}
        max={SCALE_MM[1]}
        step={1}
        digits={0}
        marks={[648]}
        hint={p("scale_hint")}
        onChange={(v) => onSetup({ ...setup, scale_mm: clamp(v, SCALE_MM) })}
      />
      <Figures
        tiles={[
          { key: "gap", label: p("gap_tile"), value: shown.gap_mm, digits: 1, unit: "mm" },
          { key: "left", label: p("left_tile"), value: shown.left_mm, digits: 1, unit: "mm" },
          { key: "part", label: p("part_tile"), value: shown.part, digits: 2, unit: "" },
          { key: "length", label: p("length_tile"), value: shown.by_length, digits: 1, unit: "ct" },
          { key: "stretch", label: p("stretch_tile"), value: shown.by_stretch, digits: 1, unit: "ct" },
          { key: "stiffness", label: p("stiffness_tile"), value: shown.by_stiffness, digits: 1, unit: "ct" },
        ]}
      />
    </>
  );
}

function NeckCard({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.frets.play.${key}`);
  const [setup, setSetup] = useState<Setup>(start);

  // A check case's "Set it up": the neck, the string and the fret.
  useCheckSetting("frets", (setting) => {
    const n = (key: Exclude<keyof Setup, "rule">) => settingNumber(setting, key, setup[key]);
    setSetup({
      rule: RULES.find((rule) => rule === setting.rule) ?? setup.rule,
      scale_mm: n("scale_mm"),
      string: n("string"),
      action_mm: n("action_mm"),
      setback_mm: n("setback_mm"),
      fret: n("fret"),
    });
    return true;
  });

  return (
    <WidgetCard title={p("title")} hint={p("hint")}>
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("rule")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={setup.rule}
            onChange={(v: string) => setSetup({ ...setup, rule: RULES.find((rule) => rule === v) ?? setup.rule })}
            options={RULES.map((rule) => ({ value: rule, label: p(`rules.${rule}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            <NeckView setup={setup} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-1">
            <MissesView setup={setup} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.frets.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <Controls setup={setup} onSetup={setSetup} />
        </div>
      </div>
    </WidgetCard>
  );
}
