import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { LightstringRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/lightstring";
import { ExhibitFrame } from "./exhibit-frame";
import { LightstringComputed, LightstringModel, LightstringTrick } from "./lightstring-sections";
import { StringsView } from "./lightstring-views";
import { useRunning } from "./play";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { figures, mostFailed, type LightstringFigures, type Setup } from "./simulate/lightstring";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The sliders' ends: the supply, V; the lamps; each one's power, W; a bridge's resistance, per cent of a lamp's. */
const SUPPLY = { min: 12, max: 230, step: 1 } as const;
const LAMPS = { min: 4, max: 50, step: 1 } as const;
const POWER = { min: 0.2, max: 7, step: 0.1 } as const;
const BRIDGE = { min: 0, max: 100, step: 5 } as const;

/** The preview: so many burnt out, one count after the other, each for so many seconds. */
const PREVIEW = { failed: [1, 2, 3, 0], each_s: 2 } as const;

/** A typed number is kept by the field even beyond the slider's ends; the page takes the nearest it can be. */
const clamp = (v: number, { min, max }: { min: number; max: number }) => Math.min(max, Math.max(min, v));

/**
 * The string of lights with a gap (`experiments.lightstring`): one burnt-out lamp in three wirings, from the browser port
 * (`simulate/lightstring.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function LightstringPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.lightstring as LightstringRequest | undefined;
  const [chosen, setChosen] = useState<Setup | null>(null);
  const setup = chosen ?? start ?? null;
  return (
    <ExhibitFrame
      exhibit="lightstring"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.lightstring.at.strings")}</p>
          <p>{t("experiments.lightstring.at.gap")}</p>
        </>
      }
      whatHappens={<LightstringModel />}
      computed={<LightstringComputed />}
      sweetSpot={<LightstringTrick setup={setup} />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <LightstringPlay setup={setup} onSetup={setChosen} />
      )}
    </ExhibitFrame>
  );
}

/** One lamp after the other burning out, then all replaced, for the overview. */
export function LightstringPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.lightstring as LightstringRequest | undefined;
  return start ? <LightstringLoop start={start} paused={paused} /> : <PreviewPending />;
}

function LightstringLoop({ start, paused = false }: { start: Setup } & Omit<PreviewMode, "preview">) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((c) => c + dt));
  const failed = PREVIEW.failed[Math.floor(clock / PREVIEW.each_s) % PREVIEW.failed.length];
  return <StringsView setup={{ ...start, failed }} />;
}

/** What the three strings do, as one sentence each. */
function useStatus(setup: Setup, shown: LightstringFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const values: Record<string, string> = {
    lamps: formatNumber(setup.lamps, 0, locale),
    left: formatNumber(setup.lamps - setup.failed, 0, locale),
    own: formatNumber(shown.lamp_v, 2, locale),
    volts: formatNumber(shown.left_v, 2, locale),
    light: formatNumber(shown.light, 2, locale),
  };
  const raised = values.volts === values.own ? "same" : shown.rough ? "rough" : "more";
  return t(`experiments.lightstring.play.status.${setup.failed === 0 ? "whole" : raised}`, values);
}

function LightstringSliders({ setup, onChange }: { setup: Setup; onChange: (next: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.lightstring.play.${key}`);
  const failed = { min: 0, max: mostFailed(setup.lamps), step: 1 };
  return (
    <>
      <SliderField
        label={p("failed")}
        unit=""
        value={setup.failed}
        {...failed}
        digits={0}
        onChange={(v) => onChange({ failed: Math.round(clamp(v, failed)) })}
      />
      <SliderField
        label={p("lamps")}
        unit=""
        value={setup.lamps}
        {...LAMPS}
        digits={0}
        hint={p("lamps_hint")}
        onChange={(v) => {
          const lamps = Math.round(clamp(v, LAMPS));
          onChange({ lamps, failed: Math.min(setup.failed, mostFailed(lamps)) });
        }}
      />
      <SliderField
        label={p("bridge")}
        unit="%"
        value={100 * setup.bridge}
        {...BRIDGE}
        digits={0}
        hint={p("bridge_hint")}
        onChange={(v) => onChange({ bridge: clamp(v, BRIDGE) / 100 })}
      />
      <SliderField
        label={p("supply")}
        unit="V"
        value={setup.supply_v}
        {...SUPPLY}
        digits={0}
        hint={p("supply_hint")}
        onChange={(v) => onChange({ supply_v: clamp(v, SUPPLY) })}
      />
      <SliderField
        label={p("power")}
        unit="W"
        value={setup.lamp_w}
        {...POWER}
        digits={1}
        hint={p("power_hint")}
        onChange={(v) => onChange({ lamp_w: clamp(v, POWER) })}
      />
    </>
  );
}

function LightstringPlay({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.lightstring.play.${key}`);
  const shown = figures(setup);
  const status = useStatus(setup, shown);
  const change = (next: Partial<Setup>) => onSetup({ ...setup, ...next });

  // A check case's "Set it up": the whole string.
  useCheckSetting("lightstring", (setting) => {
    onSetup({
      supply_v: settingNumber(setting, "supply_v", setup.supply_v),
      lamps: settingNumber(setting, "lamps", setup.lamps),
      failed: settingNumber(setting, "failed", setup.failed),
      lamp_w: settingNumber(setting, "lamp_w", setup.lamp_w),
      bridge: settingNumber(setting, "bridge", setup.bridge),
    });
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button
            variant="secondary"
            size="sm"
            disabled={setup.failed >= mostFailed(setup.lamps)}
            onClick={() => change({ failed: setup.failed + 1 })}
          >
            {p("burn")}
          </Button>
          <Button variant="secondary" size="sm" disabled={setup.failed === 0} onClick={() => change({ failed: 0 })}>
            {p("replace")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <StringsView setup={setup} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <LightstringSliders setup={setup} onChange={change} />
          <Figures
            title={p("figures")}
            tiles={[
              { key: "life", label: p("life"), value: 100 * shown.life, digits: 1, unit: "%" },
              { key: "string", label: p("string_light"), value: 100 * shown.string_light, digits: 0, unit: "%" },
              { key: "whole", label: p("whole"), value: 1000 * shown.whole_a, digits: 1, unit: "mA" },
              { key: "bridged", label: p("bridged"), value: 1000 * shown.bridged_a, digits: 1, unit: "mA" },
              { key: "parallel", label: p("parallel"), value: 1000 * shown.parallel_a, digits: 1, unit: "mA" },
            ]}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
