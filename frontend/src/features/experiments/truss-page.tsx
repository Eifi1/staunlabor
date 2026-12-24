import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { TrussRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/truss";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  bucklingKn,
  figures,
  fold,
  influenceKn,
  joints,
  KINDS,
  rodCount,
  rods,
  SPREADS,
  type Bridge,
  type Kind,
  type Spread,
  type TrussFigures,
} from "./simulate/truss";
import { SIDE } from "./stage";
import { TrussComputed, TrussModel, TrussTrick } from "./truss-sections";
import { AlongChart, BridgeView } from "./truss-views";
import { useExperimentsDefaults } from "./use-experiments";

/** What the reader sets: the bridge and the rod chosen, which is the one taken out if any is. */
interface Setup {
  bridge: Bridge;
  rod: number;
}

/** The sliders' ends. */
const PANELS = { lowest: 2, highest: 8 } as const;
const PANEL_M = { lowest: 3, highest: 8 } as const;
const HEIGHT_M = { lowest: 2, highest: 8 } as const;
const LOAD_KN = { lowest: 10, highest: 600 } as const;
const ROD_MM = { lowest: 40, highest: 160 } as const;
/** The rod chosen at first: a diagonal that is pulled and pushed in turn as the load goes over. */
const FIRST_ROD = 16;
/** The load crosses in this many seconds; the fold is drawn in this many, slow at first. */
const CROSS_S = 10;
const FOLD_S = 2.2;
/** The preview's loop, in seconds: the load comes to the middle, a top rod is missing, the bridge folds. */
const PREVIEW = { loop: 9, middle: 4, gone: 5, rod: 9 } as const;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** `bridge` with `change`, the load and the rod kept on it: a shorter bridge has fewer of both, and
 *  another pattern other rods, so a rod taken out is put back. */
function changed({ bridge, rod }: Setup, change: Partial<Bridge>): Setup {
  const next = { ...bridge, ...change };
  const other = next.kind !== bridge.kind || next.panels !== bridge.panels;
  const span = next.panels * next.panel_m;
  // The load keeps its place along the bridge.
  const at = change.at_m ?? (bridge.at_m / (bridge.panels * bridge.panel_m)) * span;
  return {
    bridge: { ...next, at_m: clamp(at, 0, span), out: other ? 0 : next.out },
    rod: Math.min(rod, rodCount(next.kind, next.panels)),
  };
}

/** The setup a check case asks for, over the reader's. */
function setupFrom({ bridge, rod }: Setup, setting: CheckSetting): Setup {
  const n = (key: string, fallback: number) => settingNumber(setting, key, fallback);
  const next: Bridge = {
    kind: KINDS.find((k) => k === setting.kind) ?? bridge.kind,
    spread: SPREADS.find((s) => s === setting.spread) ?? bridge.spread,
    panels: n("panels", bridge.panels),
    panel_m: n("panel_m", bridge.panel_m),
    height_m: n("height_m", bridge.height_m),
    load_kn: n("load_kn", bridge.load_kn),
    at_m: n("at_m", bridge.at_m),
    rod_mm: n("rod_mm", bridge.rod_mm),
    out: n("out", 0),
  };
  return { bridge: next, rod: n("rod", Math.min(rod, rodCount(next.kind, next.panels))) };
}

/**
 * The truss bridge (`experiments.truss`): rods pinned in triangles, a load that runs over them, and
 * any rod to be taken out, from the browser port (`simulate/truss.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function TrussPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.truss as TrussRequest | undefined;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? (start ? { bridge: start, rod: FIRST_ROD } : null);
  return (
    <ExhibitFrame
      exhibit="truss"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.truss.at.bridge")}</p>
          <p>{t("experiments.truss.at.do")}</p>
          <p>{t("experiments.truss.at.where")}</p>
        </>
      }
      whatHappens={<TrussModel />}
      computed={<TrussComputed />}
      sweetSpot={<TrussTrick />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <TrussPlay setup={setup} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** The load rolling to the middle and the bridge folding without a top rod, again and again. */
export function TrussPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.truss as TrussRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused }: { start: Bridge } & Pick<PreviewMode, "paused">) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((c) => (c + dt) % PREVIEW.loop));
  const middle = (start.panels * start.panel_m) / 2;
  const shapes = useMemo(() => fold({ ...start, at_m: middle, out: PREVIEW.rod }), [start, middle]);
  const gone = clock >= PREVIEW.gone;
  const bridge = {
    ...start,
    at_m: middle * (0.25 + 0.75 * Math.min(1, clock / PREVIEW.middle)),
    out: gone ? PREVIEW.rod : 0,
  };
  const at = gone ? shapeAt(shapes, (clock - PREVIEW.gone) / FOLD_S) : joints(bridge);
  return <BridgeView bridge={bridge} shown={figures(bridge)} at={at} rod={PREVIEW.rod} />;
}

/** The fold's shape once `done` of its time is over: from rest, ever faster. */
function shapeAt<T>(shapes: readonly T[], done: number): T {
  return shapes[Math.round(clamp(done, 0, 1) ** 2 * (shapes.length - 1))];
}

/** What the reader is told: how the bridge stands, then what the chosen rod does. */
function useStatus(setup: Setup, shown: TrussFigures, along: readonly number[]): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (v: number) => formatNumber(v, 1, locale);
  const s = (key: string, values?: Record<string, string>) => t(`experiments.truss.play.status.${key}`, values);
  const rod = String(setup.rod);
  const force = shown.forces_kn[setup.rod - 1];
  const kn = n(Math.abs(force));
  // Past "folds" a rod that is out is an idle one.
  const idle = setup.bridge.out ? "out_idle" : "idle";
  const does = force === 0 ? s(idle, { rod }) : s(force > 0 ? "pulled" : "pushed", { rod, kn });
  if (shown.state === "folds") return s(force > 0 ? "folds_pulled" : "folds_pushed", { rod, kn });
  if (shown.state === "loose") return s(along.every((f) => f === 0) ? "never" : "loose", { rod });
  if (shown.breaks_kn === null) return `${s("over_support")} ${does}`;
  const first = { rod: String(shown.weakest_rod), kn: formatNumber(shown.breaks_kn, 0, locale) };
  return `${s(shown.state, first)} ${does}`;
}

/** The pattern and how the load stands. */
function TrussChoices({ setup, onChange }: { setup: Setup; onChange: (change: Partial<Bridge>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.truss.play.${key}`);
  return (
    <div className="flex flex-wrap items-end gap-3">
      <ToggleGroup
        label={p("kind")}
        labelPlacement="above"
        size="sm"
        value={setup.bridge.kind}
        onChange={(kind: Kind) => onChange({ kind })}
        options={KINDS.map((k) => ({ value: k, label: p(k) }))}
      />
      <ToggleGroup
        label={p("spread")}
        labelPlacement="above"
        size="sm"
        value={setup.bridge.spread}
        onChange={(spread: Spread) => onChange({ spread })}
        options={SPREADS.map((s) => ({ value: s, label: p(`spread_${s}`) }))}
      />
    </div>
  );
}

/** The sliders: the rod, the load and its place, the bridge's measures. */
function TrussSliders({
  setup,
  onRod,
  onChange,
}: {
  setup: Setup;
  onRod: (rod: number) => void;
  onChange: (change: Partial<Bridge>) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.truss.play.${key}`);
  const { bridge } = setup;
  const count = rodCount(bridge.kind, bridge.panels);
  const slider = (
    key: "height" | "load" | "panel" | "rod_mm",
    unit: string,
    value: number,
    ends: { lowest: number; highest: number },
    [step, digits]: [number, number],
    set: (v: number) => Partial<Bridge>,
  ) => (
    <SliderField
      label={p(key)}
      unit={unit}
      value={value}
      min={ends.lowest}
      max={ends.highest}
      step={step}
      digits={digits}
      hint={p(`${key}_hint`)}
      onChange={(v) => onChange(set(clamp(v, ends.lowest, ends.highest)))}
    />
  );
  return (
    <>
      <SliderField
        label={p("rod")}
        unit=""
        value={setup.rod}
        min={1}
        max={count}
        step={1}
        digits={0}
        hint={p("rod_hint")}
        onChange={(v) => onRod(Math.round(clamp(v, 1, count)))}
      />
      <SliderField
        label={p("place")}
        unit="m"
        value={bridge.at_m}
        min={0}
        max={bridge.panels * bridge.panel_m}
        step={0.1}
        digits={1}
        disabled={bridge.spread === "all"}
        onChange={(v) => onChange({ at_m: clamp(v, 0, bridge.panels * bridge.panel_m) })}
      />
      {slider("load", "kN", bridge.load_kn, LOAD_KN, [10, 0], (load_kn) => ({ load_kn }))}
      {slider("height", "m", bridge.height_m, HEIGHT_M, [0.1, 1], (height_m) => ({ height_m }))}
      {slider("panel", "m", bridge.panel_m, PANEL_M, [0.1, 1], (panel_m) => ({ panel_m }))}
      <SliderField
        label={p("panels")}
        unit=""
        value={bridge.panels}
        min={PANELS.lowest}
        max={PANELS.highest}
        step={2}
        digits={0}
        onChange={(v) => onChange({ panels: 2 * Math.round(clamp(v, PANELS.lowest, PANELS.highest) / 2) })}
      />
      {slider("rod_mm", "mm", bridge.rod_mm, ROD_MM, [5, 0], (rod_mm) => ({ rod_mm }))}
    </>
  );
}

function TrussFiguresGrid({ setup, shown }: { setup: Setup; shown: TrussFigures }) {
  const { t } = useTranslation();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.truss.play.${key}`, o);
  const note = (rod: number) => (rod ? p("in_rod", { rod: String(rod) }) : undefined);
  const { part } = rods(setup.bridge)[setup.rod - 1];
  const length = shown.lengths_m[setup.rod - 1];
  return (
    <Figures
      tiles={[
        { key: "pull", label: p("pull_tile"), value: shown.pull_kn, digits: 1, unit: "kN", note: note(shown.pull_rod) },
        { key: "push", label: p("push_tile"), value: shown.push_kn, digits: 1, unit: "kN", note: note(shown.push_rod) },
        {
          key: "breaks",
          label: p("breaks_tile"),
          value: shown.breaks_kn,
          digits: 0,
          unit: "kN",
          note: shown.weakest_rod ? p("by_rod", { rod: String(shown.weakest_rod) }) : undefined,
        },
        { key: "length", label: p("length_tile"), value: length, digits: 2, unit: "m", note: p(`part.${part}`) },
        {
          key: "strut",
          label: p("strut_tile"),
          value: bucklingKn(length, setup.bridge.rod_mm),
          digits: 0,
          unit: "kN",
        },
        {
          key: "rods",
          label: p("rods_tile"),
          value: shown.rods,
          digits: 0,
          note: p("rods_note", { joints: String(shown.joints) }),
        },
      ]}
    />
  );
}

function TrussPlay({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ initially: false });
  const [back, setBack] = useState(false);
  /** How much of the fold's time is over; 1 where it is not to be played. */
  const [done, setDone] = useState(1);
  const { bridge, rod } = setup;
  const span = bridge.panels * bridge.panel_m;
  const shown = useMemo(() => figures(bridge), [bridge]);
  const along = useMemo(() => influenceKn(bridge, rod), [bridge, rod]);
  const shapes = useMemo(() => fold(bridge), [bridge]);
  const status = useStatus(setup, shown, along);
  const folds = shown.state === "folds";

  const play = (next: Bridge) => {
    // A reader who asked for less motion sees the bridge folded at once.
    if (figures(next).state === "folds") {
      setRunning(false);
      setDone(startsRunning() ? 0 : 1);
    }
  };

  useFrameLoop(running || (folds && done < 1), (dt) => {
    if (folds) {
      setDone((d) => Math.min(1, d + dt / FOLD_S));
      return;
    }
    const at = bridge.at_m + ((back ? -1 : 1) * span * dt) / CROSS_S;
    if (at <= 0 || at >= span) setBack(at >= span);
    const next = { ...bridge, at_m: clamp(at, 0, span) };
    onSetup({ ...setup, bridge: next });
    play(next);
  });

  useCheckSetting("truss", (setting) => {
    setRunning(false);
    setDone(1);
    onSetup(setupFrom(setup, setting));
    return true;
  });

  const change = (part: Partial<Bridge>) => {
    const next = changed(setup, part);
    onSetup(next);
    if (part.spread === "all") setRunning(false);
    if (!folds) play(next.bridge);
  };
  /** Another rod is chosen: the one that was out goes back in. */
  const choose = (k: number) => {
    if (k !== rod) onSetup({ bridge: { ...bridge, out: 0 }, rod: k });
  };
  const take = () => {
    const next = { ...bridge, out: bridge.out ? 0 : rod };
    onSetup({ bridge: next, rod });
    play(next);
  };

  const p = (key: string) => t(`experiments.truss.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button size="sm" onClick={take}>
            {p(bridge.out ? "put_back" : "take_out")}
          </Button>
          <RunPauseButton
            running={running}
            onRunningChange={setRunning}
            started={bridge.at_m > 0}
            disabled={folds || bridge.spread === "all"}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <TrussChoices setup={setup} onChange={change} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <BridgeView bridge={bridge} shown={shown} at={shapeAt(shapes, done)} rod={rod} onRod={choose} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <AlongChart bridge={bridge} along={along} force={shown.forces_kn[rod - 1]} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.truss.chart.caption", { rod: String(rod) })}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <TrussSliders setup={setup} onRod={choose} onChange={change} />
          <p className="text-sm font-medium text-primary" role="status" aria-live={running ? "off" : "polite"}>
            {status}
          </p>
          <TrussFiguresGrid setup={setup} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
