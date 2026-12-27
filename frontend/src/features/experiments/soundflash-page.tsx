import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { SoundflashRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/soundflash";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import { BLUR_MAX, BLUR_MIN, figures, type SoundflashFigures, type Trial } from "./simulate/soundflash";
import { SoundflashRun, kindKey } from "./soundflash-run";
import { SoundflashComputed, SoundflashModel, SoundflashTrick } from "./soundflash-sections";
import { BellsView, StageView } from "./soundflash-views";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The preview: 60 ms of the showing in a second, from 60 ms before the flash to 180 after it, the disc lit for a
 *  second of it: one flash in four seconds. */
const PREVIEW = { ms_per_s: 60, before: 60, whole: 240, lit: 60 } as const;

/** The sliders: their ends within the engine's, and the study's means marked. */
const SLIDERS = [
  { key: "eye", min: BLUR_MIN, max: BLUR_MAX, marks: [0.63] },
  { key: "ear", min: BLUR_MIN, max: BLUR_MAX, marks: [0.33] },
  { key: "common", min: 0, max: 1, marks: [0.62] },
] as const;

/**
 * One flash, two beeps (`experiments.soundflash`): the reader counts flashes while beeps sound, and a model of an eye
 * and an ear that share one judge, from the browser port (`simulate/soundflash.ts`, held to the engine by
 * `simulate.test.ts`), says why he may see one too many. No route: the model's start comes with the defaults; the
 * reader's answers stay on the page.
 */
export function SoundflashPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.soundflash as SoundflashRequest | undefined) ?? null;
  const [chosen, setTrial] = useState<Trial | null>(null);
  const trial = chosen ?? start;
  const change = (next: Partial<Trial>) => trial && setTrial({ ...trial, ...next });
  return (
    <ExhibitFrame
      exhibit="soundflash"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.soundflash.at.look")}</p>
          <p>{t("experiments.soundflash.at.do")}</p>
          <p>{t("experiments.soundflash.at.private")}</p>
        </>
      }
      whatHappens={<SoundflashModel />}
      computed={<SoundflashComputed />}
      sweetSpot={trial && <SoundflashTrick trial={trial} />}
    >
      {defaults.isPending || !trial ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <SoundflashRun trial={trial} onTrial={change} />
          <ModelCard trial={trial} onTrial={change} />
        </>
      )}
    </ExhibitFrame>
  );
}

/** One flash and its two beeps in slow motion, for the overview. */
export function SoundflashPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.soundflash as SoundflashRequest | undefined;
  return start ? <PreviewShow trial={start} paused={paused} /> : <PreviewPending />;
}

function PreviewShow({ trial, paused }: { trial: Trial; paused: boolean }) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((c) => c + dt));
  const at = ((clock * PREVIEW.ms_per_s + PREVIEW.before) % PREVIEW.whole) - PREVIEW.before;
  return <StageView lit={at >= 0 && at < PREVIEW.lit} shown={trial} at_ms={Math.max(-15, at)} />;
}

/** What the reader is told of the model: how often it sees two flashes, with the sound and without. */
function useModelStatus(trial: Trial, shown: SoundflashFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (share: number) => formatNumber(100 * share, 0, locale);
  return t(`experiments.soundflash.play.status.${trial.beeps > 0 ? "sound" : "silent"}`, {
    kind: t(`experiments.soundflash.kinds.${kindKey(trial)}`),
    two: n(shown.two),
    alone: n(shown.alone),
  });
}

/** The model: how blurred eye and ear count, and how much they are taken to belong together. */
function ModelCard({ trial, onTrial }: { trial: Trial; onTrial: (next: Partial<Trial>) => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, values?: Record<string, string>) => t(`experiments.soundflash.play.${key}`, values);
  const shown = useMemo(() => figures(trial), [trial]);
  const status = useModelStatus(trial, shown);
  const percent = { digits: 0, unit: "%" };

  // A check case's "Set it up": the kind and the model's three settings.
  useCheckSetting("soundflash", (setting) => {
    onTrial({
      flashes: settingNumber(setting, "flashes", trial.flashes),
      beeps: settingNumber(setting, "beeps", trial.beeps),
      delay_ms: settingNumber(setting, "delay_ms", trial.delay_ms),
      eye: settingNumber(setting, "eye", trial.eye),
      ear: settingNumber(setting, "ear", trial.ear),
      common: settingNumber(setting, "common", trial.common),
    });
    return true;
  });

  return (
    <WidgetCard title={p("title")} hint={p("hint")}>
      <div className={`${SIDE.grid} ${SIDE.own} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            <BellsView trial={trial} fused={shown.fused} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" data-testid="model-status">
            {status}
          </p>
          {SLIDERS.map(({ key, min, max, marks }) => (
            <SliderField
              key={key}
              label={p(key)}
              unit=""
              value={trial[key]}
              min={min}
              max={max}
              step={0.01}
              digits={2}
              marks={marks}
              disabled={key !== "eye" && trial.beeps === 0}
              hint={p(`${key}_hint`)}
              onChange={(v) => onTrial({ [key]: Math.min(max, Math.max(min, v)) })}
            />
          ))}
          <Figures
            tiles={[
              { key: "two", label: p("two_tile"), value: 100 * shown.two, ...percent },
              { key: "alone", label: p("alone_tile"), value: 100 * shown.alone, ...percent },
              {
                key: "one_event",
                label: p("one_event_tile"),
                value: shown.one_event === null ? null : 100 * shown.one_event,
                ...percent,
              },
              {
                key: "ear_weight",
                label: p("ear_weight_tile"),
                value: 100 * shown.ear_weight,
                ...percent,
                note: p("ear_weight_note", { eye: formatNumber(100 * shown.eye_weight, 0, locale) }),
              },
            ]}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
