import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { SodaRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/soda";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  CAPS,
  CELSIUS,
  FULL_L,
  GERMS,
  GRAMS_L,
  LITRES,
  figures,
  turned,
  type Bottle,
  type GermKind,
  type SodaFigures,
} from "./simulate/soda";
import { SodaComputed, SodaModel, SodaTrick } from "./soda-sections";
import { CourseView, SceneView, timeOf } from "./soda-views";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** A germ's whole run is drawn in so many seconds: five minutes a second for the scratches. */
const RUN_S = 12;
/** The preview keeps the bottle shut for so long before it opens it, of the run's seconds. */
const SHUT_S = 2;
/** The weakest drink a new bottle is filled with: under a neck of pure gas it still presses with an atmosphere. */
const WEAKEST_G = 3;
const GERM_KINDS = Object.keys(GERMS) as GermKind[];

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The bottle a check case asks for, over the reader's. */
function setupFrom(current: Bottle, setting: CheckSetting): Bottle {
  const n = (key: "celsius" | "grams_l" | "litres" | "time_s") => settingNumber(setting, key, current[key]);
  return {
    celsius: n("celsius"),
    grams_l: n("grams_l"),
    litres: n("litres"),
    germs: GERM_KINDS.find((kind) => kind === setting.germs) ?? current.germs,
    cap: CAPS.find((cap) => cap === setting.cap) ?? current.cap,
    time_s: n("time_s"),
  };
}

/** The bottle after a slider's move: an open one goes on from what it holds now. */
function changed(bottle: Bottle, next: Partial<Bottle>): Bottle {
  if (next.litres !== undefined) {
    // Nothing can be drunk from a new bottle: it is opened, drunk from and shut again.
    return { ...(bottle.cap === "new" ? turned(turned(bottle)) : bottle), ...next };
  }
  if (bottle.cap !== "open") return { ...bottle, ...next };
  return { ...bottle, grams_l: figures(bottle).dissolved_g_l, time_s: 0, ...next };
}

/**
 * Why the bottle fizzes (`experiments.soda`): a litre of fizzy drink under its cap, opened,
 * drunk from, shut again. From the browser port (`simulate/soda.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function SodaPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.soda as SodaRequest | undefined) ?? null;
  const [chosen, setBottle] = useState<Bottle | null>(null);
  const bottle = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="soda"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.soda.at.shut")}</p>
          <p>{t("experiments.soda.at.open")}</p>
          <p>{t("experiments.soda.at.try")}</p>
        </>
      }
      whatHappens={<SodaModel />}
      computed={<SodaComputed />}
      sweetSpot={<SodaTrick />}
    >
      {defaults.isPending || !bottle ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <SodaPlay bottle={bottle} onBottle={setBottle} />
      )}
    </ExhibitFrame>
  );
}

/** The bottle shut, then opened, again and again, for the overview. */
export function SodaPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.soda as SodaRequest | undefined;
  return start ? <SodaPlay bottle={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: what holds the gas, or what lets it out, and how much is left. */
function useStatus(bottle: Bottle, shown: SodaFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  return t(`experiments.soda.play.status.${shown.outcome}`, {
    bar: n(shown.gauge_bar, 1),
    needs: n(shown.needs_bar, 1),
    left: n(shown.dissolved_g_l, 1),
    neck: n(100 * shown.neck_share, 0),
    critical: n(shown.critical_um ?? 0, 1),
    size: n(GERMS[bottle.germs].size_um ?? 0, 1),
  });
}

/** The page's figures; a dash where a shut bottle, or one without germs, has none. */
function useTiles(bottle: Bottle, shown: SodaFigures): Tile[] {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.soda.play.${key}`);
  const open = bottle.cap === "open";
  const stops = timeOf(bottle.germs, shown.stops_s ?? 0);
  return [
    { key: "gauge", label: p("gauge_tile"), value: shown.gauge_bar, digits: 1, unit: "bar" },
    { key: "left", label: p("left_tile"), value: shown.dissolved_g_l, digits: 1, unit: "g/L" },
    { key: "holds", label: p("holds_tile"), value: shown.holds_g_l, digits: 1, unit: "g/L" },
    { key: "gas", label: p("gas_tile"), value: shown.gas_l, digits: 1, unit: "L" },
    open
      ? {
          key: "critical",
          label: p("critical_tile"),
          value: shown.critical_um,
          digits: 1,
          unit: "µm",
          note: shown.critical_um === null ? p("no_critical") : undefined,
        }
      : { key: "neck", label: p("neck_tile"), value: 100 * shown.neck_share, digits: 0, unit: "%" },
    {
      key: "stops",
      label: p("stops_tile"),
      value: shown.stops_s === null ? null : stops.value,
      digits: stops.digits,
      unit: stops.unit,
      note: shown.stops_s === null ? p(open ? "no_bubbles" : "still_shut") : undefined,
    },
  ];
}

/** How warm, how strong and how full, what is seen and the figures, in the column beside the views. */
function SodaControls({
  bottle,
  onChange,
  shown,
}: {
  bottle: Bottle;
  onChange: (next: Partial<Bottle>) => void;
  shown: SodaFigures;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.soda.play.${key}`);
  const status = useStatus(bottle, shown);
  const tiles = useTiles(bottle, shown);
  const weakest = bottle.cap === "new" ? WEAKEST_G : GRAMS_L[0];
  return (
    <>
      <SliderField
        label={p("celsius")}
        unit="°C"
        value={bottle.celsius}
        min={CELSIUS[0]}
        max={CELSIUS[1]}
        step={1}
        digits={0}
        marks={[5, 20]}
        hint={p("celsius_hint")}
        onChange={(v) => onChange({ celsius: clamp(v, CELSIUS) })}
      />
      <SliderField
        label={p("grams")}
        unit="g/L"
        value={bottle.grams_l}
        min={weakest}
        max={GRAMS_L[1]}
        step={0.1}
        digits={1}
        marks={[7]}
        hint={p("grams_hint")}
        onChange={(v) => onChange({ grams_l: clamp(v, [weakest, GRAMS_L[1]]) })}
      />
      <SliderField
        label={p("litres")}
        unit="L"
        value={bottle.litres}
        min={LITRES[0]}
        max={LITRES[1]}
        step={0.05}
        digits={2}
        marks={[0.5]}
        hint={p("litres_hint")}
        onChange={(v) => onChange({ litres: clamp(v, LITRES) })}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {status}
      </p>
      <Figures tiles={tiles} />
    </>
  );
}

function SodaPlay({
  bottle,
  onBottle,
  preview = false,
  paused = false,
}: { bottle: Bottle; onBottle?: (next: Bottle) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  // The drawing's own clock, for the trembling dots; the bottle's time is its own.
  const [clock, setClock] = useState(0);
  // What the next new bottle is filled with: opening one leaves less in the drink.
  const [filled, setFilled] = useState(bottle.grams_l);
  const { span_s: span } = GERMS[bottle.germs];
  const beat = clock % (RUN_S + SHUT_S);
  const cycled = beat < SHUT_S ? bottle : { ...turned(bottle), time_s: ((beat - SHUT_S) / RUN_S) * span };
  const at = preview ? cycled : bottle;
  const shown = figures(at);

  useFrameLoop(running, (dt) => {
    setClock((c) => c + dt);
    if (preview || !onBottle || bottle.cap !== "open") return;
    const next = bottle.time_s + (dt / RUN_S) * span;
    onBottle({ ...bottle, time_s: Math.min(next, span) });
    if (next >= span) setRunning(false);
  });

  /** Sets a bottle and lets it run, unless the reader wants no motion. */
  const show = (next: Bottle) => {
    onBottle?.(next);
    if (startsRunning()) setRunning(true);
  };
  const change = (next: Partial<Bottle>) => {
    if (next.grams_l !== undefined && bottle.cap === "new") setFilled(next.grams_l);
    show(changed(bottle, next));
  };

  // A check case's "Set it up": its bottle, stopped at its moment.
  useCheckSetting("soda", (setting) => {
    if (preview || !onBottle) return false;
    const next = setupFrom(bottle, setting);
    if (next.cap === "new") setFilled(next.grams_l);
    onBottle(next);
    setRunning(false);
    return true;
  });

  const scene = <SceneView bottle={at} shown={shown} clock={clock} />;
  if (preview || !onBottle) return scene;

  const p = (key: string) => t(`experiments.soda.play.${key}`);
  const fresh: Bottle = { ...bottle, grams_l: filled, litres: FULL_L, cap: "new", time_s: 0 };
  /** Run opens a shut bottle, and a new one where the open one's run is over. */
  const toggle = (on: boolean) => {
    if (on && bottle.cap !== "open") onBottle(turned(bottle));
    else if (on && bottle.time_s >= span) onBottle(turned(fresh));
    setRunning(on);
  };
  const open = bottle.cap === "open";
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button variant="accent" size="sm" onClick={() => show(turned(bottle))}>
            {p(open ? "shut" : "open")}
          </Button>
          <RunPauseButton running={running && open} onRunningChange={toggle} started={open && bottle.time_s > 0} />
          <RestartButton onClick={() => onBottle(fresh)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("germs")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={bottle.germs}
            onChange={(germs: GermKind) => change({ germs })}
            options={GERM_KINDS.map((value) => ({ value, label: p(`kinds.${value}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-1">
            <CourseView bottle={at} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.soda.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SodaControls bottle={bottle} onChange={change} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
