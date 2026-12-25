import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { PressurecookerRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/pressurecooker";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PressurecookerComputed, PressurecookerModel, PressurecookerTrick } from "./pressurecooker-sections";
import { PotsView, TimeChart } from "./pressurecooker-views";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  figures,
  LEAST_EDGE_CM,
  MOST_BAR,
  MOST_EDGE_CM,
  MOST_HEIGHT_M,
  TOO_COOL_C,
  type Cooker,
  type CookerFigures,
} from "./simulate/pressurecooker";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How long the film takes until the open pot is done, however long that is, and how long the preview first shows the
 *  moment at which only the locked pot is, s. */
const FILM_S = 10;
const HOLD_S = 3;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The pots a check case asks for, over the reader's. */
function cookerFrom(current: Cooker, setting: CheckSetting): Cooker {
  return {
    valve_bar: settingNumber(setting, "valve_bar", current.valve_bar),
    edge_cm: settingNumber(setting, "edge_cm", current.edge_cm),
    height_m: settingNumber(setting, "height_m", current.height_m),
  };
}

/**
 * Hotter than boiling (`experiments.pressurecooker`): potato cubes in an open pot and in one whose valve holds the
 * steam back, from the browser port (`simulate/pressurecooker.ts`, held to the engine by `simulate.test.ts`). No route:
 * the start comes with the defaults.
 */
export function PressurecookerPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.pressurecooker as PressurecookerRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="pressurecooker"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.pressurecooker.at.pots")}</p>
          <p>{t("experiments.pressurecooker.at.play")}</p>
        </>
      }
      whatHappens={<PressurecookerModel />}
      computed={<PressurecookerComputed />}
      sweetSpot={<PressurecookerTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <PressurecookerPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The moment at which only the locked pot is done, then both pots from cold, again and again, for the overview. */
export function PressurecookerPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.pressurecooker as PressurecookerRequest | undefined;
  const { running } = useRunning({ preview: true, paused });
  const [time, setTime] = useState(0);
  const shown = useMemo(() => (start ? figures(start) : null), [start]);
  useFrameLoop(running, (dt) => setTime((s) => s + dt));
  if (!start || !shown) return <PreviewPending />;
  const into = (time % (HOLD_S + FILM_S)) - HOLD_S;
  const minute = into < 0 ? shown.locked.done_min : (shown.open.done_min * into) / FILM_S;
  return <PotsView cooker={start} shown={shown} minute={minute} />;
}

/** What the reader is told: both waters and both times, and a warning where the open pot's water is too cool for the
 *  measured law. */
function Status({ cooker, shown }: { cooker: Cooker; shown: CookerFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (value: number) => formatNumber(value, 1, locale);
  const s = (key: string, o?: Record<string, string>) => t(`experiments.pressurecooker.play.status.${key}`, o);
  const { open, locked } = shown;
  const both = { open: n(open.water_c), slow: n(open.done_min) };
  return (
    <p className="min-h-20 text-sm font-medium text-primary" role="status">
      {cooker.valve_bar > 0
        ? s("sooner", { ...both, locked: n(locked.water_c), quick: n(locked.done_min), times: n(shown.sooner) })
        : s("same", both)}
      {open.water_c <= TOO_COOL_C && ` ${s("cool")}`}
    </p>
  );
}

function Tiles({ shown }: { shown: CookerFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.pressurecooker.play.${key}`);
  const { open, locked } = shown;
  return (
    <Figures
      tiles={[
        { key: "locked_water", label: p("locked_water"), value: locked.water_c, digits: 1, unit: "°C" },
        { key: "open_water", label: p("open_water"), value: open.water_c, digits: 1, unit: "°C" },
        { key: "locked_done", label: p("locked_done"), value: locked.done_min, digits: 1, unit: "min" },
        { key: "open_done", label: p("open_done"), value: open.done_min, digits: 1, unit: "min" },
        { key: "sooner", label: p("sooner"), value: shown.sooner, digits: 1, unit: "×" },
        { key: "chemistry", label: p("chemistry"), value: shown.chemistry, digits: 1, unit: "×" },
      ]}
    />
  );
}

/** The valve, the cubes and the kitchen's height. */
function Controls({ cooker, onCooker }: { cooker: Cooker; onCooker: (next: Partial<Cooker>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.pressurecooker.play.${key}`);
  return (
    <>
      <SliderField
        label={p("valve")}
        unit="bar"
        value={cooker.valve_bar}
        min={0}
        max={MOST_BAR}
        step={0.05}
        digits={2}
        marks={[0.8, 1]}
        hint={p("valve_hint")}
        onChange={(v) => onCooker({ valve_bar: clamp(v, 0, MOST_BAR) })}
      />
      <SliderField
        label={p("edge")}
        unit="cm"
        value={cooker.edge_cm}
        min={LEAST_EDGE_CM}
        max={MOST_EDGE_CM}
        step={0.1}
        digits={1}
        marks={[2]}
        hint={p("edge_hint")}
        onChange={(v) => onCooker({ edge_cm: clamp(v, LEAST_EDGE_CM, MOST_EDGE_CM) })}
      />
      <SliderField
        label={p("height")}
        unit="m"
        value={cooker.height_m}
        min={0}
        max={MOST_HEIGHT_M}
        step={1}
        digits={0}
        marks={[408, 1822]}
        hint={p("height_hint")}
        onChange={(v) => onCooker({ height_m: clamp(v, 0, MOST_HEIGHT_M) })}
      />
    </>
  );
}

function PressurecookerPlay({ start }: { start: PressurecookerRequest }) {
  const { t } = useTranslation();
  const [cooker, setCooker] = useState<Cooker>(start);
  const { running, setRunning } = useRunning({ initially: false });
  /** Minutes since the cubes went in; null, as the page opens and after every change, is the moment at which the locked
   *  pot is done. */
  const [clock, setClock] = useState<number | null>(null);
  const shown = useMemo(() => figures(cooker), [cooker]);
  const last = shown.open.done_min;
  const minute = clock ?? shown.locked.done_min;
  const over = clock !== null && clock >= last;
  const moving = running && !over;

  useFrameLoop(moving, (dt) => setClock((c) => Math.min(last, (c ?? 0) + (last * dt) / FILM_S)));

  const change = (next: Partial<Cooker>) => {
    setRunning(false);
    setClock(null);
    setCooker((was) => ({ ...was, ...next }));
  };
  /** Run starts the film from cold when it is over or has not begun, and goes on where it was paused. */
  const run = (on: boolean) => {
    if (on && (over || clock === null)) setClock(0);
    setRunning(on);
  };

  // A check case's "Set it up": its valve, cube and height.
  useCheckSetting("pressurecooker", (setting) => {
    change(cookerFrom(cooker, setting));
    return true;
  });

  const p = (key: string) => t(`experiments.pressurecooker.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={moving} onRunningChange={run} started={clock !== null && !over} />
          <RestartButton onClick={() => setClock(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" size="sm" onClick={() => change({ height_m: 0 })}>
              {p("sea")}
            </Button>
            <Button variant="secondary" size="sm" onClick={() => change({ height_m: MOST_HEIGHT_M })}>
              {p("summit")}
            </Button>
          </div>
          <Status cooker={cooker} shown={shown} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <PotsView cooker={cooker} shown={shown} minute={minute} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <TimeChart cooker={cooker} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.pressurecooker.times.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <Controls cooker={cooker} onCooker={change} />
          <Tiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
