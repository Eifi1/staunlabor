import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { BullroarerRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { BullroarerComputed, BullroarerModel, BullroarerTrick } from "./bullroarer-sections";
import { SLOWER, ToneChart, WhirlView } from "./bullroarer-views";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/bullroarer";
import { useGlidingTones } from "./doppler-sound";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton, SoundSwitch } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  ARM_RPM,
  CORDS_MM,
  figures,
  MEASURED_M,
  run,
  RUN_S,
  WIDTH_MM,
  type Moment,
  type Roarer,
  type RoarerFigures,
} from "./simulate/bullroarer";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The sliders, in the order they stand in. */
const SLIDERS = [
  { key: "arm_rpm", unit: "1/min", range: ARM_RPM, step: 1, digits: 0, marks: [72, 90] },
  { key: "width_mm", unit: "mm", range: WIDTH_MM, step: 1, digits: 0, marks: [60] },
  { key: "cord_mm", unit: "mm", range: CORDS_MM, step: 0.1, digits: 1, marks: [2.5] },
] as const;

/** Under this the ear hears no tone, Hz. */
const LOWEST_HZ = 20;
/** The most the tone and the level rise over the steady ones as the cord flings the slat back: a little over the 1.22 of every run. */
const FLUNG = 1.22;
/** The preview starts here, s: the slat just flung round, at its loudest. */
const PREVIEW_FROM_S = 4.2;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The slat, arm and cord a check case asks for, over the reader's. */
function setupFrom(r: Roarer, setting: CheckSetting): Roarer {
  const n = (key: keyof Roarer) => settingNumber(setting, key, r[key]);
  return { arm_rpm: n("arm_rpm"), width_mm: n("width_mm"), cord_mm: n("cord_mm") };
}

/** What is happening: before the start, too slow for a tone, winding the cord up or being turned by it. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  now: Moment,
  shown: RoarerFigures,
  locale: string,
): string {
  const n = (v: number, digits: number) => formatNumber(Math.abs(v), digits, locale);
  const say = (key: string, values: Record<string, string>) => t(`experiments.bullroarer.play.status.${key}`, values);
  const twist = n(now.twist_turns, 0);
  if (now.t === 0) return say("ready", { twist, tone: n(shown.tone_hz, 0) });
  const values = { t: n(now.t, 1), turns: n(now.spin_hz, 0), twist };
  const tone = 2 * Math.abs(now.spin_hz);
  if (tone < LOWEST_HZ) return say("slow", values);
  const key = now.twist_turns * now.spin_hz > 0 ? "winding" : "unwinding";
  return say(key, { ...values, tone: n(tone, 0) });
}

/** The same sentences with the widest numbers of the run. */
function widestOf(t: Parameters<typeof statusOf>[0], shown: RoarerFigures, locale: string): string[] {
  const most = shown.wound_turns ?? 2 * shown.hold_turns;
  const at = { t: RUN_S, waves: 0, level_db: 0 };
  return [
    { ...at, twist_turns: most, spin_hz: FLUNG * shown.turns_hz },
    { ...at, twist_turns: -most, spin_hz: FLUNG * shown.turns_hz },
    { ...at, twist_turns: most, spin_hz: LOWEST_HZ / 2 - 0.01 },
  ].map((moment) => statusOf(t, moment, shown, locale));
}

/**
 * The board that roars (`experiments.bullroarer`): a slat on a cord whirled in a circle, turned by the air about its long axis, its tone
 * twice its turning, from the browser port (`simulate/bullroarer.ts`, held to the engine by `simulate.test.ts`). No route: the start comes
 * with the defaults.
 */
export function BullroarerPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.bullroarer as BullroarerRequest | undefined) ?? null;
  const [chosen, setRoarer] = useState<Roarer | null>(null);
  const roarer = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="bullroarer"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.bullroarer.at.slat")}</p>
          <p>{t("experiments.bullroarer.at.you")}</p>
          <p>{t("experiments.bullroarer.at.sacred")}</p>
        </>
      }
      whatHappens={<BullroarerModel />}
      computed={<BullroarerComputed />}
      sweetSpot={<BullroarerTrick />}
    >
      {defaults.isPending || !roarer ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <BullroarerPlay roarer={roarer} onRoarer={setRoarer} />
      )}
    </ExhibitFrame>
  );
}

/** The slat going round, from its loudest moment on, for the overview. */
export function BullroarerPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.bullroarer as BullroarerRequest | undefined;
  return start ? <BullroarerPlay roarer={start} preview paused={paused} /> : <PreviewPending />;
}

/** What is seen, the sliders and the figures, in the column beside the views. */
function BullroarerControls({
  roarer,
  onRoarer,
  shown,
  now,
}: {
  roarer: Roarer;
  onRoarer: (next: Roarer) => void;
  shown: RoarerFigures;
  now: Moment;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.bullroarer.play.${key}`, o);
  const near = shown.reach_m === null ? p("unheard", { metres: String(MEASURED_M) }) : undefined;
  const short = p("not_yet", { seconds: String(RUN_S) });
  return (
    <>
      <StatusLine className="min-h-[3lh] text-sm font-medium text-primary" widest={widestOf(t, shown, locale)}>
        {statusOf(t, now, shown, locale)}
      </StatusLine>
      {SLIDERS.map(({ key, unit, range: [lowest, highest], step, digits, marks }) => (
        <SliderField
          key={key}
          label={p(key)}
          hint={p(`${key}_hint`)}
          unit={unit}
          min={lowest}
          max={highest}
          step={step}
          digits={digits}
          marks={marks}
          value={roarer[key]}
          onChange={(v) => onRoarer({ ...roarer, [key]: clamp(v, lowest, highest) })}
        />
      ))}
      <Figures
        tiles={[
          { key: "tone", label: p("tone"), value: shown.tone_hz, digits: 0, unit: "Hz" },
          { key: "turns", label: p("turns"), value: shown.turns_hz, digits: 1, unit: "1/s" },
          { key: "air", label: p("air"), value: shown.air_m_s, digits: 1, unit: "m/s" },
          { key: "edge", label: p("edge"), value: 100 * shown.edge_share, digits: 0, unit: "%" },
          { key: "level", label: p("level"), value: shown.level_db, digits: 0, unit: "dB" },
          { key: "reach", label: p("reach"), value: shown.reach_m, digits: 0, unit: "m", note: near },
          { key: "hold", label: p("hold"), value: shown.hold_turns, digits: 0 },
          {
            key: "every",
            label: p("every"),
            value: shown.every_s,
            digits: 1,
            unit: "s",
            note: shown.every_s === null ? short : undefined,
          },
        ]}
      />
    </>
  );
}

function BullroarerPlay({
  roarer,
  onRoarer,
  preview = false,
  paused = false,
}: { roarer: Roarer; onRoarer?: (next: Roarer) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [clock, setClock] = useState(preview ? PREVIEW_FROM_S : 0);
  const [soundOn, setSoundOn] = useState(false);
  const whole = useMemo(() => run(roarer), [roarer]);
  const shown = useMemo(() => figures(roarer, whole), [roarer, whole]);
  const last = whole.moments.length - 1;
  const index = Math.min(last, Math.round((clock / RUN_S) * last));
  const now = whole.moments[index];

  useFrameLoop(running, (dt) => {
    const next = clock + dt;
    if (next < RUN_S) {
      setClock(next);
      return;
    }
    if (!preview) setRunning(false);
    setClock(preview ? PREVIEW_FROM_S : RUN_S);
  });

  const loudest = shown.level_db + 40 * Math.log10(FLUNG);
  const level = running && now.t > 0 ? 10 ** ((now.level_db - loudest) / 20) : 0;
  const tone = useGlidingTones(soundOn && !preview, [{ hz: 2 * Math.abs(now.spin_hz), level }], 1, 1);

  /** Another slat, arm or cord: the half minute begins anew, running on if it ran. */
  const change = (next: Roarer) => {
    setClock(0);
    onRoarer?.(next);
  };
  const toggle = (next: boolean) => {
    if (next && clock >= RUN_S) setClock(0);
    setRunning(next);
  };

  // A check case's "Set it up": its slat, arm and cord.
  useCheckSetting("bullroarer", (setting) => {
    if (preview || !onRoarer) return false;
    change(setupFrom(roarer, setting));
    return true;
  });

  const scene = <WhirlView roarer={roarer} shown={shown} now={now} />;
  if (preview || !onRoarer) return scene;

  const p = (key: string, o?: Record<string, string>) => t(`experiments.bullroarer.play.${key}`, o);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={toggle} started={clock > 0 && clock < RUN_S} />
          <RestartButton onClick={() => setClock(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={SIDE.top}>
          <SoundSwitch checked={soundOn} onChange={setSoundOn} available={tone.available} hint={p("sound_hint")} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">
              {p("caption", { slower: String(SLOWER) })}
            </figcaption>
          </figure>
          <figure className="space-y-1">
            <ToneChart moments={whole.moments} shown={shown} index={index} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.bullroarer.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <BullroarerControls roarer={roarer} onRoarer={change} shown={shown} now={now} />
        </div>
      </div>
    </WidgetCard>
  );
}
