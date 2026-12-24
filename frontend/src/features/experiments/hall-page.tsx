import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import type { HallRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/hall";
import { ExhibitFrame } from "./exhibit-frame";
import { HallComputed, HallModel, HallTrick } from "./hall-sections";
import { digitsOf, StripView, VoltageChart, writeVolts } from "./hall-views";
import { useRunning } from "./play";
import { RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import { figures, STRIPS, type HallFigures, type Setup, type StripName } from "./simulate/hall";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The field's slider, mT. */
const FIELD = { most: 300, step: 10, usual: 250 } as const;
/** The other sliders for a metal, in A and µm, and for germanium, in mA and µm. */
const METAL = { per: 1, unit: "A", least: 1, step: 0.5, digits: 1, thin: 5, thick: 100, thickStep: 1 } as const;
const GERMANIUM = {
  per: 1000,
  unit: "mA",
  least: 1,
  step: 1,
  digits: 0,
  thin: 100,
  thick: 1000,
  thickStep: 10,
} as const;
const slidersOf = (name: StripName) => (STRIPS[name].most_a > 1 ? METAL : GERMANIUM);

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** How many times a second the drawn charges go along the strip: more with more current, never a flicker. */
const roundsPerS = (s: Setup) => 0.03 + (0.12 * s.current_a) / STRIPS[s.strip].most_a;

/** A strip as it is sold with its usual current, in the field that is there. */
const sold = (strip: StripName, field_mt: number): Setup => ({
  strip,
  current_a: STRIPS[strip].usual_a,
  field_mt,
  thickness_um: STRIPS[strip].thickness_um,
});

const setupOf = ({ strip, current_a, field_mt, thickness_um }: HallRequest): Setup => ({
  strip,
  current_a,
  field_mt,
  thickness_um,
});

const isStrip = (v: unknown): v is StripName => typeof v === "string" && Object.hasOwn(STRIPS, v);

/** The strip a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: "current_a" | "field_mt" | "thickness_um") => settingNumber(setting, key, current[key]);
  return {
    strip: isStrip(setting.strip) ? setting.strip : current.strip,
    current_a: n("current_a"),
    field_mt: n("field_mt"),
    thickness_um: n("thickness_um"),
  };
}

/** How often the drawn charges have gone along the strip while `running`. */
function useRounds(running: boolean, setup: Setup) {
  const [round, setRound] = useState(0);
  useFrameLoop(running, (dt) => setRound((r) => (r + dt * roundsPerS(setup)) % 1));
  return round;
}

/**
 * The current that steps aside (`experiments.hall`): a strip with a current in it and a
 * magnet at its face, from the browser port (`simulate/hall.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function HallPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const sent = defaults.data?.hall as HallRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="hall"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.hall.at.strip")}</p>
          <p>{t("experiments.hall.at.play")}</p>
        </>
      }
      whatHappens={<HallModel />}
      computed={<HallComputed />}
      sweetSpot={<HallTrick />}
    >
      {defaults.isPending || !sent ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <HallPlay start={setupOf(sent)} />
      )}
    </ExhibitFrame>
  );
}

/** The copper strip in its field, the charges on their way, for the overview. */
export function HallPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const { running } = useRunning({ preview: true, paused });
  const sent = defaults.data?.hall as HallRequest | undefined;
  const setup = sent ? setupOf(sent) : sold("copper", FIELD.usual);
  const round = useRounds(running, setup);
  if (!sent) return <PreviewPending />;
  return <StripView setup={setup} shown={figures(setup)} round={round} />;
}

/** The field, the current and the strip's thickness. */
function HallSliders({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.hall.play.${key}`);
  const here = slidersOf(setup.strip);
  const most = STRIPS[setup.strip].most_a * here.per;
  return (
    <>
      <SliderField
        label={p("field")}
        unit="mT"
        value={setup.field_mt}
        min={-FIELD.most}
        max={FIELD.most}
        step={FIELD.step}
        digits={0}
        marks={[0]}
        hint={p("field_hint")}
        onChange={(v) => onSetup({ ...setup, field_mt: clamp(v, -FIELD.most, FIELD.most) })}
      />
      <SliderField
        label={p("current")}
        unit={here.unit}
        value={setup.current_a * here.per}
        min={here.least}
        max={most}
        step={here.step}
        digits={here.digits}
        hint={p("current_hint")}
        onChange={(v) => onSetup({ ...setup, current_a: clamp(v, here.least, most) / here.per })}
      />
      <SliderField
        label={p("thickness")}
        unit="µm"
        value={setup.thickness_um}
        min={here.thin}
        max={here.thick}
        step={here.thickStep}
        digits={0}
        marks={[STRIPS[setup.strip].thickness_um]}
        hint={p("thickness_hint")}
        onChange={(v) => onSetup({ ...setup, thickness_um: clamp(v, here.thin, here.thick) })}
      />
    </>
  );
}

/** Which way the field pushes, which sign that edge takes, and so what runs. */
function statusKey(setup: Setup, shown: HallFigures): string {
  if (setup.field_mt === 0) return "none";
  return `${shown.charge > 0 ? "holes" : "electrons"}_${setup.field_mt > 0 ? "up" : "down"}`;
}

/** What is seen in words, and the figures. */
function HallReadout({ setup, shown }: { setup: Setup; shown: HallFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.hall.play.${key}`, o);
  const metal = STRIPS[setup.strip].most_a > 1;
  const tile = (key: string, value: number, unit: string) => ({
    key,
    label: p(`${key}_tile`),
    value,
    digits: digitsOf(value),
    unit,
  });
  return (
    <>
      <p className="text-sm font-medium text-primary" role="status">
        {p(`status.${statusKey(setup, shown)}`, { u: writeVolts(setup.strip, shown.voltage_v, locale) })}
      </p>
      <Figures
        tiles={
          metal
            ? [
                tile("drift", shown.drift_m_s * 1000, "mm/s"),
                tile("along", shown.along_s, "s"),
                tile("carriers", shown.carriers_m3 / 1e29, "10²⁰/mm³"),
              ]
            : [
                tile("drift", shown.drift_m_s, "m/s"),
                tile("along", shown.along_s * 1000, "ms"),
                tile("carriers", shown.carriers_m3 / 1e21, "10¹²/mm³"),
              ]
        }
      />
    </>
  );
}

function HallPlay({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const [setup, setSetup] = useState(start);
  const { running, setRunning } = useRunning({});
  const round = useRounds(running, setup);
  const shown = figures(setup);

  // A check case's "Set it up": its strip, current, field and thickness.
  useCheckSetting("hall", (setting) => {
    setSetup(setupFrom(setup, setting));
    return true;
  });

  const p = (key: string) => t(`experiments.hall.play.${key}`);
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
            onClick={() => setSetup({ ...setup, field_mt: setup.field_mt === 0 ? FIELD.usual : -setup.field_mt })}
          >
            {p("turn")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <ToggleGroup
            label={p("strip")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={setup.strip}
            onChange={(v: string) => isStrip(v) && v !== setup.strip && setSetup(sold(v, setup.field_mt))}
            options={(Object.keys(STRIPS) as StripName[]).map((name) => ({ value: name, label: p(`strips.${name}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <StripView setup={setup} shown={shown} round={round} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <VoltageChart setup={setup} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.hall.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <HallSliders setup={setup} onSetup={setSetup} />
          <HallReadout setup={setup} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
