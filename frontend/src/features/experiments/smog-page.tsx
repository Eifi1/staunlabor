import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { SmogRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/smog";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { PARK_NOX_PPB, figures, type Smog, type SmogFigures } from "./simulate/smog";
import { SmogComputed, SmogModel, SmogTrick } from "./smog-sections";
import { DayChart, MOST_NOX_PPB, SceneView } from "./smog-views";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The run: so many hours of the day in one of the reader's seconds. */
const PACE = 1;
/** The sliders' ends, ppb: the exhaust from the park's up, and what the region's air brings. */
const NOX = [PARK_NOX_PPB, MOST_NOX_PPB] as const;
const REGION = [20, 120] as const;
/** The traffic the buttons set, as the NOx in the street's air, ppb. */
const TRAFFIC = [
  { key: "little", nox: 20 },
  { key: "much", nox: 80 },
  { key: "jam", nox: 200 },
] as const;
/** The preview: from this hour on, so many hours a second. */
const PREVIEW = { from_h: 8, per_s: 2 } as const;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The setting a check case asks for, over the reader's. */
const smogFrom = (setting: CheckSetting, now: Smog): Smog => ({
  hour: settingNumber(setting, "hour", now.hour),
  nox_ppb: settingNumber(setting, "nox_ppb", now.nox_ppb),
  ox_ppb: settingNumber(setting, "ox_ppb", now.ox_ppb),
  sun: settingNumber(setting, "sun", now.sun),
});

/**
 * The smog that needs the Sun (`experiments.smog`): the balance of ozone, nitrogen dioxide and nitric oxide in a park and at a street
 * over a June day, from the browser port (`simulate/smog.ts`, held to the engine by `simulate.test.ts`). No route: the start comes
 * with the defaults.
 */
export function SmogPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.smog as SmogRequest | undefined) ?? null;
  const [chosen, setChosen] = useState<Smog | null>(null);
  const smog = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="smog"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.smog.at.places")}</p>
          <p>{t("experiments.smog.at.page")}</p>
        </>
      }
      whatHappens={<SmogModel />}
      computed={<SmogComputed />}
      sweetSpot={<SmogTrick smog={smog} />}
    >
      {defaults.isPending || !smog ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <SmogPlay smog={smog} onSmog={(step) => setChosen((now) => step(now ?? smog))} />
      )}
    </ExhibitFrame>
  );
}

/** The day over the park and the street, for the overview. */
export function SmogPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.smog as SmogRequest | undefined;
  return start ? <SmogLoop smog={start} paused={paused} /> : <PreviewPending />;
}

function SmogLoop({ smog, paused = false }: { smog: Smog } & Omit<PreviewMode, "preview">) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((c) => c + dt));
  const now = { ...smog, hour: (PREVIEW.from_h + PREVIEW.per_s * clock) % 24 };
  return <SceneView smog={now} shown={figures(now)} />;
}

/** What the line says, by the whole ppb it shows: as much ozone at both places, no light, or the street behind the park. */
function statusOf(shown: SmogFigures): "even" | "dark" | "less" {
  if (Math.round(shown.park.ozone) === Math.round(shown.street.ozone)) return "even";
  return shown.splits_per_h === 0 ? "dark" : "less";
}

function SmogSliders({ smog, onChange }: { smog: Smog; onChange: (part: Partial<Smog>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.smog.play.${key}`);
  return (
    <>
      <SliderField
        label={p("nox")}
        unit="ppb"
        value={smog.nox_ppb}
        min={NOX[0]}
        max={NOX[1]}
        step={5}
        digits={0}
        hint={p("nox_hint")}
        onChange={(v) => onChange({ nox_ppb: clamp(v, ...NOX) })}
      />
      <SliderField
        label={p("sun")}
        unit="%"
        value={100 * smog.sun}
        min={0}
        max={100}
        step={5}
        digits={1}
        hint={p("sun_hint")}
        onChange={(v) => onChange({ sun: clamp(v, 0, 100) / 100 })}
      />
      <SliderField
        label={p("region")}
        unit="ppb"
        value={smog.ox_ppb}
        min={REGION[0]}
        max={REGION[1]}
        step={5}
        digits={1}
        hint={p("region_hint")}
        onChange={(v) => onChange({ ox_ppb: clamp(v, ...REGION) })}
      />
    </>
  );
}

function SmogTiles({ shown }: { shown: SmogFigures }) {
  const { t } = useTranslation();
  const tile = (key: string, value: number, digits: number, unit = "ppb") => ({
    key,
    label: t(`experiments.smog.play.${key}`),
    value,
    digits,
    unit,
  });
  return (
    <Figures
      tiles={[
        tile("ozone_park", shown.park.ozone, 1),
        tile("ozone_street", shown.street.ozone, 1),
        tile("both_park", shown.park.oxidant, 1),
        tile("both_street", shown.street.oxidant, 1),
        tile("splits", shown.splits_per_h, 1, "1/h"),
      ]}
    />
  );
}

function SmogPlay({ smog, onSmog }: { smog: Smog; onSmog: (step: (now: Smog) => Smog) => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.smog.play.${key}`);
  const { running, setRunning } = useRunning({ initially: false });
  const [begun, setBegun] = useState(false);
  const shown = figures(smog);

  // One day after the other: the same day, as long as the reader lets it run.
  useFrameLoop(running, (dt) => onSmog((now) => ({ ...now, hour: (now.hour + PACE * dt) % 24 })));

  // A check case's "Set it up": its hour, its exhaust, its air and its light.
  useCheckSetting("smog", (setting) => {
    setRunning(false);
    onSmog((now) => smogFrom(setting, now));
    return true;
  });

  const run = (on: boolean) => {
    setBegun(true);
    setRunning(on);
  };
  const change = (part: Partial<Smog>) => onSmog((now) => ({ ...now, ...part }));
  const whole = (ppb: number) => formatNumber(ppb, 0, locale);

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={run} started={begun} />
          <RestartButton onClick={() => change({ hour: 0 })} onRunningChange={run} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <SceneView smog={smog} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <DayChart smog={smog} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("chart_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <div className="flex flex-wrap gap-2" role="group" aria-label={p("traffic")}>
            {TRAFFIC.map(({ key, nox }) => (
              <Button
                key={key}
                variant={smog.nox_ppb === nox ? "accent" : "secondary"}
                size="sm"
                aria-pressed={smog.nox_ppb === nox}
                onClick={() => change({ nox_ppb: nox })}
              >
                {p(key)}
              </Button>
            ))}
          </div>
          <p className="text-sm font-medium text-primary" role="status">
            {t(`experiments.smog.play.status.${statusOf(shown)}`, {
              park: whole(shown.park.ozone),
              street: whole(shown.street.ozone),
            })}
          </p>
          <div className="space-y-4">
            {/* The day stops for a reader who sets the hour, or the next frame would write over it. */}
            <div onFocusCapture={() => setRunning(false)}>
              <SliderField
                label={p("hour")}
                unit="h"
                value={smog.hour}
                min={0}
                max={24}
                step={0.5}
                digits={1}
                hint={p("hour_hint")}
                onChange={(v) => {
                  setRunning(false);
                  change({ hour: clamp(v, 0, 24) });
                }}
              />
            </div>
            <SmogSliders smog={smog} onChange={change} />
          </div>
          <SmogTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
