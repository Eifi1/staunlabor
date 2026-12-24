import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { ChoiceRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { ChoiceRun } from "./choice-run";
import { ChoiceComputed, ChoiceModel, ChoiceTrick } from "./choice-sections";
import { ModelView, RunView } from "./choice-views";
import { CHECKS } from "./checks/choice";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  MEASURED_LAMPS,
  REPEATS,
  compare,
  figures,
  session,
  take,
  type Chooser,
  type ChoiceFigures,
} from "./simulate/choice";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The sliders' ends, within the engine's. */
const LEAN_PCT = { lowest: 0, highest: 100 } as const;
const START_MS = { lowest: 100, highest: 600 } as const;
const BIT_MS = { lowest: 0, highest: 200 } as const;
/** The preview: the model's run from this seed, a lamp every so many seconds, lit for the second half of
 *  them, from this lamp on, and a rest at the end with the line, in lamps. */
const PREVIEW = { seed: 2217, lamp_s: 0.8, from: 28, rest: 6 } as const;

const clamp = (v: number, { lowest, highest }: { lowest: number; highest: number }) =>
  Math.min(highest, Math.max(lowest, v));

/**
 * More keys, more thinking time (`experiments.choice`): the visitor presses the key of the lamp that lights,
 * among one, two, four and eight, and sees his times rise by about as much with every doubling; a
 * model says what that has to do with information, from the browser port (`simulate/choice.ts`, held to the
 * engine by `simulate.test.ts`). No route: the model's start comes with the defaults; the visitor's
 * times stay on the page.
 */
export function ChoicePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.choice as ChoiceRequest | undefined) ?? null;
  const [chosen, setChooser] = useState<Chooser | null>(null);
  const chooser = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="choice"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.choice.at.lamps")}</p>
          <p>{t("experiments.choice.at.do")}</p>
          <p>{t("experiments.choice.at.private")}</p>
        </>
      }
      whatHappens={<ChoiceModel />}
      computed={<ChoiceComputed />}
      sweetSpot={<ChoiceTrick />}
    >
      {defaults.isPending || !chooser ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <ChoiceRun chooser={chooser} />
          <ModelCard chooser={chooser} onChooser={setChooser} />
        </>
      )}
    </ExhibitFrame>
  );
}

/** The model's visitor at the lamps, his times filling the chart, then their line, for the overview. */
export function ChoicePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.choice as ChoiceRequest | undefined;
  return start ? <PreviewRun chooser={start} paused={paused} /> : <PreviewPending />;
}

function PreviewRun({ chooser, paused }: { chooser: Chooser; paused: boolean }) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState<number>(PREVIEW.from * PREVIEW.lamp_s);
  useFrameLoop(running, (dt) => setClock((c) => c + dt));
  const repeats = REPEATS[0];
  const trials = useMemo(() => session(PREVIEW.seed, repeats).filter((trial) => trial.counts), [repeats]);
  const answers = useMemo(() => take(chooser, PREVIEW.seed, repeats), [chooser, repeats]);
  const found = useMemo(() => compare(answers, PREVIEW.seed), [answers]);
  const beat = clock / PREVIEW.lamp_s;
  const at = Math.floor(beat) % (trials.length + PREVIEW.rest);
  const over = at >= trials.length;
  const { lamps, lamp } = trials[Math.min(at, trials.length - 1)];
  return (
    <RunView
      panel={{ lamps: over ? 8 : lamps, lit: over ? 2 : beat % 1 < 0.5 ? null : lamp, digits: true }}
      answers={answers.slice(0, at)}
      found={over ? found : null}
      progress={null}
    />
  );
}

/** What the reader is told of the model: the time, and what a favourite among the lamps saves. */
function useModelStatus(chooser: Chooser, shown: ChoiceFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.choice.play.status.${key}`, values);
  const n = (value: number, digits = 0) => formatNumber(value, digits, locale);
  if (chooser.lamps === 1 || chooser.lean === 1) return s("nothing", { ms: n(shown.time_ms) });
  if (chooser.bit_ms === 0) return s("free", { ms: n(shown.time_ms) });
  const lamps = String(chooser.lamps);
  if (chooser.lean === 0) return s("equal", { n: lamps, bits: n(shown.bits), ms: n(shown.time_ms) });
  return s("uneven", {
    share: n(100 * shown.favourite, 1),
    bits: n(shown.bits, 2),
    all: n(shown.equal_bits),
    ms: n(shown.time_ms),
    before: n(shown.equal_ms),
  });
}

/** The lamps, how far one is preferred, the line, and the model's figures. */
function ModelControls({
  chooser,
  shown,
  onChooser,
}: {
  chooser: Chooser;
  shown: ChoiceFigures;
  onChooser: (next: Chooser) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, values?: Record<string, string>) => t(`experiments.choice.play.${key}`, values);
  return (
    <>
      <p className="text-sm font-medium text-primary" role="status">
        {useModelStatus(chooser, shown)}
      </p>
      <ToggleGroup
        label={p("lamps")}
        labelPlacement="above"
        size="sm"
        value={String(chooser.lamps)}
        onChange={(v: string) => onChooser({ ...chooser, lamps: Number(v) })}
        options={MEASURED_LAMPS.map((n) => ({ value: String(n), label: String(n) }))}
      />
      <SliderField
        label={p("lean")}
        unit="%"
        value={chooser.lean * 100}
        min={LEAN_PCT.lowest}
        max={LEAN_PCT.highest}
        step={1}
        digits={0}
        hint={p("lean_hint")}
        onChange={(v) => onChooser({ ...chooser, lean: clamp(v, LEAN_PCT) / 100 })}
      />
      <SliderField
        label={p("start")}
        unit="ms"
        value={chooser.start_ms}
        min={START_MS.lowest}
        max={START_MS.highest}
        step={1}
        digits={0}
        marks={[300]}
        hint={p("start_hint")}
        onChange={(v) => onChooser({ ...chooser, start_ms: clamp(v, START_MS) })}
      />
      <SliderField
        label={p("bit")}
        unit="ms"
        value={chooser.bit_ms}
        min={BIT_MS.lowest}
        max={BIT_MS.highest}
        step={1}
        digits={0}
        marks={[31]}
        hint={p("bit_hint")}
        onChange={(v) => onChooser({ ...chooser, bit_ms: clamp(v, BIT_MS) })}
      />
      <Figures
        tiles={[
          {
            key: "time",
            label: p("time_tile"),
            value: shown.time_ms,
            digits: 0,
            unit: "ms",
            note: p("time_note", { ms: formatNumber(shown.equal_ms, 0, locale) }),
          },
          {
            key: "bits",
            label: p("bits_tile"),
            value: shown.bits,
            digits: 2,
            unit: "bit",
            note: p("bits_note", { bits: formatNumber(shown.equal_bits, 0, locale) }),
          },
          { key: "favourite", label: p("favourite_tile"), value: 100 * shown.favourite, digits: 1, unit: "%" },
        ]}
      />
    </>
  );
}

/** The model: how often each lamp lights, and the time that goes with it. */
function ModelCard({ chooser, onChooser }: { chooser: Chooser; onChooser: (next: Chooser) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.choice.play.${key}`);
  const shown = useMemo(() => figures(chooser), [chooser]);

  // A check case's "Set it up": the model's four settings.
  useCheckSetting("choice", (setting) => {
    onChooser({
      lamps: settingNumber(setting, "lamps", chooser.lamps),
      lean: settingNumber(setting, "lean", chooser.lean),
      start_ms: settingNumber(setting, "start_ms", chooser.start_ms),
      bit_ms: settingNumber(setting, "bit_ms", chooser.bit_ms),
    });
    return true;
  });

  return (
    <WidgetCard title={p("title")} hint={p("hint")}>
      <div className={`${SIDE.grid} ${SIDE.own} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            <ModelView chooser={chooser} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <ModelControls chooser={chooser} shown={shown} onChooser={onChooser} />
        </div>
      </div>
    </WidgetCard>
  );
}
