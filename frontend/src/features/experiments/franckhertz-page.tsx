import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { FranckhertzRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/franckhertz";
import { ExhibitFrame } from "./exhibit-frame";
import { FranckhertzComputed, FranckhertzModel, FranckhertzTrick } from "./franckhertz-sections";
import { ShareChart, TubeView } from "./franckhertz-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  LEAST_HOLD_V,
  LONGEST_MM,
  MOST_HOLD_V,
  MOST_V,
  SEED,
  SHORTEST_MM,
  STEPS_EV,
  drops,
  figures,
  type Gas,
  type Tube,
  type TubeFigures,
} from "./simulate/franckhertz";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How fast the voltage is turned up, V a second; it goes in fifths of a volt, one for every dot of the chart. */
const CLIMB_V_S = 2;
const FIFTHS = 5;
/** Where the overview's tube starts, V: four bands of light already in it. */
const PREVIEW_V = 20;
const GASES: readonly Gas[] = ["mercury", "neon", "empty"];

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const inFifths = (volts: number) => Math.floor(volts * FIFTHS + 1e-9) / FIFTHS;
const isGas = (v: unknown): v is Gas => GASES.some((gas) => gas === v);

/**
 * The experiment of Franck and Hertz (`experiments.franckhertz`): electrons through a vapour whose atoms take 4.9 eV or
 * nothing, counted at the plate as the voltage is turned up, from the browser port (`simulate/franckhertz.ts`, held to
 * the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function FranckhertzPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.franckhertz as FranckhertzRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="franckhertz"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.franckhertz.at.tube")}</p>
          <p>{t("experiments.franckhertz.at.history")}</p>
        </>
      }
      whatHappens={<FranckhertzModel />}
      computed={<FranckhertzComputed />}
      sweetSpot={<FranckhertzTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <FranckhertzPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The tube with its bands of light, more of them as the voltage climbs, for the overview. */
export function FranckhertzPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.franckhertz as FranckhertzRequest | undefined;
  return start ? (
    <FranckhertzPlay start={{ ...start, volts: PREVIEW_V }} preview paused={paused} />
  ) : (
    <PreviewPending />
  );
}

/** What the reader is told: whether the voltage is enough for a portion, and what is left after the last one. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  tube: Tube,
  shown: TubeFigures,
  locale: string,
) {
  const n = (v: number, unit: string) => `${formatNumber(v, 1, locale)}\u00a0${unit}`;
  const values = {
    volts: n(tube.volts, "V"),
    hold: n(tube.hold_v, "V"),
    step: n(STEPS_EV[tube.gas], "eV"),
    left: n(shown.left_ev, "eV"),
    n: formatNumber(shown.portions, 0, locale),
    share: formatNumber(100 * shown.share, 0, locale),
  };
  const key = () => {
    if (tube.volts === 0) return "zero";
    if (tube.volts <= tube.hold_v) return "weak";
    if (tube.gas === "empty") return "empty";
    if (shown.portions === 0) return "bounce";
    return shown.left_ev <= tube.hold_v ? "stuck" : "again";
  };
  return t(`experiments.franckhertz.play.status.${key()}`, values);
}

/** The voltage, the one held against the electrons and the vapour, what is seen and the figures, beside the views. */
function FranckhertzControls({
  tube,
  onTube,
  shown,
  peaks,
}: {
  tube: Tube;
  onTube: (next: Partial<Tube>) => void;
  shown: TubeFigures;
  peaks: readonly number[];
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.franckhertz.play.${key}`);
  const step = STEPS_EV[tube.gas];
  const marks = step ? [step, 2 * step] : undefined;
  const spacing = peaks.length > 1 ? (peaks[peaks.length - 1] - peaks[0]) / (peaks.length - 1) : null;
  return (
    <>
      <SliderField
        label={p("volts")}
        unit="V"
        value={tube.volts}
        min={0}
        max={MOST_V}
        step={0.1}
        digits={1}
        marks={marks}
        hint={p("volts_hint")}
        onChange={(v) => onTube({ volts: clamp(v, 0, MOST_V) })}
      />
      <SliderField
        label={p("hold")}
        unit="V"
        value={tube.hold_v}
        min={LEAST_HOLD_V}
        max={MOST_HOLD_V}
        step={0.1}
        digits={1}
        hint={p("hold_hint")}
        onChange={(v) => onTube({ hold_v: clamp(v, LEAST_HOLD_V, MOST_HOLD_V) })}
      />
      {tube.gas !== "empty" && (
        <SliderField
          label={p("way")}
          unit="mm"
          value={tube.way_mm}
          min={SHORTEST_MM}
          max={LONGEST_MM}
          step={0.01}
          digits={2}
          log
          hint={p("way_hint")}
          onChange={(v) => onTube({ way_mm: clamp(v, SHORTEST_MM, LONGEST_MM) })}
        />
      )}
      <p className="text-sm font-medium text-primary" role="status">
        {statusOf(t, tube, shown, locale)}
      </p>
      <Figures
        tiles={[
          { key: "share", label: p("share"), value: 100 * shown.share, digits: 1, unit: "%" },
          { key: "counted", label: p("counted"), value: shown.arrived, digits: 0 },
          { key: "left", label: p("left"), value: shown.left_ev, digits: 1, unit: "eV" },
          { key: "first", label: p("first"), value: shown.first_mm, digits: 1, unit: "mm" },
          { key: "spacing", label: p("spacing"), value: spacing, digits: 1, unit: "V" },
          { key: "wave", label: p("wave"), value: shown.wave_nm, digits: 0, unit: "nm" },
          {
            key: "speed",
            label: p("speed"),
            value: shown.speed_m_s === null ? null : shown.speed_m_s / 1000,
            digits: 0,
            unit: "km/s",
          },
        ]}
      />
    </>
  );
}

function FranckhertzPlay({ start, preview = false, paused = false }: { start: Tube } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [tube, setTube] = useState<Tube>(start);
  const [seed, setSeed] = useState(SEED);
  const [clock, setClock] = useState(0);
  // The voltage climbs by itself until the reader takes the slider; the chart is drawn as far as it has been.
  const [climbing, setClimbing] = useState(true);
  const [volts, setVolts] = useState(start.volts);
  const [reached, setReached] = useState(start.volts);
  const now: Tube = { ...tube, volts: climbing ? inFifths(volts) : volts };
  const shown = figures(now, seed);
  const { gas, hold_v, way_mm } = tube;
  const peaks = useMemo(() => drops({ gas, hold_v, way_mm, volts: 0 }), [gas, hold_v, way_mm]);

  useFrameLoop(running, (dt) => {
    setClock((c) => c + dt);
    if (!climbing) return;
    const next = volts >= MOST_V ? (preview ? 0 : MOST_V) : Math.min(MOST_V, volts + CLIMB_V_S * dt);
    setVolts(next);
    setReached((r) => Math.max(r, inFifths(next)));
  });

  const change = ({ volts: chosen, ...others }: Partial<Tube>) => {
    setTube((before) => ({ ...before, ...others }));
    if (chosen === undefined) return;
    setClimbing(false);
    setVolts(chosen);
    setReached((r) => Math.max(r, chosen));
  };

  // A check case's "Set it up": its gas and voltages, the curve drawn up to its voltage.
  useCheckSetting("franckhertz", (setting) => {
    if (preview) return false;
    change({
      gas: isGas(setting.gas) ? setting.gas : tube.gas,
      volts: settingNumber(setting, "volts", now.volts),
      hold_v: settingNumber(setting, "hold_v", tube.hold_v),
      way_mm: settingNumber(setting, "way_mm", tube.way_mm),
    });
    return true;
  });

  const scene = <TubeView tube={now} shown={shown} seed={seed} clock={clock} />;
  if (preview) return scene;

  const again = () => {
    setClimbing(true);
    setVolts(0);
    setReached(0);
    setSeed((s) => s + 1);
  };
  const p = (key: string) => t(`experiments.franckhertz.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} started={clock > 0} />
          <RestartButton onClick={again} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <ToggleGroup
            label={p("gas")}
            labelPlacement="above"
            size="sm"
            value={tube.gas}
            onChange={(v: Gas) => change({ gas: v })}
            options={GASES.map((value) => ({ value, label: p(value) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <ShareChart tube={now} seed={seed} reached={reached} drops={peaks} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.franckhertz.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <FranckhertzControls tube={now} onTube={change} shown={shown} peaks={peaks} />
        </div>
      </div>
    </WidgetCard>
  );
}
