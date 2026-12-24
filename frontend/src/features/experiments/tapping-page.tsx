import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Shuffle } from "lucide-react";
import { useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { TappingRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/tapping";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { IconAction } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import { ALONE, WITH_CLICK, figures, read, taps, type Tapper, type TappingFigures } from "./simulate/tapping";
import { SIDE } from "./stage";
import { TappingRun } from "./tapping-run";
import { TappingComputed, TappingModel, TappingTrick } from "./tapping-sections";
import { ModelView, RunView } from "./tapping-views";
import { useExperimentsDefaults } from "./use-experiments";

/** The model's first run: this seed's, which strays far enough to be seen. */
const FIRST_SEED = 1;
/** The preview: the model's taps from this beat on, and a rest at the end, in beats; the lamp's flash, as a share. */
const PREVIEW = { from: 30, rest: 6, flash: 0.15 } as const;

/** The sliders: their ends within the engine's, their steps, and a value worth finding. */
const SLIDERS = [
  { key: "beat_ms", unit: "ms", min: 400, max: 1500, step: 10, digits: 0, marks: [700] },
  { key: "clock_pct", unit: "%", min: 0, max: 10, step: 0.02, digits: 2, marks: [3.52, 4.86] },
  { key: "hand_ms", unit: "ms", min: 0, max: 20, step: 0.5, digits: 1, marks: undefined },
  { key: "catch", unit: "", min: 0.1, max: 1, step: 0.05, digits: 2, marks: [0.5] },
  { key: "tempo_pct", unit: "%", min: -8, max: 8, step: 0.05, digits: 2, marks: [-3.55, 0] },
] as const;

/**
 * The beat in the head (`experiments.tapping`): the visitor taps along with a metronome, it falls silent, and he taps
 * on; a model of a clock and a hand, from the browser port (`simulate/tapping.ts`, held to the engine by
 * `simulate.test.ts`), says why he strays. No route: the model's start comes with the defaults; the visitor's
 * taps stay on the page.
 */
export function TappingPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.tapping as TappingRequest | undefined) ?? null;
  const [chosen, setTapper] = useState<Tapper | null>(null);
  const tapper = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="tapping"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.tapping.at.click")}</p>
          <p>{t("experiments.tapping.at.do")}</p>
          <p>{t("experiments.tapping.at.private")}</p>
        </>
      }
      whatHappens={<TappingModel />}
      computed={<TappingComputed />}
      sweetSpot={start && <TappingTrick tapper={start} />}
    >
      {defaults.isPending || !tapper ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <TappingRun tapper={tapper} />
          <ModelCard tapper={tapper} onTapper={setTapper} />
        </>
      )}
    </ExhibitFrame>
  );
}

/** The model tapping along and then on alone, for the overview. */
export function TappingPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.tapping as TappingRequest | undefined;
  return start ? <PreviewRun tapper={start} paused={paused} /> : <PreviewPending />;
}

function PreviewRun({ tapper, paused }: { tapper: Tapper; paused: boolean }) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState((PREVIEW.from * tapper.beat_ms) / 1000);
  useFrameLoop(running, (dt) => setClock((c) => c + dt));
  const { places } = useMemo(() => read(tapper.beat_ms, taps(tapper, FIRST_SEED)), [tapper]);
  const beat = ((1000 * clock) / tapper.beat_ms) % (WITH_CLICK + ALONE + PREVIEW.rest);
  return (
    <RunView
      lit={beat < WITH_CLICK && beat % 1 < PREVIEW.flash}
      progress=""
      tapper={tapper}
      places={places.filter((place) => place.beat <= beat)}
    />
  );
}

/** What the reader is told of the model: how far off it is with the click and without. */
function useModelStatus(tapper: Tapper, shown: TappingFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.tapping.play.status.${key}`, values);
  const n = (value: number) => formatNumber(value, 0, locale);
  const values = {
    together: n(shown.together_ms),
    alone: n(shown.alone_ms),
    share: n((100 * shown.alone_ms) / tapper.beat_ms),
    lost: n(Math.abs(shown.lost_ms)),
    beats: String(ALONE),
  };
  if (tapper.tempo_pct !== 0) return s(tapper.tempo_pct < 0 ? "fast" : "slow", values);
  return s(shown.alone_ms === 0 ? "exact" : "kept", values);
}

/** The model's five settings and its figures. */
function ModelControls({
  tapper,
  shown,
  onTapper,
}: {
  tapper: Tapper;
  shown: TappingFigures;
  onTapper: (next: Tapper) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.tapping.play.${key}`);
  const ms = { digits: 0, unit: "ms" };
  return (
    <>
      <p className="text-sm font-medium text-primary" role="status">
        {useModelStatus(tapper, shown)}
      </p>
      {SLIDERS.map(({ key, marks, ...slider }) => (
        <SliderField
          key={key}
          {...slider}
          label={p(key)}
          hint={p(`${key}_hint`)}
          value={tapper[key]}
          marks={marks}
          onChange={(v) => onTapper({ ...tapper, [key]: Math.min(slider.max, Math.max(slider.min, v)) })}
        />
      ))}
      <Figures
        tiles={[
          { key: "clock", label: p("clock_tile"), value: shown.clock_ms, ...ms },
          { key: "interval", label: p("interval_tile"), value: shown.interval_ms, ...ms },
          { key: "pace", label: p("pace_tile"), value: shown.pace_ms, ...ms },
          { key: "related", label: p("related_tile"), value: shown.related, digits: 2, note: p("related_note") },
        ]}
      />
    </>
  );
}

/** The model: one drawn run of it, and where its runs lie. */
function ModelCard({ tapper, onTapper }: { tapper: Tapper; onTapper: (next: Tapper) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.tapping.play.${key}`);
  const [seed, setSeed] = useState(FIRST_SEED);
  const shown = useMemo(() => figures(tapper), [tapper]);
  const places = useMemo(() => read(tapper.beat_ms, taps(tapper, seed)).places, [tapper, seed]);

  // A check case's "Set it up": the model's five settings.
  useCheckSetting("tapping", (setting) => {
    onTapper({
      beat_ms: settingNumber(setting, "beat_ms", tapper.beat_ms),
      clock_pct: settingNumber(setting, "clock_pct", tapper.clock_pct),
      hand_ms: settingNumber(setting, "hand_ms", tapper.hand_ms),
      catch: settingNumber(setting, "catch", tapper.catch),
      tempo_pct: settingNumber(setting, "tempo_pct", tapper.tempo_pct),
    });
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <IconAction icon={Shuffle} label={p("again")} variant="secondary" onClick={() => setSeed((s) => s + 1)} />
      }
    >
      <div className={`${SIDE.grid} ${SIDE.own} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            <ModelView tapper={tapper} places={places} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <ModelControls tapper={tapper} shown={shown} onTapper={onTapper} />
        </div>
      </div>
    </WidgetCard>
  );
}
