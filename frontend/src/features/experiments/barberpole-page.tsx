import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { RectangleHorizontal } from "lucide-react";
import { Switch, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { BarberpoleRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BarberpoleComputed, BarberpoleModel, BarberpoleTrick } from "./barberpole-sections";
import { VelocityView, WindowView, type Moved } from "./barberpole-views";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/barberpole";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { IconAction, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  ACROSS_CM_S,
  figures,
  PATTERNS,
  PERIOD_CM,
  SIDE_CM,
  SLOPE_DEG,
  WAYS,
  WINDOWS,
  type BarberpoleFigures,
  type Pattern,
  type Setup,
  type Way,
  type WindowShape,
} from "./simulate/barberpole";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The page's words, and a number in the reader's language. */
function useWords() {
  const { t } = useTranslation();
  const locale = useLocale();
  return {
    p: (key: string, o?: Record<string, string>) => t(`experiments.barberpole.play.${key}`, o),
    n: (value: number, digits: number) => formatNumber(value, digits, locale),
  };
}

/** The sheet `dt` seconds on, the way it truly moves. */
function onward(was: Moved, { sheet }: BarberpoleFigures, dt: number): Moved {
  const along = (sheet.deg * Math.PI) / 180;
  return { x: was.x + sheet.cm_s * Math.cos(along) * dt, y: was.y + sheet.cm_s * Math.sin(along) * dt };
}

/**
 * Which way the stripes go (`experiments.barberpole`): striped paper slides behind a window whose shape the reader sets,
 * from the browser port (`simulate/barberpole.ts`, held to the engine by `simulate.test.ts`). No route: the start comes
 * with the defaults.
 */
export function BarberpolePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.barberpole as BarberpoleRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="barberpole"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.barberpole.at.pole")}</p>
          <p>{t("experiments.barberpole.at.look")}</p>
        </>
      }
      whatHappens={<BarberpoleModel />}
      computed={<BarberpoleComputed />}
      sweetSpot={<BarberpoleTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <BarberpolePlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The turning pole, for the overview. */
export function BarberpolePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.barberpole as BarberpoleRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused = false }: { start: Setup } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [moved, setMoved] = useState<Moved>({ x: 0, y: 0 });
  const shown = useMemo(() => figures(start), [start]);
  useFrameLoop(running, (dt) => setMoved((was) => onward(was, shown, dt)));
  return <WindowView setup={start} moved={moved} pole />;
}

/** The setup a check case asks for, over the reader's. */
function setupFrom(was: Setup, setting: CheckSetting): Setup {
  const n = (key: "slope_deg" | "period_cm" | "across_cm_s" | "width_cm" | "height_cm") =>
    settingNumber(setting, key, was[key]);
  return {
    slope_deg: n("slope_deg"),
    period_cm: n("period_cm"),
    across_cm_s: n("across_cm_s"),
    width_cm: n("width_cm"),
    height_cm: n("height_cm"),
    window: WINDOWS.find((w) => w === setting.window) ?? was.window,
    way: WAYS.find((w) => w === setting.way) ?? was.way,
    pattern: PATTERNS.find((w) => w === setting.pattern) ?? was.pattern,
  };
}

type Change = (change: Partial<Setup>) => void;

/** What is printed, which way the sheet moves, and the window's shape. */
function BarberpoleChoices({ setup, onChange }: { setup: Setup; onChange: Change }) {
  const { p } = useWords();
  return (
    <>
      <ToggleGroup
        label={p("window")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={setup.window}
        onChange={(window: WindowShape) => onChange({ window })}
        options={WINDOWS.map((value) => ({ value, label: p(`windows.${value}`) }))}
      />
      <ToggleGroup
        label={p("way")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={setup.way}
        onChange={(way: Way) => onChange({ way })}
        options={WAYS.map((value) => ({ value, label: p(`ways.${value}`) }))}
      />
      <ToggleGroup
        label={p("pattern")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={setup.pattern}
        onChange={(pattern: Pattern) => onChange({ pattern })}
        options={PATTERNS.map((value) => ({ value, label: p(`patterns.${value}`) }))}
      />
    </>
  );
}

/** The window's size and the stripes. */
function BarberpoleSliders({ setup, onChange }: { setup: Setup; onChange: Change }) {
  const { p } = useWords();
  const round = setup.window === "round";
  const size = { unit: "cm", min: SIDE_CM[0], max: SIDE_CM[1], step: 0.5, digits: 1 };
  return (
    <>
      <SliderField
        {...size}
        label={p(round ? "diameter" : "width")}
        value={setup.width_cm}
        onChange={(v) => onChange({ width_cm: clamp(v, SIDE_CM) })}
      />
      {!round && (
        <SliderField
          {...size}
          label={p("height")}
          value={setup.height_cm}
          onChange={(v) => onChange({ height_cm: clamp(v, SIDE_CM) })}
        />
      )}
      <SliderField
        label={p("slope")}
        unit="°"
        value={setup.slope_deg}
        min={SLOPE_DEG[0]}
        max={SLOPE_DEG[1]}
        step={1}
        digits={0}
        hint={p("slope_hint")}
        onChange={(v) => onChange({ slope_deg: clamp(v, SLOPE_DEG) })}
      />
      <SliderField
        label={p("period")}
        unit="cm"
        value={setup.period_cm}
        min={PERIOD_CM[0]}
        max={PERIOD_CM[1]}
        step={0.1}
        digits={1}
        onChange={(v) => onChange({ period_cm: clamp(v, PERIOD_CM) })}
      />
      <SliderField
        label={p("speed")}
        unit="cm/s"
        value={setup.across_cm_s}
        min={ACROSS_CM_S[0]}
        max={ACROSS_CM_S[1]}
        step={0.1}
        digits={1}
        hint={p("speed_hint")}
        onChange={(v) => onChange({ across_cm_s: clamp(v, ACROSS_CM_S) })}
      />
    </>
  );
}

/** The sheet's speed, the ends' mean, and what the ends do on either kind of edge. */
function BarberpoleTiles({ shown, slit }: { shown: BarberpoleFigures; slit: boolean }) {
  const { p } = useWords();
  const edges = [
    { key: "climb", label: p("climb_tile"), value: shown.climb_cm_s, digits: 1, unit: "cm/s" },
    { key: "upright", label: p("upright_tile"), value: shown.upright, digits: 1 },
    { key: "level", label: p("level_tile"), value: shown.level, digits: 1 },
  ];
  return (
    <Figures
      tiles={[
        { key: "sheet", label: p("sheet_tile"), value: shown.sheet.cm_s, digits: 1, unit: "cm/s" },
        { key: "ends_deg", label: p("ends_deg_tile"), value: shown.ends.deg, digits: 0, unit: "°" },
        { key: "ends_speed", label: p("ends_speed_tile"), value: shown.ends.cm_s, digits: 1, unit: "cm/s" },
        ...(slit ? edges : [{ key: "number", label: p("number_tile"), value: shown.number, digits: 1 }]),
      ]}
    />
  );
}

function BarberpolePlay({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const { p, n } = useWords();
  const { running, setRunning } = useRunning({});
  const [setup, setSetup] = useState<Setup>(start);
  const [moved, setMoved] = useState<Moved>({ x: 0, y: 0 });
  const [marked, setMarked] = useState(false);
  const shown = useMemo(() => figures(setup), [setup]);
  useFrameLoop(running, (dt) => setMoved((was) => onward(was, shown, dt)));

  const change: Change = (next) => setSetup((was) => ({ ...was, ...next }));
  // A check case's "Set it up": its window, stripes and way.
  useCheckSetting("barberpole", (setting) => {
    setSetup(setupFrom(setup, setting));
    return true;
  });

  const slit = setup.window === "slit";
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={moved.x !== 0 || moved.y !== 0} onRunningChange={setRunning} />
          <IconAction
            icon={RectangleHorizontal}
            label={p("turn")}
            disabled={!slit}
            onClick={() => change({ width_cm: setup.height_cm, height_cm: setup.width_cm })}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-4`}>
          <BarberpoleChoices setup={setup} onChange={change} />
          <Switch label={p("marked")} description={p("marked_hint")} checked={marked} onCheckedChange={setMarked} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <WindowView setup={setup} moved={moved} marked={marked} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <VelocityView shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.barberpole.plane.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {p(`status.${setup.way}`, { speed: n(shown.sheet.cm_s, 1) })} {p(`status.${setup.pattern}`)}{" "}
            {p("status.ends", { deg: n(shown.ends.deg, 0) })}
          </p>
          <BarberpoleSliders setup={setup} onChange={change} />
          <BarberpoleTiles shown={shown} slit={slit} />
        </div>
      </div>
    </WidgetCard>
  );
}
