import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useFrameLoop } from "@eifi1/ui-kit";
import { log10Value, logAxis } from "@eifi1/ui-kit/chart";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber, formatSig } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { HIGHEST_PLAYED_HZ, LOWEST_PLAYED_HZ, useGlidingTones } from "./doppler-sound";
import { CHECKS } from "./checks/theremin";
import { ExhibitFrame } from "./exhibit-frame";
import { HeldAnswer, useHeld, type Held } from "./held";
import { SoundSwitch } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { FARTHEST_GAP_M, NEAREST_GAP_M, figures, type Theremin } from "./simulate/theremin";
import { SIDE } from "./stage";
import {
  ThereminBuild,
  ThereminComputed,
  ThereminModel,
  type ThereminStart,
  ThereminTrick,
  chartGaps,
} from "./theremin-sections";
import { ThereminView, useNotes } from "./theremin-views";
import { useExperimentsDefaults } from "./use-experiments";

/** The answer comes out once the hand has come this near the antenna, m. */
const TRIED_WITHIN_M = 0.05;
/** The preview's hand: to the antenna and back in this many seconds, between
 *  these gaps, m. */
const PREVIEW_ROUND_S = 6;
const PREVIEW_GAPS = [0.01, 0.6] as const;
const TONE_HUE = 1;
const PF = 1e-12;

/** The instrument a check case's setting asks for, the hand's gap with it. */
function startOf(theremin: ThereminStart, setting: CheckSetting): ThereminStart {
  return {
    coil_h: settingNumber(setting, "coil_h", theremin.coil_h),
    tank_f: settingNumber(setting, "tank_f", theremin.tank_f),
    antenna_f: settingNumber(setting, "antenna_f", theremin.antenna_f),
    hand_m: settingNumber(setting, "hand_m", theremin.hand_m),
    gap_m: settingNumber(setting, "gap_m", theremin.gap_m),
  };
}

const within = (gapM: number) => Math.min(FARTHEST_GAP_M, Math.max(NEAREST_GAP_M, gapM));

/**
 * The theremin (`experiments.theremin`): the instrument from the side, a hand
 * to drag towards its antenna, the tone it plays. From the browser port
 * (`simulate/theremin.ts`, held to the engine by `simulate.test.ts`): the two
 * oscillators, the hand's capacitance, the tone, closed forms. No route.
 */
export function ThereminPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.theremin as ThereminStart | undefined) ?? null;
  const [built, setBuilt] = useState<ThereminStart | null>(null);
  const theremin = built ?? start;
  const held = useHeld();
  return (
    <ExhibitFrame
      exhibit="theremin"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.theremin.at.antenna")}</p>
          <p>{t("experiments.theremin.at.question")}</p>
        </>
      }
      whatHappens={<ThereminModel />}
      computed={<ThereminComputed />}
      sweetSpot={theremin ? <ThereminTrick theremin={theremin} /> : null}
    >
      {defaults.isPending || !theremin ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <ThereminPlay theremin={theremin} onBuild={setBuilt} held={held} />
          <ThereminBuild theremin={theremin} onChange={setBuilt} />
        </>
      )}
    </ExhibitFrame>
  );
}

/** The hand going to the antenna and back, silent, for the overview. */
export function ThereminPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.theremin as ThereminStart | undefined;
  if (!start) return <PreviewPending />;
  return <ThereminPlay theremin={start} preview paused={paused} />;
}

/** The preview's hand at `clock` seconds: a slow swing, near and far on a
 *  logarithmic scale, so it lingers where the tone changes most. */
function previewGap(clock: number): number {
  const [near, far] = PREVIEW_GAPS;
  const share = (1 - Math.cos((2 * Math.PI * clock) / PREVIEW_ROUND_S)) / 2;
  return far * (near / far) ** share;
}

/** The tone against the hand's distance, the tone on a logarithmic axis; the
 *  hand marked. */
function PitchChart({ theremin, gapM }: { theremin: Theremin; gapM: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const rows = useMemo(
    () => chartGaps().map((gap) => ({ cm: gap * 100, tone: log10Value(figures(theremin, gap).tone_hz) })),
    [theremin],
  );
  const here = figures(theremin, gapM).tone_hz;
  return (
    <SeriesChart
      rows={rows}
      series={[{ key: "tone", label: t("experiments.theremin.chart.tone"), color: hue(TONE_HUE) }]}
      axes={[logAxis({ id: "y", title: `${t("experiments.theremin.chart.tone")} (Hz)`, locale })]}
      x={{
        key: "cm",
        title: `${t("experiments.theremin.chart.distance")} (cm)`,
        format: (v) => formatNumber(v, 0, locale),
      }}
      // The rows hold log₁₀ of the tone; the tooltip says the tone.
      valueFormat={(v) => `${formatSig(10 ** v, locale, 3)} Hz`}
      markers={[{ key: "here", x: gapM * 100, y: Math.log10(here), label: t("experiments.theremin.chart.here") }]}
      animationMs={0}
    />
  );
}

function ThereminPlay({
  theremin,
  onBuild,
  held,
  preview = false,
  paused = false,
}: { theremin: ThereminStart; onBuild?: (next: ThereminStart) => void; held?: Held } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const notes = useNotes();
  const [gapHere, setGap] = useState(theremin.gap_m);
  const [clock, setClock] = useState(0);
  const [soundOn, setSound] = useState(false);
  const [volume, setVolume] = useState(50);
  useFrameLoop(preview && !paused, (dt) => setClock((c) => (c + dt) % PREVIEW_ROUND_S));
  const gap = preview ? previewGap(clock) : gapHere;

  const moveHand = (next: number) => {
    setGap(within(next));
    if (next <= TRIED_WITHIN_M) held?.show();
  };

  // A check case's "Set it up": its instrument and where its hand is.
  useCheckSetting("theremin", (setting) => {
    if (preview) return false;
    const next = startOf(theremin, setting);
    onBuild?.({ ...next, gap_m: theremin.gap_m });
    moveHand(next.gap_m);
    return true;
  });

  const shown = figures(theremin, gap);
  const tone = shown.tone_hz;
  const playable = tone >= LOWEST_PLAYED_HZ && tone <= HIGHEST_PLAYED_HZ;
  const voices = useMemo(() => [{ hz: tone, level: playable ? 1 : 0 }], [tone, playable]);
  const sound = useGlidingTones(soundOn && !preview, voices, volume / 100, 1);

  const view = <ThereminView theremin={theremin} gapM={gap} onGap={preview ? undefined : moveHand} />;
  if (preview) return view;

  const n = shown.note;
  const status = n
    ? t("experiments.theremin.play.status", {
        hz: formatNumber(tone, 1, locale),
        note: `${notes[n.key]}${n.octave}`,
        cents: `${n.cents >= 0 ? "+" : "−"}${formatNumber(Math.abs(n.cents), 0, locale)}`,
      })
    : "";
  return (
    <WidgetCard title={t("experiments.theremin.play.title")} hint={t("experiments.theremin.play.hint")}>
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            {view}
            <p className="text-center text-sm font-medium text-primary" role="status">
              {status}
            </p>
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.theremin.play.caption")}
            </figcaption>
          </figure>
          <figure className="space-y-1">
            <PitchChart theremin={theremin} gapM={gap} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.theremin.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SliderField
            label={t("experiments.theremin.play.distance")}
            unit="cm"
            value={gap * 100}
            min={NEAREST_GAP_M * 100}
            max={FARTHEST_GAP_M * 100}
            step={0.1}
            digits={1}
            log
            marks={[30]}
            hint={t("experiments.theremin.play.distance_hint")}
            onChange={(v) => moveHand(v / 100)}
          />
          <SoundSwitch
            checked={soundOn}
            onChange={setSound}
            available={sound.available}
            hint={t("experiments.theremin.play.sound_hint", {
              low: formatNumber(LOWEST_PLAYED_HZ, 0, locale),
              high: formatNumber(HIGHEST_PLAYED_HZ, 0, locale),
            })}
          />
          {soundOn && (
            <SliderField
              label={t("experiments.theremin.play.volume")}
              unit="%"
              value={volume}
              min={0}
              max={100}
              step={5}
              digits={0}
              onChange={(v) => setVolume(Math.min(100, Math.max(0, v)))}
            />
          )}
          <Figures
            tiles={[
              {
                key: "hand",
                label: t("experiments.theremin.play.hand"),
                value: shown.hand_f / PF,
                digits: 3,
                unit: "pF",
              },
              {
                key: "fixed",
                label: t("experiments.theremin.play.fixed"),
                value: shown.fixed_hz / 1000,
                digits: 2,
                unit: "kHz",
              },
              {
                key: "variable",
                label: t("experiments.theremin.play.variable"),
                value: shown.variable_hz / 1000,
                digits: 2,
                unit: "kHz",
              },
              { key: "tone", label: t("experiments.theremin.play.tone"), value: tone, digits: 1, unit: "Hz" },
            ]}
          />
        </div>
      </div>
      {held && (
        <HeldAnswer held={held}>
          <p className="text-sm font-medium text-primary">{t("experiments.theremin.play.verdict")}</p>
          <Figures
            tiles={[
              {
                key: "fall",
                label: t("experiments.theremin.play.fall"),
                value: shown.detuning * 100,
                digits: 2,
                unit: "%",
              },
              { key: "heard", label: t("experiments.theremin.play.tone"), value: tone, digits: 1, unit: "Hz" },
            ]}
          />
        </HeldAnswer>
      )}
    </WidgetCard>
  );
}
