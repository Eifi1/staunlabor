import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { EggcatchRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { EggcatchComputed, EggcatchModel, EggcatchTrick } from "./eggcatch-sections";
import { FLIGHT_M, ForceChart, SceneView } from "./eggcatch-views";
import { CHECKS } from "./checks/eggcatch";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  BREAK_N,
  CATCHERS,
  GIVE_M,
  MASS_G,
  SPEED_MS,
  figures,
  type Catcher,
  type EggFigures,
  type Setup,
} from "./simulate/eggcatch";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How long the drawn flight takes on the screen, s; the stop goes at the same pace. */
const FLIGHT_S = 1;
/** The preview: how long each catcher is shown, s, and their order. */
const PREVIEW = { each: 3.4, order: ["sheet", "wall", "hands"] } as const;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** Seconds of the throw in a second of the reader's: the drawn flight always takes `FLIGHT_S`. */
const paceOf = (setup: Setup) => FLIGHT_M / setup.speed_ms / FLIGHT_S;

/** Where the throw stands `clock` seconds after its start on the screen: the share of the flight, and the time since the
 *  egg touched. */
function momentOf(setup: Setup, clock: number): { flown: number; sinceTouch: number } {
  return { flown: Math.min(1, clock / FLIGHT_S), sinceTouch: Math.max(0, clock - FLIGHT_S) * paceOf(setup) };
}

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: "speed_ms" | "give_m" | "mass_g" | "break_n") => settingNumber(setting, key, current[key]);
  return {
    catcher: CATCHERS.find((catcher) => catcher === setting.catcher) ?? current.catcher,
    speed_ms: n("speed_ms"),
    give_m: n("give_m"),
    mass_g: n("mass_g"),
    break_n: n("break_n"),
  };
}

/**
 * The egg in the sheet (`experiments.eggcatch`): one throw, stopped by a wall, a sheet or two hands drawn back, with the
 * force on the shell over the way it is given. From the browser port (`simulate/eggcatch.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function EggcatchPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.eggcatch as EggcatchRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="eggcatch"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.eggcatch.at.egg")}</p>
          <p>{t("experiments.eggcatch.at.page")}</p>
        </>
      }
      whatHappens={<EggcatchModel />}
      computed={<EggcatchComputed />}
      sweetSpot={<EggcatchTrick start={start ?? null} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <EggcatchPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The same throw into the sheet, against the wall and into the hands, again and again, for the overview. */
export function EggcatchPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.eggcatch as EggcatchRequest | undefined;
  return start ? <PreviewPlay setup={start} preview paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ setup, preview = false, paused = false }: { setup: Setup } & PreviewMode) {
  const { running } = useRunning({ preview, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((c) => c + dt));
  const shown = { ...setup, catcher: PREVIEW.order[Math.floor(clock / PREVIEW.each) % PREVIEW.order.length] };
  return <SceneView setup={shown} {...momentOf(shown, clock % PREVIEW.each)} />;
}

/** The throw, the way and the egg, in the column beside the views. */
function EggcatchSliders({ setup, onChange }: { setup: Setup; onChange: (next: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.eggcatch.play.${key}`);
  return (
    <>
      <SliderField
        label={p("give")}
        unit="cm"
        value={100 * setup.give_m}
        min={100 * GIVE_M[0]}
        max={100 * GIVE_M[1]}
        step={0.1}
        digits={1}
        disabled={setup.catcher === "wall"}
        hint={p(setup.catcher === "wall" ? "give_wall" : "give_hint")}
        onChange={(v) => onChange({ give_m: clamp(v / 100, GIVE_M) })}
      />
      <SliderField
        label={p("speed")}
        unit="m/s"
        value={setup.speed_ms}
        min={SPEED_MS[0]}
        max={SPEED_MS[1]}
        step={0.1}
        digits={1}
        hint={p("speed_hint")}
        onChange={(v) => onChange({ speed_ms: clamp(v, SPEED_MS) })}
      />
      <SliderField
        label={p("break")}
        unit="N"
        value={setup.break_n}
        min={BREAK_N[0]}
        max={BREAK_N[1]}
        step={0.1}
        digits={1}
        hint={p("break_hint")}
        onChange={(v) => onChange({ break_n: clamp(v, BREAK_N) })}
      />
      <SliderField
        label={p("mass")}
        unit="g"
        value={setup.mass_g}
        min={MASS_G[0]}
        max={MASS_G[1]}
        step={1}
        digits={0}
        hint={p("mass_hint")}
        onChange={(v) => onChange({ mass_g: clamp(v, MASS_G) })}
      />
    </>
  );
}

function EggcatchTiles({ shown }: { shown: EggFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.eggcatch.play.${key}`);
  const small = shown.energy_j < 0.1;
  return (
    <Figures
      tiles={[
        { key: "force", label: p("force"), value: shown.force_n, digits: shown.force_n < 100 ? 1 : 0, unit: "N" },
        { key: "stop", label: p("stop"), value: 1000 * shown.stop_s, digits: 1, unit: "ms" },
        { key: "decel", label: p("decel"), value: shown.decel_g, digits: shown.decel_g < 100 ? 1 : 0, unit: "g" },
        { key: "least_sheet", label: p("least_sheet"), value: 100 * shown.least_sheet_m, digits: 1, unit: "cm" },
        { key: "least_hands", label: p("least_hands"), value: 100 * shown.least_hands_m, digits: 1, unit: "cm" },
        { key: "most", label: p("most"), value: shown.most_speed_ms, digits: 1, unit: "m/s" },
        { key: "momentum", label: p("momentum"), value: shown.momentum_ns, digits: small ? 3 : 2, unit: "N s" },
        {
          key: "energy",
          label: p("energy"),
          value: small ? 1000 * shown.energy_j : shown.energy_j,
          digits: small ? 1 : 2,
          unit: small ? "mJ" : "J",
        },
        { key: "shell", label: p("shell"), value: 1000 * shown.egg_energy_j, digits: 1, unit: "mJ" },
        { key: "drop", label: p("drop"), value: 1000 * shown.hard_drop_m, digits: 1, unit: "mm" },
      ]}
    />
  );
}

/** What the reader is told: the egg in flight, on its way to rest, or how it ended. */
function useStatus(): (setup: Setup, shown: EggFigures, sinceTouch: number) => string {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (value: number, digits: number) => formatNumber(value, digits, locale);
  const s = (key: string, o?: Record<string, string>) => t(`experiments.eggcatch.play.status.${key}`, o);
  return (setup, shown, sinceTouch) => {
    if (sinceTouch <= 0) return s("flies", { v: n(setup.speed_ms, 1), kmh: n(3.6 * setup.speed_ms, 0) });
    if (sinceTouch < shown.end_s) return s("slows");
    // A hair apart, one decimal would give the two forces as the same.
    const close = Math.abs(shown.force_n - setup.break_n) < 0.1;
    const digits = close ? 3 : shown.force_n < 100 ? 1 : 0;
    const values = { force: n(shown.force_n, digits), limit: n(setup.break_n, 1) };
    return s(shown.holds ? "whole" : "broken", values);
  };
}

function EggcatchPlay({ start }: { start: EggcatchRequest }) {
  const { t } = useTranslation();
  const statusOf = useStatus();
  const { running, setRunning } = useRunning({});
  /** A new throw starts in flight; for a reader who asked for reduced motion it stands at its end. */
  const fresh = () => (startsRunning() ? 0 : Number.POSITIVE_INFINITY);
  const [setup, setSetup] = useState<Setup>(start);
  const [clock, setClock] = useState(fresh);
  const shown = figures(setup);
  const end = FLIGHT_S + shown.end_s / paceOf(setup);
  const done = clock >= end;
  const moment = done ? { flown: 1, sinceTouch: shown.end_s } : momentOf(setup, clock);

  useFrameLoop(running && !done, (dt) => setClock((c) => c + dt));

  /** Any change throws the egg anew. */
  const change = (next: Partial<Setup>) => {
    setSetup({ ...setup, ...next });
    setClock(fresh());
  };

  // A check case's "Set it up": the throw as asked for, shown at its end.
  useCheckSetting("eggcatch", (setting) => {
    setSetup(setupFrom(setup, setting));
    setClock(Number.POSITIVE_INFINITY);
    return true;
  });

  /** Run at the end of a throw throws again. */
  const run = (on: boolean) => {
    if (on && done) setClock(0);
    setRunning(on);
  };

  const p = (key: string) => t(`experiments.eggcatch.play.${key}`);
  // The shortest way that keeps the egg whole, rounded up to a millimetre.
  const least = Math.ceil(1000 * (setup.catcher === "hands" ? shown.least_hands_m : shown.least_sheet_m)) / 1000;
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running && !done} onRunningChange={run} />
          <RestartButton onClick={() => setClock(0)} onRunningChange={setRunning} />
          <Button
            variant="secondary"
            size="sm"
            disabled={setup.catcher === "wall" || least > GIVE_M[1]}
            onClick={() => change({ give_m: least })}
          >
            {p("enough")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <ToggleGroup
            label={p("catcher")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={setup.catcher}
            onChange={(v: Catcher) => change({ catcher: v })}
            options={CATCHERS.map((value) => ({ value, label: p(value) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <SceneView setup={setup} {...moment} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <ForceChart setup={setup} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.eggcatch.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {statusOf(setup, shown, moment.sinceTouch)}
          </p>
          <EggcatchSliders setup={setup} onChange={change} />
          <EggcatchTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
