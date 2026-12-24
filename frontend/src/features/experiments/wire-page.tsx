import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { WireRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/wire";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { figures, MATERIALS, ratio, type Material, type Wire, type WireFigures } from "./simulate/wire";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";
import { WireComputed, WireModel, WireTrick } from "./wire-sections";
import { SceneView, SpeedsChart, timeText } from "./wire-views";

/** Everything the reader sets: the two wires' materials and what they share. */
interface Setup {
  left: Material;
  right: Material;
  diameter_m: number;
  load_kg: number;
  width_m: number;
}

/** The sliders' ends: across in mm, the weight in kg, the block's thickness in cm. */
const DIAMETER_MM = { lowest: 0.1, highest: 2 } as const;
const LOAD_KG = { lowest: 0.2, highest: 20 } as const;
const WIDTH_CM = { lowest: 1, highest: 30 } as const;
/** The time-lapse: exhibit seconds a second, a minute, ten minutes or an hour. */
const LAPSES = [60, 600, 3600] as const;
type Lapse = (typeof LAPSES)[number];
/** The preview's loop: a minute a second, ten seconds long. */
const PREVIEW = { lapse: 60, loop: 10 } as const;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const isMaterial = (v: unknown): v is Material => MATERIALS.some(([m]) => m === v);

function startOf(start: WireRequest): Setup {
  const { left, right, diameter_m, load_kg, width_m } = start;
  return { left, right, diameter_m, load_kg, width_m };
}

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: string, fallback: number) => settingNumber(setting, key, fallback);
  return {
    left: isMaterial(setting.left) ? setting.left : current.left,
    right: isMaterial(setting.right) ? setting.right : current.right,
    diameter_m: n("diameter_m", current.diameter_m),
    load_kg: n("load_kg", current.load_kg),
    width_m: n("width_m", current.width_m),
  };
}

function wiresOf(setup: Setup): readonly [Wire, Wire] {
  const { diameter_m, load_kg, width_m } = setup;
  return [
    { material: setup.left, diameter_m, load_kg, width_m },
    { material: setup.right, diameter_m, load_kg, width_m },
  ];
}

/**
 * The wire through the ice (`experiments.wire`): two loaded wires sinking
 * through one block of ice side by side, from the browser port
 * (`simulate/wire.ts`, held to the engine by `simulate.test.ts`). No route: the
 * start comes with the defaults.
 */
export function WirePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.wire as WireRequest | undefined) ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? (start ? startOf(start) : null);
  return (
    <ExhibitFrame
      exhibit="wire"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.wire.at.block")}</p>
          <p>{t("experiments.wire.at.track")}</p>
          <p>{t("experiments.wire.at.race")}</p>
        </>
      }
      whatHappens={<WireModel />}
      computed={<WireComputed />}
      sweetSpot={<WireTrick wire={start ? wiresOf(startOf(start))[0] : null} />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <WirePlay setup={setup} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** The two wires racing through the block, again and again, for the overview. */
export function WirePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.wire as WireRequest | undefined;
  return start ? <WirePlay setup={startOf(start)} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: which wire is through first, and what the measurements say about this load. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  setup: Setup,
  shown: readonly [WireFigures, WireFigures],
  locale: string,
) {
  const s = (key: string, o?: Record<string, string>) => t(`experiments.wire.play.status.${key}`, o);
  const name = (m: Material) => t(`experiments.wire.play.materials.${m}`);
  const r = ratio(...wiresOf(setup));
  const values = {
    left: name(setup.left),
    right: name(setup.right),
    tl: timeText(t, shown[0].through_s, locale),
    tr: timeText(t, shown[1].through_s, locale),
    ratio: formatNumber(r >= 1 ? r : 1 / r, 1, locale),
  };
  const race = setup.left === setup.right ? s("same", values) : s(r >= 1 ? "left_faster" : "right_faster", values);
  return `${race} ${s(shown[0].fast ? "fast" : "slow")}`;
}

/** The wires and what they share, the figures, in the column beside the views. */
function WireControls({
  setup,
  onSetup,
  shown,
}: {
  setup: Setup;
  onSetup: (next: Setup) => void;
  shown: readonly [WireFigures, WireFigures];
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.wire.play.${key}`, o);
  const name = (m: Material) => t(`experiments.wire.play.materials.${m}`);
  const minutes = (s: number) => s / 60;
  return (
    <>
      <SliderField
        label={p("diameter")}
        unit="mm"
        value={setup.diameter_m * 1000}
        min={DIAMETER_MM.lowest}
        max={DIAMETER_MM.highest}
        step={0.05}
        digits={2}
        marks={[0.45, 0.5]}
        hint={p("diameter_hint")}
        onChange={(v) => onSetup({ ...setup, diameter_m: clamp(v, DIAMETER_MM.lowest, DIAMETER_MM.highest) / 1000 })}
      />
      <SliderField
        label={p("load")}
        unit="kg"
        value={setup.load_kg}
        min={LOAD_KG.lowest}
        max={LOAD_KG.highest}
        step={0.1}
        digits={1}
        marks={[clamp(shown[0].transition_kg, LOAD_KG.lowest, LOAD_KG.highest), 5]}
        hint={p("load_hint")}
        onChange={(v) => onSetup({ ...setup, load_kg: clamp(v, LOAD_KG.lowest, LOAD_KG.highest) })}
      />
      <SliderField
        label={p("width")}
        unit="cm"
        value={setup.width_m * 100}
        min={WIDTH_CM.lowest}
        max={WIDTH_CM.highest}
        step={0.5}
        digits={1}
        marks={[1, 10]}
        hint={p("width_hint")}
        onChange={(v) => onSetup({ ...setup, width_m: clamp(v, WIDTH_CM.lowest, WIDTH_CM.highest) / 100 })}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {statusOf(t, setup, shown, locale)}
      </p>
      <Figures
        tiles={[
          { key: "pressure", label: p("pressure"), value: shown[0].pressure_pa / 1e5, digits: 1, unit: "bar" },
          { key: "stress", label: p("stress"), value: shown[0].stress_pa / 1e5, digits: 1, unit: "bar" },
          { key: "drop", label: p("drop"), value: -shown[0].drop_k, digits: 3, unit: "°C" },
          ...shown.map((f, i) => ({
            key: `speed${i}`,
            label: p("speed", { wire: name(i ? setup.right : setup.left) }),
            value: f.speed_m_s * 60_000,
            digits: f.speed_m_s * 60_000 < 1 ? 2 : 1,
            unit: "mm/min",
          })),
          ...shown.map((f, i) => ({
            key: `through${i}`,
            label: p("through_tile", { wire: name(i ? setup.right : setup.left) }),
            value: minutes(f.through_s),
            digits: minutes(f.through_s) < 10 ? 1 : 0,
            unit: "min",
          })),
          { key: "heat", label: p("heat", { wire: name(setup.left) }), value: shown[0].heat_w, digits: 2, unit: "W" },
          { key: "transition", label: p("transition"), value: shown[0].transition_kg, digits: 2, unit: "kg" },
        ]}
      />
    </>
  );
}

/** The materials of the two wires, above the views. */
function WireChoices({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const options = MATERIALS.map(([m]) => ({ value: m, label: t(`experiments.wire.play.materials.${m}`) }));
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 2xl:grid-cols-1">
      {(["left", "right"] as const).map((side) => (
        <ToggleGroup
          key={side}
          label={t(`experiments.wire.play.${side}`)}
          labelPlacement="above"
          size="sm"
          overflow="wrap"
          value={setup[side]}
          onChange={(v: Material) => onSetup({ ...setup, [side]: v })}
          options={options}
        />
      ))}
    </div>
  );
}

function WirePlay({
  setup,
  onSetup,
  preview = false,
  paused = false,
}: { setup: Setup; onSetup?: (next: Setup) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [clock, setClock] = useState(0);
  const [lapse, setLapse] = useState<Lapse>(60);
  const wires = wiresOf(setup);
  const shown = [figures(wires[0]), figures(wires[1])] as const;
  const end = Math.max(shown[0].through_s, shown[1].through_s);
  const done = clock >= end;

  useFrameLoop(running, (dt) => {
    if (preview) {
      setClock((c) => (c + dt * PREVIEW.lapse) % (PREVIEW.loop * PREVIEW.lapse));
      return;
    }
    // From the clock as it stands, not as this render saw it: frames that come
    // before the next render would each start again from the same time.
    setClock((c) => Math.min(c + dt * lapse, end));
    if (done) setRunning(false);
  });

  /** Any change of the wires: back to the start, the weights not yet hung. */
  const change = (next: Setup) => {
    setClock(0);
    onSetup?.(next);
  };

  // A check case's "Set it up": its wires, load and block, from the start.
  useCheckSetting("wire", (setting) => {
    if (preview || !onSetup) return false;
    change(setupFrom(setup, setting));
    setRunning(startsRunning());
    return true;
  });

  const names = [
    t(`experiments.wire.play.materials.${setup.left}`),
    t(`experiments.wire.play.materials.${setup.right}`),
  ] as const;
  const scene = <SceneView wires={wires} shown={shown} clock={clock} names={names} />;
  if (preview || !onSetup) return scene;

  const p = (key: string) => t(`experiments.wire.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={running}
            onRunningChange={(on) => {
              if (on && done) setClock(0);
              setRunning(on);
            }}
          />
          <RestartButton onRunningChange={setRunning} onClick={() => setClock(0)} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <WireChoices setup={setup} onSetup={change} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <SpeedsChart wire={wires[0]} left={setup.left} right={setup.right} fast={shown[0].fast} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.wire.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SpeedToggle
            speeds={LAPSES}
            value={lapse}
            onChange={setLapse}
            label={p("lapse")}
            labelOf={(s) => p(`lapse_${s}`)}
          />
          <WireControls setup={setup} onSetup={change} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
