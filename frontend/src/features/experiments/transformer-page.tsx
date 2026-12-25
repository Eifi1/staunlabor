import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber, formatSig } from "@/shared/lib/format";
import type { TransformerRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/transformer";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  battery,
  mains,
  moment,
  type BatteryFigures,
  type MainsFigures,
  type Setup,
  type Source,
} from "./simulate/transformer";
import { SIDE } from "./stage";
import { TransformerComputed, TransformerModel, TransformerTrick } from "./transformer-sections";
import { MOST_TURNS, SceneView, TurnsChart } from "./transformer-views";
import { useExperimentsDefaults } from "./use-experiments";

/** The sliders' ends: the turns, the gap in mm, the lamp's resistance in ohms. */
const LEFT = { lowest: 100, highest: MOST_TURNS } as const;
const RIGHT = { lowest: 10, highest: MOST_TURNS } as const;
const GAP = { lowest: 0, highest: 20 } as const;
const OHMS = { lowest: 10, highest: 10_000 } as const;
/** How many times slower the page runs than the coils do: a swing takes two seconds, a flash about as long. */
const SLOWER = { mains: 100, battery: 10 } as const;
/** The flash is over once about a hundredth of the lamp's highest voltage is left: that many fading times after it.
 *  A tenth would still be 13 V with 100 and 2400 turns, more than the battery has. */
const OVER = Math.log(100);

const clamp = (v: number, { lowest, highest }: { lowest: number; highest: number }) =>
  Math.min(highest, Math.max(lowest, v));
/** Decimals for a quantity over several powers of ten: three figures that count, at most three decimals. */
const decimals = (v: number) => (v > 0 ? Math.min(3, Math.max(0, 2 - Math.floor(Math.log10(v)))) : 0);

/** The coils a check case asks for, over the reader's. */
function setupFrom(setup: Setup, setting: CheckSetting): Setup {
  const n = (key: keyof Setup) => settingNumber(setting, key, setup[key]);
  return { n1: n("n1"), n2: n("n2"), gap_mm: n("gap_mm"), load_ohm: n("load_ohm") };
}

/**
 * Two coils and no wire between (`experiments.transformer`): a small transformer on
 * alternating voltage or on a battery, from the browser port (`simulate/transformer.ts`,
 * held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function TransformerPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.transformer as TransformerRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="transformer"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.transformer.at.coils")}</p>
          <p>{t("experiments.transformer.at.you")}</p>
          <p>{t("experiments.transformer.at.history")}</p>
        </>
      }
      whatHappens={<TransformerModel />}
      computed={<TransformerComputed />}
      sweetSpot={<TransformerTrick setup={start} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <TransformerPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The flux turning through both coils and the lamp alight, for the overview. */
export function TransformerPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.transformer as TransformerRequest | undefined;
  return start ? <TransformerPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** Both coils' turns, the gap in the iron and the lamp. */
function TransformerSliders({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.transformer.play.${key}`);
  return (
    <>
      <SliderField
        label={p("n1")}
        unit=""
        value={setup.n1}
        min={LEFT.lowest}
        max={LEFT.highest}
        log
        step={1}
        digits={0}
        marks={[600]}
        hint={p("n1_hint")}
        onChange={(v) => onSetup({ ...setup, n1: Math.round(clamp(v, LEFT)) })}
      />
      <SliderField
        label={p("n2")}
        unit=""
        value={setup.n2}
        min={RIGHT.lowest}
        max={RIGHT.highest}
        log
        step={1}
        digits={0}
        marks={[60, 600, 1200]}
        hint={p("n2_hint")}
        onChange={(v) => onSetup({ ...setup, n2: Math.round(clamp(v, RIGHT)) })}
      />
      <SliderField
        label={p("gap")}
        unit="mm"
        value={setup.gap_mm}
        min={GAP.lowest}
        max={GAP.highest}
        step={0.1}
        digits={1}
        hint={p("gap_hint")}
        onChange={(v) => onSetup({ ...setup, gap_mm: clamp(v, GAP) })}
      />
      <SliderField
        label={p("load")}
        unit="Ω"
        value={setup.load_ohm}
        min={OHMS.lowest}
        max={OHMS.highest}
        log
        step={1}
        digits={0}
        marks={[100, 1000]}
        hint={p("load_hint")}
        onChange={(v) => onSetup({ ...setup, load_ohm: clamp(v, OHMS) })}
      />
    </>
  );
}

/** What the reader is told: what the lamp gets, or that the battery's flash is under way, or over. */
function useStatus(setup: Setup, source: Source, t: number, steady: MainsFigures, once: BatteryFigures): string {
  const { t: translate } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values: Record<string, string>) =>
    translate(`experiments.transformer.play.status.${key}`, values);
  if (source === "mains") {
    return s("mains", {
      n1: formatNumber(setup.n1, 0, locale),
      n2: formatNumber(setup.n2, 0, locale),
      lamp: formatSig(steady.lamp_v, locale, 3),
      share: formatSig(100 * steady.share, locale, 2),
    });
  }
  if (t < once.flash_s + OVER * once.fade_s) return s("flash", { flash: formatSig(once.flash_v, locale, 3) });
  return s("still", { current: formatSig(once.end_a, locale, 2), heat: formatSig(once.end_w, locale, 2) });
}

/** The figures under the sliders: another set for each source. */
function TransformerTiles({ source, steady, once }: { source: Source; steady: MainsFigures; once: BatteryFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.transformer.play.${key}`);
  const tile = (key: string, value: number, unit: string) => ({
    key,
    label: p(key),
    value,
    digits: decimals(value),
    unit,
  });
  const tiles =
    source === "mains"
      ? [
          tile("lamp_v", steady.lamp_v, "V"),
          tile("promised_v", steady.promised_v, "V"),
          tile("i1", 1000 * steady.i1_a, "mA"),
          tile("i2", 1000 * steady.i2_a, "mA"),
          tile("lamp_w", 1000 * steady.lamp_w, "mW"),
          tile("share", 100 * steady.share, "%"),
          tile("coupling", 100 * steady.coupling, "%"),
          tile("flux", steady.flux_uwb, "µWb"),
        ]
      : [
          tile("flash", once.flash_v, "V"),
          tile("fade", 1000 * once.fade_s, "ms"),
          tile("end_a", once.end_a, "A"),
          tile("end_w", once.end_w, "W"),
          tile("end_flux", once.flux_uwb, "µWb"),
        ];
  return <Figures tiles={tiles} />;
}

function TransformerPlay({ start, preview = false, paused = false }: { start: Setup } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [setup, setSetup] = useState<Setup>(start);
  const [source, setSource] = useState<Source>("mains");
  const [clock, setClock] = useState(0);
  const steady = useMemo(() => mains(setup), [setup]);
  const once = useMemo(() => battery(setup), [setup]);
  const status = useStatus(setup, source, clock, steady, once);

  useFrameLoop(running, (dt) => setClock((was) => was + dt / SLOWER[source]));

  /** Another source or other coils: the battery is switched on anew, the alternating voltage swings on. */
  const change = (next: Setup, from: Source) => {
    setSetup(next);
    setSource(from);
    if (from === "battery" || from !== source) setClock(0);
    if (from === "battery") setRunning(true);
  };

  // A check case's "Set it up": its coils and its source.
  useCheckSetting("transformer", (setting) => {
    if (preview) return false;
    change(setupFrom(setup, setting), setting.source === "battery" ? "battery" : "mains");
    return true;
  });

  const scene = (
    <SceneView setup={setup} source={source} now={moment(setup, source, clock)} steady={steady} t={clock} />
  );
  if (preview) return scene;

  const p = (key: string) => t(`experiments.transformer.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} />
          <RestartButton onClick={() => setClock(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("source")}
            labelPlacement="above"
            size="sm"
            value={source}
            onChange={(v: Source) => change(setup, v)}
            options={[
              { value: "mains", label: p("alternating_long") },
              { value: "battery", label: p("battery_long") },
            ]}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <TurnsChart setup={setup} shown={steady} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.transformer.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <TransformerSliders setup={setup} onSetup={(next) => change(next, source)} />
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <TransformerTiles source={source} steady={steady} once={once} />
        </div>
      </div>
    </WidgetCard>
  );
}
