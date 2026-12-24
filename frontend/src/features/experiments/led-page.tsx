import { useState } from "react";
import { useTranslation } from "react-i18next";
import { RotateCcw } from "lucide-react";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { LedRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/led";
import { ExhibitFrame } from "./exhibit-frame";
import { LedComputed, LedModel, LedTrick } from "./led-sections";
import { BoardView, isSeen, LineChart } from "./led-views";
import { useRunning } from "./play";
import { IconAction, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  figures,
  FOUR,
  GLOW_MA,
  READINGS,
  type Diode,
  type DiodeFigures,
  type LedFigures,
  type Readings,
  type Setup,
} from "./simulate/led";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

const DIODES: readonly Diode[] = [...FOUR, "own"];
/** The sliders' ends: the supply in V, the fifth diode's gap in eV, the current that counts as lit in mA. */
const SUPPLY = { lowest: 0, highest: 3.6 } as const;
const GAP = { lowest: 1.3, highest: 3.1 } as const;
const GLOW = { lowest: 0.001, highest: 1 } as const;
/** An electron's rounds a second in the picture; the supply the preview shows, all five lit. */
const ROUNDS_PER_S = 0.22;
const PREVIEW_V = 2.6;

type Say = (key: string, o?: Record<string, string>) => string;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
/** The supply's voltage at which a diode is lit, on the slider's next step up. */
const stepOver = (diode: DiodeFigures) => Math.ceil(diode.start_supply_v * 100) / 100;

const setupOf = ({ supply_v, diode, own_gap_ev, glow_ma, readings }: LedRequest): Setup => ({
  supply_v,
  diode,
  own_gap_ev,
  glow_ma,
  readings,
});

/** What a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  return {
    supply_v: settingNumber(setting, "supply_v", current.supply_v),
    diode: DIODES.find((name) => name === setting.diode) ?? current.diode,
    own_gap_ev: settingNumber(setting, "own_gap_ev", current.own_gap_ev),
    glow_ma: settingNumber(setting, "glow_ma", current.glow_ma),
    readings: READINGS.find((name) => name === setting.readings) ?? current.readings,
  };
}

/** The dark diode that lights next as the voltage goes up; none when all are lit. */
function nextOf(shown: LedFigures): DiodeFigures | null {
  const dark = shown.diodes.filter((d) => !d.lit);
  return dark.length ? dark.reduce((a, b) => (b.start_supply_v < a.start_supply_v ? b : a)) : null;
}

/** The rounds the picture's electrons have made while `running`. */
function useRounds(running: boolean) {
  const [round, setRound] = useState(0);
  useFrameLoop(running, (dt) => setRound((r) => (r + dt * ROUNDS_PER_S) % 1));
  return round;
}

/**
 * Light from a crystal (`experiments.led`): five light-emitting diodes on one supply whose voltage the
 * reader turns up, from the browser port (`simulate/led.ts`, held to the engine by `simulate.test.ts`).
 * No route: the start comes with the defaults.
 */
export function LedPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const sent = defaults.data?.led as LedRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="led"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.led.at.board")}</p>
          <p>{t("experiments.led.at.play")}</p>
        </>
      }
      whatHappens={<LedModel />}
      computed={<LedComputed />}
      sweetSpot={<LedTrick />}
    >
      {defaults.isPending || !sent ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <LedPlay start={setupOf(sent)} />
      )}
    </ExhibitFrame>
  );
}

/** All five lit, the blue one's crystal under them, for the overview. */
export function LedPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const { running } = useRunning({ preview: true, paused });
  const round = useRounds(running);
  const sent = defaults.data?.led as LedRequest | undefined;
  if (!sent) return <PreviewPending />;
  return <BoardView shown={figures({ ...setupOf(sent), supply_v: PREVIEW_V })} chosen="blue" round={round} />;
}

/** What the reader is told: which diodes are lit, and which comes next and when. */
function statusOf(p: Say, name: (diode: Diode) => string, setup: Setup, shown: LedFigures, locale: string): string {
  const v = formatNumber(setup.supply_v, 2, locale);
  const lit = shown.diodes.filter((d) => d.lit);
  const next = nextOf(shown);
  if (!next) return p("status.all", { v });
  const coming = { next: name(next.diode), at: formatNumber(stepOver(next), 2, locale) };
  if (!lit.length) return p("status.dark", { v, ...coming });
  const line = p("status.some", { v, names: lit.map((d) => name(d.diode)).join(", "), ...coming });
  return lit.some((d) => isSeen(d.wavelength_nm)) ? line : `${line} ${p("status.unseen")}`;
}

/** The supply, the fifth diode's gap and the current that counts as lit. */
function LedSliders({ setup, onSetup, shown }: { setup: Setup; onSetup: (next: Setup) => void; shown: LedFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.led.play.${key}`);
  return (
    <>
      <SliderField
        label={p("supply")}
        unit="V"
        value={setup.supply_v}
        min={SUPPLY.lowest}
        max={SUPPLY.highest}
        step={0.01}
        digits={2}
        marks={shown.diodes.map((d) => d.start_supply_v)}
        hint={p("supply_hint")}
        onChange={(v) => onSetup({ ...setup, supply_v: clamp(v, SUPPLY.lowest, SUPPLY.highest) })}
      />
      <SliderField
        label={p("gap")}
        unit="eV"
        value={setup.own_gap_ev}
        min={GAP.lowest}
        max={GAP.highest}
        step={0.01}
        digits={2}
        hint={p("gap_hint")}
        onChange={(v) => onSetup({ ...setup, diode: "own", own_gap_ev: clamp(v, GAP.lowest, GAP.highest) })}
      />
      <SliderField
        label={p("glow")}
        unit="mA"
        value={setup.glow_ma}
        min={GLOW.lowest}
        max={GLOW.highest}
        step={0.001}
        digits={3}
        log
        marks={[GLOW_MA]}
        hint={p("glow_hint")}
        onChange={(v) => onSetup({ ...setup, glow_ma: clamp(v, GLOW.lowest, GLOW.highest) })}
      />
    </>
  );
}

/** What is seen in words, and the figures of the diode looked at. */
function LedReadout({ setup, shown }: { setup: Setup; shown: LedFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p: Say = (key, o) => t(`experiments.led.play.${key}`, o);
  const diode = shown.diodes.find((d) => d.diode === setup.diode) ?? shown.diodes[0];
  const planck = "10⁻³⁴ J·s";
  return (
    <>
      <p className="text-sm font-medium text-primary" role="status">
        {statusOf(p, (name) => t(`experiments.led.names.${name}`), setup, shown, locale)}
      </p>
      <Figures
        tiles={[
          { key: "photon", label: p("photon_tile"), value: diode.photon_ev, digits: 2, unit: "eV" },
          { key: "start", label: p("start_tile"), value: diode.start_v, digits: 2, unit: "V" },
          { key: "across", label: p("across_tile"), value: diode.diode_v, digits: 2, unit: "V" },
          { key: "current", label: p("current_tile"), value: diode.current_ma, digits: 3, unit: "mA" },
          { key: "width", label: p("width_tile"), value: diode.width_nm, digits: 0, unit: "nm" },
          {
            key: "alone",
            label: p("alone_tile"),
            value: shown.alone_h,
            digits: 2,
            unit: planck,
            note: shown.alone_h === null ? p("no_reading") : undefined,
          },
          { key: "mean", label: p("mean_tile"), value: shown.mean_h, digits: 2, unit: planck },
          { key: "line", label: p("line_tile"), value: shown.line_h, digits: 2, unit: planck },
        ]}
      />
    </>
  );
}

/** Which diode is looked at. */
function DiodeChoice({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  return (
    <ToggleGroup
      label={t("experiments.led.play.diode")}
      labelPlacement="above"
      size="sm"
      overflow="wrap"
      value={setup.diode}
      onChange={(diode: Diode) => onSetup({ ...setup, diode })}
      options={DIODES.map((name) => ({ value: name, label: t(`experiments.led.names.${name}`) }))}
    />
  );
}

/** Whose voltages the line is laid through: the model's, or the real board's, read in either way. */
function ReadingsChoice({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  return (
    <ToggleGroup
      label={t("experiments.led.play.readings")}
      labelPlacement="above"
      size="sm"
      overflow="wrap"
      value={setup.readings}
      onChange={(readings: Readings) => onSetup({ ...setup, readings })}
      options={READINGS.map((name) => ({ value: name, label: t(`experiments.led.play.reading.${name}`) }))}
    />
  );
}

function LedPlay({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const [setup, setSetup] = useState(start);
  const { running, setRunning } = useRunning({});
  const round = useRounds(running);
  const shown = figures(setup);
  const next = nextOf(shown);

  // A check case's "Set it up": its voltage, diode, gap, current and readings.
  useCheckSetting("led", (setting) => {
    setSetup(setupFrom(setup, setting));
    return true;
  });

  const p = (key: string) => t(`experiments.led.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} started={round > 0} />
          <Button
            variant="secondary"
            size="sm"
            disabled={!next}
            onClick={() => next && setSetup({ ...setup, supply_v: stepOver(next), diode: next.diode })}
          >
            {p("next")}
          </Button>
          <IconAction icon={RotateCcw} label={p("reset")} variant="secondary" onClick={() => setSetup(start)} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <DiodeChoice setup={setup} onSetup={setSetup} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <BoardView shown={shown} chosen={setup.diode} round={round} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <LineChart shown={shown} setup={setup} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.led.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <LedSliders setup={setup} onSetup={setSetup} shown={shown} />
          <ReadingsChoice setup={setup} onSetup={setSetup} />
          <LedReadout setup={setup} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
