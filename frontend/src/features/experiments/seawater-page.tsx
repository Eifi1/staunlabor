import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Switch, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { SeawaterRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/seawater";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { SeawaterComputed, SeawaterModel, SeawaterTrick } from "./seawater-sections";
import { PistonView, PressureChart } from "./seawater-views";
import { figures, PRESSURE_BAR, SALT_G_L, stroke, type Push, type PushFigures } from "./simulate/seawater";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Where the overview's piston begins, s, and how long it stands at its end before it starts anew. */
const PREVIEW = { from: 5, rest: 3 } as const;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));
/** An energy or a share with a decimal while it is small. */
const digitsOf = (value: number) => (value < 9.95 ? 1 : 0);

/** The page's words, and a number in the reader's language. */
function useWords() {
  const { t } = useTranslation();
  const locale = useLocale();
  return {
    p: (key: string, o?: Record<string, string>) => t(`experiments.seawater.play.${key}`, o),
    n: (value: number, digits: number) => formatNumber(value, digits, locale),
  };
}

/**
 * Drinking water from the sea (`experiments.seawater`): a litre of salt water pressed against a membrane, from the browser port
 * (`simulate/seawater.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function SeawaterPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.seawater as SeawaterRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="seawater"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.seawater.at.sea")}</p>
          <p>{t("experiments.seawater.at.page")}</p>
        </>
      }
      whatHappens={<SeawaterModel />}
      computed={<SeawaterComputed />}
      sweetSpot={<SeawaterTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <SeawaterPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The piston pressing at 60 bar, over and over, for the overview. */
export function SeawaterPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.seawater as SeawaterRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused = false }: { start: Push } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState<number>(PREVIEW.from);
  const done = figures(start).done_s;
  useFrameLoop(running, (dt) => setClock((was) => (was + dt) % (done + PREVIEW.rest)));
  return <PistonView push={start} now={stroke(start, clock)} seconds={clock} flowing={clock < done} />;
}

/** What this pressure brings in the end, in words. */
function useStatus(push: Push, shown: PushFigures): string {
  const { p, n } = useWords();
  if (shown.plant_kwh === null || shown.least_kwh === null) {
    return p("status.nothing", { osmotic: n(shown.osmotic_bar, 1) });
  }
  if (shown.won < 0.01) return p("status.hardly", { osmotic: n(shown.osmotic_bar, 1) });
  return p(push.exchanger ? "status.reused" : "status.wasted", {
    litres: n(100 * shown.won, digitsOf(100 * shown.won)),
    energy: n(shown.plant_kwh, digitsOf(shown.plant_kwh)),
    least: n(shown.least_kwh, 1),
  });
}

type Change = (change: Partial<Push>) => void;

function SeawaterControls({ push, shown, onChange }: { push: Push; shown: PushFigures; onChange: Change }) {
  const { p } = useWords();
  const won = 100 * shown.won;
  return (
    <>
      <SliderField
        label={p("pressure")}
        unit="bar"
        value={push.pressure_bar}
        min={PRESSURE_BAR[0]}
        max={PRESSURE_BAR[1]}
        step={0.1}
        digits={1}
        hint={p("pressure_hint")}
        onChange={(v) => onChange({ pressure_bar: clamp(v, PRESSURE_BAR) })}
      />
      <SliderField
        label={p("salt")}
        unit="g/L"
        value={push.salt_g_l}
        min={SALT_G_L[0]}
        max={SALT_G_L[1]}
        step={0.1}
        digits={1}
        marks={[35]}
        hint={p("salt_hint")}
        onChange={(v) => onChange({ salt_g_l: clamp(v, SALT_G_L) })}
      />
      <Switch
        label={p("exchanger")}
        description={p("exchanger_hint")}
        checked={push.exchanger}
        onCheckedChange={(exchanger) => onChange({ exchanger })}
      />
      <Figures
        tiles={[
          { key: "won", label: p("won_tile"), value: won, digits: digitsOf(won), unit: "%" },
          { key: "brine", label: p("brine_tile"), value: shown.brine_g_l, digits: 0, unit: "g/L" },
          { key: "osmotic", label: p("osmotic_tile"), value: shown.osmotic_bar, digits: 1, unit: "bar" },
          {
            key: "plant",
            label: p("plant_tile"),
            value: shown.plant_kwh,
            digits: digitsOf(shown.plant_kwh ?? 0),
            unit: "kWh/m³",
            note: shown.plant_kwh === null ? p("none") : undefined,
          },
          {
            key: "least",
            label: p("least_tile"),
            value: shown.least_kwh,
            digits: 1,
            unit: "kWh/m³",
            note: shown.least_kwh === null ? p("none") : undefined,
          },
        ]}
      />
    </>
  );
}

function SeawaterPlay({ start }: { start: Push }) {
  const { t } = useTranslation();
  const { p } = useWords();
  const { running, setRunning } = useRunning({});
  const [push, setPush] = useState<Push>(start);
  const [clock, setClock] = useState(running ? 0 : figures(start).done_s);
  const shown = useMemo(() => figures(push), [push]);
  const status = useStatus(push, shown);
  const moving = running && clock < shown.done_s;
  useFrameLoop(moving, (dt) => setClock((was) => Math.min(shown.done_s, was + dt)));

  /** A piston that has come to rest goes to the new setting's rest at once, one on its way goes on; from a push too weak it starts. */
  const set = (next: Push) => {
    const done = figures(next).done_s;
    setPush(next);
    if (shown.done_s === 0 && running) setClock(0);
    else if (clock >= shown.done_s) setClock(done);
  };
  const run = (go: boolean) => {
    if (go && clock >= shown.done_s) setClock(0);
    setRunning(go);
  };

  // A check case's "Set it up": its water, its pressure, with the exchanger or without.
  useCheckSetting("seawater", (setting) => {
    set({
      salt_g_l: clamp(settingNumber(setting, "salt_g_l", push.salt_g_l), SALT_G_L),
      pressure_bar: clamp(settingNumber(setting, "pressure_bar", push.pressure_bar), PRESSURE_BAR),
      exchanger: setting.exchanger !== "no",
    });
    return true;
  });

  const now = stroke(push, clock);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={moving}
            onRunningChange={run}
            started={clock > 0 && clock < shown.done_s}
            disabled={shown.done_s === 0}
          />
          <RestartButton onClick={() => setClock(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <PistonView push={push} now={now} seconds={clock} flowing={clock < shown.done_s} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <PressureChart push={push} shown={shown} now={now} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.seawater.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <SeawaterControls push={push} shown={shown} onChange={(change) => set({ ...push, ...change })} />
        </div>
      </div>
    </WidgetCard>
  );
}
