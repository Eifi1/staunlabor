import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { FeelRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/feel";
import { ExhibitFrame } from "./exhibit-frame";
import { FeelComputed, FeelModel, FeelTrick } from "./feel-sections";
import { CurrentChart, SceneView } from "./feel-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { figures, KINDS, KNOB_V, resistanceOhm, SKINS, type FeelFigures, type Kind, type Skin } from "./simulate/feel";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Everything the reader sets: the knob, the fingers' skin, the current. */
type Setup = FeelRequest;

/** How fast the knob turns up by itself, volts a second, as a visitor turns it slowly. */
const RATE_V_S = 2;
/** The preview's loop: up to the knob's end in five seconds, a second's rest. */
const PREVIEW = { rate: 5, loop: 6 } as const;
/** The knob's step, volts. */
const STEP_V = 0.1;

const clamp = (v: number) => Math.min(KNOB_V, Math.max(0, v));

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const skin = SKINS.find((s) => s === setting.skin) ?? current.skin;
  const kind = KINDS.find((k) => k === setting.kind) ?? current.kind;
  return { volts: clamp(settingNumber(setting, "volts", current.volts)), skin, kind };
}

/** The knob's first step at which the first of the measured may feel it. */
function firstStep(shown: FeelFigures): number {
  const first = Math.min(...shown.groups.map((g) => g.first_v));
  // A hair under the step, so a voltage that is a step's multiple stays on it.
  return clamp(Math.ceil(first / STEP_V - 1e-9) * STEP_V);
}

/**
 * Feeling a current (`experiments.feel`): two fingertips on two contacts, a
 * knob that raises the voltage, the band of currents it drives and who of
 * the measured may feel it, from the browser port (`simulate/feel.ts`, held
 * to the engine by `simulate.test.ts`). No route: the start comes with the
 * defaults.
 */
export function FeelPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.feel as FeelRequest | undefined) ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="feel"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.feel.at.contacts")}</p>
          <p>{t("experiments.feel.at.skin")}</p>
          <p>{t("experiments.feel.at.here")}</p>
        </>
      }
      whatHappens={<FeelModel />}
      computed={<FeelComputed />}
      sweetSpot={<FeelTrick />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <FeelPlay setup={setup} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** The knob turned up across dry fingertips, again and again, for the overview. */
export function FeelPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.feel as FeelRequest | undefined;
  return start ? <FeelPlay setup={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: the band of currents, then who of the measured may feel it. */
function statusOf(t: (key: string, o?: Record<string, string>) => string, shown: FeelFigures, locale: string) {
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const s = (key: string, values?: Record<string, string>) => t(`experiments.feel.play.status.${key}`, values);
  const band = s("band", { u: n(shown.volts, 1), low: n(shown.low_ma, 3), high: n(shown.high_ma, 3) });
  if (shown.groups.every((g) => g.state === "all")) return `${band} ${s("all")}`;
  if (shown.groups.every((g) => g.state === "none")) {
    return `${band} ${s("none", { first: n(Math.min(...shown.groups.map((g) => g.first_v)), 2) })}`;
  }
  return `${band} ${s("some", { all: n(Math.max(...shown.groups.map((g) => g.all_v)), 1) })}`;
}

/** The fingers' skin and the current, above the views. */
function FeelChoices({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.feel.play.${key}`);
  return (
    <div className="flex flex-wrap items-end gap-3">
      <ToggleGroup
        label={p("skin")}
        labelPlacement="above"
        size="sm"
        value={setup.skin}
        onChange={(v: Skin) => onSetup({ ...setup, skin: v })}
        options={SKINS.map((s) => ({ value: s, label: p(s) }))}
      />
      <ToggleGroup
        label={p("kind")}
        labelPlacement="above"
        size="sm"
        value={setup.kind}
        onChange={(v: Kind) => onSetup({ ...setup, kind: v })}
        options={KINDS.map((k) => ({ value: k, label: p(k) }))}
      />
    </div>
  );
}

/** The knob, what is felt and the figures, in the column beside the views. */
function FeelControls({ setup, onSetup, shown }: { setup: Setup; onSetup: (next: Setup) => void; shown: FeelFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.feel.play.${key}`, o);
  const [least, most] = resistanceOhm(setup.skin);
  return (
    <>
      <SliderField
        label={p("volts")}
        unit="V"
        value={setup.volts}
        min={0}
        max={KNOB_V}
        step={STEP_V}
        digits={1}
        marks={[firstStep(shown)]}
        hint={p("volts_hint")}
        onChange={(v) => onSetup({ ...setup, volts: clamp(v) })}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {statusOf(t, shown, locale)}
      </p>
      <Figures
        tiles={[
          { key: "low", label: p("low"), value: shown.low_ma, digits: 3, unit: "mA" },
          { key: "high", label: p("high"), value: shown.high_ma, digits: 3, unit: "mA" },
          {
            key: "first",
            label: p("first"),
            value: Math.min(...shown.groups.map((g) => g.first_v)),
            digits: 2,
            unit: "V",
          },
          { key: "all", label: p("all"), value: Math.max(...shown.groups.map((g) => g.all_v)), digits: 1, unit: "V" },
          { key: "pooled", label: p("pooled"), value: shown.pooled_ma, digits: 3, unit: "mA" },
          {
            key: "skin",
            label: p("resistance"),
            value: least / 1000,
            digits: 1,
            unit: "kΩ",
            note: p("resistance_note", { most: formatNumber(most / 1000, 1, locale) }),
          },
        ]}
      />
    </>
  );
}

function FeelPlay({
  setup,
  onSetup,
  preview = false,
  paused = false,
}: { setup: Setup; onSetup?: (next: Setup) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [clock, setClock] = useState(0);
  const volts = preview ? clamp((clock % PREVIEW.loop) * PREVIEW.rate) : setup.volts;
  const shown = figures({ ...setup, volts });

  useFrameLoop(running, (dt) => {
    if (preview) {
      setClock((c) => c + dt);
      return;
    }
    const next = clamp(setup.volts + RATE_V_S * dt);
    onSetup?.({ ...setup, volts: next });
    if (next >= KNOB_V) setRunning(false);
  });

  // A check case's "Set it up": its voltage, skin and current, the knob still.
  useCheckSetting("feel", (setting) => {
    if (preview || !onSetup) return false;
    setRunning(false);
    onSetup(setupFrom(setup, setting));
    return true;
  });

  const scene = <SceneView shown={shown} skin={setup.skin} />;
  if (preview || !onSetup) return scene;

  const p = (key: string) => t(`experiments.feel.play.${key}`);
  /** Run turns the knob up from where it stands, from naught once it is at its end. */
  const run = (on: boolean) => {
    if (on && setup.volts >= KNOB_V) onSetup({ ...setup, volts: 0 });
    setRunning(on);
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={run} />
          <RestartButton onRunningChange={setRunning} onClick={() => onSetup({ ...setup, volts: 0 })} />
          <Button
            variant="secondary"
            size="sm"
            disabled={setup.volts === firstStep(shown)}
            onClick={() => {
              setRunning(false);
              onSetup({ ...setup, volts: firstStep(shown) });
            }}
          >
            {p("to_first")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <FeelChoices setup={setup} onSetup={onSetup} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <CurrentChart shown={shown} skin={setup.skin} kind={setup.kind} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.feel.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <FeelControls setup={setup} onSetup={onSetup} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
