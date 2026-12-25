import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { StethoscopeRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/stethoscope";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  BELL_MM,
  figures,
  HZ,
  LENGTH_CM,
  LOOSE_N_M,
  PRESSED_N_M,
  TENSION_N_M,
  type Listening,
  type StethoscopeFigures,
} from "./simulate/stethoscope";
import { SIDE } from "./stage";
import { StethoscopeComputed, StethoscopeModel, StethoscopeTrick } from "./stethoscope-sections";
import { ListeningView, PitchChart } from "./stethoscope-views";
import { useExperimentsDefaults } from "./use-experiments";

/** One to and fro of the skin on the drawing, s; the clock starts with the skin pushed out. */
const ROUND_S = 2.4;
const swingAt = (clock: number) => Math.sin((2 * Math.PI * clock) / ROUND_S);
/** Both ends of the tube count as alike up to this difference, dB, while the tube is under a quarter wave. */
const ALIKE_DB = 2;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The page's words, and a number in the reader's language. */
function useWords() {
  const { t } = useTranslation();
  const locale = useLocale();
  return {
    p: (key: string, o?: Record<string, string>) => t(`experiments.stethoscope.play.${key}`, o),
    n: (value: number, digits: number) => formatNumber(value, digits, locale),
  };
}

/** The skin's slow-motion swing, a number from −1 to 1. */
function useSwing(running: boolean): number {
  const [clock, setClock] = useState(ROUND_S / 4);
  useFrameLoop(running, (dt) => setClock((was) => (was + dt) % ROUND_S));
  return swingAt(clock);
}

/**
 * The heart in a tube (`experiments.stethoscope`): one patch of skin heard through a stethoscope's tube and through open air, from
 * the browser port (`simulate/stethoscope.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the
 * defaults. It measures nothing of the reader and says nothing about anybody's health.
 */
export function StethoscopePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.stethoscope as StethoscopeRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="stethoscope"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.stethoscope.at.setup")}</p>
          <p>{t("experiments.stethoscope.at.you")}</p>
        </>
      }
      whatHappens={<StethoscopeModel />}
      computed={<StethoscopeComputed />}
      sweetSpot={<StethoscopeTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <StethoscopePlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The skin swinging under the bell and bare, for the overview. */
export function StethoscopePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.stethoscope as StethoscopeRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused = false }: { start: Listening } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const swing = useSwing(running);
  return <ListeningView s={start} shown={figures(start)} swing={swing} />;
}

/** What arrives by either way, in a sentence that holds at every setting. */
function Status({ s, shown }: { s: Listening; shown: StethoscopeFigures }) {
  const { p, n } = useWords();
  const waves = s.length_cm / 100 / shown.wave_m;
  const alike = waves < 0.25 && Math.abs(shown.along_db) <= ALIKE_DB;
  const values = {
    tube: n(shown.ear_db, 1),
    open: n(shown.open_db, 1),
    lead: n(shown.lead_db, 0),
    share: n(100 * waves, 0),
  };
  return (
    <p className="text-sm font-medium text-primary" role="status">
      {p(`status.${alike ? "alike" : "waves"}`, values)}
    </p>
  );
}

function Sliders({ s, onChange }: { s: Listening; onChange: (change: Partial<Listening>) => void }) {
  const { p } = useWords();
  return (
    <>
      <SliderField
        label={p("pitch")}
        unit="Hz"
        value={s.hz}
        min={HZ[0]}
        max={HZ[1]}
        step={1}
        digits={0}
        log
        marks={[50, 100, 200, 500]}
        hint={p("pitch_hint")}
        onChange={(v) => onChange({ hz: clamp(v, HZ) })}
      />
      <SliderField
        label={p("tension")}
        unit="N/m"
        value={s.tension_n_m}
        min={TENSION_N_M[0]}
        max={TENSION_N_M[1]}
        step={1}
        digits={0}
        log
        marks={[LOOSE_N_M, PRESSED_N_M]}
        hint={p("tension_hint")}
        onChange={(v) => onChange({ tension_n_m: clamp(v, TENSION_N_M) })}
      />
      <SliderField
        label={p("length")}
        unit="cm"
        value={s.length_cm}
        min={LENGTH_CM[0]}
        max={LENGTH_CM[1]}
        step={1}
        digits={0}
        marks={[60]}
        hint={p("length_hint")}
        onChange={(v) => onChange({ length_cm: clamp(v, LENGTH_CM) })}
      />
      <SliderField
        label={p("bell")}
        unit="mm"
        value={s.bell_mm}
        min={BELL_MM[0]}
        max={BELL_MM[1]}
        step={1}
        digits={0}
        marks={[30]}
        hint={p("bell_hint")}
        onChange={(v) => onChange({ bell_mm: clamp(v, BELL_MM) })}
      />
    </>
  );
}

function Tiles({ shown }: { shown: StethoscopeFigures }) {
  const { p } = useWords();
  return (
    <Figures
      tiles={[
        { key: "tube", label: p("tube_tile"), value: shown.ear_db, digits: 1, unit: "dB", note: p("tube_note") },
        { key: "open", label: p("open_tile"), value: shown.open_db, digits: 1, unit: "dB", note: p("open_note") },
        { key: "wave", label: p("wave_tile"), value: shown.wave_m, digits: 2, unit: "m" },
        { key: "air", label: p("air_tile"), value: shown.air_ml, digits: 1, unit: "ml" },
        { key: "lows", label: p("lows_tile"), value: shown.lows_db, digits: 1, unit: "dB", note: p("lows_note") },
        { key: "highs", label: p("highs_tile"), value: shown.highs_db, digits: 1, unit: "dB", note: p("highs_note") },
      ]}
    />
  );
}

function StethoscopePlay({ start }: { start: Listening }) {
  const { p } = useWords();
  const { running, setRunning } = useRunning({});
  const swing = useSwing(running);
  const [s, setS] = useState<Listening>(start);
  const shown = figures(s);
  const change = (part: Partial<Listening>) => setS((was) => ({ ...was, ...part }));

  // A check case's "Set it up": all four values.
  useCheckSetting("stethoscope", (setting) => {
    setS((was) => ({
      hz: clamp(settingNumber(setting, "hz", was.hz), HZ),
      tension_n_m: clamp(settingNumber(setting, "tension_n_m", was.tension_n_m), TENSION_N_M),
      length_cm: clamp(settingNumber(setting, "length_cm", was.length_cm), LENGTH_CM),
      bell_mm: clamp(settingNumber(setting, "bell_mm", was.bell_mm), BELL_MM),
    }));
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={<RunPauseButton running={running} started onRunningChange={setRunning} />}
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} flex flex-wrap gap-2`}>
          <Button size="sm" variant="secondary" onClick={() => change({ tension_n_m: LOOSE_N_M })}>
            {p("loose")}
          </Button>
          <Button size="sm" variant="secondary" onClick={() => change({ tension_n_m: PRESSED_N_M })}>
            {p("pressed")}
          </Button>
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <ListeningView s={s} shown={shown} swing={swing} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-2">
            <PitchChart s={s} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("caption_pitch")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <Status s={s} shown={shown} />
          <Sliders s={s} onChange={change} />
          <Tiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
