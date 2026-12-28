import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { ZipperRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/zipper";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  ANGLE_DEG,
  BEND_MM,
  CLOSED_MM,
  figures,
  KINDS,
  KNOB_MM,
  MISSINGS,
  REACH_MM,
  SIDE_N,
  SIZES,
  type Setup,
  type ZipFigures,
} from "./simulate/zipper";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";
import { ZipperComputed, ZipperModel, ZipperTrick } from "./zipper-sections";
import { OpeningBars, SceneView } from "./zipper-views";

/** How fast the slider runs over the four centimetres, mm/s. */
const SPEED_MM_S = 12;

const clamp = (v: number, [least, most]: readonly [number, number]) => Math.min(most, Math.max(least, v));

/**
 * The zip (`experiments.zipper`): two rows of teeth and a slider that bends them apart, from the browser port (`simulate/zipper.ts`, held to
 * the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function ZipperPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.zipper as ZipperRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="zipper"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.zipper.at.zip")}</p>
          <p>{t("experiments.zipper.at.page")}</p>
        </>
      }
      whatHappens={<ZipperModel />}
      computed={<ZipperComputed />}
      sweetSpot={<ZipperTrick start={start ?? null} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <ZipperPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The slider running to and fro, for the overview. */
export function ZipperPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.zipper as ZipperRequest | undefined;
  return start ? <ZipperPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: "bend_mm" | "knob_mm" | "reach_mm" | "angle_deg" | "side_n" | "closed_mm") =>
    settingNumber(setting, key, current[key]);
  return {
    bend_mm: n("bend_mm"),
    knob_mm: n("knob_mm"),
    reach_mm: n("reach_mm"),
    angle_deg: n("angle_deg"),
    side_n: n("side_n"),
    closed_mm: n("closed_mm"),
    size: SIZES.find((size) => size === setting.size) ?? current.size,
    kind: KINDS.find((kind) => kind === setting.kind) ?? current.kind,
    missing: MISSINGS.find((missing) => missing === setting.missing) ?? current.missing,
  };
}

/** What holds the teeth now, or why the slider sticks; with the way's sentence at its widest. */
function useStatus(shown: ZipFigures): { status: string; widest: string[] } {
  const { t } = useTranslation();
  const locale = useLocale();
  const say = (key: string, values: Record<string, string>) => t(`experiments.zipper.play.status.${key}`, values);
  // Hardly too little: with a third decimal the two numbers differ.
  const digits = Math.abs(shown.opening_mm - shown.needed_mm) < 0.01 ? 3 : 2;
  const mm = (value: number) => formatNumber(value, digits, locale);
  const n = (value: number) => formatNumber(value, 0, locale);
  const room = { opening: mm(shown.opening_mm), needed: mm(shown.needed_mm) };
  if (!shown.passes) return { status: say("stuck", room), widest: [] };
  const all = n(shown.all_hooks);
  const widest = [say("way", { ...room, hooks: all, all })];
  if (shown.hooks === 0) return { status: say("open", room), widest };
  if (shown.hooks === shown.all_hooks) return { status: say("closed", { all }), widest };
  return { status: say("way", { ...room, hooks: n(shown.hooks), all }), widest };
}

type Change = (next: Partial<Setup>) => void;

/** The size, what the teeth are of and whether one is missing. */
function Choices({ setup, onChange }: { setup: Setup; onChange: Change }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.zipper.play.${key}`);
  return (
    <div className="flex flex-wrap items-end gap-3">
      <ToggleGroup
        label={p("missing")}
        labelPlacement="above"
        size="sm"
        value={setup.missing}
        onChange={(missing: Setup["missing"]) => onChange({ missing })}
        options={MISSINGS.map((value) => ({ value, label: p(`missings.${value}`) }))}
      />
      <ToggleGroup
        label={p("kind")}
        labelPlacement="above"
        size="sm"
        value={setup.kind}
        onChange={(kind: Setup["kind"]) => onChange({ kind })}
        options={KINDS.map((value) => ({ value, label: p(`kinds.${value}`) }))}
      />
      <ToggleGroup
        label={p("size")}
        labelPlacement="above"
        size="sm"
        value={setup.size}
        onChange={(size: Setup["size"]) => onChange({ size })}
        options={SIZES.map((value) => ({ value, label: value }))}
      />
    </div>
  );
}

/** The slider's place and bend, the teeth, and the pull across. */
function Controls({ setup, stuck, onChange }: { setup: Setup; stuck: boolean; onChange: Change }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.zipper.play.${key}`);
  const rows = [
    { key: "closed", at: "closed_mm", unit: "mm", range: CLOSED_MM, step: 0.5, digits: 1, marks: [] },
    { key: "bend", at: "bend_mm", unit: "mm", range: BEND_MM, step: 0.5, digits: 1, marks: [8] },
    { key: "knob", at: "knob_mm", unit: "mm", range: KNOB_MM, step: 0.05, digits: 2, marks: [0.5] },
    { key: "reach", at: "reach_mm", unit: "mm", range: REACH_MM, step: 0.1, digits: 1, marks: [3] },
    { key: "angle", at: "angle_deg", unit: "°", range: ANGLE_DEG, step: 1, digits: 0, marks: [25] },
    { key: "side", at: "side_n", unit: "N", range: SIDE_N, step: 1, digits: 0, marks: [20] },
  ] as const;
  return (
    <>
      {rows.map(({ key, at, unit, range, step, digits, marks }) => (
        <SliderField
          key={key}
          label={p(key)}
          unit={unit}
          value={setup[at]}
          min={range[0]}
          max={range[1]}
          step={step}
          digits={digits}
          marks={marks}
          disabled={at === "closed_mm" && stuck}
          hint={p(`${key}_hint`)}
          onChange={(v) => {
            const next: Partial<Setup> = {};
            next[at] = clamp(v, range);
            onChange(next);
          }}
        />
      ))}
    </>
  );
}

function Tiles({ shown }: { shown: ZipFigures }) {
  const { t } = useTranslation();
  const tile = (key: string, value: number, digits: number, unit?: string) => ({
    key,
    label: t(`experiments.zipper.play.tiles.${key}`),
    value,
    digits,
    unit,
  });
  return (
    <Figures
      tiles={[
        tile("widest", shown.widest_mm, 1, "mm"),
        tile("tilt", shown.tilt_deg, 1, "°"),
        tile("needed_tilt", shown.needed_tilt_deg, 1, "°"),
        tile("whole", shown.whole_mm, 1, "mm"),
        tile("holds", shown.holds_n, 0, "N"),
        tile("runs", shown.runs_n, 1, "N"),
        tile("times", shown.times, 0),
        tile("close", shown.close_n, 1, "N"),
        tile("drift", shown.drift_n, 1, "N"),
      ]}
    />
  );
}

function ZipperPlay({ start, preview = false, paused = false }: { start: ZipperRequest } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [setup, setSetup] = useState<Setup>(start);
  /** Which way the slider goes next: 1 closes, -1 opens. */
  const [way, setWay] = useState<1 | -1>(-1);
  const shown = figures(setup);
  const stuck = !shown.passes;
  const { status, widest } = useStatus(shown);
  const [least, most] = CLOSED_MM;

  /** The slider at `closed`; at an end it turns round, and on the page it stops there. */
  const moveTo = (closed: number) => {
    const at = clamp(closed, CLOSED_MM);
    setSetup({ ...setup, closed_mm: at });
    // Only the end it goes to stops it: a first frame of no length leaves it at the other one.
    if (way === 1 ? at < most : at > least) return;
    setWay(at === most ? -1 : 1);
    if (!preview) setRunning(false);
  };
  useFrameLoop(running && !stuck, (dt) => moveTo(setup.closed_mm + way * SPEED_MM_S * dt));

  /** Starts or stops; for a reader who asked for reduced motion the slider stands at its end at once. */
  const go = (on: boolean) => {
    if (on && !startsRunning()) moveTo(way === 1 ? most : least);
    else setRunning(on);
  };
  /** The reader's hand: the slider stands; set to an end, it goes the other way next. */
  const change: Change = (next) => {
    setRunning(false);
    if (next.closed_mm === most) setWay(-1);
    if (next.closed_mm === least) setWay(1);
    setSetup({ ...setup, ...next });
  };

  // A check case's "Set it up": its zip, the slider at its place, at rest.
  useCheckSetting("zipper", (setting) => {
    if (preview) return false;
    change(setupFrom(setup, setting));
    return true;
  });

  const scene = <SceneView setup={setup} shown={shown} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.zipper.play.${key}`);
  const between = setup.closed_mm > least && setup.closed_mm < most;
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={<RunPauseButton running={running} started={between} disabled={stuck} onRunningChange={go} />}
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={SIDE.top}>
          <Choices setup={setup} onChange={change} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-2" data-no-dock>
            <OpeningBars shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("bars_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <StatusLine widest={widest}>{status}</StatusLine>
          {/* Whoever goes to a slider or its number stops the zip, or the next frame would overwrite what is typed. */}
          <div className="space-y-4" onFocusCapture={() => setRunning(false)}>
            <Controls setup={setup} stuck={stuck} onChange={change} />
          </div>
          <Tiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
