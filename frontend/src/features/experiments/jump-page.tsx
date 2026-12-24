import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, Select, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { JumpRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/jump";
import { ExhibitFrame } from "./exhibit-frame";
import { JumpComputed, JumpModel, JumpTrick } from "./jump-sections";
import { SLOWER, SceneView, TALLER, tracksOf } from "./jump-views";
import { useRunning } from "./play";
import { RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { figures, type Edge, type JumpFigures, type Liquid, type Sink } from "./simulate/jump";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The sliders' ends: the flow in L/min, the bore's radius in mm, the tap's height in cm, the wall in mm. */
const FLOW = { lowest: 0.5, highest: 6 } as const;
const NOZZLE_MM = { lowest: 2, highest: 6 } as const;
const FALL_CM = { lowest: 5, highest: 40 } as const;
const WALL_MM = { lowest: 1, highest: 15 } as const;
const LIQUIDS: readonly Liquid[] = ["water", "soapy", "glycol", "glycerine"];
/** The preview turns the tap from half the start's flow to twice and back in this many seconds. */
const PREVIEW_LOOP_S = 8;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const isLiquid = (v: unknown): v is Liquid => typeof v === "string" && (LIQUIDS as readonly string[]).includes(v);

/** The sink a check case asks for, over the reader's. */
function setupFrom(current: Sink, setting: CheckSetting): Sink {
  const n = (key: "flow_l_min" | "nozzle_m" | "fall_m" | "depth_m") => settingNumber(setting, key, current[key]);
  const edge = setting.edge === "wall" ? "wall" : setting.edge === "open" ? "open" : current.edge;
  return {
    flow_l_min: n("flow_l_min"),
    nozzle_m: n("nozzle_m"),
    fall_m: n("fall_m"),
    liquid: isLiquid(setting.liquid) ? setting.liquid : current.liquid,
    edge,
    depth_m: n("depth_m"),
  };
}

/**
 * The jump in the sink (`experiments.jump`): a jet from a tap on a flat plate,
 * the thin film running out and the ring where it jumps to deep water, from
 * the browser port (`simulate/jump.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function JumpPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.jump as JumpRequest | undefined) ?? null;
  const [chosen, setSink] = useState<Sink | null>(null);
  const sink = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="jump"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.jump.at.tap")}</p>
          <p>{t("experiments.jump.at.ring")}</p>
          <p>{t("experiments.jump.at.try")}</p>
        </>
      }
      whatHappens={<JumpModel />}
      computed={<JumpComputed />}
      sweetSpot={<JumpTrick sink={start} />}
    >
      {defaults.isPending || !sink ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <JumpPlay sink={sink} onSink={setSink} />
      )}
    </ExhibitFrame>
  );
}

/** The tap turned from half the start's flow to twice and back, for the overview. */
export function JumpPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.jump as JumpRequest | undefined;
  return start ? <JumpPlay sink={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: the jet, the film and the ring, or why there is none in the sink. */
function statusOf(t: (key: string, o?: Record<string, string>) => string, shown: JumpFigures, locale: string) {
  const s = (key: string, o?: Record<string, string>) => t(`experiments.jump.play.status.${key}`, o);
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  if (shown.outcome === "drowned") return s("drowned", { H: n(1000 * shown.depth_m, 1) });
  if (shown.outcome === "shallow") return s("shallow", { H: n(1000 * shown.depth_m, 1) });
  if (shown.outcome === "beyond") return s("beyond", { r: n(100 * (shown.radius_m ?? 0), 1) });
  return s("jump", {
    u: n(shown.jet_m_s, 2),
    h1: n(1000 * (shown.before_m ?? 0), 2),
    v1: n(100 * (shown.before_m_s ?? 0), 1),
    r: n(100 * (shown.radius_m ?? 0), 2),
    H: n(1000 * shown.depth_m, 2),
    ratio: n(shown.ratio ?? 0, 1),
  });
}

/** The liquid and the edge, above the views. */
function JumpChoices({ sink, onSink }: { sink: Sink; onSink: (next: Sink) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.jump.play.${key}`);
  return (
    <div className="flex flex-wrap items-end gap-3">
      <Select
        label={p("liquid")}
        value={sink.liquid}
        onChange={(e) => isLiquid(e.target.value) && onSink({ ...sink, liquid: e.target.value })}
      >
        {LIQUIDS.map((liquid) => (
          <option key={liquid} value={liquid}>
            {p(`liquid_${liquid}`)}
          </option>
        ))}
      </Select>
      <ToggleGroup
        label={p("edge")}
        labelPlacement="above"
        size="sm"
        value={sink.edge}
        onChange={(v: Edge) => onSink({ ...sink, edge: v })}
        options={[
          { value: "open", label: p("edge_open") },
          { value: "wall", label: p("edge_wall") },
        ]}
      />
    </div>
  );
}

/** The tap, the wall, what is seen and the figures, in the column beside the views. */
function JumpControls({ sink, onSink, shown }: { sink: Sink; onSink: (next: Sink) => void; shown: JumpFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.jump.play.${key}`);
  const cm = (m: number | null) => (m === null ? null : 100 * m);
  return (
    <>
      <SliderField
        label={p("flow")}
        unit="L/min"
        value={sink.flow_l_min}
        min={FLOW.lowest}
        max={FLOW.highest}
        step={0.1}
        digits={1}
        marks={[3]}
        hint={p("flow_hint")}
        onChange={(v) => onSink({ ...sink, flow_l_min: clamp(v, FLOW.lowest, FLOW.highest) })}
      />
      <SliderField
        label={p("nozzle")}
        unit="mm"
        value={sink.nozzle_m * 1000}
        min={NOZZLE_MM.lowest}
        max={NOZZLE_MM.highest}
        step={0.1}
        digits={1}
        marks={[4]}
        hint={p("nozzle_hint")}
        onChange={(v) => onSink({ ...sink, nozzle_m: clamp(v, NOZZLE_MM.lowest, NOZZLE_MM.highest) / 1000 })}
      />
      <SliderField
        label={p("fall")}
        unit="cm"
        value={sink.fall_m * 100}
        min={FALL_CM.lowest}
        max={FALL_CM.highest}
        step={1}
        digits={0}
        marks={[20]}
        hint={p("fall_hint")}
        onChange={(v) => onSink({ ...sink, fall_m: clamp(v, FALL_CM.lowest, FALL_CM.highest) / 100 })}
      />
      <SliderField
        label={p("depth")}
        unit="mm"
        value={sink.depth_m * 1000}
        min={WALL_MM.lowest}
        max={WALL_MM.highest}
        step={0.1}
        digits={1}
        marks={[6]}
        disabled={sink.edge === "open"}
        hint={p("depth_hint")}
        onChange={(v) => onSink({ ...sink, depth_m: clamp(v, WALL_MM.lowest, WALL_MM.highest) / 1000 })}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {statusOf(t, shown, locale)}
      </p>
      <Figures
        tiles={[
          {
            key: "radius",
            label: p("radius"),
            value: cm(shown.outcome === "jump" ? shown.radius_m : null),
            digits: 2,
            unit: "cm",
          },
          {
            key: "before",
            label: p("before"),
            value: shown.before_m === null ? null : 1000 * shown.before_m,
            digits: 2,
            unit: "mm",
          },
          { key: "after", label: p("after"), value: 1000 * shown.depth_m, digits: 2, unit: "mm" },
          { key: "fast", label: p("fast"), value: cm(shown.before_m_s), digits: 1, unit: "cm/s" },
          { key: "slow", label: p("slow"), value: cm(shown.after_m_s), digits: 2, unit: "cm/s" },
          { key: "fr1", label: p("froude_before"), value: shown.froude_before, digits: 2 },
          { key: "fr2", label: p("froude_after"), value: shown.froude_after, digits: 2 },
          { key: "belanger", label: p("belanger"), value: shown.belanger, digits: 1, unit: "×" },
          { key: "watson", label: p("watson"), value: cm(shown.watson_m), digits: 2, unit: "cm" },
          { key: "inviscid", label: p("inviscid"), value: cm(shown.inviscid_m), digits: 1, unit: "cm" },
          { key: "bhagat", label: p("bhagat"), value: cm(shown.bhagat_m), digits: 2, unit: "cm" },
        ]}
      />
    </>
  );
}

function JumpPlay({
  sink,
  onSink,
  preview = false,
  paused = false,
}: { sink: Sink; onSink?: (next: Sink) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [clock, setClock] = useState(0);
  // The preview turns the tap from half the start's flow to twice and back.
  const turned = preview ? 2 ** Math.sin((2 * Math.PI * clock) / PREVIEW_LOOP_S) : 1;
  const flow = clamp(sink.flow_l_min * turned, FLOW.lowest, FLOW.highest);
  const shownSink = useMemo(() => ({ ...sink, flow_l_min: flow }), [sink, flow]);
  const shown = useMemo(() => figures(shownSink), [shownSink]);
  const tracks = useMemo(() => tracksOf(shownSink), [shownSink]);

  useFrameLoop(running, (dt) => setClock((c) => c + dt));

  // A check case's "Set it up": its tap, liquid and edge.
  useCheckSetting("jump", (setting) => {
    if (preview || !onSink) return false;
    onSink(setupFrom(sink, setting));
    return true;
  });

  const scene = <SceneView sink={shownSink} shown={shown} tracks={tracks} clock={clock} />;
  if (preview || !onSink) return scene;

  const p = (key: string, o?: Record<string, string>) => t(`experiments.jump.play.${key}`, o);
  const q = sink.flow_l_min;
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} />
          <Button
            variant="secondary"
            size="sm"
            aria-label={p("half")}
            disabled={q / 2 < FLOW.lowest}
            onClick={() => onSink({ ...sink, flow_l_min: q / 2 })}
          >
            ÷2
          </Button>
          <Button
            variant="secondary"
            size="sm"
            aria-label={p("double")}
            disabled={2 * q > FLOW.highest}
            onClick={() => onSink({ ...sink, flow_l_min: 2 * q })}
          >
            ×2
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <JumpChoices sink={sink} onSink={onSink} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">
              {p("caption", { taller: String(TALLER), slower: String(SLOWER) })}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <JumpControls sink={sink} onSink={onSink} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
