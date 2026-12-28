import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatSig } from "@/shared/lib/format";
import type { SmokealarmRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/smokealarm";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import { DROP_PCT, figures, MASS_MG_M3, SIZE_UM, type Smoke, type SmokeFigures } from "./simulate/smokealarm";
import { SmokealarmComputed, SmokealarmModel, SmokealarmTrick } from "./smokealarm-sections";
import { AlarmChart, SceneView } from "./smokealarm-views";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How long the smoke takes to become ten times as dense, in the reader's seconds. */
const TENFOLD_S = 3;
/** The two fires' buttons: a size from the middle of what the paper gives for each. */
const PRESETS = [
  { key: "flames", size_um: 0.2 },
  { key: "embers", size_um: 1 },
] as const;
/** The overview: each fire in turn, its smoke from nearly none to the slider's end and a rest. */
const PREVIEW_S = 14;
/** Two alarms this close to each other are told as a draw. */
const DRAW = 1.03;

const clamp = (v: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, v));
/** As many digits after the point as make three that count. */
const digitsOf = (value: number) => Math.min(5, Math.max(0, 2 - Math.floor(Math.log10(value))));
const denser = (mass: number, seconds: number) => Math.min(MASS_MG_M3[1], mass * 10 ** (seconds / TENFOLD_S));

/**
 * How a smoke alarm notices smoke (`experiments.smokealarm`): an ion chamber and a light chamber in the same smoke, which
 * thickens until both sound, from the browser port (`simulate/smokealarm.ts`, held to the engine by `simulate.test.ts`).
 * No route: the start comes with the defaults.
 */
export function SmokealarmPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.smokealarm as SmokealarmRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="smokealarm"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.smokealarm.at.two")}</p>
          <p>{t("experiments.smokealarm.at.you")}</p>
        </>
      }
      whatHappens={<SmokealarmModel />}
      computed={<SmokealarmComputed />}
      sweetSpot={<SmokealarmTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <SmokealarmPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** Flames and embers in turn, their smoke growing denser, for the overview. */
export function SmokealarmPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const { running } = useRunning({ preview: true, paused });
  const [time, setTime] = useState(0);
  useFrameLoop(running, (dt) => setTime((s) => s + dt));
  const start = defaults.data?.smokealarm as SmokealarmRequest | undefined;
  if (!start) return <PreviewPending />;
  const { size_um } = PRESETS[Math.floor(time / PREVIEW_S) % PRESETS.length];
  const smoke: Smoke = { ...start, size_um, mass_mg_m3: denser(MASS_MG_M3[0], time % PREVIEW_S) };
  return <SceneView smoke={smoke} shown={figures(smoke)} time={time} />;
}

/** The status line's key: who sounds, and with both, who was the first as the smoke thickened. */
function stageOf(f: SmokeFigures): string {
  if (!f.ion_sounds && !f.light_sounds) return "none";
  if (!f.light_sounds) return "ion_only";
  if (!f.ion_sounds) return "light_only";
  const ratio = f.light_alarm_mg / f.ion_alarm_mg;
  if (ratio < DRAW && ratio > 1 / DRAW) return "both_even";
  return ratio > 1 ? "both_ion" : "both_light";
}

/** The droplets' size, the smoke and the ion alarm's threshold. */
function Sliders({ smoke, onChange }: { smoke: Smoke; onChange: (next: Partial<Smoke>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.smokealarm.play.${key}`);
  return (
    <>
      <SliderField
        label={p("size")}
        unit="µm"
        value={smoke.size_um}
        min={SIZE_UM[0]}
        max={SIZE_UM[1]}
        step={0.01}
        digits={2}
        log
        marks={PRESETS.map(({ size_um }) => size_um)}
        hint={p("size_hint")}
        onChange={(v) => onChange({ size_um: clamp(v, SIZE_UM) })}
      />
      <SliderField
        label={p("mass")}
        unit="mg/m³"
        value={smoke.mass_mg_m3}
        min={MASS_MG_M3[0]}
        max={MASS_MG_M3[1]}
        step={0.1}
        digits={1}
        log
        hint={p("mass_hint")}
        onChange={(v) => onChange({ mass_mg_m3: clamp(v, MASS_MG_M3) })}
      />
      <SliderField
        label={p("drop")}
        unit="%"
        value={smoke.drop_pct}
        min={DROP_PCT[0]}
        max={DROP_PCT[1]}
        step={1}
        digits={0}
        marks={[23]}
        hint={p("drop_hint")}
        onChange={(v) => onChange({ drop_pct: clamp(v, DROP_PCT) })}
      />
    </>
  );
}

/** What is seen in words, and the figures. */
function Readout({ shown }: { shown: SmokeFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.smokealarm.play.${key}`, o);
  const n = (v: number) => formatSig(v, locale, 3);
  const many = shown.per_cm3 >= 1e6;
  const mass = (key: string, value: number) => ({ key, label: p(key), value, digits: digitsOf(value), unit: "mg/m³" });
  const [number, lost] = [many ? shown.per_cm3 / 1e6 : shown.per_cm3, 100 * shown.lost_1m];
  return (
    <>
      <StatusLine>
        {p(`status.${stageOf(shown)}`, {
          left: n(100 * shown.current_left),
          // Not yet sounding is not yet 100 %, however it rounds.
          share: n(Math.min(99.9, 100 * shown.light_share)),
          ion: n(shown.ion_alarm_mg),
          light: n(shown.light_alarm_mg),
        })}
      </StatusLine>
      <Figures
        tiles={[
          mass("ion_alarm", shown.ion_alarm_mg),
          mass("light_alarm", shown.light_alarm_mg),
          { key: "even", label: p("even"), value: shown.even_um, digits: 2, unit: "µm" },
          {
            key: "number",
            label: p("number"),
            value: number,
            digits: many ? digitsOf(number) : 0,
            unit: many ? p("millions") : undefined,
          },
          { key: "lost", label: p("lost"), value: lost, digits: digitsOf(lost), unit: "%" },
        ]}
      />
    </>
  );
}

function SmokealarmPlay({ start }: { start: Smoke }) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ initially: false });
  const [smoke, setSmoke] = useState<Smoke>(start);
  const [time, setTime] = useState(0);
  const shown = figures(smoke);
  const full = smoke.mass_mg_m3 >= MASS_MG_M3[1];

  useFrameLoop(running, (dt) => {
    const mass_mg_m3 = denser(smoke.mass_mg_m3, dt);
    setTime((s) => s + dt);
    setSmoke({ ...smoke, mass_mg_m3 });
    if (mass_mg_m3 >= MASS_MG_M3[1]) setRunning(false);
  });

  /** By hand: the smoke stops growing. */
  const change = (next: Partial<Smoke>) => {
    setRunning(false);
    setSmoke({ ...smoke, ...next });
  };
  /** As dense as it goes already: the same smoke from the start. */
  const run = (on: boolean) => {
    if (on && full) setSmoke({ ...smoke, mass_mg_m3: MASS_MG_M3[0] });
    setRunning(on);
  };

  // A check case's "Set it up": its droplets, its smoke and its threshold.
  useCheckSetting("smokealarm", (setting) => {
    change({
      size_um: settingNumber(setting, "size_um", smoke.size_um),
      mass_mg_m3: settingNumber(setting, "mass_mg_m3", smoke.mass_mg_m3),
      drop_pct: settingNumber(setting, "drop_pct", smoke.drop_pct),
    });
    return true;
  });

  const p = (key: string) => t(`experiments.smokealarm.${key}`);
  return (
    <WidgetCard
      title={p("play.title")}
      hint={p("play.hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={run} started={smoke.mass_mg_m3 > MASS_MG_M3[0]} />
          <RestartButton onClick={() => change({ mass_mg_m3: MASS_MG_M3[0] })} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} flex flex-wrap gap-2`}>
          {PRESETS.map(({ key, size_um }) => (
            <Button
              key={key}
              size="sm"
              variant="secondary"
              aria-pressed={smoke.size_um === size_um}
              onClick={() => change({ size_um, mass_mg_m3: MASS_MG_M3[0] })}
            >
              {p(`play.preset.${key}`)}
            </Button>
          ))}
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <SceneView smoke={smoke} shown={shown} time={time} />
            <figcaption className="text-center text-caption text-muted">{p("play.caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <AlarmChart smoke={smoke} />
            <figcaption className="text-center text-caption text-muted">{p("chart.caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <Sliders smoke={smoke} onChange={change} />
          <Readout shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
