import { useDeferredValue, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { CurieRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CurieComputed, CurieModel, CurieTrick } from "./curie-sections";
import { SceneView } from "./curie-views";
import { CHECKS } from "./checks/curie";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { figures, type CurieFigures, type MaterialName, type Wheel } from "./simulate/curie";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

const METALS: readonly MaterialName[] = ["gadolinium", "nickel"];
/** The heater's slider for each metal, °C: warm water for gadolinium, a flame for nickel. */
const HEAT = {
  gadolinium: { lowest: 0, highest: 90, step: 1, marks: [40], start: 40 },
  nickel: { lowest: 300, highest: 900, step: 10, marks: [600, 700], start: 700 },
} as const;
const FIELD = { lowest: 0.05, highest: 0.5 } as const;
const ROOM = { lowest: 0, highest: 35 } as const;
/** Below this the wheel creeps, rad/s: a turn takes more than a minute. */
const CREEP_RAD_S = 0.1;
/** The trick's two wheels: the page's gadolinium ring in water and its nickel ring in a flame. */
const TRICK_WHEELS: readonly Wheel[] = [
  { material: "gadolinium", heat_c: 40, field_t: 0.22, room_c: 20 },
  { material: "nickel", heat_c: 700, field_t: 0.22, room_c: 20 },
];

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const perMinute = (omega: number) => (omega * 60) / (2 * Math.PI);

/** The wheel a check case asks for, over the reader's. */
function setupFrom(current: Wheel, setting: CheckSetting): Wheel {
  const metal =
    setting.material === "nickel" || setting.material === "gadolinium" ? setting.material : current.material;
  const n = (key: "heat_c" | "field_t" | "room_c") => settingNumber(setting, key, current[key]);
  return { material: metal, heat_c: n("heat_c"), field_t: n("field_t"), room_c: n("room_c") };
}

/**
 * The wheel turned by heat (`experiments.curie`): a ring of gadolinium or
 * nickel beside a magnet, heated on the magnet's far side, turning steadily
 * where the magnet's torque meets the drag. From the browser port
 * (`simulate/curie.ts`, held to the engine by `simulate.test.ts`). No route:
 * the start comes with the defaults.
 */
export function CuriePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.curie as CurieRequest | undefined) ?? null;
  const [chosen, setWheel] = useState<Wheel | null>(null);
  const wheel = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="curie"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.curie.at.wheel")}</p>
          <p>{t("experiments.curie.at.heat")}</p>
          <p>{t("experiments.curie.at.metals")}</p>
        </>
      }
      whatHappens={<CurieModel />}
      computed={<CurieComputed />}
      sweetSpot={<CurieTrick wheels={TRICK_WHEELS} />}
    >
      {defaults.isPending || !wheel ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <CuriePlay wheel={wheel} onWheel={setWheel} />
      )}
    </ExhibitFrame>
  );
}

/** The page's wheel turning, for the overview. */
export function CuriePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.curie as CurieRequest | undefined;
  return start ? <CuriePlay wheel={start} preview paused={paused} /> : <PreviewPending />;
}

type Say = (key: string, o?: Record<string, string>) => string;

/** What the reader is told: whether it stands, creeps or turns, and why. */
function statusOf(s: Say, wheel: Wheel, shown: CurieFigures, locale: string) {
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  if (shown.omega === 0) return s("still");
  if (shown.omega < CREEP_RAD_S) {
    return s("creeps", { min: n((2 * Math.PI) / shown.omega / 60, 0), out: n(shown.leaves_c, 0) });
  }
  return s(wheel.material, {
    rpm: n(perMinute(shown.omega), 1),
    in: n(shown.enters_c, 1),
    out: n(shown.leaves_c, 1),
  });
}

/** The metal, the heater, the magnet and the room, the status and the figures, beside the views. */
function CurieControls({
  wheel,
  onWheel,
  shown,
}: {
  wheel: Wheel;
  onWheel: (next: Wheel) => void;
  shown: CurieFigures;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.curie.play.${key}`);
  const heat = HEAT[wheel.material];
  const water = wheel.material === "gadolinium";
  return (
    <>
      <SliderField
        label={p(water ? "water" : "flame")}
        unit="°C"
        value={wheel.heat_c}
        min={heat.lowest}
        max={heat.highest}
        step={heat.step}
        digits={0}
        marks={[...heat.marks]}
        hint={p(water ? "water_hint" : "flame_hint")}
        onChange={(v) => onWheel({ ...wheel, heat_c: Math.max(clamp(v, heat.lowest, heat.highest), wheel.room_c) })}
      />
      <SliderField
        label={p("field")}
        unit="T"
        value={wheel.field_t}
        min={FIELD.lowest}
        max={FIELD.highest}
        step={0.01}
        digits={2}
        marks={[0.22]}
        hint={p("field_hint")}
        onChange={(v) => onWheel({ ...wheel, field_t: clamp(v, FIELD.lowest, FIELD.highest) })}
      />
      <SliderField
        label={p("room")}
        unit="°C"
        value={wheel.room_c}
        min={ROOM.lowest}
        max={ROOM.highest}
        step={1}
        digits={0}
        marks={[20]}
        hint={p("room_hint")}
        onChange={(v) => {
          const room = clamp(v, ROOM.lowest, ROOM.highest);
          onWheel({ ...wheel, room_c: room, heat_c: Math.max(wheel.heat_c, room) });
        }}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {statusOf((key, o) => t(`experiments.curie.play.status.${key}`, o), wheel, shown, locale)}
      </p>
      <Figures
        tiles={[
          { key: "speed", label: p("speed_tile"), value: perMinute(shown.omega), digits: 1, unit: p("per_minute") },
          { key: "rest", label: p("rest_tile"), value: shown.rest_n_m * 1000, digits: 2, unit: "mN·m" },
          { key: "in", label: p("in_tile"), value: shown.enters_c, digits: 1, unit: "°C" },
          { key: "out", label: p("out_tile"), value: shown.leaves_c, digits: 1, unit: "°C" },
          { key: "power", label: p("power_tile"), value: shown.power_w * 1e6, digits: 1, unit: "µW" },
          { key: "heat", label: p("heat_tile"), value: shown.heat_w, digits: 3, unit: "W" },
          { key: "eta", label: p("eta_tile"), value: 100 * shown.efficiency, digits: 4, unit: "%" },
          { key: "carnot", label: p("carnot_tile"), value: 100 * shown.carnot, digits: 1, unit: "%" },
        ]}
      />
    </>
  );
}

/** Which metal, above the views: switching takes that metal's heater at its start. */
function MetalChoice({ wheel, onWheel }: { wheel: Wheel; onWheel: (next: Wheel) => void }) {
  const { t } = useTranslation();
  return (
    <ToggleGroup
      label={t("experiments.curie.play.metal")}
      labelPlacement="above"
      size="sm"
      value={wheel.material}
      onChange={(v: MaterialName) => {
        if (v === wheel.material) return;
        onWheel({ ...wheel, material: v, heat_c: Math.max(HEAT[v].start, wheel.room_c) });
      }}
      options={METALS.map((m) => ({ value: m, label: t(`experiments.curie.play.metal_${m}`) }))}
    />
  );
}

function CuriePlay({
  wheel,
  onWheel,
  preview = false,
  paused = false,
}: { wheel: Wheel; onWheel?: (next: Wheel) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused, initially: preview });
  const [angle, setAngle] = useState(0);
  // The steady state takes some tens of milliseconds: computed for the wheel the
  // sliders settle on, not for every step they pass.
  const settled = useDeferredValue(wheel);
  const shown = useMemo(() => figures(settled), [settled]);

  useFrameLoop(running, (dt) => setAngle((a) => (a + shown.omega * dt) % (2 * Math.PI)));

  // A check case's "Set it up": its wheel, turning.
  useCheckSetting("curie", (setting) => {
    if (preview || !onWheel) return false;
    onWheel(setupFrom(wheel, setting));
    setRunning(true);
    return true;
  });

  const scene = <SceneView wheel={settled} shown={shown} angle={angle} />;
  if (preview || !onWheel) return scene;

  const p = (key: string) => t(`experiments.curie.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} started={angle !== 0} />
          <RestartButton onClick={() => setAngle(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <MetalChoice wheel={wheel} onWheel={onWheel} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <CurieControls wheel={wheel} onWheel={onWheel} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
