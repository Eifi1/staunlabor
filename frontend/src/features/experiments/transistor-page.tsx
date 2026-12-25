import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { TransistorRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/transistor";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  LOAD_OHM,
  MOST_GATE_V,
  PAIR_V,
  SUPPLY_V,
  THRESHOLD_V,
  figures,
  pair,
  type Kind,
  type PairFigures,
  type Setup,
  type TransistorFigures,
} from "./simulate/transistor";
import { SIDE } from "./stage";
import { TransistorComputed, TransistorModel, TransistorTrick } from "./transistor-sections";
import { CurveChart, LoadChart, PairView, SceneView } from "./transistor-views";
import { useExperimentsDefaults } from "./use-experiments";

/** The current whose electrons cross the drawing at full pace; weaker ones slower, by the root. */
const FULL_A = 0.1;
const PACE = 0.45;
/** The preview's gate rises and falls between these, V, once in so many seconds. */
const PREVIEW = { low: 1.8, high: 3.6, loop: 8 } as const;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  return {
    kind: setting.kind === "one" || setting.kind === "pair" ? setting.kind : current.kind,
    gate_v: settingNumber(setting, "gate_v", current.gate_v),
    supply_v: settingNumber(setting, "supply_v", current.supply_v),
    load_ohm: settingNumber(setting, "load_ohm", current.load_ohm),
  };
}

/**
 * A tap for the current (`experiments.transistor`): a field-effect transistor cut open with a lamp
 * in its circuit, and two of them on one input, from the browser port (`simulate/transistor.ts`,
 * held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function TransistorPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.transistor as TransistorRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="transistor"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.transistor.at.cut")}</p>
          <p>{t("experiments.transistor.at.tap")}</p>
          <p>{t("experiments.transistor.at.pair")}</p>
        </>
      }
      whatHappens={<TransistorModel />}
      computed={<TransistorComputed />}
      sweetSpot={<TransistorTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <TransistorPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The gate's voltage rising and falling, the channel and the lamp with it, for the overview. */
export function TransistorPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.transistor as TransistorRequest | undefined;
  return start ? <TransistorPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

type Say = (key: string, o?: Record<string, string>) => string;

/** A current in mA to a tenth; one that would be written as naught though it flows is "under 0.1". */
function milliamperes(s: Say, amperes: number, locale: string) {
  const ma = 1000 * amperes;
  if (ma > 0 && ma < 0.05) return s("under", { ma: formatNumber(0.1, 1, locale) });
  return formatNumber(ma, 1, locale);
}

/** What the reader is told of the one with the lamp: shut, partly open or open. */
function oneStatus(s: Say, setup: Setup, shown: TransistorFigures, locale: string) {
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  return s(shown.region, {
    gate: n(setup.gate_v, 2),
    ma: milliamperes(s, shown.current_a, locale),
    v: n(shown.drain_v, 2),
  });
}

/** What the reader is told of the pair: which of the two is open, and at the half that it tips. */
function pairStatus(s: Say, input: number, shown: PairFigures, locale: string) {
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  return s(input === PAIR_V / 2 ? "half" : shown.region, {
    gate: n(input, 2),
    ma: milliamperes(s, shown.through_a, locale),
    v: n(shown.out_v, 2),
  });
}

/** The sliders of the one with the lamp, what is seen and its figures. */
function OneControls({
  setup,
  shown,
  onSetup,
}: {
  setup: Setup;
  shown: TransistorFigures;
  onSetup: (next: Partial<Setup>) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.transistor.play.${key}`, o);
  return (
    <>
      <GateSlider kind="one" value={setup.gate_v} onChange={(gate_v) => onSetup({ gate_v })} />
      <SliderField
        label={p("supply")}
        unit="V"
        value={setup.supply_v}
        min={SUPPLY_V[0]}
        max={SUPPLY_V[1]}
        step={0.1}
        digits={1}
        hint={p("supply_hint")}
        onChange={(v) => onSetup({ supply_v: clamp(v, SUPPLY_V) })}
      />
      <SliderField
        label={p("load")}
        unit="Ω"
        value={setup.load_ohm}
        min={LOAD_OHM[0]}
        max={LOAD_OHM[1]}
        step={10}
        digits={0}
        hint={p("load_hint")}
        onChange={(v) => onSetup({ load_ohm: clamp(v, LOAD_OHM) })}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {oneStatus((key, o) => p(`status.${key}`, o), setup, shown, locale)}
      </p>
      <Figures
        tiles={[
          { key: "current", label: p("current"), value: 1000 * shown.current_a, digits: 1, unit: "mA" },
          { key: "drain", label: p("drain"), value: shown.drain_v, digits: 2, unit: "V" },
          { key: "tap", label: p("tap_heat"), value: 1000 * shown.tap_w, digits: 0, unit: "mW" },
          { key: "lamp", label: p("lamp_heat"), value: 1000 * shown.lamp_w, digits: 0, unit: "mW" },
          { key: "gain", label: p("gain"), value: shown.gain, digits: 1, note: p("gain_note") },
          {
            key: "left",
            label: p("left"),
            value: shown.left === null ? null : 100 * shown.left,
            digits: 3,
            unit: "%",
            note: p(shown.left === null ? "left_open" : "left_note"),
          },
        ]}
      />
    </>
  );
}

/** The gate's voltage, or the pair's input: one slider, two names. */
function GateSlider({ kind, value, onChange }: { kind: Kind; value: number; onChange: (v: number) => void }) {
  const { t } = useTranslation();
  const key = kind === "one" ? "gate" : "input";
  return (
    <SliderField
      label={t(`experiments.transistor.play.${key}`)}
      unit="V"
      value={value}
      min={0}
      max={MOST_GATE_V}
      step={0.01}
      digits={2}
      marks={kind === "one" ? [THRESHOLD_V] : [THRESHOLD_V, PAIR_V / 2, PAIR_V - THRESHOLD_V]}
      hint={t(`experiments.transistor.play.${key}_hint`)}
      onChange={(v) => onChange(clamp(v, [0, MOST_GATE_V]))}
    />
  );
}

/** The pair's input, what is seen and its figures. */
function PairControls({
  input,
  shown,
  onSetup,
}: {
  input: number;
  shown: PairFigures;
  onSetup: (next: Partial<Setup>) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.transistor.play.${key}`, o);
  return (
    <>
      <GateSlider kind="pair" value={input} onChange={(gate_v) => onSetup({ gate_v })} />
      <p className="text-sm font-medium text-primary" role="status">
        {pairStatus((key, o) => p(`status.${key}`, o), input, shown, locale)}
      </p>
      <Figures
        tiles={[
          { key: "out", label: p("out"), value: shown.out_v, digits: 2, unit: "V" },
          { key: "through", label: p("through"), value: 1000 * shown.through_a, digits: 1, unit: "mA" },
          {
            key: "energy",
            label: p("energy"),
            value: 1e9 * shown.energy_j,
            digits: 1,
            unit: "nJ",
            note: p("energy_note"),
          },
        ]}
      />
    </>
  );
}

function TransistorPlay({ start, preview = false, paused = false }: { start: Setup } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused });
  const [chosen, setChosen] = useState<Setup>(start);
  /** Seconds of the preview, and how far the electrons have drifted, in channels. */
  const [clock, setClock] = useState(0);
  const [drift, setDrift] = useState(0);
  const swell = (1 - Math.cos((2 * Math.PI * clock) / PREVIEW.loop)) / 2;
  const setup = preview ? { ...chosen, gate_v: PREVIEW.low + (PREVIEW.high - PREVIEW.low) * swell } : chosen;
  const shown = figures(setup);
  const input = Math.min(setup.gate_v, PAIR_V);
  const both = pair(input);
  const one = setup.kind === "one";

  useFrameLoop(running && one, (dt) => {
    if (preview) setClock((c) => c + dt);
    setDrift((d) => (d + dt * PACE * Math.sqrt(shown.current_a / FULL_A)) % 1);
  });

  const change = (next: Partial<Setup>) => setChosen((now) => ({ ...now, ...next }));

  // A check case's "Set it up": one or the pair, its gate, supply and lamp.
  useCheckSetting("transistor", (setting) => {
    if (preview) return false;
    setChosen(setupFrom(chosen, setting));
    return true;
  });

  const scene = one ? <SceneView setup={setup} shown={shown} clock={drift} /> : <PairView input={input} shown={both} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.transistor.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          {one && <RunPauseButton running={running} onRunningChange={setRunning} />}
          <Button variant="secondary" size="sm" aria-label={p("shut")} onClick={() => change({ gate_v: 0 })}>
            {formatNumber(0, 0, locale)} V
          </Button>
          <Button variant="secondary" size="sm" aria-label={p("full")} onClick={() => change({ gate_v: MOST_GATE_V })}>
            {formatNumber(MOST_GATE_V, 0, locale)} V
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("kind")}
            labelPlacement="above"
            size="sm"
            value={setup.kind}
            onChange={(kind: Kind) => change({ kind })}
            options={[
              { value: "one", label: p("kinds.one") },
              { value: "pair", label: p("kinds.pair") },
            ]}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">
              {p(one ? "caption_one" : "caption_pair")}
            </figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            {one ? <LoadChart setup={setup} shown={shown} /> : <CurveChart input={input} shown={both} />}
            <figcaption className="text-center text-caption text-muted">
              {t(`experiments.transistor.${one ? "chart" : "curve"}.caption`)}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          {one ? (
            <OneControls setup={setup} shown={shown} onSetup={change} />
          ) : (
            <PairControls input={input} shown={both} onSetup={change} />
          )}
        </div>
      </div>
    </WidgetCard>
  );
}
