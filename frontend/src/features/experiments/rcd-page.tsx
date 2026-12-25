import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber, formatSig } from "@/shared/lib/format";
import type { RcdRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/rcd";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import { RcdComputed, RcdModel, RcdTrick } from "./rcd-sections";
import { SceneView, WaveView, ZoneChart } from "./rcd-views";
import { figures, LOAD_A, PATH_KOHM, RATED_MA, type Circuit, type CircuitFigures } from "./simulate/rcd";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Milliseconds of the circuit in a second of the reader's: forty times slower than real. */
const MS_PER_S = 25;
/** The story in the circuit's ms: it starts two swings before the other path closes; how long it goes on after the switch has cut
 *  off, and how long if it does not. */
const START_MS = -40;
const AFTER_MS = 40;
const WATCH_MS = 200;
/** The overview: one story again and again, in the reader's seconds; it opens at the first crest with the path closed. */
const PREVIEW_S = 6;
const PREVIEW_FROM_S = 2.6;

const clamp = (v: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, v));
const endOf = (circuit: Circuit) => {
  const { limit_ms } = figures(circuit);
  return limit_ms === null ? WATCH_MS : limit_ms + AFTER_MS;
};

/**
 * How a switch notices that current is going astray (`experiments.rcd`): both wires run through one iron ring, a second path
 * takes some of the current past it, and what is missing opens the switch, from the browser port (`simulate/rcd.ts`, held to the
 * engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function RcdPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.rcd as RcdRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="rcd"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.rcd.at.box")}</p>
          <p>{t("experiments.rcd.at.you")}</p>
        </>
      }
      whatHappens={<RcdModel />}
      computed={<RcdComputed />}
      sweetSpot={<RcdTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <RcdPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The other path closes and the switch cuts off, again and again, for the overview. */
export function RcdPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const { running } = useRunning({ preview: true, paused });
  const [time, setTime] = useState(PREVIEW_FROM_S);
  useFrameLoop(running, (dt) => setTime((s) => (s + dt) % PREVIEW_S));
  const start = defaults.data?.rcd as RcdRequest | undefined;
  if (!start) return <PreviewPending />;
  return <SceneView circuit={start} ms={START_MS + MS_PER_S * time} />;
}

/** The appliance's current and the other path's resistance. */
function Sliders({ circuit, onChange }: { circuit: Circuit; onChange: (next: Partial<Circuit>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.rcd.play.${key}`);
  return (
    <>
      <SliderField
        label={p("load")}
        unit="A"
        value={circuit.load_a}
        min={LOAD_A[0]}
        max={LOAD_A[1]}
        step={0.5}
        digits={1}
        hint={p("load_hint")}
        onChange={(v) => onChange({ load_a: clamp(v, LOAD_A) })}
      />
      <SliderField
        label={p("path_kohm")}
        unit="kΩ"
        value={circuit.path_kohm}
        min={PATH_KOHM[0]}
        max={PATH_KOHM[1]}
        step={0.1}
        digits={1}
        log
        hint={p("path_kohm_hint")}
        onChange={(v) => onChange({ path_kohm: clamp(v, PATH_KOHM) })}
      />
    </>
  );
}

/** Where the other path leads, and which device it is. */
function Choices({ circuit, onChange }: { circuit: Circuit; onChange: (next: Partial<Circuit>) => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.rcd.play.${key}`);
  return (
    <div className="flex flex-wrap gap-x-6 gap-y-3">
      <ToggleGroup
        label={p("path")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={circuit.path}
        onChange={(path: Circuit["path"]) => onChange({ path })}
        options={[
          { value: "ground", label: p("path_ground") },
          { value: "wires", label: p("path_wires") },
        ]}
      />
      <ToggleGroup
        label={p("rated")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={String(circuit.rated_ma)}
        onChange={(value: string) => onChange({ rated_ma: Number(value) })}
        options={RATED_MA.map((ma) => ({ value: String(ma), label: `${formatNumber(ma, 0, locale)} mA` }))}
      />
    </div>
  );
}

/** The status line's key: whether the ring sees the current, what the device makes of it, and whether curve c1 is in reach. */
function stageOf(circuit: Circuit, f: CircuitFigures): string {
  const reach = f.curve_ms === null ? "low" : "high";
  return `${circuit.path === "wires" ? "blind" : f.answer}_${reach}`;
}

/** What the device does in words, and the figures. */
function Readout({ circuit }: { circuit: Circuit }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.rcd.play.${key}`, o);
  const shown = figures(circuit);
  const n = (v: number | null) => (v === null ? "" : formatSig(v, locale, 3));
  const small = (ma: number) => (ma < 100 ? 1 : 0);
  return (
    <>
      <p className="text-sm font-medium text-primary" role="status">
        {p(`status.${stageOf(circuit, shown)}`, {
          missing: n(shown.missing_ma),
          astray: n(shown.astray_ma),
          rated: n(circuit.rated_ma),
          limit: n(shown.limit_ms),
          curve: n(shown.curve_ms),
        })}
      </p>
      <Figures
        tiles={[
          { key: "out", label: p("out"), value: shown.out_a, digits: 3, unit: "A" },
          { key: "back", label: p("back"), value: shown.back_a, digits: 3, unit: "A" },
          { key: "missing", label: p("missing"), value: shown.missing_ma, digits: small(shown.missing_ma), unit: "mA" },
          { key: "share", label: p("share"), value: shown.missing_pct, digits: 2, unit: "%" },
          { key: "limit", label: p("limit"), value: shown.limit_ms, digits: 0, unit: "ms" },
          { key: "curve", label: p("curve"), value: shown.curve_ms, digits: 0, unit: "ms" },
        ]}
      />
    </>
  );
}

function RcdPlay({ start }: { start: Circuit }) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ initially: false });
  const [circuit, setCircuit] = useState<Circuit>(start);
  const [ms, setMs] = useState(START_MS);
  const end = endOf(circuit);

  useFrameLoop(running, (dt) => {
    const next = Math.min(end, ms + MS_PER_S * dt);
    setMs(next);
    if (next >= end) setRunning(false);
  });

  /** Another circuit: the story from its start. */
  const change = (next: Partial<Circuit>) => {
    setCircuit({ ...circuit, ...next });
    setMs(START_MS);
  };
  /** At the end already: from the start. */
  const run = (on: boolean) => {
    if (on && ms >= end) setMs(START_MS);
    setRunning(on);
  };

  // A check case's "Set it up": its appliance, its path and its device.
  useCheckSetting("rcd", (setting) => {
    change({
      load_a: settingNumber(setting, "load_a", circuit.load_a),
      path_kohm: settingNumber(setting, "path_kohm", circuit.path_kohm),
      rated_ma: settingNumber(setting, "rated_ma", circuit.rated_ma),
      path: setting.path === "wires" ? "wires" : "ground",
    });
    return true;
  });

  const p = (key: string) => t(`experiments.rcd.${key}`);
  return (
    <WidgetCard
      title={p("play.title")}
      hint={p("play.hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={run} started={ms > START_MS} />
          <RestartButton onClick={() => setMs(START_MS)} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={SIDE.top}>
          <Choices circuit={circuit} onChange={change} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <SceneView circuit={circuit} ms={ms} />
            <figcaption className="text-center text-caption text-muted">{p("play.caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <WaveView circuit={circuit} ms={ms} />
            <figcaption className="text-center text-caption text-muted">{p("wave.caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <ZoneChart circuit={circuit} />
            <figcaption className="text-center text-caption text-muted">{p("zones.caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <Sliders circuit={circuit} onChange={change} />
          <Readout circuit={circuit} />
        </div>
      </div>
    </WidgetCard>
  );
}
