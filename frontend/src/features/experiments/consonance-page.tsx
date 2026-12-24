import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { ConsonanceRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { ConsonanceComputed, ConsonanceModel, ConsonanceTrick } from "./consonance-sections";
import { useSlidingTones, type Voice } from "./consonance-sound";
import { PartialsView } from "./consonance-views";
import { CHECKS } from "./checks/consonance";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RunPauseButton, SoundSwitch } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  CENTS,
  coincide,
  curve as curveOf,
  figures,
  LOWER_HZ,
  strengths,
  TONE_NAMES,
  TONES,
  type ConsonanceFigures,
  type Curve,
  type Dip,
  type Setup,
  type Tone,
} from "./simulate/consonance";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How fast the higher note slides by itself, cents a second, and how long it rests where partials meet, s. */
const SLIDE = 45;
const REST_S = 1.2;
/** The preview starts two semitones below the octave, slides faster and rests longer. */
const PREVIEW = { from: 1000, slide: 60, rest: 2.5 } as const;
/** From these shares of the roughest place on it is called rough, and below which it is called calm. */
const ROUGH = 0.5;
const CALM = 0.05;
/** So close to a meeting, in cents, the calm is slow beating, not distance. */
const NEAR = 25;
/** The sound always has as many voices as the richest tone needs for two notes. */
const VOICES = Math.max(...TONE_NAMES.map((tone) => TONES[tone].length));

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const meetings = (curve: Curve): Dip[] => curve.dips.filter((dip) => dip.lower > 0);

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  return {
    tone: TONE_NAMES.find((tone) => tone === setting.tone) ?? current.tone,
    cents: settingNumber(setting, "cents", current.cents),
    lower_hz: settingNumber(setting, "lower_hz", current.lower_hz),
  };
}

/** What the reader is told: whether partials meet, grate, or lie too far apart to. */
function statusKey(setup: Setup, curve: Curve, shown: ConsonanceFigures): string {
  if (setup.cents < 1) return "unison";
  if (coincide(curve.dips, setup.cents)) return "meet";
  if (shown.share >= ROUGH) return "rough";
  if (shown.share >= CALM) return "between";
  const near = setup.cents < NEAR || meetings(curve).some((dip) => Math.abs(dip.cents - setup.cents) < NEAR);
  return near ? "near" : "apart";
}

/**
 * Why the octave melts together (`experiments.consonance`): two notes, the higher one sliding, their
 * partials that grate or meet and the roughness of it all, from the browser port
 * (`simulate/consonance.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with
 * the defaults.
 */
export function ConsonancePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.consonance as ConsonanceRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="consonance"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.consonance.at.slide")}</p>
          <p>{t("experiments.consonance.at.partials")}</p>
        </>
      }
      whatHappens={<ConsonanceModel />}
      computed={<ConsonanceComputed />}
      sweetSpot={<ConsonanceTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <ConsonancePlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The higher note sliding into the octave, for the overview. */
export function ConsonancePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.consonance as ConsonanceRequest | undefined;
  return start ? (
    <ConsonancePlay start={{ ...start, cents: PREVIEW.from }} preview paused={paused} />
  ) : (
    <PreviewPending />
  );
}

/** The kind of tone, and the sound of the two notes as they stand. */
function ConsonanceChoices({
  setup,
  onChange,
  shown,
}: {
  setup: Setup;
  onChange: (next: Partial<Setup>) => void;
  shown: ConsonanceFigures;
}) {
  const { t } = useTranslation();
  const [on, setOn] = useState(false);
  const { tone, lower_hz: lower } = setup;
  const upper = shown.upper_hz;
  const voices = useMemo<Voice[]>(() => {
    const levels = strengths(tone);
    return [lower, upper].flatMap((hz) =>
      Array.from({ length: VOICES }, (_, i) => ({ hz: hz * (TONES[tone][i] ?? 1), level: levels[i] ?? 0 })),
    );
  }, [tone, lower, upper]);
  const sound = useSlidingTones(on, voices);
  const p = (key: string) => t(`experiments.consonance.play.${key}`);
  return (
    <>
      <ToggleGroup<Tone>
        label={p("tone")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={tone}
        onChange={(next) => onChange({ tone: next })}
        options={TONE_NAMES.map((value) => ({ value, label: p(`tone_${value}`) }))}
      />
      <SoundSwitch checked={on} onChange={setOn} available={sound.available} hint={p("sound_hint")} />
    </>
  );
}

/** The interval and the lower note, what is heard, and the figures. */
function ConsonanceControls({
  setup,
  onChange,
  curve,
  shown,
}: {
  setup: Setup;
  onChange: (next: Partial<Setup>) => void;
  curve: Curve;
  shown: ConsonanceFigures;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.consonance.play.${key}`, o);
  const met = coincide(curve.dips, setup.cents);
  const status = p(`status.${statusKey(setup, curve, shown)}`, {
    n: String(met?.lower ?? shown.pair_lower),
    m: String(met?.upper ?? shown.pair_upper),
    // A tenth where they beat slowly: "0 Hz apart" would say they had met.
    hz: formatNumber(shown.pair_hz, shown.pair_hz < 10 ? 1 : 0, locale),
  });
  return (
    <>
      <SliderField
        label={p("cents")}
        unit="ct"
        value={setup.cents}
        min={CENTS[0]}
        max={CENTS[1]}
        step={1}
        digits={0}
        marks={meetings(curve).map((dip) => dip.cents)}
        hint={p("cents_hint")}
        onChange={(v) => onChange({ cents: clamp(v, CENTS[0], CENTS[1]) })}
      />
      <SliderField
        label={p("lower")}
        unit="Hz"
        value={setup.lower_hz}
        min={LOWER_HZ[0]}
        max={LOWER_HZ[1]}
        step={1}
        digits={0}
        marks={[262]}
        hint={p("lower_hint")}
        onChange={(v) => onChange({ lower_hz: clamp(v, LOWER_HZ[0], LOWER_HZ[1]) })}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {status}
      </p>
      <Figures
        tiles={[
          { key: "share", label: p("share"), value: 100 * shown.share, digits: 1, unit: "%" },
          { key: "ratio", label: p("ratio"), value: shown.ratio, digits: 3 },
          { key: "upper", label: p("upper"), value: shown.upper_hz, digits: 0, unit: "Hz" },
          { key: "worst", label: p("worst"), value: curve.worst_cents, digits: 0, unit: "ct" },
        ]}
      />
    </>
  );
}

function ConsonancePlay({ start, preview = false, paused = false }: { start: Setup } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [setup, setSetup] = useState<Setup>(start);
  // The seconds still to rest on a meeting while sliding.
  const [rest, setRest] = useState(0);
  const { tone, lower_hz: lower } = setup;
  const curve = useMemo(() => curveOf(tone, lower), [tone, lower]);
  const shown = useMemo(() => figures(setup, curve), [setup, curve]);

  useFrameLoop(running, (dt) => {
    if (rest > 0) return setRest(rest - dt);
    const next = setup.cents + dt * (preview ? PREVIEW.slide : SLIDE);
    const met = meetings(curve).find((dip) => dip.cents > setup.cents && dip.cents <= next);
    if (met) setRest(preview ? PREVIEW.rest : REST_S);
    if (next < CENTS[1]) return setSetup({ ...setup, cents: met?.cents ?? next });
    setSetup({ ...setup, cents: preview ? CENTS[0] : CENTS[1] });
    if (!preview) setRunning(false);
  });

  /** Any setting by hand stops the slide where it is. */
  const change = (next: Partial<Setup>) => {
    setRunning(false);
    setRest(0);
    setSetup({ ...setup, ...next });
  };
  /** Run at the end starts again from the unison. */
  const run = (on: boolean) => {
    if (on && setup.cents >= CENTS[1]) setSetup({ ...setup, cents: CENTS[0] });
    setRest(0);
    setRunning(on);
  };
  /** The next meeting above; after the last, the first. */
  const jump = () => {
    const all = meetings(curve);
    const next = all.find((dip) => dip.cents > setup.cents + 1) ?? all[0];
    if (next) change({ cents: next.cents });
  };

  // A check case's "Set it up": its tone, its interval and its lower note.
  useCheckSetting("consonance", (setting) => {
    if (preview) return false;
    change(setupFrom(setup, setting));
    return true;
  });

  if (preview) return <PartialsView setup={setup} curve={curve} shown={shown} />;

  const p = (key: string) => t(`experiments.consonance.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={running}
            onRunningChange={run}
            started={setup.cents !== start.cents && setup.cents < CENTS[1]}
          />
          <Button variant="secondary" size="sm" disabled={meetings(curve).length === 0} onClick={jump}>
            {p("next")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <ConsonanceChoices setup={setup} onChange={change} shown={shown} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <PartialsView setup={setup} curve={curve} shown={shown} onCents={(cents) => change({ cents })} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <ConsonanceControls setup={setup} onChange={change} curve={curve} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
